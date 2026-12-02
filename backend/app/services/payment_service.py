"""Simulated payment adapter, idempotent booking confirmation, QR generation, and ticket verification."""

import hashlib
import hmac
import io
import uuid
from datetime import datetime, timezone
from typing import Optional

import qrcode
from fastapi import HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.core.config import settings
from app.models.booking import Booking, BookingStatus
from app.models.payment import Payment, PaymentStatus, Ticket, TicketStatus, TicketVerificationLog
from app.models.theatre import Show, Theatre, TheatreManager
from app.models.user import User, UserRole
from app.schemas.payment import (
    PaymentOut,
    SimulatePaymentResponse,
    TicketOut,
    VerifyTicketResponse,
)


def _generate_opaque_qr_token(ticket_code: str, booking_id: int, show_id: int) -> str:
    """Create an opaque HMAC-SHA256 signed verification token without exposing user PII."""
    nonce = uuid.uuid4().hex[:12]
    payload = f"{ticket_code}:{booking_id}:{show_id}:{nonce}"
    sig = hmac.new(
        settings.SECRET_KEY.encode("utf-8"),
        payload.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()[:24]
    return f"CN-{ticket_code}-{sig}"


def serialize_ticket(db: Session, ticket: Ticket) -> TicketOut:
    booking = (
        db.query(Booking)
        .options(
            joinedload(Booking.seats),
            joinedload(Booking.show).joinedload(Show.movie),
            joinedload(Booking.show).joinedload(Show.theatre).joinedload(Theatre.city),
            joinedload(Booking.show).joinedload(Show.screen),
        )
        .filter(Booking.id == ticket.booking_id)
        .first()
    )
    show = booking.show if booking else None
    return TicketOut(
        id=ticket.id,
        ticket_code=ticket.ticket_code,
        booking_id=ticket.booking_id,
        booking_code=booking.booking_code if booking else "",
        user_id=ticket.user_id,
        show_id=ticket.show_id,
        movie_title=show.movie.title if show and show.movie else "",
        theatre_name=show.theatre.name if show and show.theatre else "",
        theatre_area=show.theatre.area if show and show.theatre else "",
        screen_name=show.screen.name if show and show.screen else "",
        show_start_time=show.start_time if show else ticket.created_at,
        timezone=show.theatre.city.timezone if show and show.theatre and show.theatre.city else "Asia/Kolkata",
        seats=[s.seat_code for s in booking.seats] if booking else [],
        seat_categories=sorted({s.category for s in booking.seats}) if booking else [],
        total_amount=booking.total_amount if booking else 0.0,
        qr_token=ticket.qr_token,
        status=ticket.status,
        used_at=ticket.used_at,
        created_at=ticket.created_at,
    )


def process_simulated_payment(
    db: Session,
    user_id: int,
    booking_id: int,
    method: str,
    outcome: str,
    idempotency_key: Optional[str] = None,
) -> SimulatePaymentResponse:
    """Process a simulated payment and idempotently confirm the booking + generate QR ticket."""
    if idempotency_key:
        existing_pay = (
            db.query(Payment)
            .filter(Payment.idempotency_key == idempotency_key, Payment.user_id == user_id)
            .first()
        )
        if existing_pay:
            booking = db.query(Booking).filter(Booking.id == existing_pay.booking_id).first()
            ticket = db.query(Ticket).filter(Ticket.booking_id == existing_pay.booking_id).first()
            return SimulatePaymentResponse(
                payment=PaymentOut.model_validate(existing_pay),
                booking_status=booking.status if booking else BookingStatus.CONFIRMED.value,
                ticket=serialize_ticket(db, ticket) if ticket else None,
            )

    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if booking is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found.")
    if booking.user_id != user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized.")

    # Idempotent return if booking is already confirmed
    if booking.status == BookingStatus.CONFIRMED.value:
        existing_success = (
            db.query(Payment)
            .filter(Payment.booking_id == booking.id, Payment.status == PaymentStatus.SUCCEEDED.value)
            .first()
        )
        existing_ticket = db.query(Ticket).filter(Ticket.booking_id == booking.id).first()
        if existing_success and existing_ticket:
            return SimulatePaymentResponse(
                payment=PaymentOut.model_validate(existing_success),
                booking_status=booking.status,
                ticket=serialize_ticket(db, existing_ticket),
            )

    if booking.status != BookingStatus.AWAITING_PAYMENT.value:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Booking cannot be paid from status '{booking.status}'.",
        )

    payment_ref = f"PAY-SIM-{uuid.uuid4().hex[:10].upper()}"

    if outcome == "failure":
        payment = Payment(
            booking_id=booking.id,
            user_id=user_id,
            payment_reference=payment_ref,
            provider="simulated_gateway",
            method=method,
            amount=booking.total_amount,
            currency="INR",
            status=PaymentStatus.FAILED.value,
            is_simulated=True,
            idempotency_key=idempotency_key,
            failure_reason="Simulated payment declined for testing.",
        )
        db.add(payment)
        db.commit()
        db.refresh(payment)
        return SimulatePaymentResponse(
            payment=PaymentOut.model_validate(payment),
            booking_status=booking.status,
            ticket=None,
        )

    # Simulated success
    payment = Payment(
        booking_id=booking.id,
        user_id=user_id,
        payment_reference=payment_ref,
        provider="simulated_gateway",
        method=method,
        amount=booking.total_amount,
        currency="INR",
        status=PaymentStatus.SUCCEEDED.value,
        is_simulated=True,
        idempotency_key=idempotency_key,
    )
    db.add(payment)
    booking.status = BookingStatus.CONFIRMED.value

    ticket = db.query(Ticket).filter(Ticket.booking_id == booking.id).first()
    if ticket is None:
        ticket_code = f"TKT-{uuid.uuid4().hex[:8].upper()}"
        ticket = Ticket(
            ticket_code=ticket_code,
            booking_id=booking.id,
            user_id=user_id,
            show_id=booking.show_id,
            qr_token=_generate_opaque_qr_token(ticket_code, booking.id, booking.show_id),
            status=TicketStatus.VALID.value,
        )
        db.add(ticket)

    db.commit()
    db.refresh(payment)
    db.refresh(ticket)
    return SimulatePaymentResponse(
        payment=PaymentOut.model_validate(payment),
        booking_status=booking.status,
        ticket=serialize_ticket(db, ticket),
    )


