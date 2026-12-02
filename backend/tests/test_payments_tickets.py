"""Phase 9 tests for simulated payment, idempotency, QR generation, and ticket verification."""

import os
import tempfile

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database.base import Base
from app.database.session import get_db
from app.main import app
from app.models.theatre import ScreenSeat, Show, Theatre
from scripts.seed_data import seed_movies, seed_theatres_and_shows, seed_users


@pytest.fixture()
def payment_env():
    fd, db_path = tempfile.mkstemp(suffix=".db")
    os.close(fd)
    engine = create_engine(f"sqlite:///{db_path}", connect_args={"check_same_thread": False})
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    db = TestingSessionLocal()
    seed_users(db)
    seed_movies(db)
    seed_theatres_and_shows(db)

    # Pick a show in Chennai (managed by manager@cineora.demo)
    chennai_theatre = db.query(Theatre).filter(Theatre.name == "Cineora Lumina Multiplex").first()
    show = db.query(Show).filter(Show.theatre_id == chennai_theatre.id).first()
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
        cust_token = client.post(
            "/api/auth/login",
            json={"email": "customer@cineora.demo", "password": "DemoUser@123"},
        ).json()["access_token"]
        other_token = client.post(
            "/api/auth/register",
            json={"full_name": "Other User", "email": "other@example.com", "password": "Password123!"},
        ).json()["access_token"]
        mgr_token = client.post(
            "/api/auth/login",
            json={"email": "manager@cineora.demo", "password": "DemoManager@123"},
        ).json()["access_token"]
        yield client, show_id, seat_id, cust_token, other_token, mgr_token

    app.dependency_overrides.clear()
    engine.dispose()
    if os.path.exists(db_path):
        os.remove(db_path)


def test_payment_failure_retry_idempotency_qr_and_verification(payment_env):
    client, show_id, seat_id, cust_token, other_token, mgr_token = payment_env

    # Hold & create booking
    hold_id = client.post(
        "/api/seat-holds",
        headers={"Authorization": f"Bearer {cust_token}"},
        json={"show_id": show_id, "seat_ids": [seat_id]},
    ).json()["id"]

    booking = client.post(
        "/api/bookings",
        headers={"Authorization": f"Bearer {cust_token}"},
        json={"seat_hold_id": hold_id},
    ).json()
    booking_id = booking["id"]

    # Simulated failure keeps booking awaiting_payment
    fail_res = client.post(
        "/api/payments/simulate",
        headers={"Authorization": f"Bearer {cust_token}"},
        json={"booking_id": booking_id, "method": "simulated_upi", "outcome": "failure"},
    )
    assert fail_res.status_code == 200
    assert fail_res.json()["payment"]["status"] == "failed"
    assert fail_res.json()["booking_status"] == "awaiting_payment"
    assert fail_res.json()["ticket"] is None

    # Retry with simulated success
    ok_res = client.post(
        "/api/payments/simulate",
        headers={"Authorization": f"Bearer {cust_token}"},
        json={
            "booking_id": booking_id,
            "method": "simulated_upi",
            "outcome": "success",
            "idempotency_key": "pay-idem-1",
        },
    )
    assert ok_res.status_code == 200
    ok_data = ok_res.json()
    assert ok_data["payment"]["status"] == "succeeded"
    assert ok_data["booking_status"] == "confirmed"
    ticket = ok_data["ticket"]
    assert ticket is not None

    # Duplicate payment confirmation returns same ticket idempotently
    dup_res = client.post(
        "/api/payments/simulate",
        headers={"Authorization": f"Bearer {cust_token}"},
        json={"booking_id": booking_id, "method": "simulated_upi", "outcome": "success"},
    )
    assert dup_res.status_code == 200
    assert dup_res.json()["ticket"]["id"] == ticket["id"]

    # QR PNG endpoint works for owner, forbidden for other customer
    qr_res = client.get(
        f"/api/tickets/{ticket['id']}/qr",
        headers={"Authorization": f"Bearer {cust_token}"},
    )
    assert qr_res.status_code == 200
    assert qr_res.headers["content-type"] == "image/png"
    assert len(qr_res.content) > 100

    assert (
        client.get(
            f"/api/tickets/{ticket['id']}",
            headers={"Authorization": f"Bearer {other_token}"},
        ).status_code
        == 403
    )

    # Manager verifies ticket -> valid_checked_in; second scan -> already_used
    v1 = client.post(
        "/api/tickets/verify",
        headers={"Authorization": f"Bearer {mgr_token}"},
        json={"code_or_token": ticket["qr_token"]},
    )
    assert v1.status_code == 200
    assert v1.json()["valid"] is True
    assert v1.json()["result"] == "valid_checked_in"

    v2 = client.post(
        "/api/tickets/verify",
        headers={"Authorization": f"Bearer {mgr_token}"},
        json={"code_or_token": ticket["qr_token"]},
    )
    assert v2.status_code == 200
    assert v2.json()["valid"] is False
    assert v2.json()["result"] == "already_used"
