"""PostgreSQL access: one connection pool shared by the whole app."""

from collections.abc import Iterator

from fastapi import HTTPException, Request
from psycopg import Connection
from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool, PoolTimeout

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


def get_db(request: Request) -> Iterator[Connection]:
    """Give a route one connection inside a transaction.

    The transaction commits when the route succeeds and rolls back when it
    raises, so a status change and its history row are always saved together.
    """
    pool: ConnectionPool | None = request.app.state.pool
    if pool is None:
        raise HTTPException(503, "Database is not configured")
    try:
        conn = pool.getconn()
    except PoolTimeout as error:
        raise HTTPException(503, "Database is not available") from error
    try:
        with conn.transaction():
            yield conn
    finally:
        pool.putconn(conn)
