"""What signed-in staff can do: see reports, review them and track clean-ups."""

from math import cos, hypot, radians
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, File, HTTPException, Request, Response, UploadFile
from psycopg import Connection

from app.auth import AnyStaff, Officer, Reviewer, Staff
from app.db import Database
from app.domain import RESIDENT_CLEAN_UP_STATUSES, can_transition
from app.schemas import (
    ActionUpdate,
    AssignRequest,
    CleanUpDecision,
    DuplicateRequest,
    ReviewRequest,
    StaffMember,
    StaffReport,
)
from app.services.photos import read_photo
from app.services.storage import photo_response, stored_photo

router = APIRouter(prefix="/staff", tags=["staff"])

REPORT_COLUMNS = """
    id, reference, lat, lng, site_type, area_id as area, description, status,
    photo_key is not null as has_photo, is_sample, created_at,
    (select main.reference from reports main where main.id = reports.duplicate_of) as duplicate_of
"""


def with_details(db: Connection, reports: list[dict]) -> list[StaffReport]:
    """Add each report's screening, actions and history, using one query for each."""
    by_id = {report["id"]: report | {"screening": None, "actions": [], "history": [], "resident_clean_ups": []} for report in reports}
    ids = list(by_id)
    for row in db.execute(
        """
        select distinct on (report_id) report_id, not abstained as flagged, threshold, model_version, detections
        from ai_assessments where report_id = any(%s) order by report_id, created_at desc
        """,
        (ids,),
    ):
        by_id[row.pop("report_id")]["screening"] = row
    for row in db.execute(
        """
        select a.report_id, a.id, a.action_type, s.display_name as assigned_to, a.status, a.created_at, a.completed_at,
               a.after_photo_key is not null as has_photo, a.resident_answer
        from actions a join staff s on s.id = a.assigned_to
        where a.report_id = any(%s) order by a.created_at
        """,
        (ids,),
    ):
        by_id[row.pop("report_id")]["actions"].append(row)
    for row in db.execute(
        """
        select h.report_id, h.to_status as status, h.changed_at, s.display_name as changed_by, h.note
        from status_history h left join staff s on s.id = h.changed_by
        where h.report_id = any(%s) order by h.changed_at, h.id
        """,
        (ids,),
    ):
        by_id[row.pop("report_id")]["history"].append(row)
    for row in db.execute(
        "select report_id, id, sent_at, decision from resident_clean_ups where report_id = any(%s) order by sent_at",
        (ids,),
    ):
        by_id[row.pop("report_id")]["resident_clean_ups"].append(row)
    return [StaffReport(**report) for report in by_id.values()]


def load_report(db: Connection, report_id: UUID) -> StaffReport:
    return with_details(db, db.execute(f"select {REPORT_COLUMNS} from reports where id = %s", (report_id,)).fetchall())[0]


def change_status(db: Connection, report_id: UUID, following: str, staff: Staff, note: str = "") -> None:
    """Move a report one step and record who did it.

    "for update" makes a second person wait until the first has finished, and
    then see the new status, so two people cannot overwrite each other.
    """
    report = db.execute("select status, duplicate_of from reports where id = %s for update", (report_id,)).fetchone()
    if report is None:
        raise HTTPException(404, "report_not_found")
    if report["duplicate_of"] or not can_transition(report["status"], following):
        raise HTTPException(409, "status_not_allowed")
    record_status(db, report_id, report["status"], following, staff, note)


def record_status(db: Connection, report_id: UUID, current: str, following: str, staff: Staff, note: str = "") -> None:
    db.execute("update reports set status = %s where id = %s", (following, report_id))
    db.execute(
        "insert into status_history (report_id, from_status, to_status, changed_by, note) values (%s, %s, %s, %s, %s)",
        (report_id, current, following, staff.id, note),
    )


@router.get("/me")
def me(staff: AnyStaff) -> StaffMember:
    return StaffMember(id=staff.id, display_name=staff.display_name, role=staff.role)


