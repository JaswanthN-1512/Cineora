"""Pydantic schemas for seat holds and bookings."""

from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, Field


class CreateSeatHoldRequest(BaseModel):
    show_id: int
    seat_ids: List[int] = Field(..., min_length=1, max_length=8)


class HeldSeatSummary(BaseModel):
    screen_seat_id: int
    seat_code: str
    category: str
    price: float


class SeatHoldOut(BaseModel):
    id: int
    show_id: int
    user_id: int
    status: str
    expires_at: datetime
    seats: List[HeldSeatSummary]
    subtotal: float
    booking_fee: float
    tax_amount: float
    total_amount: float


class CreateBookingRequest(BaseModel):
    seat_hold_id: int
    idempotency_key: Optional[str] = Field(default=None, max_length=80)


class BookingSeatOut(BaseModel):
    screen_seat_id: int
    seat_code: str
    category: str
    price: float

    model_config = {"from_attributes": True}


class BookingOut(BaseModel):
    id: int
    booking_code: str
    user_id: int
    show_id: int
    movie_title: str
    theatre_name: str
    screen_name: str
    show_start_time: datetime
    timezone: str
    status: str
    subtotal: float
    booking_fee: float
    tax_amount: float
    total_amount: float
    seats: List[BookingSeatOut]
    ticket_id: Optional[int] = None
    ticket_code: Optional[str] = None
    payment_status: Optional[str] = None
    created_at: datetime
    cancelled_at: Optional[datetime] = None
