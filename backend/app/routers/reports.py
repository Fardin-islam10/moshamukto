"""What residents can do: send a report, follow it, and see the public map.

Error details are codes such as "photo_invalid". The frontend translates them
into English or Bangla.
"""

import logging
import uuid
from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, File, Form, HTTPException, Request, Response, UploadFile
from psycopg import Connection
from psycopg.errors import ForeignKeyViolation

from app.db import Database, transaction
from app.domain import PUBLIC_STATUSES, RESIDENT_CLEAN_UP_STATUSES
from app.limits import visitor_address
from app.schemas import (
    AnswerRequest,
    CleanUp,
    MapReport,
    PhotoCheck,
    ReportCreated,
    ResidentCleanUp,
    SiteType,
    StatusChange,
    TrackedReport,
    TrackRequest,
)
from app.services.photos import read_photo
from app.services.screening import CHECK_SECONDS, SEND_SECONDS, PhotoScreener, save_result, screen_report
from app.services.storage import PhotoStorage, StorageError, photo_response, stored_photo
from app.services.tracking import hash_code, new_code

logger = logging.getLogger(__name__)
router = APIRouter(tags=["residents"])

MAX_NOTE_LENGTH = 500
MAX_RESIDENT_CLEAN_UPS = 5  # photos one report may collect


@router.post("/photos/check")
def check_photo(request: Request, photo: Annotated[UploadFile, File()]) -> PhotoCheck:
    """Tell the resident early whether a photo will be accepted. Nothing is saved."""
    request.app.state.check_limiter.check(visitor_address(request))
    screening = request.app.state.screener.try_screen(read_photo(photo), CHECK_SECONDS)
    if screening is None:
        return PhotoCheck(result="not_screened")
    return PhotoCheck(result="accepted" if screening.qualifies else "unsure" if screening.unsure else "rejected")


@router.post("/reports", status_code=201)
def create_report(
    request: Request,
    background: BackgroundTasks,
    photo: Annotated[UploadFile, File()],
    site_type: Annotated[SiteType, Form(alias="siteType")],
    # A box around Bangladesh, so obviously wrong positions are refused.
    lat: Annotated[float, Form(ge=20.3, le=26.8)],
    lng: Annotated[float, Form(ge=87.9, le=92.8)],
    area: Annotated[str | None, Form()] = None,
    description: Annotated[str, Form()] = "",
) -> ReportCreated:
    """Save a new report and return its private tracking code.

    The photo is screened here too, whatever the form did, and refused when the
    AI recognises nothing in it. When the AI is not sure, or gives no answer, the
    report is saved and a person decides.
    """
    request.app.state.report_limiter.check(visitor_address(request))

    # Browsers send line breaks as two characters, but the form counts them as one.
    note = description.replace("\r\n", "\n").replace("\x00", "").strip()
    if len(note) > MAX_NOTE_LENGTH:
        raise HTTPException(422, "note_too_long")
    cleaned = read_photo(photo)
    screener: PhotoScreener = request.app.state.screener
    screening = screener.try_screen(cleaned, SEND_SECONDS)
    if screening and not (screening.qualifies or screening.unsure):
        raise HTTPException(422, "photo_not_recognised")

    storage: PhotoStorage = request.app.state.storage
    report_id = uuid.uuid4()
    photo_key = f"{report_id}.jpg"
    try:
        storage.save(photo_key, cleaned)
    except StorageError as error:
        logger.error("Photo not saved: %s", error)
        raise HTTPException(503, "photo_storage_unavailable") from error

    # The slow upload is finished, so a database connection is needed only briefly.
    code = new_code()
    try:
        with transaction(request.app.state.pool) as db:
            report = db.execute(
                """
                insert into reports (id, tracking_hash, lat, lng, site_type, description, area_id, photo_key)
                values (%s, %s, %s, %s, %s, %s, %s, %s)
                returning reference, status, created_at
                """,
                (report_id, hash_code(code), lat, lng, site_type, note, area or None, photo_key),
            ).fetchone()
            db.execute(
                "insert into status_history (report_id, to_status, changed_at) values (%s, %s, %s)",
                (report_id, report["status"], report["created_at"]),
            )
    except Exception as error:
        # The report was not saved, so do not keep a photo nobody can find.
        try:
            storage.delete(photo_key)
        except StorageError:
            logger.error("Unused photo %s could not be deleted", photo_key)
        if isinstance(error, ForeignKeyViolation):
            raise HTTPException(422, "area_unknown") from error
        raise
    # Both run after the answer is sent, so the resident waits no longer.
    if screening:
        background.add_task(save_result, request.app.state.pool, report_id, screening)
    else:
        background.add_task(screen_report, screener, request.app.state.pool, report_id, cleaned)
    return ReportCreated(tracking_code=code, **report)


# POST rather than GET, so the private code never appears in a web address,
# where browser history and server logs would keep it.
@router.post("/track")
def track_report(request: Request, body: TrackRequest, db: Database) -> TrackedReport:
    """Show the progress of one report. Never returns the resident's photo, note or position."""
    request.app.state.track_limiter.check(visitor_address(request))
    return tracked(db, find_report(db, body.tracking_code))


@router.post("/track/photo", response_class=Response)
def clean_up_photo(request: Request, body: TrackRequest, db: Database) -> Response:
    """The photo an officer took after the latest clean-up."""
    request.app.state.track_limiter.check(visitor_address(request))
    action = last_clean_up(db, find_report(db, body.tracking_code)["id"])
    return photo_response(request.app.state.storage, action and action["after_photo_key"])


