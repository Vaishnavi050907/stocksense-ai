import hashlib
from datetime import datetime, timedelta, timezone
from uuid import uuid4

from pwdlib import PasswordHash
from sqlalchemy import select

from app.auth import _is_cookie_secure
from app.database import SessionLocal
from app.models import PasswordResetToken, User, UserSession


PASSWORD = "Secure-test-password-2026"


def register(client, email: str, password: str = PASSWORD):
    return client.post(
        "/api/auth/signup",
        json={
            "full_name": "Aarav Investor",
            "email": email,
            "password": password,
            "confirm_password": password,
            "terms_accepted": True,
        },
    )


def test_signup_hashes_password_and_sets_http_only_session(client):
    email = f"signup-{uuid4().hex}@example.com"
    response = register(client, email)

    assert response.status_code == 201
    cookie = response.headers["set-cookie"].casefold()
    assert "httponly" in cookie
    assert "secure" not in cookie
    assert "samesite=lax" in cookie
    assert response.json()["user"]["email"] == email
    assert client.get("/api/auth/me").status_code == 200
    raw_token = response.cookies.get("stocksense_session")

    with SessionLocal() as session:
        user = session.query(User).filter_by(email=email).one()
        assert user.password_hash != PASSWORD
        assert PasswordHash.recommended().verify(PASSWORD, user.password_hash)
        assert user.terms_accepted_at is not None
        stored_session = session.query(UserSession).filter_by(user_id=user.id).one()
        assert stored_session.token_hash == hashlib.sha256(raw_token.encode("utf-8")).hexdigest()
        assert stored_session.token_hash != raw_token


def test_cookie_is_secure_in_production(monkeypatch):
    monkeypatch.delenv("COOKIE_SECURE", raising=False)
    monkeypatch.setenv("APP_ENV", "production")
    assert _is_cookie_secure()


def test_signup_validates_terms_and_password_confirmation(client):
    payload = {
        "full_name": "Aarav Investor",
        "email": f"validation-{uuid4().hex}@example.com",
        "password": PASSWORD,
        "confirm_password": "different-password-2026",
        "terms_accepted": True,
    }
    assert client.post("/api/auth/signup", json=payload).status_code == 422
    payload["confirm_password"] = PASSWORD
    payload["terms_accepted"] = False
    assert client.post("/api/auth/signup", json=payload).status_code == 422


def test_duplicate_registration_and_login_errors_are_clear(client):
    email = f"duplicate-{uuid4().hex}@example.com"
    assert register(client, email).status_code == 201
    duplicate = register(client, email)
    assert duplicate.status_code == 409
    assert "already exists" in duplicate.json()["detail"]

    client.post("/api/auth/logout")
    invalid = client.post("/api/auth/login", json={"email": email, "password": "wrong-password"})
    assert invalid.status_code == 401
    assert invalid.json()["detail"] == "Email or password is incorrect."


def test_remember_me_creates_a_persistent_cookie_and_profile_can_be_edited(client):
    email = f"profile-{uuid4().hex}@example.com"
    assert register(client, email).status_code == 201
    client.post("/api/auth/logout")

    login_response = client.post(
        "/api/auth/login",
        json={"email": email, "password": PASSWORD, "remember_me": True},
    )
    assert login_response.status_code == 200
    assert "max-age=2592000" in login_response.headers["set-cookie"].casefold()

    updated = client.patch("/api/auth/profile", json={"full_name": "Updated Investor"})
    assert updated.status_code == 200
    assert updated.json()["user"]["full_name"] == "Updated Investor"
    assert client.get("/api/auth/me").json()["user"]["email"] == email


def test_logout_invalidates_the_server_session(client):
    email = f"logout-{uuid4().hex}@example.com"
    assert register(client, email).status_code == 201
    assert client.get("/api/auth/me").status_code == 200

    response = client.post("/api/auth/logout")
    assert response.status_code == 200
    assert "max-age=0" in response.headers["set-cookie"].casefold()
    assert client.get("/api/auth/me").status_code == 401


def test_forgot_password_is_non_enumerating_and_reset_revokes_sessions(client, monkeypatch):
    email = f"reset-{uuid4().hex}@example.com"
    assert register(client, email).status_code == 201
    monkeypatch.setenv("SMTP_HOST", "smtp.example.com")
    monkeypatch.setenv("SMTP_FROM", "noreply@example.com")
    sent_tokens: list[str] = []

    def capture_reset_email(_email: str, token: str) -> bool:
        sent_tokens.append(token)
        return True

    monkeypatch.setattr("app.auth._send_password_reset_email", capture_reset_email)
    known = client.post("/api/auth/password/forgot", json={"email": email})
    unknown = client.post("/api/auth/password/forgot", json={"email": f"missing-{uuid4().hex}@example.com"})
    assert known.status_code == unknown.status_code == 200
    assert known.json() == unknown.json()
    assert len(sent_tokens) == 1
    with SessionLocal() as session:
        reset_record = session.scalar(select(PasswordResetToken))
        expires_at = reset_record.expires_at
        if expires_at.tzinfo is None:
            expires_at = expires_at.replace(tzinfo=timezone.utc)
        assert reset_record.token_hash != sent_tokens[0]
        assert datetime.now(timezone.utc) < expires_at <= datetime.now(timezone.utc) + timedelta(minutes=30)

    new_password = "A-new-secure-password-2026"
    reset = client.post(
        "/api/auth/password/reset",
        json={
            "token": sent_tokens[0],
            "password": new_password,
            "confirm_password": new_password,
        },
    )
    assert reset.status_code == 200
    assert client.get("/api/auth/me").status_code == 401
    assert client.post("/api/auth/password/reset", json={
        "token": sent_tokens[0],
        "password": new_password,
        "confirm_password": new_password,
    }).status_code == 400
    assert client.post("/api/auth/login", json={"email": email, "password": PASSWORD}).status_code == 401
    assert client.post("/api/auth/login", json={"email": email, "password": new_password}).status_code == 200


def test_forgot_password_reports_missing_smtp_without_email_enumeration(client, monkeypatch):
    email = f"no-smtp-{uuid4().hex}@example.com"
    assert register(client, email).status_code == 201
    monkeypatch.setenv("SMTP_HOST", "")
    monkeypatch.setenv("SMTP_FROM", "")

    known = client.post("/api/auth/password/forgot", json={"email": email})
    unknown = client.post("/api/auth/password/forgot", json={"email": f"missing-{uuid4().hex}@example.com"})
    assert known.status_code == unknown.status_code == 200
    assert known.json() == unknown.json()
    assert "not configured" in known.json()["message"]


def test_login_rate_limit_is_applied_per_client(client):
    email = f"rate-{uuid4().hex}@example.com"
    for _ in range(8):
        response = client.post("/api/auth/login", json={"email": email, "password": "not-the-password"})
        assert response.status_code == 401
    limited = client.post("/api/auth/login", json={"email": email, "password": "not-the-password"})
    assert limited.status_code == 429
