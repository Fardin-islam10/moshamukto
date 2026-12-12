"""Areas a report can belong to."""

from typing import Annotated

from fastapi import APIRouter, Depends
from psycopg import Connection

from app.db import get_db

router = APIRouter(prefix="/areas", tags=["areas"])


@router.get("")
def list_areas(db: Annotated[Connection, Depends(get_db)]) -> list[str]:
    """Area ids. The frontend translates them into English or Bangla names."""
    return [row["id"] for row in db.execute("select id from areas order by id")]
