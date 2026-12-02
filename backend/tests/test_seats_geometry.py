"""Phase 6 tests for show seat availability and SeatVision screen geometry APIs."""

import os
import tempfile

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database.base import Base
from app.database.session import get_db
from app.main import app
from app.models.theatre import Show
from scripts.seed_data import seed_movies, seed_theatres_and_shows, seed_users


@pytest.fixture()
def seats_client():
    fd, db_path = tempfile.mkstemp(suffix=".db")
    os.close(fd)
    engine = create_engine(f"sqlite:///{db_path}", connect_args={"check_same_thread": False})
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    db = TestingSessionLocal()
    seed_users(db)
    seed_movies(db)
    seed_theatres_and_shows(db)
    first_show = db.query(Show).first()
    show_id = first_show.id
    screen_id = first_show.screen_id
    db.close()

    def override_get_db():
        s = TestingSessionLocal()
        try:
            yield s
        finally:
            s.close()

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as client:
        yield client, show_id, screen_id

    app.dependency_overrides.clear()
    engine.dispose()
    if os.path.exists(db_path):
        os.remove(db_path)


def test_show_seats_and_screen_geometry(seats_client):
    client, show_id, screen_id = seats_client

    res = client.get(f"/api/shows/{show_id}/seats")
    assert res.status_code == 200
    data = res.json()
    assert data["show"]["id"] == show_id
    assert data["geometry"]["screen_id"] == screen_id
    assert len(data["seats"]) > 0
    first_seat = data["seats"][0]
    assert "pos_x" in first_seat and "pos_y" in first_seat and "pos_z" in first_seat
    assert first_seat["price"] > 0

    geo_res = client.get(f"/api/screens/{screen_id}/geometry")
    assert geo_res.status_code == 200
    assert geo_res.json()["screen_width"] > 0

    pos_res = client.get(f"/api/screens/{screen_id}/seat-positions")
    assert pos_res.status_code == 200
    assert len(pos_res.json()) == len(data["seats"])
