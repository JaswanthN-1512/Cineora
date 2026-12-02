"""Platform Administrator CRUD, analytics, and audit log API routes."""

from typing import Dict, List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import desc
from sqlalchemy.orm import Session, joinedload

from app.database.session import get_db
from app.models.audit import AuditLog
from app.models.booking import Booking, BookingSeat, BookingStatus
from app.models.movie import Genre, Movie, MovieGenre, MovieStatus
from app.models.payment import Payment
from app.models.theatre import City, Screen, Show, Theatre, TheatreManager
from app.models.user import User, UserRole
from app.schemas.admin import (
    AdminAnalyticsOverviewOut,
    AdminCreateMovieRequest,
    AdminCreateTheatreRequest,
    AssignManagerRequest,
    AuditLogOut,
    PopularItemOut,
    UpdateUserRoleRequest,
    UpdateUserStatusRequest,
)
from app.schemas.auth import UserOut
from app.schemas.booking import BookingOut
from app.schemas.payment import PaymentOut
from app.security.dependencies import require_roles
from app.services.booking_service import serialize_booking

router = APIRouter(prefix="/admin", tags=["Platform Admin"])
admin_dep = require_roles([UserRole.ADMIN.value])


def _log_audit(
    db: Session,
    actor_id: int,
    action: str,
    entity_type: str,
    entity_id: int | None,
    details: dict | None = None,
) -> None:
    db.add(
        AuditLog(
            actor_user_id=actor_id,
            action=action,
            entity_type=entity_type,
            entity_id=entity_id,
            details=details or {},
        )
    )


@router.get("/analytics/overview", response_model=AdminAnalyticsOverviewOut)
def get_admin_analytics_overview(
    current_user: User = Depends(admin_dep),
    db: Session = Depends(get_db),
):
    """Return platform-wide metrics and simulated revenue analytics."""
    total_users = db.query(User).count()
    total_movies = db.query(Movie).filter(Movie.status != MovieStatus.ARCHIVED.value).count()
    total_theatres = db.query(Theatre).filter(Theatre.is_active.is_(True)).count()
    total_shows = db.query(Show).count()
    total_bookings = db.query(Booking).count()

    confirmed = (
        db.query(Booking)
        .options(
            joinedload(Booking.show).joinedload(Show.movie),
            joinedload(Booking.show).joinedload(Show.theatre),
        )
        .filter(Booking.status == BookingStatus.CONFIRMED.value)
        .all()
    )
    tickets_sold = (
        db.query(BookingSeat)
        .join(Booking, BookingSeat.booking_id == Booking.id)
        .filter(Booking.status == BookingStatus.CONFIRMED.value)
        .count()
    )
    total_capacity = sum(s.seating_capacity for s in db.query(Screen).all())
    occupancy = round((tickets_sold / total_capacity) * 100.0, 2) if total_capacity > 0 else 0.0
    sim_rev = round(sum(b.total_amount for b in confirmed), 2)

    movie_stats: Dict[str, Dict] = {}
    theatre_stats: Dict[str, Dict] = {}
    for b in confirmed:
        m_title = b.show.movie.title if b.show and b.show.movie else "Unknown"
        t_name = b.show.theatre.name if b.show and b.show.theatre else "Unknown"
        movie_stats.setdefault(m_title, {"count": 0, "rev": 0.0})
        movie_stats[m_title]["count"] += 1
        movie_stats[m_title]["rev"] += b.total_amount

        theatre_stats.setdefault(t_name, {"count": 0, "rev": 0.0})
        theatre_stats[t_name]["count"] += 1
        theatre_stats[t_name]["rev"] += b.total_amount

    popular_movies = [
        PopularItemOut(name=k, bookings_count=v["count"], simulated_revenue=round(v["rev"], 2))
        for k, v in sorted(movie_stats.items(), key=lambda x: x[1]["count"], reverse=True)[:5]
    ]
    popular_theatres = [
        PopularItemOut(name=k, bookings_count=v["count"], simulated_revenue=round(v["rev"], 2))
        for k, v in sorted(theatre_stats.items(), key=lambda x: x[1]["count"], reverse=True)[:5]
    ]

    return AdminAnalyticsOverviewOut(
        total_users=total_users,
        total_movies=total_movies,
        total_theatres=total_theatres,
        total_shows=total_shows,
        total_bookings=total_bookings,
        confirmed_bookings=len(confirmed),
        tickets_sold=tickets_sold,
        simulated_revenue=sim_rev,
        occupancy_rate_percent=occupancy,
        popular_movies=popular_movies,
        popular_theatres=popular_theatres,
    )


