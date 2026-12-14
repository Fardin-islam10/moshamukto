"""Database tests need TEST_DATABASE_URL, pointing at a throwaway database.

They delete and rebuild its public schema, so never point it at real data.
Without the variable those tests are skipped. Photo storage is always replaced
by a fake in memory, so tests never touch Supabase.
"""

import os
from io import BytesIO

import psycopg
import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app.config import Settings
from app.main import create_app
from app.migrate import migrate
from app.services.storage import StorageError


class FakeStorage:
    def __init__(self) -> None:
        self.photos: dict[str, bytes] = {}
        self.broken = False

    def save(self, key: str, photo: bytes) -> None:
        if self.broken:
            raise StorageError("test")
        self.photos[key] = photo

    def load(self, key: str) -> bytes:
        return self.photos[key]

    def delete(self, key: str) -> None:
        self.photos.pop(key, None)

    def close(self) -> None:
        pass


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
    with psycopg.connect(database_url) as conn:
        conn.execute("truncate reports, staff cascade")
    settings = Settings(_env_file=None, database_url=database_url, allowed_origins="https://app.example")
    app = create_app(settings)
    app.state.storage = FakeStorage()
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def photo() -> bytes:
    """A JPEG carrying the hidden details a phone would add, including GPS."""
    image = Image.new("RGB", (800, 600), "steelblue")
    exif = Image.Exif()
    exif[0x010F] = "SecretPhoneMaker"
    exif[0x0112] = 6  # stored sideways
    exif.get_ifd(0x8825).update({1: "N", 2: (23.0, 47.0, 24.0), 3: "E", 4: (90.0, 23.0, 24.0)})
    output = BytesIO()
    image.save(output, "JPEG", exif=exif)
    return output.getvalue()
