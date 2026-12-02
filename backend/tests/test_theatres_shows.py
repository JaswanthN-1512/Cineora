"""Phase 5 tests for Cities, Theatres, Screens, Shows, and overlap validation."""

import os
import tempfile
from datetime import datetime, timedelta, timezone

import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database.base import Base
from app.database.session import get_db
from app.main import app
from app.models.theatre import Screen, Show
from app.services.show_service import validate_no_overlapping_show
from scripts.seed_data import seed_movies, seed_theatres_and_shows, seed_users


@pytest.fixture()
def theatre_db_and_client():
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
        yield client, TestingSessionLocal

    app.dependency_overrides.clear()
    engine.dispose()
    if os.path.exists(db_path):
        os.remove(db_path)


def test_cities_theatres_and_shows_endpoints(theatre_db_and_client):
    client, _ = theatre_db_and_client

    cities_res = client.get("/api/cities")
    assert cities_res.status_code == 200
    assert len(cities_res.json()) == 6

    theatres_res = client.get("/api/theatres?city=Chennai")
    assert theatres_res.status_code == 200
    chennai_theatres = theatres_res.json()
    assert len(chennai_theatres) == 2

    theatre_id = chennai_theatres[0]["id"]
    detail_res = client.get(f"/api/theatres/{theatre_id}")
    assert detail_res.status_code == 200
    detail = detail_res.json()
    assert len(detail["screens"]) == 2
    assert len(detail["shows"]) > 0

    shows_res = client.get("/api/shows?city=Chennai")
    assert shows_res.status_code == 200
    shows = shows_res.json()
    assert len(shows) > 0
    assert "prices" in shows[0]


def test_show_schedule_overlap_validation(theatre_db_and_client):
    _, SessionLocal = theatre_db_and_client
    db = SessionLocal()
    try:
        existing_show = db.query(Show).first()
        assert existing_show is not None

        # Overlapping time window on the same screen must raise 409
        with pytest.raises(HTTPException) as exc_info:
            validate_no_overlapping_show(
                db,
                screen_id=existing_show.screen_id,
                start_time=existing_show.start_time + timedelta(minutes=30),
                end_time=existing_show.end_time + timedelta(minutes=30),
            )
        assert exc_info.value.status_code == 409

        # Non-overlapping window on the same screen must succeed
        validate_no_overlapping_show(
            db,
            screen_id=existing_show.screen_id,
            start_time=existing_show.end_time + timedelta(days=5),
            end_time=existing_show.end_time + timedelta(days=5, hours=2),
        )
    finally:
        db.close()