@router.get("/analytics/bookings", response_model=List[BookingOut])
def get_admin_bookings(
    current_user: User = Depends(admin_dep),
    db: Session = Depends(get_db),
):
    """List recent platform bookings."""
    bookings = (
        db.query(Booking)
        .options(
            joinedload(Booking.seats),
            joinedload(Booking.show).joinedload(Show.movie),
            joinedload(Booking.show).joinedload(Show.theatre).joinedload(Theatre.city),
            joinedload(Booking.show).joinedload(Show.screen),
        )
        .order_by(desc(Booking.created_at))
        .limit(100)
        .all()
    )
    return [serialize_booking(b, db) for b in bookings]


@router.get("/analytics/revenue")
def get_admin_revenue(
    current_user: User = Depends(admin_dep),
    db: Session = Depends(get_db),
):
    """Return simulated revenue summary grouped by payment status."""
    payments = db.query(Payment).all()
    by_status: Dict[str, float] = {}
    for p in payments:
        by_status[p.status] = round(by_status.get(p.status, 0.0) + p.amount, 2)
    return {
        "is_simulated": True,
        "currency": "INR",
        "totals_by_status": by_status,
    }


@router.post("/movies", status_code=status.HTTP_201_CREATED)
def admin_create_movie(
    payload: AdminCreateMovieRequest,
    current_user: User = Depends(admin_dep),
    db: Session = Depends(get_db),
):
    """Create a new movie and link genres."""
    movie = Movie(
        title=payload.title.strip(),
        synopsis=payload.synopsis.strip(),
        release_date=payload.release_date,
        duration_minutes=payload.duration_minutes,
        certification=payload.certification,
        original_language=payload.original_language.strip(),
        available_languages=payload.available_languages or [payload.original_language.strip()],
        director=payload.director.strip(),
        rating=payload.rating,
        popularity_score=payload.popularity_score,
        status=payload.status,
    )
    db.add(movie)
    db.flush()

    for g_name in payload.genres:
        genre = db.query(Genre).filter(Genre.name.ilike(g_name.strip())).first()
        if genre:
            db.add(MovieGenre(movie_id=movie.id, genre_id=genre.id))

    _log_audit(db, current_user.id, "CREATE_MOVIE", "movie", movie.id, {"title": movie.title})
    db.commit()
    db.refresh(movie)
    return {"id": movie.id, "title": movie.title, "status": movie.status}


@router.delete("/movies/{movie_id}")
def admin_archive_movie(
    movie_id: int,
    current_user: User = Depends(admin_dep),
    db: Session = Depends(get_db),
):
    """Archive a movie so it is hidden from public discovery."""
    movie = db.query(Movie).filter(Movie.id == movie_id).first()
    if movie is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Movie not found.")
    movie.status = MovieStatus.ARCHIVED.value
    _log_audit(db, current_user.id, "ARCHIVE_MOVIE", "movie", movie.id, {"title": movie.title})
    db.commit()
    return {"message": f"Movie '{movie.title}' archived."}


@router.post("/theatres", status_code=status.HTTP_201_CREATED)
def admin_create_theatre(
    payload: AdminCreateTheatreRequest,
    current_user: User = Depends(admin_dep),
    db: Session = Depends(get_db),
):
    """Create a new theatre in an active city."""
    city = db.query(City).filter(City.name.ilike(payload.city_name.strip())).first()
    if city is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="City not found.")

    theatre = Theatre(
        name=payload.name.strip(),
        city_id=city.id,
        area=payload.area.strip(),
        address=payload.address.strip(),
        contact_phone=payload.contact_phone,
        facilities=payload.facilities,
        is_active=True,
    )
    db.add(theatre)
    db.flush()
    _log_audit(db, current_user.id, "CREATE_THEATRE", "theatre", theatre.id, {"name": theatre.name})
    db.commit()
    db.refresh(theatre)
    return {"id": theatre.id, "name": theatre.name, "city": city.name}


