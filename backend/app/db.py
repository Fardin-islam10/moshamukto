"""PostgreSQL access: one connection pool shared by the whole app."""

from collections.abc import Iterator
from contextlib import contextmanager
from typing import Annotated

from fastapi import Depends, HTTPException, Request
from psycopg import Connection, OperationalError
from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

from app.config import Settings


def create_pool(settings: Settings) -> ConnectionPool | None:
    """Build the pool, or return None when no database is configured yet."""
    if settings.database_url is None:
        return None
    return ConnectionPool(
        settings.database_url.get_secret_value(),
        min_size=1,
        max_size=5,  # free database plans allow few connections
        timeout=5,
        kwargs={"row_factory": dict_row},
        # Replace connections the database closed while the app was idle.
        check=ConnectionPool.check_connection,
        open=False,
    )


@contextmanager
def transaction(pool: ConnectionPool | None) -> Iterator[Connection]:
    """One connection in a transaction: commits on success, rolls back on error.

    A status change and its history row are therefore always saved together.
    """
    if pool is None:
        raise HTTPException(503, "database_unavailable")
    try:
        with pool.connection() as conn:
            yield conn
    except OperationalError as error:  # includes waiting too long for a connection
        raise HTTPException(503, "database_unavailable") from error


def get_db(request: Request) -> Iterator[Connection]:
    with transaction(request.app.state.pool) as conn:
        yield conn


# scope="function" commits before the response is sent, so a client is never
# told that something was saved when the commit then fails.
Database = Annotated[Connection, Depends(get_db, scope="function")]
