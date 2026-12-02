"""Phase 4 tests for Movie Discovery APIs."""

import os
import tempfile

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database.base import Base
from app.database.session import get_db
from app.main import app
from scripts.seed_data import seed_movies


@pytest.fixture()
def movie_client():
    fd, db_path = tempfile.mkstemp(suffix=".db")
    os.close(fd)
    engine = create_engine(f"sqlite:///{db_path}", connect_args={"check_same_thread": False})
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    db = TestingSessionLocal()
    seed_movies(db)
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


def test_list_movies_filter_search_and_pagination(movie_client: TestClient):
    res = movie_client.get("/api/movies?page=1&page_size=4")
    assert res.status_code == 200
    data = res.json()
    assert data["total"] == 10
    assert len(data["items"]) == 4
    assert data["total_pages"] == 3

    # Filter by language
    tamil_res = movie_client.get("/api/movies?language=Tamil")
    assert tamil_res.status_code == 200
    assert all(m["original_language"] == "Tamil" for m in tamil_res.json()["items"])

    # Filter by genre
    scifi_res = movie_client.get("/api/movies?genre=Science%20Fiction")
    assert scifi_res.status_code == 200
    assert any(m["title"] == "Eclipse of Meridian" for m in scifi_res.json()["items"])

    # Search
    search_res = movie_client.get("/api/movies?q=Meridian")
    assert search_res.status_code == 200
    assert len(search_res.json()["items"]) == 1


def test_now_showing_coming_soon_and_details(movie_client: TestClient):
    now_res = movie_client.get("/api/movies/now-showing")
    assert now_res.status_code == 200
    now_items = now_res.json()
    assert len(now_items) == 6
    assert all(m["status"] == "now_showing" for m in now_items)

    soon_res = movie_client.get("/api/movies/coming-soon")
    assert soon_res.status_code == 200
    soon_items = soon_res.json()
    assert len(soon_items) == 4
    assert all(m["status"] == "coming_soon" for m in soon_items)

    movie_id = now_items[0]["id"]
    detail_res = movie_client.get(f"/api/movies/{movie_id}")
    assert detail_res.status_code == 200
    detail = detail_res.json()
    assert len(detail["cast"]) > 0
    assert isinstance(detail["recommendations"], list)

    missing_res = movie_client.get("/api/movies/999999")
    assert missing_res.status_code == 404
