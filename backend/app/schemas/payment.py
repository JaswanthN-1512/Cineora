"""Pydantic schemas for simulated payments and digital QR tickets."""

from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, Field


class SimulatePaymentRequest(BaseModel):
    booking_id: int
    method: str = Field(default="simulated_upi", pattern="^(simulated_upi|simulated_card|simulated_netbanking)$")
    outcome: str = Field(default="success", pattern="^(success|failure)$")
    idempotency_key: Optional[str] = Field(default=None, max_length=80)


class PaymentOut(BaseModel):
    id: int
    booking_id: int
    user_id: int
    payment_reference: str
    provider: str
    method: str
    amount: float
    currency: str
    status: str
    is_simulated: bool
    failure_reason: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class TicketOut(BaseModel):
    id: int
    ticket_code: str
    booking_id: int
    booking_code: str
    user_id: int
    show_id: int
    movie_title: str
    theatre_name: str
    theatre_area: str
    screen_name: str
    show_start_time: datetime
    timezone: str
    seats: List[str]
    seat_categories: List[str]
    total_amount: float
    qr_token: str
    status: str
    used_at: Optional[datetime] = None
    created_at: datetime


class SimulatePaymentResponse(BaseModel):
    payment: PaymentOut
    booking_status: str
    ticket: Optional[TicketOut] = None


class VerifyTicketRequest(BaseModel):
    code_or_token: str = Field(..., min_length=4, max_length=255)


class VerifyTicketResponse(BaseModel):
    valid: bool
    result: str
    message: str
    ticket: Optional[TicketOut] = None
