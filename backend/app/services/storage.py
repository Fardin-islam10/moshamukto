"""Private photo storage in Supabase."""

import logging
import uuid
from collections.abc import Iterator
from contextlib import contextmanager

import httpx
from fastapi import HTTPException, Response

from app.config import Settings

logger = logging.getLogger(__name__)


class StorageError(RuntimeError):
    """Photo storage is not set up or did not accept the request."""


class PhotoStorage:
    def __init__(self, settings: Settings) -> None:
        self.bucket = settings.photo_bucket
        self._client: httpx.Client | None = None
        if settings.supabase_url and settings.supabase_secret_key:
            self._client = httpx.Client(
                base_url=f"{settings.supabase_url.rstrip('/')}/storage/v1",
                headers={"apikey": settings.supabase_secret_key.get_secret_value()},
                timeout=20,
            )

    def _request(self, method: str, path: str, **kwargs) -> httpx.Response:
        if self._client is None:
            raise StorageError("storage is not configured")
        try:
            response = self._client.request(method, path, **kwargs)
            response.raise_for_status()
        except httpx.HTTPError as error:
            raise StorageError(f"storage request failed: {type(error).__name__}") from error
        return response

    def create_bucket(self) -> bool:
        """Create the private bucket. Returns False when it already exists."""
        existing = {bucket["id"] for bucket in self._request("GET", "/bucket").json()}
        if self.bucket in existing:
            return False
        self._request(
            "POST",
            "/bucket",
            json={
                "id": self.bucket,
                "name": self.bucket,
                "public": False,
                "allowed_mime_types": ["image/jpeg"],
            },
        )
        return True

    def save(self, key: str, photo: bytes) -> None:
        self._request(
            "POST", f"/object/{self.bucket}/{key}", content=photo, headers={"Content-Type": "image/jpeg"}
        )

    def load(self, key: str) -> bytes:
        return self._request("GET", f"/object/{self.bucket}/{key}").content

    def delete(self, key: str) -> None:
        self._request("DELETE", f"/object/{self.bucket}/{key}")

    def close(self) -> None:
        if self._client:
            self._client.close()


@contextmanager
def stored_photo(storage: PhotoStorage, kind: str, photo: bytes) -> Iterator[str]:
    """Save a photo and give its key. If the work that needs it fails, remove it again."""
    key = f"{kind}-{uuid.uuid4()}.jpg"
    try:
        storage.save(key, photo)
    except StorageError as error:
        logger.error("Photo not saved: %s", error)
        raise HTTPException(503, "photo_storage_unavailable") from error
    try:
        yield key
    except Exception:
        try:
            storage.delete(key)
        except StorageError:
            logger.error("Unused photo %s could not be deleted", key)
        raise


def photo_response(storage: PhotoStorage, key: str | None) -> Response:
    """A private photo for someone who was allowed to ask for it."""
    if key is None:
        raise HTTPException(404, "photo_not_found")
    try:
        photo = storage.load(key)
    except StorageError as error:
        logger.error("Photo not loaded: %s", error)
        raise HTTPException(503, "photo_storage_unavailable") from error
    # The browser must not keep a copy after the person leaves.
    return Response(photo, media_type="image/jpeg", headers={"Cache-Control": "no-store"})