@router.post("/track/answer")
def answer_clean_up(request: Request, body: AnswerRequest, db: Database) -> TrackedReport:
    """The resident says whether the site is clean now, once for each clean-up.

    "Not clean" sends the report back to the officers as verified, because a
    reviewer has already confirmed the site: it only needs another action.
    """
    request.app.state.track_limiter.check(visitor_address(request))
    report = find_report(db, body.tracking_code, lock=True)
    action = last_clean_up(db, report["id"])
    if report["status"] != "resolved" or action is None or action["resident_answer"]:
        raise HTTPException(409, "answer_not_allowed")
    db.execute(
        "update actions set resident_answer = %s, answered_at = now() where id = %s", (body.answer, action["id"])
    )
    if body.answer == "not_clean":
        db.execute("update reports set status = 'verified' where id = %s", (report["id"],))
        db.execute(
            "insert into status_history (report_id, from_status, to_status) values (%s, 'resolved', 'verified')",
            (report["id"],),
        )
    return tracked(db, find_report(db, body.tracking_code))


@router.post("/track/clean-up")
def send_resident_clean_up(
    request: Request,
    tracking_code: Annotated[str, Form(alias="trackingCode", min_length=1, max_length=40)],
    photo: Annotated[UploadFile, File()],
    db: Database,
) -> TrackedReport:
    """The resident cleared the place and sends a photo. A reviewer decides if it is clean."""
    request.app.state.check_limiter.check(visitor_address(request))
    report = find_report(db, tracking_code, lock=True)
    sent = db.execute(
        "select count(*) as photos, count(*) filter (where decision is null) as waiting"
        " from resident_clean_ups where report_id = %s",
        (report["id"],),
    ).fetchone()
    if (
        report["status"] not in RESIDENT_CLEAN_UP_STATUSES
        or sent["waiting"]
        or sent["photos"] >= MAX_RESIDENT_CLEAN_UPS
    ):
        raise HTTPException(409, "clean_up_not_allowed")
    with stored_photo(request.app.state.storage, "resident", read_photo(photo)) as photo_key:
        db.execute("insert into resident_clean_ups (report_id, photo_key) values (%s, %s)", (report["id"], photo_key))
        return tracked(db, report)


def find_report(db: Connection, code: str, lock: bool = False) -> dict:
    """The report a code belongs to.

    When staff joined it to an earlier report of the same place, the id and
    status are those of the main report, so the resident follows the real work.
    """
    report = db.execute(
        """
        select main.id, own.reference, own.site_type, own.area_id as area, main.status, own.created_at,
               own.duplicate_of is not null as shared
        from reports own join reports main on main.id = coalesce(own.duplicate_of, own.id)
        where own.tracking_hash = %s
        """
        + (" for update of main" if lock else ""),
        (hash_code(code),),
    ).fetchone()
    if report is None:
        raise HTTPException(404, "report_not_found")
    return report


def last_clean_up(db: Connection, report_id: uuid.UUID) -> dict | None:
    return db.execute(
        """
        select id, completed_at, after_photo_key, resident_answer from actions
        where report_id = %s and status = 'done' order by completed_at desc limit 1
        """,
        (report_id,),
    ).fetchone()


def tracked(db: Connection, report: dict) -> TrackedReport:
    """Only what a resident may see: no staff names, notes or exact position."""
    history = db.execute(
        "select to_status as status, changed_at from status_history where report_id = %s order by changed_at, id",
        (report["id"],),
    ).fetchall()
    if report["shared"]:
        # The main report was received earlier, but this resident cares about their own.
        history = [{"status": "submitted", "changed_at": report["created_at"]}] + [
            change for change in history if change["status"] != "submitted"
        ]
    action = last_clean_up(db, report["id"])
    own_work = db.execute(
        "select sent_at, decision from resident_clean_ups where report_id = %s order by sent_at desc limit 1",
        (report["id"],),
    ).fetchone()
    return TrackedReport(
        **{key: value for key, value in report.items() if key != "id"},
        history=[StatusChange(**change) for change in history],
        resident_clean_up=own_work and ResidentCleanUp(**own_work),
        clean_up=action
        and CleanUp(
            completed_at=action["completed_at"],
            has_photo=action["after_photo_key"] is not None,
            answer=action["resident_answer"],
        ),
    )


@router.get("/map")
def public_map(db: Database) -> list[MapReport]:
    """Verified reports only, with positions rounded to about 100 m and dates to the day."""
    rows = db.execute(
        """
        select round(lat::numeric, 3)::float8 as lat, round(lng::numeric, 3)::float8 as lng,
               site_type, area_id as area, status, is_sample,
               (created_at at time zone 'Asia/Dhaka')::date as reported_on,
               case when status = 'resolved' then (
                   select (max(changed_at) at time zone 'Asia/Dhaka')::date
                   from status_history where report_id = reports.id and to_status = 'resolved'
               ) end as cleaned_on,
               1 + (select count(*) from reports other where other.duplicate_of = reports.id) as reports
        from reports where status = any(%s) and duplicate_of is null order by created_at desc limit 1000
        """,
        (list(PUBLIC_STATUSES),),
    )
    return [MapReport(**row) for row in rows]
