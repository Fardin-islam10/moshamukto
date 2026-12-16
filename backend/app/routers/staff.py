"""What signed-in staff can do: see reports, review them and track clean-ups."""

import logging
from uuid import UUID

from fastapi import APIRouter, HTTPException, Request, Response
from psycopg import Connection

from app.auth import AnyStaff, Officer, Reviewer, Staff
from app.db import Database
from app.domain import can_transition
from app.schemas import ActionUpdate, AssignRequest, ReviewRequest, StaffMember, StaffReport
from app.services.storage import StorageError

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/staff", tags=["staff"])

REPORT_COLUMNS = """
    id, reference, lat, lng, site_type, area_id as area, description, status,
    photo_key is not null as has_photo, is_sample, created_at
"""


def with_details(db: Connection, reports: list[dict]) -> list[StaffReport]:
    """Add each report's screening, actions and history, using one query for each."""
    by_id = {report["id"]: report | {"screening": None, "actions": [], "history": []} for report in reports}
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
        select a.report_id, a.id, a.action_type, s.display_name as assigned_to, a.status, a.created_at, a.completed_at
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
    return [StaffReport(**report) for report in by_id.values()]


def load_report(db: Connection, report_id: UUID) -> StaffReport:
    return with_details(db, db.execute(f"select {REPORT_COLUMNS} from reports where id = %s", (report_id,)).fetchall())[0]


def change_status(db: Connection, report_id: UUID, following: str, staff: Staff, note: str = "") -> None:
    """Move a report one step and record who did it.

    "for update" makes a second person wait until the first has finished, and
    then see the new status, so two people cannot overwrite each other.
    """
    report = db.execute("select status from reports where id = %s for update", (report_id,)).fetchone()
    if report is None:
        raise HTTPException(404, "report_not_found")
    if not can_transition(report["status"], following):
        raise HTTPException(409, "status_not_allowed")
    db.execute("update reports set status = %s where id = %s", (following, report_id))
    db.execute(
        "insert into status_history (report_id, from_status, to_status, changed_by, note) values (%s, %s, %s, %s, %s)",
        (report_id, report["status"], following, staff.id, note),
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
    if report is None or report["photo_key"] is None:
        raise HTTPException(404, "photo_not_found")
    try:
        photo = request.app.state.storage.load(report["photo_key"])
    except StorageError as error:
        logger.error("Photo not loaded: %s", error)
        raise HTTPException(503, "photo_storage_unavailable") from error
    # The browser must not keep a copy after the person signs out.
    return Response(photo, media_type="image/jpeg", headers={"Cache-Control": "no-store"})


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
    return load_report(db, report_id)


@router.patch("/actions/{action_id}")
def update_action(action_id: UUID, body: ActionUpdate, staff: Officer, db: Database) -> StaffReport:
    """Start or finish an action. Finishing it resolves the report."""
    action = db.execute("select report_id, status from actions where id = %s for update", (action_id,)).fetchone()
    if action is None:
        raise HTTPException(404, "action_not_found")
    if action["status"] == "done" or action["status"] == body.status:
        raise HTTPException(409, "status_not_allowed")
    if body.status == "in_progress":
        db.execute(
            "update actions set status = 'in_progress', started_at = now(), started_by = %s where id = %s",
            (staff.id, action_id),
        )
    else:
        db.execute(
            "update actions set status = 'done', completed_at = now(), completed_by = %s where id = %s",
            (staff.id, action_id),
        )
        change_status(db, action["report_id"], "resolved", staff)
    return load_report(db, action["report_id"])
