from __future__ import annotations

import hashlib
import logging
import os
import secrets
import smtplib
import ssl
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage
from urllib.parse import quote

from dotenv import load_dotenv
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request, Response
from firebase_admin import auth as firebase_auth
from firebase_admin import get_app, initialize_app
from firebase_admin.exceptions import FirebaseError
from google.auth.exceptions import GoogleAuthError
from pydantic import BaseModel, EmailStr, Field, field_validator, model_validator
from pwdlib import PasswordHash
from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError

from .database import SessionLocal
from .models import PasswordResetToken, User, UserSession, utc_now

load_dotenv()

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/auth", tags=["authentication"])
COOKIE_NAME = "stocksense_session"
SESSION_HASHER = PasswordHash.recommended()
DUMMY_PASSWORD_HASH = SESSION_HASHER.hash("not-a-real-user-password")
RESET_LIFETIME = timedelta(minutes=30)
SESSION_LIFETIME = timedelta(hours=12)
REMEMBERED_SESSION_LIFETIME = timedelta(days=30)


class SignupRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=12, max_length=128)
    confirm_password: str = Field(min_length=12, max_length=128)
    terms_accepted: bool

    @field_validator("full_name")
    @classmethod
    def normalize_name(cls, value: str) -> str:
        normalized = value.strip()
        if len(normalized) < 2:
            raise ValueError("Enter your full name.")
        return normalized

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().casefold()

    @model_validator(mode="after")
    def validate_registration(self) -> "SignupRequest":
        if self.password != self.confirm_password:
            raise ValueError("Passwords do not match.")
        if not self.terms_accepted:
            raise ValueError("Accept the Terms and Conditions to create an account.")
        return self


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)
    remember_me: bool = False

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().casefold()


class ForgotPasswordRequest(BaseModel):
    email: EmailStr

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().casefold()


class ResetPasswordRequest(BaseModel):
    token: str = Field(min_length=32, max_length=256)
    password: str = Field(min_length=12, max_length=128)
    confirm_password: str = Field(min_length=12, max_length=128)

    @model_validator(mode="after")
    def validate_passwords(self) -> "ResetPasswordRequest":
        if self.password != self.confirm_password:
            raise ValueError("Passwords do not match.")
        return self


class ProfileUpdateRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)

    @field_validator("full_name")
    @classmethod
    def normalize_name(cls, value: str) -> str:
        normalized = value.strip()
        if len(normalized) < 2:
            raise ValueError("Enter your full name.")
        return normalized


class GoogleSignInRequest(BaseModel):
    id_token: str = Field(min_length=100, max_length=8192)


