"""The lifecycle rules, and proof that frontend, API and database agree."""

import re

import pytest

from app import domain
from app.config import BACKEND_DIR

CONSTANTS_JS = BACKEND_DIR.parent / "frontend" / "src" / "utils" / "constants.js"


def js_block(name: str, opening: str, closing: str) -> str:
    source = CONSTANTS_JS.read_text(encoding="utf-8")
    start = source.index(opening, source.index(f"export const {name} ="))
    return source[start : source.index(closing, start)]


@pytest.mark.parametrize("name", ["SITE_TYPES", "REPORT_STATUSES", "RESIDENT_CLEAN_UP_STATUSES", "ACTION_TYPES", "ACTION_STATUSES"])
def test_lists_match_the_frontend(name):
    assert tuple(re.findall(r"'(\w+)'", js_block(name, "[", "]"))) == getattr(domain, name)


def test_transitions_match_the_frontend():
    rows = re.findall(r"(\w+): \[(.*?)\]", js_block("STATUS_TRANSITIONS", "{", "}"))
    assert {key: tuple(re.findall(r"'(\w+)'", value)) for key, value in rows} == domain.STATUS_TRANSITIONS


def test_a_report_cannot_skip_review():
    assert domain.can_transition("submitted", "under_review")
    assert not domain.can_transition("submitted", "verified")
    assert not domain.can_transition("rejected", "verified")
    assert not domain.can_transition("unknown", "verified")


@pytest.mark.parametrize(
    ("table", "column", "values"),
    [
        ("reports", "site_type", domain.SITE_TYPES),
        ("reports", "status", domain.REPORT_STATUSES),
        ("actions", "action_type", domain.ACTION_TYPES),
        ("actions", "status", domain.ACTION_STATUSES),
        ("staff", "role", domain.STAFF_ROLES),
        ("ai_assessments", "predicted_label", domain.AI_LABELS),
    ],
)
def test_database_checks_match_the_api(db, table, column, values):
    definition = db.execute(
        "select pg_get_constraintdef(oid) from pg_constraint where conname = %s",
        (f"{table}_{column}_check",),
    ).fetchone()[0]
    assert set(re.findall(r"'(\w+)'::text", definition)) == set(values)
