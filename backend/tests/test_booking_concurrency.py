"""Phase 8 tests for seat holds, concurrency protection, expiration, and booking lifecycle."""

import os
import tempfile
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database.base import Base
from app.database.session import get_db
from app.main import app
from app.models.booking import SeatHold
from app.models.theatre import ScreenSeat, Show
from scripts.seed_data import seed_movies, seed_theatres_and_shows, seed_users


@pytest.fixture()
def booking_env():
    fd, db_path = tempfile.mkstemp(suffix=".db")
    os.close(fd)
    engine = create_engine(
        f"sqlite:///{db_path}",
        connect_args={"check_same_thread": False, "timeout": 30},
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    db = TestingSessionLocal()
    seed_users(db)
    seed_movies(db)
    seed_theatres_and_shows(db)
    show = db.query(Show).first()
    seat = db.query(ScreenSeat).filter(ScreenSeat.screen_id == show.screen_id).first()
    show_id, seat_id = show.id, seat.id
    db.close()

    def override_get_db():
        s = TestingSessionLocal()
        try:
            yield s
        finally:
            s.close()

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as client:
        u1 = client.post(
            "/api/auth/register",
            json={"full_name": "User One", "email": "u1@example.com", "password": "Password123!"},
        ).json()["access_token"]
        u2 = client.post(
            "/api/auth/register",
            json={"full_name": "User Two", "email": "u2@example.com", "password": "Password123!"},
        ).json()["access_token"]
        yield client, TestingSessionLocal, show_id, seat_id, u1, u2

    app.dependency_overrides.clear()
    engine.dispose()
    if os.path.exists(db_path):
        os.remove(db_path)


def test_simultaneous_seat_hold_only_one_succeeds(booking_env):
    client, _, show_id, seat_id, u1, u2 = booking_env

    def attempt_hold(token: str):
        return client.post(
            "/api/seat-holds",
            headers={"Authorization": f"Bearer {token}"},
            json={"show_id": show_id, "seat_ids": [seat_id]},
        )

    with ThreadPoolExecutor(max_workers=2) as pool:
        f1 = pool.submit(attempt_hold, u1)
        f2 = pool.submit(attempt_hold, u2)
        r1, r2 = f1.result(), f2.result()

    statuses = sorted([r1.status_code, r2.status_code])
    assert statuses == [201, 409]


def test_hold_expiration_booking_ownership_and_cancellation(booking_env):
    client, SessionLocal, show_id, seat_id, u1, u2 = booking_env

    # User 1 holds seat
    hold_res = client.post(
        "/api/seat-holds",
        headers={"Authorization": f"Bearer {u1}"},
        json={"show_id": show_id, "seat_ids": [seat_id]},
    )
    assert hold_res.status_code == 201
    hold_id = hold_res.json()["id"]

    # Force expiration in DB
    db = SessionLocal()
    hold_row = db.query(SeatHold).filter(SeatHold.id == hold_id).first()
    hold_row.expires_at = datetime.now(timezone.utc) - timedelta(seconds=10)
    db.commit()
    db.close()

    # Converting expired hold fails with 410 Gone
    exp_book = client.post(
        "/api/bookings",
        headers={"Authorization": f"Bearer {u1}"},
        json={"seat_hold_id": hold_id},
    )
    assert exp_book.status_code == 410

    # User 2 can now hold and book the released seat
    hold_res2 = client.post(
        "/api/seat-holds",
        headers={"Authorization": f"Bearer {u2}"},
        json={"show_id": show_id, "seat_ids": [seat_id]},
    )
    assert hold_res2.status_code == 201
    hold_id2 = hold_res2.json()["id"]

    book_res = client.post(
        "/api/bookings",
        headers={"Authorization": f"Bearer {u2}"},
        json={"seat_hold_id": hold_id2, "idempotency_key": "idem-key-1"},
    )
    assert book_res.status_code == 201
    booking = book_res.json()
    assert booking["status"] == "awaiting_payment"
    assert booking["total_amount"] > booking["subtotal"]

    # Idempotent retry returns same booking
    retry_res = client.post(
        "/api/bookings",
        headers={"Authorization": f"Bearer {u2}"},
        json={"seat_hold_id": hold_id2, "idempotency_key": "idem-key-1"},
    )
    assert retry_res.status_code == 201
    assert retry_res.json()["id"] == booking["id"]

    # User 1 cannot view or cancel User 2's booking
    assert (
        client.get(
            f"/api/bookings/{booking['id']}", headers={"Authorization": f"Bearer {u1}"}
        ).status_code
        == 403
    )
    assert (
        client.post(
            f"/api/bookings/{booking['id']}/cancel", headers={"Authorization": f"Bearer {u1}"}
        ).status_code
        == 403
    )

    # User 2 cancels booking -> seat becomes available again
    cancel_res = client.post(
        f"/api/bookings/{booking['id']}/cancel", headers={"Authorization": f"Bearer {u2}"}
    )
    assert cancel_res.status_code == 200
    assert cancel_res.json()["status"] == "cancelled"

    seats_res = client.get(f"/api/shows/{show_id}/seats").json()["seats"]
    target_seat = next(s for s in seats_res if s["id"] == seat_id)
    assert target_seat["status"] == "available"