def _token_digest(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def _is_cookie_secure() -> bool:
    if os.getenv("APP_ENV", "development").casefold() == "production":
        return True
    configured = os.getenv("COOKIE_SECURE")
    if configured is not None:
        return configured.strip().casefold() in {"1", "true", "yes"}
    return False


def _public_user(user: User) -> dict[str, object]:
    return {
        "user_id": user.id,
        "full_name": user.full_name or "",
        "email": user.email or "",
        "created_at": user.created_at.isoformat(),
    }


def _issue_session(response: Response, user_id: int, remember_me: bool) -> None:
    raw_token = secrets.token_urlsafe(32)
    lifetime = REMEMBERED_SESSION_LIFETIME if remember_me else SESSION_LIFETIME
    with SessionLocal() as session:
        session.add(
            UserSession(
                token_hash=_token_digest(raw_token),
                user_id=user_id,
                expires_at=utc_now() + lifetime,
            )
        )
        session.commit()

    response.set_cookie(
        key=COOKIE_NAME,
        value=raw_token,
        max_age=int(lifetime.total_seconds()) if remember_me else None,
        httponly=True,
        secure=_is_cookie_secure(),
        samesite="lax",
        path="/",
    )


def get_current_user(request: Request) -> User:
    raw_token = request.cookies.get(COOKIE_NAME)
    if not raw_token:
        raise HTTPException(status_code=401, detail="Sign in to continue.")

    with SessionLocal() as session:
        user_session = session.get(UserSession, _token_digest(raw_token))
        if user_session is None:
            raise HTTPException(status_code=401, detail="Your session is invalid. Sign in again.")

        expires_at = user_session.expires_at
        if expires_at.tzinfo is None:
            expires_at = expires_at.replace(tzinfo=timezone.utc)
        if expires_at <= utc_now():
            session.delete(user_session)
            session.commit()
            raise HTTPException(status_code=401, detail="Your session has expired. Sign in again.")

        user = session.get(User, user_session.user_id)
        if user is None:
            raise HTTPException(status_code=401, detail="Your session is invalid. Sign in again.")
        return user


def _send_password_reset_email(email: str, raw_token: str) -> bool:
    host = os.getenv("SMTP_HOST")
    sender = os.getenv("SMTP_FROM")
    if not host or not sender:
        logger.warning("Password reset email not sent because SMTP_HOST or SMTP_FROM is not configured.")
        return False

    try:
        frontend_url = os.getenv("FRONTEND_URL", "http://localhost:3000").rstrip("/")
        reset_link = f"{frontend_url}/reset-password?token={quote(raw_token)}"
        message = EmailMessage()
        message["Subject"] = "Reset your StockSense AI password"
        message["From"] = sender
        message["To"] = email
        message.set_content(
            "We received a request to reset your StockSense AI password.\n\n"
            f"Use this one-time link within 30 minutes:\n{reset_link}\n\n"
            "If you did not request this, you can ignore this email."
        )
        with smtplib.SMTP(host, int(os.getenv("SMTP_PORT", "587")), timeout=10) as smtp:
            smtp.ehlo()
            if os.getenv("SMTP_USE_TLS", "true").strip().casefold() in {"1", "true", "yes"}:
                smtp.starttls(context=ssl.create_default_context())
                smtp.ehlo()
            username = os.getenv("SMTP_USERNAME")
            password = os.getenv("SMTP_PASSWORD")
            if username and password:
                smtp.login(username, password)
            smtp.send_message(message)
    except (OSError, smtplib.SMTPException, ValueError):
        logger.exception("Could not send a password reset email.")
        return False
    return True


def _deliver_password_reset_email(email: str, raw_token: str, user_id: int) -> None:
    if _send_password_reset_email(email, raw_token):
        return
    with SessionLocal() as session:
        session.execute(
            delete(PasswordResetToken).where(
                PasswordResetToken.token_hash == _token_digest(raw_token),
                PasswordResetToken.user_id == user_id,
            )
        )
        session.commit()


@router.post("/signup", status_code=201)
def signup(request: SignupRequest, response: Response) -> dict[str, object]:
    user = User(
        full_name=request.full_name,
        email=str(request.email),
        password_hash=SESSION_HASHER.hash(request.password),
        terms_accepted_at=utc_now(),
        updated_at=utc_now(),
    )
    try:
        with SessionLocal() as session:
            session.add(user)
            session.commit()
            session.refresh(user)
            result = _public_user(user)
            user_id = user.id
    except IntegrityError as error:
        with SessionLocal() as session:
            duplicate = session.scalar(select(User.id).where(User.email == str(request.email)))
        if duplicate is None:
            raise
        raise HTTPException(status_code=409, detail="An account with this email already exists. Log in instead.") from error

    _issue_session(response, user_id, remember_me=True)
    return {"user": result}


@router.post("/login")
def login(request: LoginRequest, response: Response) -> dict[str, object]:
    with SessionLocal() as session:
        user = session.scalar(select(User).where(User.email == str(request.email)))
        password_hash = user.password_hash if user and user.password_hash else DUMMY_PASSWORD_HASH
        password_matches = SESSION_HASHER.verify(request.password, password_hash)
        if user is None or user.password_hash is None or not password_matches:
            raise HTTPException(status_code=401, detail="Email or password is incorrect.")
        result = _public_user(user)
        user_id = user.id

    _issue_session(response, user_id, request.remember_me)
    return {"user": result}


@router.post("/google")
def google_sign_in(request: GoogleSignInRequest, response: Response) -> dict[str, object]:
    project_id = os.getenv("FIREBASE_PROJECT_ID")
    if not project_id:
        raise HTTPException(status_code=503, detail="Google sign-in is not configured on the server.")

    try:
        try:
            firebase_app = get_app()
        except ValueError:
            firebase_app = initialize_app(options={"projectId": project_id})
        if firebase_app.project_id != project_id:
            raise HTTPException(status_code=503, detail="Google sign-in project configuration does not match.")
        claims = firebase_auth.verify_id_token(request.id_token, app=firebase_app, check_revoked=False)
    except (FirebaseError, GoogleAuthError, ValueError) as error:
        raise HTTPException(status_code=401, detail="Google sign-in could not be verified.") from error

    firebase_uid = claims.get("uid")
    email = claims.get("email")
    if not isinstance(firebase_uid, str) or not isinstance(email, str) or not claims.get("email_verified"):
        raise HTTPException(status_code=401, detail="Google sign-in requires a verified email address.")

    normalized_email = email.strip().casefold()
    with SessionLocal() as session:
        user = session.scalar(select(User).where(User.firebase_uid == firebase_uid))
        if user is None:
            user = session.scalar(select(User).where(User.email == normalized_email))
            if user is not None and user.firebase_uid is not None:
                raise HTTPException(status_code=409, detail="This email is already linked to another sign-in method.")
            if user is None:
                user = User(
                    firebase_uid=firebase_uid,
                    full_name=str(claims.get("name") or normalized_email.split("@", 1)[0])[:120],
                    email=normalized_email,
                    updated_at=utc_now(),
                )
                session.add(user)
            else:
                user.firebase_uid = firebase_uid
                user.full_name = str(claims.get("name") or user.full_name or "")[:120]
                user.updated_at = utc_now()
        elif user.email != normalized_email:
            raise HTTPException(status_code=401, detail="Google sign-in could not be verified.")
        session.commit()
        session.refresh(user)
        result = _public_user(user)
        user_id = user.id

    _issue_session(response, user_id, remember_me=True)
    return {"user": result}


@router.post("/logout")
def logout(request: Request, response: Response) -> dict[str, str]:
    raw_token = request.cookies.get(COOKIE_NAME)
    if raw_token:
        with SessionLocal() as session:
            user_session = session.get(UserSession, _token_digest(raw_token))
            if user_session is not None:
                session.delete(user_session)
                session.commit()
    response.delete_cookie(
        key=COOKIE_NAME,
        path="/",
        httponly=True,
        secure=_is_cookie_secure(),
        samesite="lax",
    )
    return {"message": "Signed out."}


@router.get("/me")
def current_profile(user: User = Depends(get_current_user)) -> dict[str, object]:
    return {"user": _public_user(user)}


@router.patch("/profile")
def update_profile(
    request: ProfileUpdateRequest,
    user: User = Depends(get_current_user),
) -> dict[str, object]:
    with SessionLocal() as session:
        stored_user = session.get(User, user.id)
        if stored_user is None:
            raise HTTPException(status_code=401, detail="Sign in to continue.")
        stored_user.full_name = request.full_name
        stored_user.updated_at = utc_now()
        session.commit()
        session.refresh(stored_user)
        return {"user": _public_user(stored_user)}


@router.post("/password/forgot")
def forgot_password(request: ForgotPasswordRequest, background_tasks: BackgroundTasks) -> dict[str, str]:
    if not os.getenv("SMTP_HOST") or not os.getenv("SMTP_FROM"):
        logger.warning("Password reset email is unavailable because SMTP is not configured.")
        return {"message": "Password reset email is not configured on this server. Contact the administrator."}

    generic_message = "If an account exists for this address, reset instructions will be sent."
    with SessionLocal() as session:
        user = session.scalar(select(User).where(User.email == str(request.email)))
        if user is None or user.password_hash is None or user.email is None:
            return {"message": generic_message}
        user_id = user.id
        email = user.email
        session.execute(delete(PasswordResetToken).where(PasswordResetToken.user_id == user_id))
        session.commit()

    raw_token = secrets.token_urlsafe(32)
    with SessionLocal() as session:
        session.add(
            PasswordResetToken(
                token_hash=_token_digest(raw_token),
                user_id=user_id,
                expires_at=utc_now() + RESET_LIFETIME,
            )
        )
        session.commit()

    background_tasks.add_task(_deliver_password_reset_email, email, raw_token, user_id)
    return {"message": generic_message}


@router.post("/password/reset")
def reset_password(request: ResetPasswordRequest) -> dict[str, str]:
    with SessionLocal() as session:
        reset_token = session.get(PasswordResetToken, _token_digest(request.token))
        if reset_token is None:
            raise HTTPException(status_code=400, detail="This reset link is invalid or expired. Request a new one.")
        expires_at = reset_token.expires_at
        if expires_at.tzinfo is None:
            expires_at = expires_at.replace(tzinfo=timezone.utc)
        if expires_at <= utc_now():
            session.delete(reset_token)
            session.commit()
            raise HTTPException(status_code=400, detail="This reset link is invalid or expired. Request a new one.")
        user = session.get(User, reset_token.user_id)
        if user is None:
            raise HTTPException(status_code=400, detail="This reset link is invalid or expired. Request a new one.")
        user.password_hash = SESSION_HASHER.hash(request.password)
        user.updated_at = utc_now()
        session.execute(delete(UserSession).where(UserSession.user_id == user.id))
        session.execute(delete(PasswordResetToken).where(PasswordResetToken.user_id == user.id))
        session.commit()
    return {"message": "Your password was reset. Sign in with your new password."}
