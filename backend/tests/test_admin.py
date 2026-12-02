"""Phase 11 tests for Platform Administrator APIs, RBAC, and Audit Logs."""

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
def admin_env():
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
        cust_token = client.post(
            "/api/auth/login",
            json={"email": "customer@cineora.demo", "password": "DemoUser@123"},
        ).json()["access_token"]
        mgr_token = client.post(
            "/api/auth/login",
            json={"email": "manager@cineora.demo", "password": "DemoManager@123"},
        ).json()["access_token"]
        adm_token = client.post(
            "/api/auth/login",
            json={"email": "admin@cineora.demo", "password": "DemoAdmin@123"},
        ).json()["access_token"]
        yield client, cust_token, mgr_token, adm_token

    app.dependency_overrides.clear()
    engine.dispose()
    if os.path.exists(db_path):
        os.remove(db_path)


def test_admin_rbac_crud_analytics_and_audit_logs(admin_env):
    client, cust_token, mgr_token, adm_token = admin_env

    # Customer & Manager cannot access admin analytics
    assert (
        client.get(
            "/api/admin/analytics/overview", headers={"Authorization": f"Bearer {cust_token}"}
        ).status_code
        == 403
    )
    assert (
        client.get(
            "/api/admin/analytics/overview", headers={"Authorization": f"Bearer {mgr_token}"}
        ).status_code
        == 403
    )

    # Admin fetches analytics overview
    ov = client.get(
        "/api/admin/analytics/overview", headers={"Authorization": f"Bearer {adm_token}"}
    )
    assert ov.status_code == 200
    assert ov.json()["total_movies"] == 10
    assert ov.json()["total_theatres"] == 7

    # Admin creates a movie & theatre
    m_res = client.post(
        "/api/admin/movies",
        headers={"Authorization": f"Bearer {adm_token}"},
        json={
            "title": "Solaris Dawn",
            "synopsis": "A science fiction drama about an orbital research station.",
            "release_date": "2026-12-20",
            "duration_minutes": 130,
            "original_language": "English",
            "director": "A. Director",
            "genres": ["Science Fiction"],
        },
    )
    assert m_res.status_code == 201

    t_res = client.post(
        "/api/admin/theatres",
        headers={"Authorization": f"Bearer {adm_token}"},
        json={
            "name": "Cineora SkyDome",
            "city_name": "Chennai",
            "area": "OMR",
            "address": "OMR Road, Chennai",
            "facilities": ["Dolby Atmos"],
        },
    )
    assert t_res.status_code == 201

    # Audit logs recorded both actions
    logs = client.get(
        "/api/admin/audit-logs", headers={"Authorization": f"Bearer {adm_token}"}
    ).json()
    actions = {l["action"] for l in logs}
    assert "CREATE_MOVIE" in actions
    assert "CREATE_THEATRE" in actions
