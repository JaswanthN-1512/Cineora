"""Transactional seat-locking, expiration, pricing, and booking engine."""

import uuid
from datetime import datetime, timedelta, timezone
from typing import Dict, List, Tuple

from fastapi import HTTPException, status
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from app.core.config import settings
from app.models.booking import (
    Booking,
    BookingSeat,
    BookingStatus,
    HoldStatus,
    SeatHold,
    SeatHoldSeat,
)
from app.models.payment import Payment, PaymentStatus, Ticket, TicketStatus
from app.models.theatre import ScreenSeat, Show, ShowStatus, Theatre
from app.schemas.booking import (
    BookingOut,
    BookingSeatOut,
    HeldSeatSummary,
    SeatHoldOut,
)


def _ensure_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt


def calculate_totals(subtotal: float) -> Tuple[float, float, float]:
    """Compute backend-authoritative booking fee, tax, and final payable amount."""
    booking_fee = round(subtotal * (settings.BOOKING_FEE_PERCENT / 100.0), 2)
    tax_amount = round((subtotal + booking_fee) * (settings.TAX_PERCENT / 100.0), 2)
    total_amount = round(subtotal + booking_fee + tax_amount, 2)
    return booking_fee, tax_amount, total_amount


def expire_stale_holds(db: Session, show_id: int | None = None) -> None:
    """Mark expired active seat holds as expired and deactivate their seat locks."""
    now = datetime.now(timezone.utc)
    query = db.query(SeatHold).filter(
        SeatHold.status == HoldStatus.ACTIVE.value,
        SeatHold.expires_at <= now,
    )
    if show_id is not None:
        query = query.filter(SeatHold.show_id == show_id)

    stale_holds = query.all()
    if not stale_holds:
        return

    stale_ids = [h.id for h in stale_holds]
    for h in stale_holds:
        h.status = HoldStatus.EXPIRED.value

    db.query(SeatHoldSeat).filter(
        SeatHoldSeat.seat_hold_id.in_(stale_ids),
        SeatHoldSeat.is_active.is_(True),
    ).update({"is_active": False}, synchronize_session=False)
    db.flush()


def _serialize_hold(db: Session, hold: SeatHold) -> SeatHoldOut:
    show = (
        db.query(Show)
        .options(joinedload(Show.seat_prices))
        .filter(Show.id == hold.show_id)
        .first()
    )
    prices: Dict[str, float] = {p.category: p.price for p in show.seat_prices} if show else {}

    seat_ids = [s.screen_seat_id for s in hold.seats]
    screen_seats = (
        db.query(ScreenSeat).filter(ScreenSeat.id.in_(seat_ids)).all() if seat_ids else []
    )
    seat_map = {s.id: s for s in screen_seats}

    summaries: List[HeldSeatSummary] = []
    subtotal = 0.0
    for hs in hold.seats:
        sc = seat_map.get(hs.screen_seat_id)
        if sc:
            price = prices.get(sc.category, 200.0)
            subtotal += price
            summaries.append(
                HeldSeatSummary(
                    screen_seat_id=sc.id,
                    seat_code=sc.seat_code,
                    category=sc.category,
                    price=price,
                )
            )

    subtotal = round(subtotal, 2)
    booking_fee, tax_amount, total_amount = calculate_totals(subtotal)
    return SeatHoldOut(
        id=hold.id,
        show_id=hold.show_id,
        user_id=hold.user_id,
        status=hold.status,
        expires_at=_ensure_utc(hold.expires_at),
        seats=summaries,
        subtotal=subtotal,
        booking_fee=booking_fee,
        tax_amount=tax_amount,
        total_amount=total_amount,
    )


