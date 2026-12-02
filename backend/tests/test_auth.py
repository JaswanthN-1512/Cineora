"""Phase 3 tests for authentication, JWT tokens, profile updates, and RBAC."""

import os
import tempfile

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database.base import Base
from app.database.session import get_db
from app.main import app
from app.models.user import User, UserProfile, UserRole
from app.security.password import hash_password


@pytest.fixture()
def test_client():
    fd, db_path = tempfile.mkstemp(suffix=".db")
    os.close(fd)
    engine = create_engine(f"sqlite:///{db_path}", connect_args={"check_same_thread": False})
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db

    # Seed manager and admin users in isolated test DB
    db = TestingSessionLocal()
    mgr = User(
        email="mgr@cineora.demo",
        full_name="Test Manager",
        hashed_password=hash_password("ManagerPass123!"),
        role=UserRole.THEATRE_MANAGER.value,
        is_active=True,
        profile=UserProfile(preferred_city="Chennai"),
    )
    adm = User(
        email="adm@cineora.demo",
        full_name="Test Admin",
        hashed_password=hash_password("AdminPass123!"),
        role=UserRole.ADMIN.value,
        is_active=True,
        profile=UserProfile(preferred_city="Bengaluru"),
    )
    db.add_all([mgr, adm])
    db.commit()
    db.close()

    with TestClient(app) as client:
        yield client

    app.dependency_overrides.clear()
    engine.dispose()
    if os.path.exists(db_path):
        os.remove(db_path)


def test_register_login_me_and_refresh(test_client: TestClient):
    # Register
    reg_res = test_client.post(
        "/api/auth/register",
        json={
            "full_name": "Karthik Raja",
            "email": "karthik@example.com",
            "password": "StrongPassword123",
            "preferred_city": "Coimbatore",
        },
    )
    assert reg_res.status_code == 201
    reg_data = reg_res.json()
    assert reg_data["user"]["role"] == "customer"
    assert reg_data["user"]["profile"]["preferred_city"] == "Coimbatore"
    access_token = reg_data["access_token"]
    refresh_token = reg_data["refresh_token"]

    # Duplicate email rejected
    dup_res = test_client.post(
        "/api/auth/register",
        json={
            "full_name": "Karthik Duplicate",
            "email": "karthik@example.com",
            "password": "StrongPassword123",
        },
    )
    assert dup_res.status_code == 409

    # /me
    me_res = test_client.get(
        "/api/auth/me", headers={"Authorization": f"Bearer {access_token}"}
    )
    assert me_res.status_code == 200
    assert me_res.json()["email"] == "karthik@example.com"

    # Refresh
    ref_res = test_client.post(
        "/api/auth/refresh", json={"refresh_token": refresh_token}
    )
    assert ref_res.status_code == 200
    assert "access_token" in ref_res.json()

    # Profile update
    prof_res = test_client.put(
        "/api/auth/profile",
        headers={"Authorization": f"Bearer {access_token}"},
        json={"phone": "+919876543210", "preferred_city": "Madurai"},
    )
    assert prof_res.status_code == 200
    assert prof_res.json()["profile"]["preferred_city"] == "Madurai"

    # Change password & re-login
    pwd_res = test_client.post(
        "/api/auth/change-password",
        headers={"Authorization": f"Bearer {access_token}"},
        json={"current_password": "StrongPassword123", "new_password": "NewPassword456"},
    )
    assert pwd_res.status_code == 200

    login_res = test_client.post(
        "/api/auth/login",
        json={"email": "karthik@example.com", "password": "NewPassword456"},
    )
    assert login_res.status_code == 200


def test_role_based_access_control(test_client: TestClient):
    # Register a customer
    cust = test_client.post(
        "/api/auth/register",
        json={
            "full_name": "Customer One",
            "email": "cust1@example.com",
            "password": "Password123!",
        },
    ).json()
    cust_token = cust["access_token"]

    # Customer cannot access manager or admin endpoints
    assert (
        test_client.get(
            "/api/auth/manager-check", headers={"Authorization": f"Bearer {cust_token}"}
        ).status_code
        == 403
    )
    assert (
        test_client.get(
            "/api/auth/admin-check", headers={"Authorization": f"Bearer {cust_token}"}
        ).status_code
        == 403
    )

    # Manager can access manager-check, not admin-check
    mgr_token = test_client.post(
        "/api/auth/login",
        json={"email": "mgr@cineora.demo", "password": "ManagerPass123!"},
    ).json()["access_token"]
    assert (
        test_client.get(
            "/api/auth/manager-check", headers={"Authorization": f"Bearer {mgr_token}"}
        ).status_code
        == 200
    )
    assert (
        test_client.get(
            "/api/auth/admin-check", headers={"Authorization": f"Bearer {mgr_token}"}
        ).status_code
        == 403
    )

    # Admin can access both
    adm_token = test_client.post(
        "/api/auth/login",
        json={"email": "adm@cineora.demo", "password": "AdminPass123!"},
    ).json()["access_token"]
    assert (
        test_client.get(
            "/api/auth/admin-check", headers={"Authorization": f"Bearer {adm_token}"}
        ).status_code
        == 200
    )
