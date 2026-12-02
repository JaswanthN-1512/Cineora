"""Theatre Manager API routes with strict theatre ownership enforcement."""

from datetime import datetime, timedelta, timezone
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import asc, desc
from sqlalchemy.orm import Session, joinedload

from app.api.routes.theatres import serialize_show
from app.database.session import get_db
from app.models.booking import Booking, BookingSeat, BookingStatus
from app.models.movie import Movie
from app.models.theatre import (
    Screen,
    ScreenSeat,
    Show,
    ShowSeatPrice,
    ShowStatus,
    Theatre,
    TheatreManager,
)
from app.models.user import User, UserRole
from app.schemas.booking import BookingOut
from app.schemas.manager import (
    CreateScreenRequest,
    CreateShowRequest,
    ShowAnalyticsItem,
    TheatreAnalyticsOut,
    UpdateSeatLayoutRequest,
)
from app.schemas.theatre import ScreenSummaryOut, ShowOut, TheatreOut
from app.security.dependencies import require_roles
from app.services.booking_service import serialize_booking
from app.services.show_service import build_screen_seats, validate_no_overlapping_show

router = APIRouter(prefix="/manager", tags=["Theatre Manager"])

manager_dep = require_roles([UserRole.THEATRE_MANAGER.value, UserRole.ADMIN.value])


def _assert_manager_owns_theatre(db: Session, user: User, theatre_id: int) -> Theatre:
    theatre = (
        db.query(Theatre)
        .options(joinedload(Theatre.city))
        .filter(Theatre.id == theatre_id)
        .first()
    )
    if theatre is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Theatre not found.")

    if user.role != UserRole.ADMIN.value:
        link = (
            db.query(TheatreManager)
            .filter(TheatreManager.theatre_id == theatre_id, TheatreManager.user_id == user.id)
            .first()
        )
        if link is None:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You are not assigned to manage this theatre.",
            )
    return theatre


@router.get("/theatres", response_model=List[TheatreOut])
def list_assigned_theatres(
    current_user: User = Depends(manager_dep),
    db: Session = Depends(get_db),
):
    """List theatres assigned to the current manager (or all for admin)."""
    query = db.query(Theatre).options(joinedload(Theatre.city)).filter(Theatre.is_active.is_(True))
    if current_user.role != UserRole.ADMIN.value:
        assigned_ids = [
            row[0]
            for row in db.query(TheatreManager.theatre_id)
            .filter(TheatreManager.user_id == current_user.id)
            .all()
        ]
        if not assigned_ids:
            return []
        query = query.filter(Theatre.id.in_(assigned_ids))

    theatres = query.order_by(asc(Theatre.name)).all()
    return [
        TheatreOut(
            id=t.id,
            name=t.name,
            city_id=t.city_id,
            city_name=t.city.name if t.city else "",
            area=t.area,
            address=t.address,
            latitude=t.latitude,
            longitude=t.longitude,
            contact_phone=t.contact_phone,
            facilities=t.facilities or [],
            is_active=t.is_active,
            available_shows_count=db.query(Show)
            .filter(Show.theatre_id == t.id, Show.status == ShowStatus.SCHEDULED.value)
            .count(),
        )
        for t in theatres
    ]


@router.post(
    "/theatres/{theatre_id}/screens",
    response_model=ScreenSummaryOut,
    status_code=status.HTTP_201_CREATED,
)
def create_screen(
    theatre_id: int,
    payload: CreateScreenRequest,
    current_user: User = Depends(manager_dep),
    db: Session = Depends(get_db),
):
    """Create a new screen and generate SeatVision-calibrated seats."""
    _assert_manager_owns_theatre(db, current_user, theatre_id)

    screen = Screen(
        theatre_id=theatre_id,
        name=payload.name.strip(),
        seating_capacity=payload.row_count * payload.seats_per_row,
        row_count=payload.row_count,
        seats_per_row=payload.seats_per_row,
        screen_width=payload.screen_width,
        screen_height=payload.screen_height,
        auditorium_depth=payload.auditorium_depth,
        screen_distance=payload.screen_distance,
        row_spacing=payload.row_spacing,
        seat_spacing=payload.seat_spacing,
        row_elevation=payload.row_elevation,
        is_active=True,
    )
    db.add(screen)
    db.flush()
    db.add_all(build_screen_seats(screen))
    db.commit()
    db.refresh(screen)
    return ScreenSummaryOut.model_validate(screen)