def create_seat_hold(db: Session, user_id: int, show_id: int, seat_ids: List[int]) -> SeatHoldOut:
    """Atomically lock requested seats for a show for a configurable duration."""
    unique_seat_ids = list(dict.fromkeys(seat_ids))
    if not unique_seat_ids:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Select at least one seat.")

    # Acquire SQLite immediate write lock when on SQLite so concurrent holds serialize cleanly
    if db.bind and db.bind.dialect.name == "sqlite":
        db.execute(text("BEGIN IMMEDIATE"))

    try:
        now = datetime.now(timezone.utc)
        show = (
            db.query(Show)
            .options(joinedload(Show.seat_prices))
            .filter(Show.id == show_id)
            .first()
        )
        if show is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Show not found.")
        if show.status != ShowStatus.SCHEDULED.value:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, detail="Show is not open for booking."
            )
        if _ensure_utc(show.start_time) <= now:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot hold seats for a show that has already started.",
            )

        expire_stale_holds(db, show_id=show_id)

        screen_seats = (
            db.query(ScreenSeat)
            .filter(
                ScreenSeat.screen_id == show.screen_id,
                ScreenSeat.id.in_(unique_seat_ids),
            )
            .all()
        )
        if len(screen_seats) != len(unique_seat_ids):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="One or more selected seats do not belong to this show's screen.",
            )

        if any(s.is_blocked for s in screen_seats):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="One or more selected seats are blocked.",
            )

        # Check active bookings
        booked_conflict = (
            db.query(BookingSeat)
            .filter(
                BookingSeat.show_id == show_id,
                BookingSeat.screen_seat_id.in_(unique_seat_ids),
                BookingSeat.is_active.is_(True),
            )
            .first()
        )
        if booked_conflict is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Seat {booked_conflict.seat_code} is already booked.",
            )

        # Check active holds
        hold_conflict = (
            db.query(SeatHoldSeat)
            .filter(
                SeatHoldSeat.show_id == show_id,
                SeatHoldSeat.screen_seat_id.in_(unique_seat_ids),
                SeatHoldSeat.is_active.is_(True),
            )
            .first()
        )
        if hold_conflict is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="One or more selected seats are temporarily held by another user.",
            )

        expires_at = now + timedelta(seconds=settings.SEAT_HOLD_DURATION_SECONDS)
        hold = SeatHold(
            show_id=show_id,
            user_id=user_id,
            status=HoldStatus.ACTIVE.value,
            expires_at=expires_at,
        )
        db.add(hold)
        db.flush()

        for sid in unique_seat_ids:
            db.add(
                SeatHoldSeat(
                    seat_hold_id=hold.id,
                    show_id=show_id,
                    screen_seat_id=sid,
                    is_active=True,
                )
            )

        db.commit()
        db.refresh(hold)
        return _serialize_hold(db, hold)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="One or more selected seats were just reserved by another user.",
        )
    except HTTPException:
        db.rollback()
        raise


def release_seat_hold(db: Session, hold_id: int, user_id: int) -> None:
    """Release an active seat hold owned by the user."""
    hold = db.query(SeatHold).filter(SeatHold.id == hold_id).first()
    if hold is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Seat hold not found.")
    if hold.user_id != user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized.")
    if hold.status == HoldStatus.ACTIVE.value:
        hold.status = HoldStatus.RELEASED.value
        db.query(SeatHoldSeat).filter(
            SeatHoldSeat.seat_hold_id == hold.id,
            SeatHoldSeat.is_active.is_(True),
        ).update({"is_active": False}, synchronize_session=False)
        db.commit()


def serialize_booking(booking: Booking, db: Session | None = None) -> BookingOut:
    """Convert Booking ORM object with eager-loaded show & seats into BookingOut."""
    show = booking.show
    ticket_id = None
    ticket_code = None
    payment_status = None
    if db is not None:
        ticket = db.query(Ticket).filter(Ticket.booking_id == booking.id).first()
        if ticket:
            ticket_id = ticket.id
            ticket_code = ticket.ticket_code
        payment = (
            db.query(Payment)
            .filter(Payment.booking_id == booking.id)
            .order_by(Payment.id.desc())
            .first()
        )
        if payment:
            payment_status = payment.status

    return BookingOut(
        id=booking.id,
        booking_code=booking.booking_code,
        user_id=booking.user_id,
        show_id=booking.show_id,
        movie_title=show.movie.title if show and show.movie else "",
        theatre_name=show.theatre.name if show and show.theatre else "",
        screen_name=show.screen.name if show and show.screen else "",
        show_start_time=_ensure_utc(show.start_time) if show else booking.created_at,
        timezone=show.theatre.city.timezone if show and show.theatre and show.theatre.city else "Asia/Kolkata",
        status=booking.status,
        subtotal=booking.subtotal,
        booking_fee=booking.booking_fee,
        tax_amount=booking.tax_amount,
        total_amount=booking.total_amount,
        seats=[BookingSeatOut.model_validate(s) for s in booking.seats],
        ticket_id=ticket_id,
        ticket_code=ticket_code,
        payment_status=payment_status,
        created_at=_ensure_utc(booking.created_at),
        cancelled_at=_ensure_utc(booking.cancelled_at) if booking.cancelled_at else None,
    )


