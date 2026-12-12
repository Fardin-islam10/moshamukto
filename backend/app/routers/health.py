"""Checks used by the hosting platform and before a demo."""

from typing import Annotated

from fastapi import APIRouter, Depends
from psycopg import Connection

from app.db import get_db

router = APIRouter(tags=["health"])


@router.get("/health")
def health() -> dict[str, str]:
    """The server is running. Does not touch the database."""
    return {"status": "ok"}


@router.get("/health/ready")
def ready(db: Annotated[Connection, Depends(get_db)]) -> dict[str, str]:
    """The server can also reach the database (503 if it cannot)."""
    db.execute("select 1")
    return {"status": "ready"}
