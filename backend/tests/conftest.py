"""Database tests need TEST_DATABASE_URL, pointing at a throwaway database.

They delete and rebuild its public schema, so never point it at real data.
Without the variable those tests are skipped.
"""

import os

import psycopg
import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app
from app.migrate import migrate


@pytest.fixture(scope="session")
def database_url() -> str:
    url = os.environ.get("TEST_DATABASE_URL")
    if not url:
        pytest.skip("TEST_DATABASE_URL is not set")
    # Safety: refuse to wipe anything that is not clearly a test database.
    if not psycopg.conninfo.conninfo_to_dict(url).get("dbname", "").endswith("_test"):
        pytest.exit("TEST_DATABASE_URL must name a database ending in _test", returncode=2)
    with psycopg.connect(url) as conn:
        conn.execute("drop schema public cascade")
        conn.execute("create schema public")
    migrate(url)
    return url


@pytest.fixture
def db(database_url):
    """A connection whose changes are undone after each test."""
    with psycopg.connect(database_url) as conn:
        yield conn
        conn.rollback()


@pytest.fixture
def client(database_url):
    settings = Settings(_env_file=None, database_url=database_url, allowed_origins="https://app.example")
    with TestClient(create_app(settings)) as test_client:
        yield test_client