@router.put("/screens/{screen_id}/layout", response_model=ScreenSummaryOut)
def update_screen_layout(
    screen_id: int,
    payload: UpdateSeatLayoutRequest,
    current_user: User = Depends(manager_dep),
    db: Session = Depends(get_db),
):
    """Update screen seat layout, guarding against invalidating active bookings."""
    screen = db.query(Screen).filter(Screen.id == screen_id).first()
    if screen is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Screen not found.")

    _assert_manager_owns_theatre(db, current_user, screen.theatre_id)

    # Check if structural changes would affect existing active bookings
    active_bookings_count = (
        db.query(Booking)
        .join(Show, Booking.show_id == Show.id)
        .filter(
            Show.screen_id == screen.id,
            Booking.status.in_([BookingStatus.CONFIRMED.value, BookingStatus.AWAITING_PAYMENT.value]),
        )
        .count()
    )
    if active_bookings_count > 0:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cannot modify seat layout while active bookings exist on this screen.",
        )

    screen.row_count = payload.row_count
    screen.seats_per_row = payload.seats_per_row
    screen.seating_capacity = payload.row_count * payload.seats_per_row
    screen.screen_width = payload.screen_width
    screen.screen_height = payload.screen_height
    screen.row_elevation = payload.row_elevation

    db.query(ScreenSeat).filter(ScreenSeat.screen_id == screen.id).delete()
    db.flush()

    seats = build_screen_seats(screen)
    blocked_set = {c.strip().upper() for c in payload.blocked_seat_codes}
    wheelchair_set = {c.strip().upper() for c in payload.wheelchair_seat_codes}
    for s in seats:
        if s.seat_code in blocked_set:
            s.is_blocked = True
        if s.seat_code in wheelchair_set:
            s.is_wheelchair_accessible = True

    db.add_all(seats)
    db.commit()
    db.refresh(screen)
    return ScreenSummaryOut.model_validate(screen)


@router.get("/theatres/{theatre_id}/shows", response_model=List[ShowOut])
def list_theatre_shows(
    theatre_id: int,
    current_user: User = Depends(manager_dep),
    db: Session = Depends(get_db),
):
    """List all shows for an assigned theatre."""
    _assert_manager_owns_theatre(db, current_user, theatre_id)
    shows = (
        db.query(Show)
        .options(
            joinedload(Show.movie),
            joinedload(Show.theatre).joinedload(Theatre.city),
            joinedload(Show.screen),
            joinedload(Show.seat_prices),
        )
        .filter(Show.theatre_id == theatre_id)
        .order_by(desc(Show.start_time))
        .all()
    )
    return [serialize_show(s) for s in shows]


@router.post("/shows", response_model=ShowOut, status_code=status.HTTP_201_CREATED)
def create_show(
    payload: CreateShowRequest,
    current_user: User = Depends(manager_dep),
    db: Session = Depends(get_db),
):
    """Schedule a new showtime with overlap validation."""
    _assert_manager_owns_theatre(db, current_user, payload.theatre_id)

    screen = (
        db.query(Screen)
        .filter(Screen.id == payload.screen_id, Screen.theatre_id == payload.theatre_id)
        .first()
    )
    if screen is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Screen does not belong to the specified theatre.",
        )

    movie = db.query(Movie).filter(Movie.id == payload.movie_id).first()
    if movie is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Movie not found.")

    start_dt = (
        payload.start_time.replace(tzinfo=timezone.utc)
        if payload.start_time.tzinfo is None
        else payload.start_time
    )
    end_dt = start_dt + timedelta(minutes=movie.duration_minutes + 20)

    validate_no_overlapping_show(db, screen.id, start_dt, end_dt)

    show = Show(
        movie_id=movie.id,
        theatre_id=payload.theatre_id,
        screen_id=screen.id,
        start_time=start_dt,
        end_time=end_dt,
        language=payload.language.strip(),
        format=payload.format.strip(),
        status=ShowStatus.SCHEDULED.value,
    )
    db.add(show)
    db.flush()

    for cat, price in payload.prices.items():
        db.add(ShowSeatPrice(show_id=show.id, category=cat, price=float(price)))

    db.commit()

    created = (
        db.query(Show)
        .options(
            joinedload(Show.movie),
            joinedload(Show.theatre).joinedload(Theatre.city),
            joinedload(Show.screen),
            joinedload(Show.seat_prices),
        )
        .filter(Show.id == show.id)
        .first()
    )
    return serialize_show(created)


