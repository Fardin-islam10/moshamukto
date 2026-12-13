"""Areas a report can belong to."""

from fastapi import APIRouter

from app.db import Database

router = APIRouter(prefix="/areas", tags=["areas"])


@router.get("")
def list_areas(db: Database) -> list[str]:
    """Area ids. The frontend translates them into English or Bangla names."""
    return [row["id"] for row in db.execute("select id from areas order by id")]
