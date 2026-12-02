# Seat Locking & Booking Reliability

## Concurrency Guarantees
- **Partial Unique Indexes**:
  - `ix_uq_active_hold_seat` on `seat_hold_seats(show_id, screen_seat_id) WHERE is_active = 1`
  - `ix_uq_active_booking_seat` on `booking_seats(show_id, screen_seat_id) WHERE is_active = 1`
- **Transaction Serialization**: `create_seat_hold` and `create_booking_from_hold` issue `BEGIN IMMEDIATE` in SQLite so simultaneous requests serialize cleanly and only one succeeds (`201 Created`) while competing requests receive `409 Conflict`.
- **Expiration & Idempotency**: Expired holds are automatically deactivated on read/write, and duplicate booking/payment submissions with the same `idempotency_key` or `seat_hold_id` return the existing record without creating duplicate tickets.
