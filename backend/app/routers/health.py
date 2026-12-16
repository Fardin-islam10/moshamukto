"""Checks used by the hosting platform and before a demo."""

from fastapi import APIRouter, BackgroundTasks, Request

from app.db import Database

router = APIRouter(tags=["health"])


@router.get("/health")
def health() -> dict[str, str]:
    """The server is running. Does not touch the database."""
    return {"status": "ok"}


# Separate from /health on purpose: the hosting platform calls /health all day,
# which would never let the free AI server sleep and would use up its free hours.
@router.post("/wake", status_code=202)
def wake(request: Request, background: BackgroundTasks) -> dict[str, str]:
    """Someone opened the report form, so start the AI service too."""
    background.add_task(request.app.state.screener.wake)
    return {"status": "ok"}


@router.get("/health/ready")
def ready(db: Database) -> dict[str, str]:
    """The server can also reach the database (503 if it cannot)."""
    db.execute("select 1")
    return {"status": "ready"}
