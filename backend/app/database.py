from __future__ import annotations

import os

from dotenv import load_dotenv
from sqlalchemy import create_engine, inspect
from sqlalchemy.orm import DeclarativeBase, sessionmaker

load_dotenv()


class Base(DeclarativeBase):
    pass


def resolve_database_url(configured_url: str, app_environment: str) -> str:
    database_url = configured_url.strip()
    if database_url.startswith("postgres://"):
        database_url = "postgresql+psycopg://" + database_url.removeprefix("postgres://")
    elif database_url.startswith("postgresql://"):
        database_url = "postgresql+psycopg://" + database_url.removeprefix("postgresql://")

    if app_environment.casefold() == "production" and database_url.startswith("sqlite:"):
        raise RuntimeError("Production requires a persistent PostgreSQL DATABASE_URL; SQLite is disabled.")
    return database_url


database_url = resolve_database_url(
    os.getenv("DATABASE_URL", "sqlite:///./stocksense.db"),
    os.getenv("APP_ENV", "development"),
)
engine_options = {"connect_args": {"check_same_thread": False}} if database_url.startswith("sqlite") else {}
engine = create_engine(database_url, pool_pre_ping=True, **engine_options)
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


def create_tables() -> None:
    from . import models  # noqa: F401

    Base.metadata.create_all(bind=engine)
    _migrate_legacy_users()
    Base.metadata.create_all(bind=engine)


def _migrate_legacy_users() -> None:
    inspector = inspect(engine)
    if "users" not in inspector.get_table_names():
        return

    columns = {column["name"]: column for column in inspector.get_columns("users")}
    required = {"full_name", "email", "password_hash", "updated_at", "terms_accepted_at"}
    legacy_firebase_constraint = "firebase_uid" in columns and not columns["firebase_uid"]["nullable"]
    if required.issubset(columns) and not legacy_firebase_constraint:
        return

    if engine.dialect.name == "sqlite":
        _migrate_sqlite_users(columns)
        return

    with engine.begin() as connection:
        if "firebase_uid" in columns and not columns["firebase_uid"]["nullable"]:
            connection.exec_driver_sql("ALTER TABLE users ALTER COLUMN firebase_uid DROP NOT NULL")
        additions = {
            "full_name": "VARCHAR(120)",
            "email": "VARCHAR(320)",
            "password_hash": "VARCHAR(255)",
            "updated_at": "TIMESTAMP WITH TIME ZONE",
            "terms_accepted_at": "TIMESTAMP WITH TIME ZONE",
        }
        for name, sql_type in additions.items():
            if name not in columns:
                connection.exec_driver_sql(f"ALTER TABLE users ADD COLUMN {name} {sql_type}")
        connection.exec_driver_sql("CREATE UNIQUE INDEX IF NOT EXISTS uq_users_email ON users (email)")


def _migrate_sqlite_users(columns: dict[str, dict[str, object]]) -> None:
    column_names = set(columns)
    expressions = {
        "id": "id",
        "firebase_uid": "firebase_uid" if "firebase_uid" in column_names else "NULL",
        "full_name": "full_name" if "full_name" in column_names else "NULL",
        "email": "email" if "email" in column_names else "NULL",
        "password_hash": "password_hash" if "password_hash" in column_names else "NULL",
        "created_at": "created_at" if "created_at" in column_names else "CURRENT_TIMESTAMP",
        "updated_at": "updated_at" if "updated_at" in column_names else "NULL",
        "terms_accepted_at": "terms_accepted_at" if "terms_accepted_at" in column_names else "NULL",
    }

    with engine.connect() as connection:
        connection.exec_driver_sql("PRAGMA foreign_keys=OFF")
        connection.commit()
        try:
            with connection.begin():
                connection.exec_driver_sql(
                    """
                    CREATE TABLE users_auth_migration (
                        id INTEGER NOT NULL PRIMARY KEY,
                        firebase_uid VARCHAR(128),
                        full_name VARCHAR(120),
                        email VARCHAR(320),
                        password_hash VARCHAR(255),
                        created_at DATETIME NOT NULL,
                        updated_at DATETIME,
                        terms_accepted_at DATETIME,
                        UNIQUE (firebase_uid),
                        UNIQUE (email)
                    )
                    """
                )
                target_columns = ", ".join(expressions)
                source_expressions = ", ".join(expressions.values())
                connection.exec_driver_sql(
                    f"INSERT INTO users_auth_migration ({target_columns}) "
                    f"SELECT {source_expressions} FROM users"
                )
                connection.exec_driver_sql("DROP TABLE users")
                connection.exec_driver_sql("ALTER TABLE users_auth_migration RENAME TO users")
                connection.exec_driver_sql(
                    "CREATE INDEX ix_users_firebase_uid ON users (firebase_uid)"
                )
                connection.exec_driver_sql("CREATE INDEX ix_users_email ON users (email)")
        finally:
            connection.exec_driver_sql("PRAGMA foreign_keys=ON")
            connection.commit()
