"""Showtimes discovery API routes."""

from datetime import date, datetime, time, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import asc
from sqlalchemy.orm import Session, joinedload

from app.api.routes.theatres import serialize_show
from app.database.session import get_db
from app.models.booking import BookingSeat, SeatHoldSeat
from app.models.theatre import City, ScreenSeat, Show, ShowStatus, Theatre
from app.schemas.seat import ScreenGeometryOut, ShowSeatOut, ShowSeatsResponseOut
from app.schemas.theatre import ShowOut
from app.services.booking_service import expire_stale_holds

router = APIRouter(prefix="/shows", tags=["Shows"])


@router.get("", response_model=List[ShowOut])
def list_shows(
    movie_id: Optional[int] = Query(default=None),
    theatre_id: Optional[int] = Query(default=None),
    city: Optional[str] = Query(default=None),
    show_date: Optional[date] = Query(default=None, alias="date"),
    language: Optional[str] = Query(default=None),
    format_name: Optional[str] = Query(default=None, alias="format"),
    include_past: bool = Query(default=False),
    db: Session = Depends(get_db),
):
    """List scheduled shows filtered by movie, theatre, city, date, language, and format."""
    query = (
        db.query(Show)
        .options(
            joinedload(Show.movie),
            joinedload(Show.theatre).joinedload(Theatre.city),
            joinedload(Show.screen),
            joinedload(Show.seat_prices),
        )
        .filter(Show.status == ShowStatus.SCHEDULED.value)
    )

    if not include_past:
        query = query.filter(Show.start_time >= datetime.now(timezone.utc))

    if movie_id is not None:
        query = query.filter(Show.movie_id == movie_id)

    if theatre_id is not None:
        query = query.filter(Show.theatre_id == theatre_id)

    if city and city.strip():
        query = query.join(Show.theatre).join(Theatre.city).filter(City.name.ilike(city.strip()))

    if show_date is not None:
        start_dt = datetime.combine(show_date, time.min, tzinfo=timezone.utc)
        end_dt = datetime.combine(show_date, time.max, tzinfo=timezone.utc)
        query = query.filter(Show.start_time >= start_dt, Show.start_time <= end_dt)

    if language and language.strip():
        query = query.filter(Show.language.ilike(language.strip()))

    if format_name and format_name.strip():
        query = query.filter(Show.format.ilike(format_name.strip()))

    shows = query.order_by(asc(Show.start_time)).all()
    return [serialize_show(s) for s in shows]


@router.get("/{show_id}", response_model=ShowOut)
def get_show_details(show_id: int, db: Session = Depends(get_db)):
    """Return details and seat pricing for a specific show."""
    show = (
        db.query(Show)
        .options(
            joinedload(Show.movie),
            joinedload(Show.theatre).joinedload(Theatre.city),
            joinedload(Show.screen),
            joinedload(Show.seat_prices),
        )
        .filter(Show.id == show_id)
        .first()
    )
    if show is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Show not found.",
        )
    return serialize_show(show)


@router.get("/{show_id}/seats", response_model=ShowSeatsResponseOut)
def get_show_seats(show_id: int, db: Session = Depends(get_db)):
    """Return configured seating layout, prices, and real-time availability for a show."""
    show = (
        db.query(Show)
        .options(
            joinedload(Show.movie),
            joinedload(Show.theatre).joinedload(Theatre.city),
            joinedload(Show.screen),
            joinedload(Show.seat_prices),
        )
        .filter(Show.id == show_id)
        .first()
    )
    if show is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Show not found.")
    if show.status != ShowStatus.SCHEDULED.value:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This show is not open for booking.",
        )

    expire_stale_holds(db, show_id=show_id)
    db.commit()

    screen = show.screen
    seats = (
        db.query(ScreenSeat)
        .filter(ScreenSeat.screen_id == screen.id)
        .order_by(asc(ScreenSeat.row_label), asc(ScreenSeat.seat_number))
        .all()
    )

    booked_ids = {
        row[0]
        for row in db.query(BookingSeat.screen_seat_id)
        .filter(BookingSeat.show_id == show_id, BookingSeat.is_active.is_(True))
        .all()
    }
    held_ids = {
        row[0]
        for row in db.query(SeatHoldSeat.screen_seat_id)
        .filter(SeatHoldSeat.show_id == show_id, SeatHoldSeat.is_active.is_(True))
        .all()
    }

    prices = {p.category: p.price for p in show.seat_prices}
    geometry = ScreenGeometryOut(
        screen_id=screen.id,
        screen_name=screen.name,
        row_count=screen.row_count,
        seats_per_row=screen.seats_per_row,
        screen_width=screen.screen_width,
        screen_height=screen.screen_height,
        auditorium_depth=screen.auditorium_depth,
        screen_distance=screen.screen_distance,
        row_spacing=screen.row_spacing,
        seat_spacing=screen.seat_spacing,
        row_elevation=screen.row_elevation,
    )

    seat_items = []
    for s in seats:
        if s.is_blocked:
            seat_status = "blocked"
        elif s.id in booked_ids:
            seat_status = "booked"
        elif s.id in held_ids:
            seat_status = "held"
        else:
            seat_status = "available"
        seat_items.append(
            ShowSeatOut(
                id=s.id,
                row_label=s.row_label,
                seat_number=s.seat_number,
                seat_code=s.seat_code,
                category=s.category,
                pos_x=s.pos_x,
                pos_y=s.pos_y,
                pos_z=s.pos_z,
                yaw_angle=s.yaw_angle,
                price=prices.get(s.category, 200.0),
                status=seat_status,
                is_aisle_after=s.is_aisle_after,
                is_blocked=s.is_blocked,
                is_wheelchair_accessible=s.is_wheelchair_accessible,
            )
        )

    return ShowSeatsResponseOut(
        show=serialize_show(show),
        geometry=geometry,
        prices=prices,
        seats=seat_items,
    )