def generate_qr_png_bytes(qr_token: str) -> bytes:
    """Render an opaque QR verification token into a PNG image."""
    qr = qrcode.QRCode(
        version=None,
        error_correction=qrcode.constants.ERROR_CORRECT_M,
        box_size=8,
        border=2,
    )
    qr.add_data(qr_token)
    qr.make(fit=True)
    img = qr.make_image(fill_color="#0B0D17", back_color="#FFFFFF")
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def verify_and_checkin_ticket(
    db: Session, code_or_token: str, verifier: User
) -> VerifyTicketResponse:
    """Validate a ticket code/QR token, enforce manager theatre scope, and prevent duplicate entry."""
    token_clean = code_or_token.strip()
    ticket = (
        db.query(Ticket)
        .filter((Ticket.qr_token == token_clean) | (Ticket.ticket_code == token_clean))
        .first()
    )

    if ticket is None:
        db.add(
            TicketVerificationLog(
                ticket_id=None,
                ticket_code=token_clean[:32],
                verified_by_user_id=verifier.id,
                result="invalid_token",
                notes="No matching ticket found.",
            )
        )
        db.commit()
        return VerifyTicketResponse(
            valid=False,
            result="invalid_token",
            message="Invalid ticket code or QR token.",
            ticket=None,
        )

    show = db.query(Show).filter(Show.id == ticket.show_id).first()
    if verifier.role == UserRole.THEATRE_MANAGER.value and show:
        assigned = (
            db.query(TheatreManager)
            .filter(
                TheatreManager.theatre_id == show.theatre_id,
                TheatreManager.user_id == verifier.id,
            )
            .first()
        )
        if assigned is None:
            db.add(
                TicketVerificationLog(
                    ticket_id=ticket.id,
                    ticket_code=ticket.ticket_code,
                    verified_by_user_id=verifier.id,
                    result="wrong_theatre",
                    notes="Manager not assigned to this theatre.",
                )
            )
            db.commit()
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You are not assigned to manage this theatre.",
            )

    ticket_out = serialize_ticket(db, ticket)

    if ticket.status == TicketStatus.CANCELLED.value:
        db.add(
            TicketVerificationLog(
                ticket_id=ticket.id,
                ticket_code=ticket.ticket_code,
                verified_by_user_id=verifier.id,
                result="cancelled",
                notes="Ticket was cancelled.",
            )
        )
        db.commit()
        return VerifyTicketResponse(
            valid=False,
            result="cancelled",
            message="This ticket has been cancelled and cannot be admitted.",
            ticket=ticket_out,
        )

    if ticket.status == TicketStatus.USED.value:
        db.add(
            TicketVerificationLog(
                ticket_id=ticket.id,
                ticket_code=ticket.ticket_code,
                verified_by_user_id=verifier.id,
                result="already_used",
                notes="Duplicate entry attempt.",
            )
        )
        db.commit()
        return VerifyTicketResponse(
            valid=False,
            result="already_used",
            message=f"Ticket {ticket.ticket_code} has already been used.",
            ticket=ticket_out,
        )

    ticket.status = TicketStatus.USED.value
    ticket.used_at = datetime.now(timezone.utc)
    ticket.verified_by_user_id = verifier.id
    db.add(
        TicketVerificationLog(
            ticket_id=ticket.id,
            ticket_code=ticket.ticket_code,
            verified_by_user_id=verifier.id,
            result="valid_checked_in",
            notes="Ticket verified and marked as used.",
        )
    )
    db.commit()
    db.refresh(ticket)
    return VerifyTicketResponse(
        valid=True,
        result="valid_checked_in",
        message=f"Ticket {ticket.ticket_code} verified. Guest admitted.",
        ticket=serialize_ticket(db, ticket),
    )