@router.get("/officers")
def list_officers(staff: AnyStaff, db: Database) -> list[StaffMember]:
    """People a clean-up can be assigned to."""
    rows = db.execute(
        "select id, display_name, role from staff where is_active and role in ('officer', 'admin') order by role desc, display_name"
    )
    return [StaffMember(**row) for row in rows]


@router.get("/reports")
def list_reports(staff: AnyStaff, db: Database) -> list[StaffReport]:
    """The newest 500 reports, with exact positions."""
    return with_details(
        db, db.execute(f"select {REPORT_COLUMNS} from reports order by created_at desc, id limit 500").fetchall()
    )


@router.get("/reports/{report_id}/photo", response_class=Response)
def report_photo(report_id: UUID, request: Request, staff: AnyStaff, db: Database) -> Response:
    report = db.execute("select photo_key from reports where id = %s", (report_id,)).fetchone()
    return photo_response(request.app.state.storage, report and report["photo_key"])


@router.post("/reports/{report_id}/reviews")
def review_report(report_id: UUID, body: ReviewRequest, staff: Reviewer, db: Database) -> StaffReport:
    change_status(db, report_id, body.status, staff, body.note.replace("\x00", "").strip())
    return load_report(db, report_id)


@router.post("/reports/{report_id}/actions", status_code=201)
def assign_action(report_id: UUID, body: AssignRequest, staff: Officer, db: Database) -> StaffReport:
    assignee = db.execute(
        "select 1 from staff where id = %s and is_active and role in ('officer', 'admin')", (body.assigned_to,)
    ).fetchone()
    if assignee is None:
        raise HTTPException(422, "assignee_unknown")
    change_status(db, report_id, "action_assigned", staff)
    db.execute(
        "insert into actions (report_id, action_type, assigned_to) values (%s, %s, %s)",
        (report_id, body.action_type, body.assigned_to),
    )
    # An officer takes over, so a resident's photo no longer waits for an answer.
    db.execute(
        "update resident_clean_ups set decision = 'not_enough', decided_at = now(), decided_by = %s"
        " where report_id = %s and decision is null",
        (staff.id, report_id),
    )
    return load_report(db, report_id)


@router.get("/resident-clean-ups/{clean_up_id}/photo", response_class=Response)
def resident_photo(clean_up_id: UUID, request: Request, staff: AnyStaff, db: Database) -> Response:
    """The private photo a resident took after clearing the place."""
    row = db.execute("select photo_key from resident_clean_ups where id = %s", (clean_up_id,)).fetchone()
    return photo_response(request.app.state.storage, row and row["photo_key"])


@router.post("/resident-clean-ups/{clean_up_id}/decision")
def decide_resident_clean_up(clean_up_id: UUID, body: CleanUpDecision, staff: Reviewer, db: Database) -> StaffReport:
    """Confirm that a resident's clean-up worked, which resolves the report, or ask for more."""
    row = db.execute("select report_id from resident_clean_ups where id = %s", (clean_up_id,)).fetchone()
    if row is None:
        raise HTTPException(404, "clean_up_not_found")
    report_id = row["report_id"]
    status = db.execute("select status from reports where id = %s for update", (report_id,)).fetchone()["status"]
    decided = db.execute(
        "update resident_clean_ups set decision = %s, decided_at = now(), decided_by = %s"
        " where id = %s and decision is null returning id",
        (body.decision, staff.id, clean_up_id),
    ).fetchone()
    if decided is None or status not in RESIDENT_CLEAN_UP_STATUSES:
        raise HTTPException(409, "status_not_allowed")
    if body.decision == "confirmed":
        # The reviewer confirms two things at once: it was a possible breeding
        # site, and it is clean now. Both steps go into the history.
        if status != "verified":
            record_status(db, report_id, status, "verified", staff)
        record_status(db, report_id, "verified", "resolved", staff)
    return load_report(db, report_id)


