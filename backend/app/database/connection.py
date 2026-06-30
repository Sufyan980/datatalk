"""
Database connection setup.
This file sets up TWO separate connections:
1. The main connection (existing) - used for normal app data (users, datasets
   metadata, file uploads). Has full read/write access.
2. The read-only connection (new) - used ONLY to execute AI-generated SQL
   queries against user dataset tables. Uses the dedicated `datatalk_readonly`
   Postgres role, which physically cannot run INSERT/UPDATE/DELETE/DROP -
   this is enforced at the database level, not just in application code.
"""

import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")
READONLY_DATABASE_URL = os.getenv("READONLY_DATABASE_URL")

if not DATABASE_URL:
    raise ValueError(
        "DATABASE_URL not found in .env file! "
        "Check that backend/.env contains: DATABASE_URL=postgresql://..."
    )

if not READONLY_DATABASE_URL:
    raise ValueError(
        "READONLY_DATABASE_URL not found in .env file! "
        "Check that backend/.env contains: READONLY_DATABASE_URL=postgresql://datatalk_readonly:..."
    )

# Main engine - full read/write access, used for app data (users, datasets, auth)
engine = create_engine(DATABASE_URL, pool_pre_ping=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# Read-only engine - used exclusively for executing AI-generated SELECT queries
# against user dataset tables. Even if every application-level check somehow
# failed, this database role cannot perform destructive operations.
readonly_engine = create_engine(READONLY_DATABASE_URL, pool_pre_ping=True)
ReadOnlySessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=readonly_engine)


def get_db():
    """FastAPI dependency - gives each request a normal read/write session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def get_readonly_db():
    """
    FastAPI dependency - gives each request a READ-ONLY session, backed by
    the datatalk_readonly Postgres role. Use this only for executing
    AI-generated queries, never for normal app writes.
    """
    db = ReadOnlySessionLocal()
    try:
        yield db
    finally:
        db.close()

        