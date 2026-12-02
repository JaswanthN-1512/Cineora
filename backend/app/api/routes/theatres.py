"""Cities and Theatres discovery API routes."""

from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import asc
from sqlalchemy.orm import Session, joinedload

from app.database.session import get_db
from app.models.theatre import City, Screen, Show, ShowStatus, Theatre
from app.schemas.theatre import (
    CityOut,
    ScreenSummaryOut,
    ShowOut,
    TheatreDetailOut,
    TheatreOut,
)

router = APIRouter(tags=["Cities & Theatres"])


def serialize_show(show: Show) -> ShowOut:
    """Convert a Show ORM object with eager-loaded relations into ShowOut."""
    prices = {p.category: p.price for p in show.seat_prices}
    return ShowOut(
        id=show.id,
        movie_id=show.movie_id,
        movie_title=show.movie.title if show.movie else "",
        theatre_id=show.theatre_id,
        theatre_name=show.theatre.name if show.theatre else "",
        theatre_area=show.theatre.area if show.theatre else "",
        city_name=show.theatre.city.name if show.theatre and show.theatre.city else "",
        timezone=show.theatre.city.timezone if show.theatre and show.theatre.city else "Asia/Kolkata",
        screen_id=show.screen_id,
        screen_name=show.screen.name if show.screen else "",
        start_time=show.start_time,
        end_time=show.end_time,
        language=show.language,
        format=show.format,
        status=show.status,
        prices=prices,
    )


@router.get("/cities", response_model=List[CityOut])
def list_cities(db: Session = Depends(get_db)):
    """Return active demonstration cities."""
    return (
        db.query(City)
        .filter(City.is_active.is_(True))
        .order_by(asc(City.name))
        .all()
    )


@router.get("/theatres", response_model=List[TheatreOut])
def list_theatres(
    city: Optional[str] = Query(default=None),
    facility: Optional[str] = Query(default=None),
    q: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    """List active theatres filtered by city, facility, or search query."""
    query = (
        db.query(Theatre)
        .options(joinedload(Theatre.city))
        .filter(Theatre.is_active.is_(True))
    )

    if city and city.strip():
        query = query.join(Theatre.city).filter(City.name.ilike(city.strip()))

    if q and q.strip():
        pattern = f"%{q.strip()}%"
        query = query.filter(Theatre.name.ilike(pattern) | Theatre.area.ilike(pattern))

    theatres = query.order_by(asc(Theatre.name)).all()
    now = datetime.now(timezone.utc)

    results: List[TheatreOut] = []
    for t in theatres:
        if facility and facility.strip():
            fac_lower = facility.strip().lower()
            if not any(fac_lower in f.lower() for f in (t.facilities or [])):
                continue
        upcoming_count = (
            db.query(Show)
            .filter(
                Show.theatre_id == t.id,
                Show.status == ShowStatus.SCHEDULED.value,
                Show.start_time >= now,
            )
            .count()
        )
        results.append(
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
                available_shows_count=upcoming_count,
            )
        )
    return results


@router.get("/theatres/{theatre_id}", response_model=TheatreDetailOut)
def get_theatre_details(theatre_id: int, db: Session = Depends(get_db)):
    """Return theatre metadata, active screens, and upcoming scheduled shows."""
    theatre = (
        db.query(Theatre)
        .options(joinedload(Theatre.city), joinedload(Theatre.screens))
        .filter(Theatre.id == theatre_id, Theatre.is_active.is_(True))
        .first()
    )
    if theatre is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Theatre not found.",
        )

    now = datetime.now(timezone.utc)
    shows = (
        db.query(Show)
        .options(
            joinedload(Show.movie),
            joinedload(Show.theatre).joinedload(Theatre.city),
            joinedload(Show.screen),
            joinedload(Show.seat_prices),
        )
        .filter(
            Show.theatre_id == theatre.id,
            Show.status == ShowStatus.SCHEDULED.value,
            Show.start_time >= now,
        )
        .order_by(asc(Show.start_time))
        .all()
    )

    active_screens = [s for s in theatre.screens if s.is_active]
    return TheatreDetailOut(
        id=theatre.id,
        name=theatre.name,
        city_id=theatre.city_id,
        city_name=theatre.city.name if theatre.city else "",
        area=theatre.area,
        address=theatre.address,
        latitude=theatre.latitude,
        longitude=theatre.longitude,
        contact_phone=theatre.contact_phone,
        facilities=theatre.facilities or [],
        is_active=theatre.is_active,
        available_shows_count=len(shows),
        screens=[ScreenSummaryOut.model_validate(s) for s in active_screens],
        shows=[serialize_show(s) for s in shows],
    )


@router.get("/theatres/{theatre_id}/screens", response_model=List[ScreenSummaryOut])
def list_theatre_screens(theatre_id: int, db: Session = Depends(get_db)):
    """List screens configured for a theatre."""
    theatre = db.query(Theatre).filter(Theatre.id == theatre_id).first()
    if theatre is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Theatre not found.")
    screens = (
        db.query(Screen)
        .filter(Screen.theatre_id == theatre_id, Screen.is_active.is_(True))
        .order_by(asc(Screen.name))
        .all()
    )
    return [ScreenSummaryOut.model_validate(s) for s in screens]
