"""Phase 10 tests for Theatre Manager dashboard APIs, ownership, scheduling, and layout guards."""

import os
import tempfile
from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database.base import Base
from app.database.session import get_db
from app.main import app
from app.models.movie import Movie
from app.models.theatre import ScreenSeat, Show, Theatre
from scripts.seed_data import seed_movies, seed_theatres_and_shows, seed_users


@pytest.fixture()
def manager_env():
    fd, db_path = tempfile.mkstemp(suffix=".db")
    os.close(fd)
    engine = create_engine(f"sqlite:///{db_path}", connect_args={"check_same_thread": False})
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    db = TestingSessionLocal()
    seed_users(db)
    seed_movies(db)
    seed_theatres_and_shows(db)

    chennai_theatre = db.query(Theatre).filter(Theatre.name == "Cineora Lumina Multiplex").first()
    blr_theatre = db.query(Theatre).filter(Theatre.name == "Cineora Horizon Screens").first()
    movie = db.query(Movie).first()
    show = db.query(Show).filter(Show.theatre_id == chennai_theatre.id).first()
    seat = db.query(ScreenSeat).filter(ScreenSeat.screen_id == show.screen_id).first()
    ids = (chennai_theatre.id, blr_theatre.id, movie.id, show.id, show.screen_id, seat.id)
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
        mgr_token = client.post(
            "/api/auth/login",
            json={"email": "manager@cineora.demo", "password": "DemoManager@123"},
        ).json()["access_token"]
        yield client, ids, cust_token, mgr_token

    app.dependency_overrides.clear()
    engine.dispose()
    if os.path.exists(db_path):
        os.remove(db_path)


def test_manager_ownership_screen_creation_and_layout_guard(manager_env):
    client, (chennai_id, blr_id, movie_id, show_id, booked_screen_id, seat_id), cust_token, mgr_token = manager_env

    # Customer cannot access manager endpoints
    assert (
        client.get("/api/manager/theatres", headers={"Authorization": f"Bearer {cust_token}"}).status_code
        == 403
    )

    # Manager sees only assigned Chennai theatres (2 theatres)
    assigned_res = client.get(
        "/api/manager/theatres", headers={"Authorization": f"Bearer {mgr_token}"}
    )
    assert assigned_res.status_code == 200
    assert len(assigned_res.json()) == 2

    # Manager cannot access unassigned Bengaluru theatre
    assert (
        client.get(
            f"/api/manager/theatres/{blr_id}/analytics",
            headers={"Authorization": f"Bearer {mgr_token}"},
        ).status_code
        == 403
    )

    # Manager creates a new screen in Chennai theatre
    new_screen_res = client.post(
        f"/api/manager/theatres/{chennai_id}/screens",
        headers={"Authorization": f"Bearer {mgr_token}"},
        json={"name": "Screen 3 - IMAX Demo", "row_count": 6, "seats_per_row": 8},
    )
    assert new_screen_res.status_code == 201
    new_screen_id = new_screen_res.json()["id"]
    assert new_screen_res.json()["seating_capacity"] == 48

    # Manager schedules a showtime on the new screen
    start_dt = (datetime.now(timezone.utc) + timedelta(days=3)).replace(hour=15, minute=0, second=0, microsecond=0)
    show_res = client.post(
        "/api/manager/shows",
        headers={"Authorization": f"Bearer {mgr_token}"},
        json={
            "movie_id": movie_id,
            "theatre_id": chennai_id,
            "screen_id": new_screen_id,
            "start_time": start_dt.isoformat(),
            "language": "English",
            "format": "3D",
        },
    )
    assert show_res.status_code == 201

    # Overlapping show on same screen fails with 409
    overlap_res = client.post(
        "/api/manager/shows",
        headers={"Authorization": f"Bearer {mgr_token}"},
        json={
            "movie_id": movie_id,
            "theatre_id": chennai_id,
            "screen_id": new_screen_id,
            "start_time": (start_dt + timedelta(minutes=30)).isoformat(),
            "language": "English",
            "format": "3D",
        },
    )
    assert overlap_res.status_code == 409

    # Create a booking on booked_screen_id -> layout modification must be blocked (409)
    hold_id = client.post(
        "/api/seat-holds",
        headers={"Authorization": f"Bearer {cust_token}"},
        json={"show_id": show_id, "seat_ids": [seat_id]},
    ).json()["id"]
    client.post(
        "/api/bookings",
        headers={"Authorization": f"Bearer {cust_token}"},
        json={"seat_hold_id": hold_id},
    )

    layout_res = client.put(
        f"/api/manager/screens/{booked_screen_id}/layout",
        headers={"Authorization": f"Bearer {mgr_token}"},
        json={"row_count": 5, "seats_per_row": 8},
    )
    assert layout_res.status_code == 409
