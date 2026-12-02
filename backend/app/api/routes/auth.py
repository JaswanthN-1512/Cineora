"""Authentication, profile, and role-verification API routes."""

from fastapi import APIRouter, Depends, HTTPException, status
from jose import JWTError
from sqlalchemy.orm import Session, joinedload

from app.database.session import get_db
from app.models.user import User, UserProfile, UserRole
from app.schemas.auth import (
    ChangePasswordRequest,
    LoginRequest,
    ProfileUpdateRequest,
    RefreshTokenRequest,
    RegisterRequest,
    TokenResponse,
    UserOut,
)
from app.security.dependencies import get_current_user, require_roles
from app.security.jwt import create_access_token, create_refresh_token, decode_token
from app.security.password import hash_password, verify_password

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _issue_tokens(user: User) -> TokenResponse:
    access_token = create_access_token(subject=str(user.id), role=user.role)
    refresh_token = create_refresh_token(subject=str(user.id), role=user.role)
    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        user=UserOut.model_validate(user),
    )


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register_user(payload: RegisterRequest, db: Session = Depends(get_db)):
    """Register a new customer account and return JWT tokens."""
    normalized_email = payload.email.strip().lower()
    existing = db.query(User).filter(User.email == normalized_email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    user = User(
        email=normalized_email,
        full_name=payload.full_name.strip(),
        hashed_password=hash_password(payload.password),
        role=UserRole.CUSTOMER.value,
        is_active=True,
    )
    user.profile = UserProfile(preferred_city=payload.preferred_city or "Chennai")
    db.add(user)
    db.commit()
    db.refresh(user)

    user_with_profile = (
        db.query(User).options(joinedload(User.profile)).filter(User.id == user.id).first()
    )
    return _issue_tokens(user_with_profile)


@router.post("/login", response_model=TokenResponse)
def login_user(payload: LoginRequest, db: Session = Depends(get_db)):
    """Authenticate an existing user and issue access + refresh tokens."""
    normalized_email = payload.email.strip().lower()
    user = (
        db.query(User)
        .options(joinedload(User.profile))
        .filter(User.email == normalized_email)
        .first()
    )
    if user is None or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account has been deactivated.",
        )

    return _issue_tokens(user)


@router.post("/refresh", response_model=TokenResponse)
def refresh_access_token(payload: RefreshTokenRequest, db: Session = Depends(get_db)):
    """Issue a new access and refresh token pair from a valid refresh token."""
    try:
        decoded = decode_token(payload.refresh_token)
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token.",
        )

    if decoded.get("type") != "refresh":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token type for refresh.",
        )

    user_id_raw = decoded.get("sub")
    try:
        user_id = int(user_id_raw)
    except (TypeError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token subject.",
        )

    user = (
        db.query(User)
        .options(joinedload(User.profile))
        .filter(User.id == user_id)
        .first()
    )
    if user is None or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found or inactive.",
        )

    return _issue_tokens(user)


@router.post("/logout")
def logout_user(current_user: User = Depends(get_current_user)):
    """Stateless JWT logout acknowledgment endpoint."""
    return {"message": f"User {current_user.email} logged out successfully."}


@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    """Return the currently authenticated user's profile and role."""
    return UserOut.model_validate(current_user)


@router.put("/profile", response_model=UserOut)
def update_profile(
    payload: ProfileUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Update the authenticated user's name and profile preferences."""
    if payload.full_name is not None:
        current_user.full_name = payload.full_name.strip()

    if current_user.profile is None:
        current_user.profile = UserProfile(user_id=current_user.id)

    if payload.phone is not None:
        current_user.profile.phone = payload.phone.strip() or None
    if payload.preferred_city is not None:
        current_user.profile.preferred_city = payload.preferred_city.strip()
    if payload.preferred_language is not None:
        current_user.profile.preferred_language = payload.preferred_language.strip()

    db.add(current_user)
    db.commit()
    db.refresh(current_user)
    return UserOut.model_validate(current_user)


@router.post("/change-password")
def change_password(
    payload: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Change the authenticated user's password after verifying the current password."""
    if not verify_password(payload.current_password, current_user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect.",
        )

    current_user.hashed_password = hash_password(payload.new_password)
    db.add(current_user)
    db.commit()
    return {"message": "Password updated successfully."}


@router.get("/manager-check")
def manager_role_check(
    current_user: User = Depends(
        require_roles([UserRole.THEATRE_MANAGER.value, UserRole.ADMIN.value])
    ),
):
    """Verify theatre manager or admin backend role enforcement."""
    return {"status": "authorized", "role": current_user.role}


@router.get("/admin-check")
def admin_role_check(
    current_user: User = Depends(require_roles([UserRole.ADMIN.value])),
):
    """Verify platform administrator backend role enforcement."""
    return {"status": "authorized", "role": current_user.role}
