"""Simulated payment API routes."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.payment import Payment
from app.models.user import User
from app.schemas.payment import (
    PaymentOut,
    SimulatePaymentRequest,
    SimulatePaymentResponse,
)
from app.security.dependencies import get_current_user
from app.services.payment_service import process_simulated_payment

router = APIRouter(prefix="/payments", tags=["Payments"])


@router.post("/simulate", response_model=SimulatePaymentResponse)
def simulate_payment(
    payload: SimulatePaymentRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Simulate payment processing and confirm booking + generate ticket on success."""
    return process_simulated_payment(
        db=db,
        user_id=current_user.id,
        booking_id=payload.booking_id,
        method=payload.method,
        outcome=payload.outcome,
        idempotency_key=payload.idempotency_key,
    )


@router.get("/{payment_id}", response_model=PaymentOut)
def get_payment(
    payment_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Retrieve payment status for a payment owned by the authenticated user."""
    payment = db.query(Payment).filter(Payment.id == payment_id).first()
    if payment is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Payment not found.")
    if payment.user_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized.")
    return PaymentOut.model_validate(payment)
