"""Seat Holds and Bookings API routes."""

from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import desc
from sqlalchemy.orm import Session, joinedload

from app.database.session import get_db
from app.models.booking import Booking, SeatHold
from app.models.theatre import Show, Theatre
from app.models.user import User
from app.schemas.booking import (
    BookingOut,
    CreateBookingRequest,
    CreateSeatHoldRequest,
    SeatHoldOut,
)
from app.security.dependencies import get_current_user
from app.services.booking_service import (
    _serialize_hold,
    cancel_booking,
    create_booking_from_hold,
    create_seat_hold,
    expire_stale_holds,
    release_seat_hold,
    serialize_booking,
)

router = APIRouter(tags=["Seat Holds & Bookings"])


@router.post("/seat-holds", response_model=SeatHoldOut, status_code=status.HTTP_201_CREATED)
def hold_seats(
    payload: CreateSeatHoldRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Temporarily lock selected seats for checkout."""
    return create_seat_hold(db, current_user.id, payload.show_id, payload.seat_ids)


@router.get("/seat-holds/{hold_id}", response_model=SeatHoldOut)
def get_seat_hold(
    hold_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Retrieve a seat hold owned by the authenticated user."""
    expire_stale_holds(db)
    db.commit()
    hold = (
        db.query(SeatHold)
        .options(joinedload(SeatHold.seats))
        .filter(SeatHold.id == hold_id)
        .first()
    )
    if hold is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Seat hold not found.")
    if hold.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized.")
    return _serialize_hold(db, hold)


@router.delete("/seat-holds/{hold_id}")
def delete_seat_hold(
    hold_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Release an active seat hold."""
    release_seat_hold(db, hold_id, current_user.id)
    return {"message": "Seat hold released."}


@router.post("/bookings", response_model=BookingOut, status_code=status.HTTP_201_CREATED)
def create_booking(
    payload: CreateBookingRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Create a booking awaiting payment from a valid seat hold."""
    return create_booking_from_hold(
        db, current_user.id, payload.seat_hold_id, payload.idempotency_key
    )


@router.get("/bookings/me", response_model=List[BookingOut])
def list_my_bookings(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List bookings belonging to the authenticated user."""
    bookings = (
        db.query(Booking)
        .options(
            joinedload(Booking.seats),
            joinedload(Booking.show).joinedload(Show.movie),
            joinedload(Booking.show).joinedload(Show.theatre).joinedload(Theatre.city),
            joinedload(Booking.show).joinedload(Show.screen),
        )
        .filter(Booking.user_id == current_user.id)
        .order_by(desc(Booking.created_at))
        .all()
    )
    return [serialize_booking(b, db) for b in bookings]


@router.get("/bookings/{booking_id}", response_model=BookingOut)
def get_booking(
    booking_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Retrieve a single booking owned by the authenticated user."""
    booking = (
        db.query(Booking)
        .options(
            joinedload(Booking.seats),
            joinedload(Booking.show).joinedload(Show.movie),
            joinedload(Booking.show).joinedload(Show.theatre).joinedload(Theatre.city),
            joinedload(Booking.show).joinedload(Show.screen),
        )
        .filter(Booking.id == booking_id)
        .first()
    )
    if booking is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found.")
    if booking.user_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized.")
    return serialize_booking(booking, db)


@router.post("/bookings/{booking_id}/cancel", response_model=BookingOut)
def cancel_my_booking(
    booking_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Cancel an eligible booking and release its seats."""
    return cancel_booking(db, booking_id, current_user.id)
