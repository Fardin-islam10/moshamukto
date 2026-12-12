"""The database itself refuses bad data."""

import uuid

import psycopg
import pytest

from app.migrate import migrate


def add_report(db, **overrides):
    values = {"tracking_hash": uuid.uuid4().hex, "lat": 23.79, "lng": 90.39, "site_type": "tyre"} | overrides
    columns = ", ".join(values)
    marks = ", ".join(["%s"] * len(values))
    return db.execute(
        f"insert into reports ({columns}) values ({marks}) returning id, reference, status",
        list(values.values()),
    ).fetchone()


def test_migrations_run_only_once(database_url):
    assert migrate(database_url) == []


def test_new_report_gets_a_reference_and_starts_as_submitted(db):
    _, reference, status = add_report(db)
    assert reference.startswith("DW-")
    assert status == "submitted"


@pytest.mark.parametrize(
    "bad", [{"lat": 91}, {"lng": -181}, {"site_type": "pond"}, {"status": "done"}, {"description": "x" * 501}]
)
def test_invalid_reports_are_refused(db, bad):
    with pytest.raises(psycopg.errors.CheckViolation):
        add_report(db, **bad)


def test_unknown_area_is_refused(db):
    with pytest.raises(psycopg.errors.ForeignKeyViolation):
        add_report(db, area_id="atlantis")


def test_finished_action_needs_a_completion_time(db):
    report_id = add_report(db)[0]
    staff_id = uuid.uuid4()
    db.execute("insert into staff (id, role, display_name) values (%s, 'officer', 'Test')", (staff_id,))
    with pytest.raises(psycopg.errors.CheckViolation):
        db.execute(
            "insert into actions (report_id, action_type, assigned_to, status) values (%s, 'clean_up', %s, 'done')",
            (report_id, staff_id),
        )


def test_ai_must_give_a_label_or_abstain(db):
    report_id = add_report(db)[0]
    db.execute(
        "insert into ai_assessments (report_id, model_version, abstained) values (%s, 'test', true)", (report_id,)
    )
    with pytest.raises(psycopg.errors.CheckViolation):
        db.execute(
            "insert into ai_assessments (report_id, model_version, abstained) values (%s, 'test', false)",
            (report_id,),
        )


def test_row_level_security_is_on_for_every_table(db):
    unprotected = db.execute(
        "select relname from pg_class where relnamespace = 'public'::regnamespace "
        "and relkind = 'r' and not relrowsecurity"
    ).fetchall()
    assert unprotected == []
