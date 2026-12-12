"""Apply new files from migrations/ in order: python -m app.migrate"""

import sys

import psycopg

from app.config import BACKEND_DIR, get_settings


def migrate(database_url: str) -> list[str]:
    """Run each migration once and return the names of those applied now."""
    applied_now = []
    # One transaction: if any file fails, nothing is changed.
    with psycopg.connect(database_url) as conn:
        conn.execute("select pg_advisory_xact_lock(20261212)")  # one migration run at a time
        conn.execute(
            "create table if not exists schema_migrations ("
            "name text primary key, applied_at timestamptz not null default now())"
        )
        conn.execute("alter table schema_migrations enable row level security")
        done = {row[0] for row in conn.execute("select name from schema_migrations")}
        for path in sorted((BACKEND_DIR / "migrations").glob("*.sql")):
            if path.name in done:
                continue
            conn.execute(path.read_text(encoding="utf-8"))
            conn.execute("insert into schema_migrations (name) values (%s)", (path.name,))
            applied_now.append(path.name)
    return applied_now


if __name__ == "__main__":
    url = get_settings().database_url
    if url is None:
        sys.exit("DATABASE_URL is not set. Copy .env.example to .env and fill it in.")
    print("Applied:", ", ".join(migrate(url.get_secret_value())) or "nothing new")
