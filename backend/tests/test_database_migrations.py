import sqlite3

import pytest
from sqlalchemy import create_engine, inspect

from app import database


def test_database_url_uses_psycopg_for_hosted_postgres_and_rejects_production_sqlite():
    assert database.resolve_database_url(
        "postgres://stocksense@localhost:5432/stocksense",
        "production",
    ) == "postgresql+psycopg://stocksense@localhost:5432/stocksense"
    assert database.resolve_database_url(
        "postgresql+psycopg://stocksense@localhost:5432/stocksense",
        "production",
    ) == "postgresql+psycopg://stocksense@localhost:5432/stocksense"
    with pytest.raises(RuntimeError, match="persistent PostgreSQL"):
        database.resolve_database_url("sqlite:///./stocksense.db", "production")


def test_legacy_firebase_user_table_migrates_without_losing_linked_rows(tmp_path, monkeypatch):
    database_file = tmp_path / "legacy.sqlite"
    legacy_engine = create_engine(f"sqlite:///{database_file}")
    with legacy_engine.begin() as connection:
        connection.exec_driver_sql(
            "CREATE TABLE users (id INTEGER PRIMARY KEY, firebase_uid VARCHAR(128) NOT NULL UNIQUE, created_at DATETIME NOT NULL)"
        )
        connection.exec_driver_sql(
            "CREATE TABLE hypothetical_portfolios (id INTEGER PRIMARY KEY, firebase_uid VARCHAR(128), "
            "FOREIGN KEY(firebase_uid) REFERENCES users(firebase_uid))"
        )
        connection.exec_driver_sql(
            "INSERT INTO users (id, firebase_uid, created_at) VALUES (1, 'legacy-user', CURRENT_TIMESTAMP)"
        )
        connection.exec_driver_sql(
            "INSERT INTO hypothetical_portfolios (id, firebase_uid) VALUES (1, 'legacy-user')"
        )

    monkeypatch.setattr(database, "engine", legacy_engine)
    database._migrate_legacy_users()

    migrated_columns = {column["name"]: column for column in inspect(legacy_engine).get_columns("users")}
    assert migrated_columns["firebase_uid"]["nullable"] is True
    assert {"full_name", "email", "password_hash", "updated_at", "terms_accepted_at"} <= set(migrated_columns)
    with sqlite3.connect(database_file) as connection:
        assert connection.execute("SELECT id, firebase_uid FROM users").fetchone() == (1, "legacy-user")
        assert connection.execute(
            "SELECT firebase_uid FROM hypothetical_portfolios"
        ).fetchone() == ("legacy-user",)
        assert connection.execute("PRAGMA foreign_key_check").fetchall() == []
    legacy_engine.dispose()