@router.post("/theatres/{theatre_id}/assign-manager")
def admin_assign_manager(
    theatre_id: int,
    payload: AssignManagerRequest,
    current_user: User = Depends(admin_dep),
    db: Session = Depends(get_db),
):
    """Assign a theatre manager user to a theatre."""
    theatre = db.query(Theatre).filter(Theatre.id == theatre_id).first()
    if theatre is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Theatre not found.")

    user = db.query(User).filter(User.id == payload.user_id).first()
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")

    if user.role not in (UserRole.THEATRE_MANAGER.value, UserRole.ADMIN.value):
        user.role = UserRole.THEATRE_MANAGER.value

    existing = (
        db.query(TheatreManager)
        .filter(TheatreManager.theatre_id == theatre_id, TheatreManager.user_id == user.id)
        .first()
    )
    if not existing:
        db.add(TheatreManager(theatre_id=theatre_id, user_id=user.id))

    _log_audit(
        db,
        current_user.id,
        "ASSIGN_MANAGER",
        "theatre",
        theatre_id,
        {"manager_user_id": user.id, "email": user.email},
    )
    db.commit()
    return {"message": f"Assigned {user.email} to {theatre.name}."}


@router.get("/users", response_model=List[UserOut])
def admin_list_users(
    current_user: User = Depends(admin_dep),
    db: Session = Depends(get_db),
):
    """List all registered users."""
    users = db.query(User).options(joinedload(User.profile)).order_by(desc(User.created_at)).all()
    return [UserOut.model_validate(u) for u in users]


@router.patch("/users/{user_id}/role", response_model=UserOut)
def admin_update_user_role(
    user_id: int,
    payload: UpdateUserRoleRequest,
    current_user: User = Depends(admin_dep),
    db: Session = Depends(get_db),
):
    """Update a user's role."""
    user = db.query(User).options(joinedload(User.profile)).filter(User.id == user_id).first()
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")
    user.role = payload.role
    _log_audit(db, current_user.id, "UPDATE_USER_ROLE", "user", user.id, {"role": payload.role})
    db.commit()
    db.refresh(user)
    return UserOut.model_validate(user)


@router.patch("/users/{user_id}/status", response_model=UserOut)
def admin_update_user_status(
    user_id: int,
    payload: UpdateUserStatusRequest,
    current_user: User = Depends(admin_dep),
    db: Session = Depends(get_db),
):
    """Activate or deactivate a user account."""
    user = db.query(User).options(joinedload(User.profile)).filter(User.id == user_id).first()
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")
    if user.id == current_user.id and not payload.is_active:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot deactivate yourself.")
    user.is_active = payload.is_active
    _log_audit(
        db,
        current_user.id,
        "UPDATE_USER_STATUS",
        "user",
        user.id,
        {"is_active": payload.is_active},
    )
    db.commit()
    db.refresh(user)
    return UserOut.model_validate(user)


@router.get("/payments", response_model=List[PaymentOut])
def admin_list_payments(
    current_user: User = Depends(admin_dep),
    db: Session = Depends(get_db),
):
    """Monitor simulated payment transactions."""
    payments = db.query(Payment).order_by(desc(Payment.created_at)).limit(100).all()
    return [PaymentOut.model_validate(p) for p in payments]


@router.get("/audit-logs", response_model=List[AuditLogOut])
def admin_list_audit_logs(
    current_user: User = Depends(admin_dep),
    db: Session = Depends(get_db),
):
    """Retrieve recent platform administrator audit logs."""
    logs = db.query(AuditLog).order_by(desc(AuditLog.created_at)).limit(100).all()
    return [AuditLogOut.model_validate(l) for l in logs]
