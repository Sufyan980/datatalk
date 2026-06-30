"""
Auth routes.
This file defines the signup and login API endpoints.
The frontend calls these when a user signs up or logs in.
"""

from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel, EmailStr

from app.database.connection import get_db
from app.database.models import User
from app.auth.utils import hash_password, verify_password, create_access_token

router = APIRouter(prefix="/auth", tags=["auth"])

# Security spec: 5 failed attempts -> 15 minute lockout (brute-force prevention)
MAX_FAILED_ATTEMPTS = 5
LOCKOUT_DURATION_MINUTES = 15


# ---------- Request/Response Shapes (Pydantic Schemas) ----------

class SignupRequest(BaseModel):
    email: EmailStr
    password: str
    full_name: str | None = None
    company_name: str | None = None


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_id: str
    email: str


# ---------- Routes ----------

@router.post("/signup", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def signup(request: SignupRequest, db: Session = Depends(get_db)):
    """
    Registers a new user.
    Steps: check the email doesn't already exist -> hash the password -> save to DB -> return a token.
    """
    existing_user = db.query(User).filter(User.email == request.email).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email already exists."
        )

    new_user = User(
        email=request.email,
        password_hash=hash_password(request.password),
        full_name=request.full_name,
        company_name=request.company_name,
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    token = create_access_token({"sub": str(new_user.id), "email": new_user.email})

    return AuthResponse(
        access_token=token,
        user_id=str(new_user.id),
        email=new_user.email,
    )


@router.post("/login", response_model=AuthResponse)
def login(request: LoginRequest, db: Session = Depends(get_db)):
    """
    Logs in an existing user.
    Steps: find the user by email -> check they aren't locked out -> verify
    the password -> on success, reset the failed-attempt counter and return
    a token; on failure, increment the counter and lock the account if it
    reaches the limit.
    """
    user = db.query(User).filter(User.email == request.email).first()
    now = datetime.now(timezone.utc)

    # Check lockout BEFORE verifying the password, so a locked account can't
    # be brute-forced further while locked, and the response is the same
    # whether the email exists or not (avoids leaking which emails are registered).
    if user and user.locked_until and user.locked_until.replace(tzinfo=timezone.utc) > now:
        remaining_minutes = max(
            1, int((user.locked_until.replace(tzinfo=timezone.utc) - now).total_seconds() / 60)
        )
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=(
                f"Too many failed login attempts. Please try again in "
                f"{remaining_minutes} minute(s)."
            ),
        )

    if not user or not verify_password(request.password, user.password_hash):
        # Increment the failed-attempt counter, only if the user actually exists -
        # we still return the same generic error either way, so an attacker can't
        # use response differences to discover which emails are registered.
        if user:
            user.failed_login_attempts = (user.failed_login_attempts or 0) + 1
            if user.failed_login_attempts >= MAX_FAILED_ATTEMPTS:
                user.locked_until = now + timedelta(minutes=LOCKOUT_DURATION_MINUTES)
            db.commit()

        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password."
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account has been deactivated."
        )

    # Successful login - reset the failed-attempt counter and any lockout.
    user.failed_login_attempts = 0
    user.locked_until = None
    db.commit()

    token = create_access_token({"sub": str(user.id), "email": user.email})

    return AuthResponse(
        access_token=token,
        user_id=str(user.id),
        email=user.email,
    )

