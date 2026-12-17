# MoshaMukto API

The FastAPI backend, started on 12 December 2026 during the Aethermind build phase.

**Working now:** sending a report with a photo, private tracking codes, the public map, staff sign-in, reviews and clean-up actions. New photos are sent to the separate [photo screening service](../ai-service/README.md) when `AI_SERVICE_URL` is set.

The website's report form, tracking page, public map and staff area use this API.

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
| `POST /wake` | Wakes the photo screening service when someone opens the report form |
| `GET /api/v1/areas` | Area ids for the report form |
| `POST /api/v1/photos/check` | Ask the AI about a photo before sending: `accepted`, `rejected` or `not_screened`. Nothing is saved |
| `POST /api/v1/reports` | Send a report (form data: `photo`, `siteType`, `lat`, `lng`, optional `area` and `description`). Returns a tracking code, shown once. Refused with `photo_not_recognised` when the AI recognises nothing in the photo |
| `POST /api/v1/track` | Status, dates and latest clean-up of one report, given `{"trackingCode": "..."}` |
| `POST /api/v1/track/photo` | The officer's photo of the latest clean-up, given the tracking code |
| `POST /api/v1/track/answer` | The resident's `answer`, `clean` or `not_clean`, once for each clean-up. `not_clean` makes the report verified again |
| `POST /api/v1/track/clean-up` | The resident's own clean-up (form data: `trackingCode`, `photo`), until an officer has the job. It waits for a reviewer and closes nothing by itself |
| `GET /api/v1/map` | Verified reports only, rounded to about 100 m, with the day of the report and of the clean-up but never the time. Joined reports count as one place (`reports`) |

Staff endpoints need a Supabase sign-in token (`Authorization: Bearer ...`):

| Endpoint | Role | Purpose |
|---|---|---|
| `GET /api/v1/staff/me` | any | Who is signed in |
| `GET /api/v1/staff/reports` | any | The newest 500 reports, with exact positions, photo screening, actions and history |
| `GET /api/v1/staff/reports/{id}/photo` | any | The private photo |
| `GET /api/v1/staff/officers` | any | People an action can be assigned to |
| `POST /api/v1/staff/reports/{id}/reviews` | reviewer | Start a review, verify, reject or ask for a follow-up |
| `POST /api/v1/staff/reports/{id}/actions` | officer | Assign an action |
| `PATCH /api/v1/staff/actions/{id}` | officer | Mark it in progress |
| `POST /api/v1/staff/actions/{id}/finish` | officer | Finish it with a `photo` taken after the work; this resolves the report |
| `GET /api/v1/staff/actions/{id}/photo` | any | The private photo taken after the work |
| `GET /api/v1/staff/resident-clean-ups/{id}/photo` | any | The private photo a resident took after clearing the place |
| `POST /api/v1/staff/resident-clean-ups/{id}/decision` | reviewer | `confirmed` resolves the report; `not_enough` keeps it open |
| `POST /api/v1/staff/reports/{id}/duplicate` | reviewer | Join a report to another one about the same place (`of`, at most 100 m away), or separate them again (`of: null`) |

Admins can do everything.

Errors return a code such as `photo_invalid`, which the frontend translates.

## Staff accounts

1. Create the account in Supabase: **Authentication → Users → Add user**. Public sign-up is turned off.
2. Add it to the staff list: `.venv\Scripts\python -m app.add_staff EMAIL ROLE "Display name"`, where the role is `reviewer`, `officer` or `admin`.

A Supabase account that is not on the staff list gets no access. To remove someone, set `is_active` to false in the `staff` table; it takes effect at their next request.

## Privacy

- Photos are re-encoded before storage, which removes GPS position, phone model and other hidden details.
- The photo screening service receives only the cleaned photo, and does not store it.
- Photos are kept in a private bucket. Only signed-in staff can see them. Faces are not blurred yet.
- Only a hash of each tracking code is stored, so a lost code cannot be recovered.
- Visitor addresses are used only in memory, to limit spam.

## Structure

| Path | Contents |
|---|---|
| `app/main.py` | Creates the app |
| `app/config.py` | Settings from environment variables |
| `app/auth.py` | Checks sign-in tokens and roles |
| `app/db.py` | Connection pool; one transaction per request |
| `app/domain.py` | Allowed values and report status rules |
| `app/migrate.py`, `migrations/` | Database schema, applied in order and only once |
| `app/routers/` | API endpoints |
| `app/schemas.py` | Request and response shapes |
| `app/services/` | Photo cleaning, storage, photo screening, tracking codes |
| `app/limits.py` | Rate and upload size limits |
| `app/setup_storage.py` | Creates the private photo bucket |

## Tests

```powershell
.venv\Scripts\python -m pytest
```

Tests that need a database are skipped unless `TEST_DATABASE_URL` is set. Those tests **erase that database**, so its name must end in `_test`.