def create_booking_from_hold(
    db: Session, user_id: int, seat_hold_id: int, idempotency_key: str | None = None
) -> BookingOut:
    """Convert an active seat hold into a booking awaiting payment."""
    if idempotency_key:
        existing_idem = (
            db.query(Booking)
            .options(
                joinedload(Booking.seats),
                joinedload(Booking.show).joinedload(Show.movie),
                joinedload(Booking.show).joinedload(Show.theatre).joinedload(Theatre.city),
                joinedload(Booking.show).joinedload(Show.screen),
            )
            .filter(Booking.idempotency_key == idempotency_key, Booking.user_id == user_id)
            .first()
        )
        if existing_idem:
            return serialize_booking(existing_idem)

    if db.bind and db.bind.dialect.name == "sqlite":
        db.execute(text("BEGIN IMMEDIATE"))

    try:
        now = datetime.now(timezone.utc)
        hold = (
            db.query(SeatHold)
            .options(joinedload(SeatHold.seats))
            .filter(SeatHold.id == seat_hold_id)
            .first()
        )
        if hold is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Seat hold not found.")
        if hold.user_id != user_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You cannot book seats held by another user.",
            )

        # Idempotent return if this hold was already converted to a booking by this user
        if hold.status == HoldStatus.CONVERTED.value:
            existing = (
                db.query(Booking)
                .options(
                    joinedload(Booking.seats),
                    joinedload(Booking.show).joinedload(Show.movie),
                    joinedload(Booking.show).joinedload(Show.theatre).joinedload(Theatre.city),
                    joinedload(Booking.show).joinedload(Show.screen),
                )
                .filter(Booking.seat_hold_id == hold.id)
                .first()
            )
            if existing:
                db.rollback()
                return serialize_booking(existing)

        if hold.status != HoldStatus.ACTIVE.value:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Seat hold is no longer active (status: {hold.status}).",
            )

        if _ensure_utc(hold.expires_at) <= now:
            hold.status = HoldStatus.EXPIRED.value
            db.query(SeatHoldSeat).filter(
                SeatHoldSeat.seat_hold_id == hold.id,
                SeatHoldSeat.is_active.is_(True),
            ).update({"is_active": False}, synchronize_session=False)
            db.commit()
            raise HTTPException(
                status_code=status.HTTP_410_GONE,
                detail="Your seat hold has expired. Please select seats again.",
            )

        show = (
            db.query(Show)
            .options(joinedload(Show.seat_prices))
            .filter(Show.id == hold.show_id)
            .first()
        )
        if show is None or show.status != ShowStatus.SCHEDULED.value or _ensure_utc(show.start_time) <= now:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Show is no longer available for booking.",
            )

        prices = {p.category: p.price for p in show.seat_prices}
        held_seat_ids = [hs.screen_seat_id for hs in hold.seats]
        screen_seats = db.query(ScreenSeat).filter(ScreenSeat.id.in_(held_seat_ids)).all()

        subtotal = 0.0
        booking_seats: List[BookingSeat] = []
        for sc in screen_seats:
            price = prices.get(sc.category, 200.0)
            subtotal += price
            booking_seats.append(
                BookingSeat(
                    show_id=show.id,
                    screen_seat_id=sc.id,
                    seat_code=sc.seat_code,
                    category=sc.category,
                    price=price,
                    is_active=True,
                )
            )

        subtotal = round(subtotal, 2)
        booking_fee, tax_amount, total_amount = calculate_totals(subtotal)
        booking_code = f"CIN-{uuid.uuid4().hex[:8].upper()}"

        booking = Booking(
            booking_code=booking_code,
            user_id=user_id,
            show_id=show.id,
            seat_hold_id=hold.id,
            status=BookingStatus.AWAITING_PAYMENT.value,
            subtotal=subtotal,
            booking_fee=booking_fee,
            tax_amount=tax_amount,
            total_amount=total_amount,
            idempotency_key=idempotency_key,
        )
        booking.seats = booking_seats
        db.add(booking)

        # Convert hold and release hold locks in favor of BookingSeat locks
        hold.status = HoldStatus.CONVERTED.value
        db.query(SeatHoldSeat).filter(
            SeatHoldSeat.seat_hold_id == hold.id,
            SeatHoldSeat.is_active.is_(True),
        ).update({"is_active": False}, synchronize_session=False)

        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="One or more seats have already been booked.",
        )
    except HTTPException:
        db.rollback()
        raise

    created = (
        db.query(Booking)
        .options(
            joinedload(Booking.seats),
            joinedload(Booking.show).joinedload(Show.movie),
            joinedload(Booking.show).joinedload(Show.theatre).joinedload(Theatre.city),
            joinedload(Booking.show).joinedload(Show.screen),
        )
        .filter(Booking.id == booking.id)
        .first()
    )
    return serialize_booking(created)


def cancel_booking(db: Session, booking_id: int, user_id: int) -> BookingOut:
    """Cancel an eligible booking and release its seats atomically."""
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
    if booking.user_id != user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized.")
    if booking.status in (BookingStatus.CANCELLED.value, BookingStatus.EXPIRED.value, BookingStatus.REFUNDED.value):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Booking cannot be cancelled from status '{booking.status}'.",
        )
    if booking.show and _ensure_utc(booking.show.start_time) <= datetime.now(timezone.utc):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot cancel a booking after the show has started.",
        )

    booking.status = BookingStatus.CANCELLED.value
    booking.cancelled_at = datetime.now(timezone.utc)
    db.query(BookingSeat).filter(
        BookingSeat.booking_id == booking.id,
        BookingSeat.is_active.is_(True),
    ).update({"is_active": False}, synchronize_session=False)

    db.query(Ticket).filter(Ticket.booking_id == booking.id).update(
        {"status": TicketStatus.CANCELLED.value}, synchronize_session=False
    )
    db.query(Payment).filter(
        Payment.booking_id == booking.id,
        Payment.status == PaymentStatus.SUCCEEDED.value,
    ).update({"status": PaymentStatus.REFUNDED.value}, synchronize_session=False)

    db.commit()
    db.refresh(booking)
    return serialize_booking(booking, db)
