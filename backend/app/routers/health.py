"""Checks used by the hosting platform and before a demo."""

from fastapi import APIRouter

from app.db import Database

router = APIRouter(tags=["health"])


@router.get("/health")
def health() -> dict[str, str]:
    """The server is running. Does not touch the database."""
    return {"status": "ok"}


@router.get("/health/ready")
def ready(db: Database) -> dict[str, str]:
    """The server can also reach the database (503 if it cannot)."""
    db.execute("select 1")
    return {"status": "ready"}
