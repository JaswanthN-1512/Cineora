"""Phase 12 End-to-End Customer & Manager Acceptance Workflow Test."""

import os
import tempfile

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database.base import Base
from app.database.session import get_db
from app.main import app
from scripts.seed_data import seed_movies, seed_theatres_and_shows, seed_users


@pytest.fixture()
def e2e_client():
    fd, db_path = tempfile.mkstemp(suffix=".db")
    os.close(fd)
    engine = create_engine(f"sqlite:///{db_path}", connect_args={"check_same_thread": False})
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    db = TestingSessionLocal()
    seed_users(db)
    seed_movies(db)
    seed_theatres_and_shows(db)
    db.close()

    def override_get_db():
        s = TestingSessionLocal()
        try:
            yield s
        finally:
            s.close()

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as client:
        yield client

    app.dependency_overrides.clear()
    engine.dispose()
    if os.path.exists(db_path):
        os.remove(db_path)


def test_full_customer_to_manager_e2e_workflow(e2e_client: TestClient):
    # 1. Register & Login
    reg = e2e_client.post(
        "/api/auth/register",
        json={
            "full_name": "E2E Customer",
            "email": "e2e@example.com",
            "password": "E2EPassword123!",
            "preferred_city": "Chennai",
        },
    )
    assert reg.status_code == 201
    token = reg.json()["access_token"]

    # 2. Browse Cities & Movies
    cities = e2e_client.get("/api/cities").json()
    assert any(c["name"] == "Chennai" for c in cities)

    now_showing = e2e_client.get("/api/movies/now-showing").json()
    assert len(now_showing) > 0
    assert now_showing[0]["has_active_shows"] is True

    # 3. Select Showtime in Chennai
    shows = e2e_client.get(f"/api/shows?city=Chennai&movie_id={now_showing[0]['id']}").json()
    assert len(shows) > 0
    show_id = shows[0]["id"]

    # 4. Inspect Seats & SeatVision Geometry
    seats_payload = e2e_client.get(f"/api/shows/{show_id}/seats").json()
    available_seats = [s for s in seats_payload["seats"] if s["status"] == "available"]
    assert len(available_seats) >= 2
    chosen_ids = [available_seats[0]["id"], available_seats[1]["id"]]

    # 5. Hold Seats -> Create Booking -> Simulated Payment -> QR Ticket
    hold = e2e_client.post(
        "/api/seat-holds",
        headers={"Authorization": f"Bearer {token}"},
        json={"show_id": show_id, "seat_ids": chosen_ids},
    )
    assert hold.status_code == 201

    booking = e2e_client.post(
        "/api/bookings",
        headers={"Authorization": f"Bearer {token}"},
        json={"seat_hold_id": hold.json()["id"]},
    )
    assert booking.status_code == 201
    booking_id = booking.json()["id"]

    pay = e2e_client.post(
        "/api/payments/simulate",
        headers={"Authorization": f"Bearer {token}"},
        json={"booking_id": booking_id, "method": "simulated_upi", "outcome": "success"},
    )
    assert pay.status_code == 200
    ticket = pay.json()["ticket"]
    assert ticket["status"] == "valid"

    # 6. Verify QR PNG & My Bookings
    qr_png = e2e_client.get(
        f"/api/tickets/{ticket['id']}/qr", headers={"Authorization": f"Bearer {token}"}
    )
    assert qr_png.status_code == 200
    assert qr_png.headers["content-type"] == "image/png"

    my_bookings = e2e_client.get(
        "/api/bookings/me", headers={"Authorization": f"Bearer {token}"}
    ).json()
    assert len(my_bookings) == 1
    assert my_bookings[0]["status"] == "confirmed"

    # 7. Theatre Manager verifies ticket once & rejects duplicate scan
    mgr_token = e2e_client.post(
        "/api/auth/login",
        json={"email": "manager@cineora.demo", "password": "DemoManager@123"},
    ).json()["access_token"]

    v1 = e2e_client.post(
        "/api/tickets/verify",
        headers={"Authorization": f"Bearer {mgr_token}"},
        json={"code_or_token": ticket["qr_token"]},
    ).json()
    assert v1["valid"] is True

    v2 = e2e_client.post(
        "/api/tickets/verify",
        headers={"Authorization": f"Bearer {mgr_token}"},
        json={"code_or_token": ticket["qr_token"]},
    ).json()
    assert v2["valid"] is False
    assert v2["result"] == "already_used"