@router.get("/theatres/{theatre_id}/bookings", response_model=List[BookingOut])
def list_theatre_bookings(
    theatre_id: int,
    current_user: User = Depends(manager_dep),
    db: Session = Depends(get_db),
):
    """List bookings for an assigned theatre."""
    _assert_manager_owns_theatre(db, current_user, theatre_id)
    bookings = (
        db.query(Booking)
        .join(Show, Booking.show_id == Show.id)
        .options(
            joinedload(Booking.seats),
            joinedload(Booking.show).joinedload(Show.movie),
            joinedload(Booking.show).joinedload(Show.theatre).joinedload(Theatre.city),
            joinedload(Booking.show).joinedload(Show.screen),
        )
        .filter(Show.theatre_id == theatre_id)
        .order_by(desc(Booking.created_at))
        .limit(100)
        .all()
    )
    return [serialize_booking(b, db) for b in bookings]


@router.get("/theatres/{theatre_id}/analytics", response_model=TheatreAnalyticsOut)
def get_theatre_analytics(
    theatre_id: int,
    current_user: User = Depends(manager_dep),
    db: Session = Depends(get_db),
):
    """Compute occupancy and simulated revenue analytics for an assigned theatre."""
    theatre = _assert_manager_owns_theatre(db, current_user, theatre_id)
    shows = (
        db.query(Show)
        .options(joinedload(Show.movie), joinedload(Show.screen))
        .filter(Show.theatre_id == theatre_id, Show.status == ShowStatus.SCHEDULED.value)
        .order_by(asc(Show.start_time))
        .all()
    )

    confirmed_bookings = (
        db.query(Booking)
        .join(Show, Booking.show_id == Show.id)
        .filter(Show.theatre_id == theatre_id, Booking.status == BookingStatus.CONFIRMED.value)
        .all()
    )

    total_sim_revenue = round(sum(b.total_amount for b in confirmed_bookings), 2)
    tickets_sold = (
        db.query(BookingSeat)
        .join(Booking, BookingSeat.booking_id == Booking.id)
        .join(Show, Booking.show_id == Show.id)
        .filter(Show.theatre_id == theatre_id, Booking.status == BookingStatus.CONFIRMED.value)
        .count()
    )

    show_items: List[ShowAnalyticsItem] = []
    occ_sum = 0.0
    for s in shows[:15]:
        cap = s.screen.seating_capacity if s.screen else 1
        s_bookings = [b for b in confirmed_bookings if b.show_id == s.id]
        s_seats = (
            db.query(BookingSeat)
            .join(Booking, BookingSeat.booking_id == Booking.id)
            .filter(Booking.show_id == s.id, Booking.status == BookingStatus.CONFIRMED.value)
            .count()
        )
        occ = round((s_seats / cap) * 100.0, 1) if cap > 0 else 0.0
        occ_sum += occ
        show_items.append(
            ShowAnalyticsItem(
                show_id=s.id,
                movie_title=s.movie.title if s.movie else "",
                screen_name=s.screen.name if s.screen else "",
                start_time=s.start_time,
                booked_seats=s_seats,
                capacity=cap,
                occupancy_percent=occ,
                simulated_revenue=round(sum(b.total_amount for b in s_bookings), 2),
            )
        )

    avg_occ = round(occ_sum / len(show_items), 1) if show_items else 0.0
    return TheatreAnalyticsOut(
        theatre_id=theatre.id,
        theatre_name=theatre.name,
        total_shows=len(shows),
        total_bookings=len(confirmed_bookings),
        tickets_sold=tickets_sold,
        simulated_revenue=total_sim_revenue,
        average_occupancy_percent=avg_occ,
        shows=show_items,
    )
