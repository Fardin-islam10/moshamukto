# MoshaMukto API

The FastAPI backend, started on 12 December 2026 during the Aethermind build phase.

**Working now:** sending a report with a photo, private tracking codes, the public map and the list of areas.
**Not built yet:** staff sign-in, reviews, actions, AI.

The website's report form, tracking page and public map use this API.

**Online:** [moshamukto-api.onrender.com/docs](https://moshamukto-api.onrender.com/docs). It runs on Render's free plan, which sleeps after 15 idle minutes, so the first request can take about a minute. The settings are in [`render.yaml`](../render.yaml), and every push to `main` deploys again.

## Run locally

You need Python 3.13 and a PostgreSQL database (Supabase works).

```powershell
cd backend
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements-dev.txt
copy .env.example .env        # then fill it in
.venv\Scripts\python -m app.migrate
.venv\Scripts\python -m app.setup_storage
.venv\Scripts\python -m uvicorn app.main:app --reload
```

Interactive API docs: <http://localhost:8000/docs>

| Endpoint | Purpose |
|---|---|
| `GET /health` | The server is running |
| `GET /health/ready` | The server can reach the database (503 if not) |
| `GET /api/v1/areas` | Area ids for the report form |
| `POST /api/v1/reports` | Send a report (form data: `photo`, `siteType`, `lat`, `lng`, optional `area` and `description`). Returns a tracking code, shown once |
| `POST /api/v1/track` | Status and dates of one report, given `{"trackingCode": "..."}` |
| `GET /api/v1/map` | Verified reports only, rounded to about 100 m |

Errors return a code such as `photo_invalid`, which the frontend translates.

## Privacy

- Photos are re-encoded before storage, which removes GPS position, phone model and other hidden details.
- Photos are kept in a private bucket. No endpoint shows them until face blurring is built.
- Only a hash of each tracking code is stored, so a lost code cannot be recovered.
- Visitor addresses are used only in memory, to limit spam.

## Structure

| Path | Contents |
|---|---|
| `app/main.py` | Creates the app |
| `app/config.py` | Settings from environment variables |
| `app/db.py` | Connection pool; one transaction per request |
| `app/domain.py` | Allowed values and report status rules |
| `app/migrate.py`, `migrations/` | Database schema, applied in order and only once |
| `app/routers/` | API endpoints |
| `app/schemas.py` | Request and response shapes |
| `app/services/` | Photo cleaning, storage, tracking codes |
| `app/limits.py` | Rate and upload size limits |
| `app/setup_storage.py` | Creates the private photo bucket |

## Tests

```powershell
.venv\Scripts\python -m pytest
```

Tests that need a database are skipped unless `TEST_DATABASE_URL` is set. Those tests **erase that database**, so its name must end in `_test`.
