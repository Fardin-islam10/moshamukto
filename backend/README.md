# MoshaMukto API

The FastAPI backend, started on 12 December 2026 during the Aethermind build phase.

**Working now:** health checks, the list of areas, the database schema and a migration runner.
**Not built yet:** reports, photo upload, staff sign-in, AI. The live website does not use this API yet.

## Run locally

You need Python 3.13 and a PostgreSQL database (Supabase works).

```powershell
cd backend
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements-dev.txt
copy .env.example .env        # then fill in DATABASE_URL
.venv\Scripts\python -m app.migrate
.venv\Scripts\python -m uvicorn app.main:app --reload
```

Interactive API docs: <http://localhost:8000/docs>

| Endpoint | Purpose |
|---|---|
| `GET /health` | The server is running |
| `GET /health/ready` | The server can reach the database (503 if not) |
| `GET /api/v1/areas` | Area ids for the report form |

## Structure

| Path | Contents |
|---|---|
| `app/main.py` | Creates the app |
| `app/config.py` | Settings from environment variables |
| `app/db.py` | Connection pool; one transaction per request |
| `app/domain.py` | Allowed values and report status rules |
| `app/migrate.py`, `migrations/` | Database schema, applied in order and only once |
| `app/routers/` | API endpoints |

## Tests

```powershell
.venv\Scripts\python -m pytest
```

Tests that need a database are skipped unless `TEST_DATABASE_URL` is set. Those tests **erase that database**, so its name must end in `_test`.