SAME_PLACE_METRES = 100


@router.post("/reports/{report_id}/duplicate")
def join_reports(report_id: UUID, body: DuplicateRequest, staff: Reviewer, db: Database) -> StaffReport:
    """Join a report to an earlier one about the same place, or separate them again."""
    # Locked in a fixed order, so two people joining the same pair cannot block each other.
    rows = db.execute(
        "select id, status, duplicate_of, lat, lng from reports where id = any(%s) order by id for update",
        ([report_id, body.of or report_id],),
    ).fetchall()
    found = {row["id"]: row for row in rows}
    if report_id not in found or (body.of and body.of not in found):
        raise HTTPException(404, "report_not_found")
    report = found[report_id]
    if body.of is None:
        db.execute("update reports set duplicate_of = null where id = %s", (report_id,))
        return load_report(db, report_id)
    main = found[body.of]
    waiting = db.execute(
        "select 1 from resident_clean_ups where report_id = %s and decision is null", (report_id,)
    ).fetchone()
    if (
        body.of == report_id
        or report["duplicate_of"]
        or main["duplicate_of"]
        or report["status"] not in RESIDENT_CLEAN_UP_STATUSES
        or main["status"] in ("rejected", "resolved")
        or waiting
    ):
        raise HTTPException(409, "status_not_allowed")
    if metres_between(report, main) > SAME_PLACE_METRES:
        raise HTTPException(422, "reports_too_far_apart")
    # Reports already joined to this one follow it to the new main report.
    db.execute("update reports set duplicate_of = %s where id = %s or duplicate_of = %s", (body.of, report_id, report_id))
    return load_report(db, report_id)


def metres_between(a: dict, b: dict) -> float:
    """Accurate enough for places a few hundred metres apart."""
    north = (a["lat"] - b["lat"]) * 110_540
    east = (a["lng"] - b["lng"]) * 111_320 * cos(radians(a["lat"]))
    return hypot(north, east)


def lock_action(db: Connection, action_id: UUID, *allowed: str) -> UUID:
    """Hold an action until this request ends, and return its report's id."""
    action = db.execute("select report_id, status from actions where id = %s for update", (action_id,)).fetchone()
    if action is None:
        raise HTTPException(404, "action_not_found")
    if action["status"] not in allowed:
        raise HTTPException(409, "status_not_allowed")
    return action["report_id"]


@router.patch("/actions/{action_id}")
def start_action(action_id: UUID, body: ActionUpdate, staff: Officer, db: Database) -> StaffReport:
    report_id = lock_action(db, action_id, "assigned")
    db.execute(
        "update actions set status = %s, started_at = now(), started_by = %s where id = %s",
        (body.status, staff.id, action_id),
    )
    return load_report(db, report_id)


@router.post("/actions/{action_id}/finish")
def finish_action(
    action_id: UUID, request: Request, photo: Annotated[UploadFile, File()], staff: Officer, db: Database
) -> StaffReport:
    """Finish an action with a photo taken after the work. This resolves the report."""
    cleaned = read_photo(photo)
    report_id = lock_action(db, action_id, "assigned", "in_progress")
    with stored_photo(request.app.state.storage, "after", cleaned) as photo_key:
        db.execute(
            """
            update actions set status = 'done', completed_at = now(), completed_by = %s, after_photo_key = %s
            where id = %s
            """,
            (staff.id, photo_key, action_id),
        )
        change_status(db, report_id, "resolved", staff)
        return load_report(db, report_id)


@router.get("/actions/{action_id}/photo", response_class=Response)
def after_photo(action_id: UUID, request: Request, staff: AnyStaff, db: Database) -> Response:
    """The private photo taken after the work."""
    action = db.execute("select after_photo_key from actions where id = %s", (action_id,)).fetchone()
    return photo_response(request.app.state.storage, action and action["after_photo_key"])
