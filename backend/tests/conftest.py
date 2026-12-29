import os
import sys
import tempfile
from pathlib import Path
from uuid import uuid4

backend_directory = str(Path(__file__).resolve().parents[1])
if backend_directory not in sys.path:
    sys.path.insert(0, backend_directory)

test_database_path = Path(tempfile.gettempdir()) / f"stocksense-test-{uuid4().hex}.sqlite"
os.environ["DATABASE_URL"] = f"sqlite:///{test_database_path.as_posix()}"

import pytest
from fastapi.testclient import TestClient

from app import main
from app import database
from app.main import app


@pytest.fixture(autouse=True)
def clear_rate_limits():
    main._request_times.clear()
    main._auth_request_times.clear()
    yield


@pytest.fixture(scope="session", autouse=True)
def remove_test_database():
    yield
    database.engine.dispose()
    test_database_path.unlink(missing_ok=True)


@pytest.fixture
def client():
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def authenticated_client(client):
    response = client.post(
        "/api/auth/signup",
        json={
            "full_name": "Test Investor",
            "email": f"test-{uuid4().hex}@example.com",
            "password": "Secure-test-password-2026",
            "confirm_password": "Secure-test-password-2026",
            "terms_accepted": True,
        },
    )
    assert response.status_code == 201
    return client
