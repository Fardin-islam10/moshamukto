"""Staff sign-in and the review workflow.

Tokens are signed with a key made for the test, so no Supabase account is used.
Everything else (signature, expiry, staff table) is the real code.
"""

import time
import uuid
from concurrent.futures import ThreadPoolExecutor
from types import SimpleNamespace

import jwt
import psycopg
import pytest
from cryptography.hazmat.primitives.asymmetric import ec

from app.auth import TokenVerifier
from app.config import Settings

URL = "https://test.supabase.co"
KEY = ec.generate_private_key(ec.SECP256R1())


def token(user_id, key=KEY, algorithm="ES256", **changes):
    claims = {"sub": str(user_id), "aud": "authenticated", "iss": f"{URL}/auth/v1", "exp": time.time() + 600} | changes
    return jwt.encode({k: v for k, v in claims.items() if v is not None}, key, algorithm=algorithm)


def signed_in(user_id):
    return {"Authorization": f"Bearer {token(user_id)}"}


@pytest.fixture
def staff(client, database_url):
    """One person per role, and a verifier that trusts the test key."""
    verifier = TokenVerifier(Settings(_env_file=None, supabase_url=URL))
    verifier._keys = SimpleNamespace(get_signing_key_from_jwt=lambda _: SimpleNamespace(key=KEY.public_key()))
    client.app.state.tokens = verifier
    people = SimpleNamespace(reviewer=uuid.uuid4(), officer=uuid.uuid4(), admin=uuid.uuid4())
    with psycopg.connect(database_url) as conn:
        for role, user_id in vars(people).items():
            conn.execute("insert into staff (id, role, display_name) values (%s, %s, %s)", (user_id, role, role.title()))
    return people


@pytest.fixture
def report(client, photo, staff):
    """A report sent by a resident. Returns its id as staff see it."""
    form = {"siteType": "tyre", "lat": "23.79123", "lng": "90.39456", "area": "mirpur", "description": "Old tyres"}
    created = client.post("/api/v1/reports", data=form, files={"photo": ("a.jpg", photo, "image/jpeg")}).json()
    row = client.get("/api/v1/staff/reports", headers=signed_in(staff.admin)).json()[0]
    return SimpleNamespace(id=row["id"], code=created["trackingCode"], row=row)


def review(client, who, report_id, status, note=""):
    return client.post(
        f"/api/v1/staff/reports/{report_id}/reviews", json={"status": status, "note": note}, headers=signed_in(who)
    )


def assign(client, who, report_id, to):
    body = {"actionType": "clean_up", "assignedTo": str(to)}
    return client.post(f"/api/v1/staff/reports/{report_id}/actions", json=body, headers=signed_in(who))


def update(client, who, action_id, status):
    return client.patch(f"/api/v1/staff/actions/{action_id}", json={"status": status}, headers=signed_in(who))


def test_every_staff_address_needs_sign_in(client, report):
    """Reads the address list from the app, so a new one cannot be forgotten."""
    checked = 0
    for path, methods in client.app.openapi()["paths"].items():
        if "/staff" not in path:
            continue
        for method in methods:
            url = path.replace("{report_id}", report.id).replace("{action_id}", str(uuid.uuid4()))
            body = {"status": "done", "actionType": "other", "assignedTo": str(uuid.uuid4())}
            response = client.request(method, url, json=None if method == "get" else body)
            assert (response.status_code, response.json()["detail"]) == (401, "not_signed_in"), path
            checked += 1
    assert checked == 7


def test_bad_tokens_are_refused(client, staff):
    other_key = ec.generate_private_key(ec.SECP256R1())
    bad = {
        "nonsense": "abc",
        "expired": token(staff.admin, exp=time.time() - 60),
        "signed by someone else": token(staff.admin, key=other_key),
        "unsigned": token(staff.admin, key=None, algorithm="none"),
        "shared secret": token(staff.admin, key="x" * 32, algorithm="HS256"),
        "other project": token(staff.admin, iss="https://other.supabase.co/auth/v1"),
        "other audience": token(staff.admin, aud="anon"),
        "no expiry": token(staff.admin, exp=None),
        "not a user id": token("admin"),
    }
    for name, value in bad.items():
        response = client.get("/api/v1/staff/me", headers={"Authorization": f"Bearer {value}"})
        assert response.status_code == 401, name


def test_an_account_outside_the_staff_list_is_refused(client, staff):
    response = client.get("/api/v1/staff/reports", headers=signed_in(uuid.uuid4()))
    assert (response.status_code, response.json()["detail"]) == (403, "not_staff")


def test_removed_staff_lose_access_at_once(client, staff, database_url):
    headers = signed_in(staff.reviewer)
    assert client.get("/api/v1/staff/me", headers=headers).json()["role"] == "reviewer"
    with psycopg.connect(database_url) as conn:
        conn.execute("update staff set is_active = false where id = %s", (staff.reviewer,))
    assert client.get("/api/v1/staff/me", headers=headers).status_code == 403


def test_staff_see_the_exact_position_and_photo(client, staff, report):
    assert (report.row["lat"], report.row["lng"], report.row["hasPhoto"]) == (23.79123, 90.39456, True)
    assert "trackingHash" not in report.row
    response = client.get(f"/api/v1/staff/reports/{report.id}/photo", headers=signed_in(staff.reviewer))
    assert response.headers["content-type"] == "image/jpeg"
    assert response.headers["cache-control"] == "no-store"
    assert response.content.startswith(b"\xff\xd8")


def test_whole_workflow_records_who_did_what(client, staff, report):
    assert review(client, staff.reviewer, report.id, "under_review").status_code == 200
    assert client.get("/api/v1/map").json() == []
    assert review(client, staff.reviewer, report.id, "verified", " Water inside ").json()["status"] == "verified"
    assert len(client.get("/api/v1/map").json()) == 1

    assigned = assign(client, staff.officer, report.id, staff.officer)
    assert assigned.status_code == 201
    action = assigned.json()["actions"][0]
    assert (action["status"], action["assignedTo"]) == ("assigned", "Officer")

    assert update(client, staff.officer, action["id"], "in_progress").json()["status"] == "action_assigned"
    finished = update(client, staff.admin, action["id"], "done").json()
    assert finished["status"] == "resolved"
    assert finished["actions"][0]["completedAt"]
    assert [(h["status"], h["changedBy"], h["note"]) for h in finished["history"]] == [
        ("submitted", None, ""),
        ("under_review", "Reviewer", ""),
        ("verified", "Reviewer", "Water inside"),
        ("action_assigned", "Officer", ""),
        ("resolved", "Admin", ""),
    ]

    # The resident sees each step, but no staff names or notes.
    tracked = client.post("/api/v1/track", json={"trackingCode": report.code})
    assert tracked.json()["status"] == "resolved"
    assert "Water inside" not in tracked.text and "Reviewer" not in tracked.text


def test_roles_are_kept_apart(client, staff, report):
    assert review(client, staff.officer, report.id, "under_review").json()["detail"] == "wrong_role"
    review(client, staff.admin, report.id, "under_review")
    review(client, staff.admin, report.id, "verified")
    assert assign(client, staff.reviewer, report.id, staff.officer).json()["detail"] == "wrong_role"
    assert assign(client, staff.officer, report.id, staff.reviewer).json()["detail"] == "assignee_unknown"
    action = assign(client, staff.officer, report.id, staff.officer).json()["actions"][0]
    assert update(client, staff.reviewer, action["id"], "done").json()["detail"] == "wrong_role"


def test_steps_cannot_be_skipped_or_repeated(client, staff, report):
    assert review(client, staff.admin, report.id, "verified").status_code == 409
    assert assign(client, staff.admin, report.id, staff.officer).status_code == 409
    assert review(client, staff.admin, report.id, "resolved").status_code == 422
    review(client, staff.admin, report.id, "under_review")
    review(client, staff.admin, report.id, "rejected")
    assert review(client, staff.admin, report.id, "verified").status_code == 409
    assert len(client.get("/api/v1/staff/reports", headers=signed_in(staff.admin)).json()[0]["history"]) == 3


def test_a_finished_action_cannot_change(client, staff, report):
    review(client, staff.admin, report.id, "under_review")
    review(client, staff.admin, report.id, "verified")
    action = assign(client, staff.admin, report.id, staff.officer).json()["actions"][0]
    assert update(client, staff.officer, action["id"], "done").status_code == 200
    for status in ("in_progress", "done"):
        assert update(client, staff.officer, action["id"], status).status_code == 409


def test_unknown_ids_give_404(client, staff):
    nothing = uuid.uuid4()
    assert review(client, staff.admin, nothing, "under_review").status_code == 404
    assert update(client, staff.admin, nothing, "done").status_code == 404
    assert client.get(f"/api/v1/staff/reports/{nothing}/photo", headers=signed_in(staff.admin)).status_code == 404


def test_two_people_cannot_decide_the_same_report(client, staff, report):
    review(client, staff.admin, report.id, "under_review")
    with ThreadPoolExecutor(2) as pool:
        decisions = [(staff.reviewer, "verified"), (staff.admin, "rejected")]
        results = list(pool.map(lambda d: review(client, d[0], report.id, d[1]).status_code, decisions))
    assert sorted(results) == [200, 409]


def test_sign_in_problems_do_not_crash_the_server(client, staff):
    client.app.state.tokens = TokenVerifier(Settings(_env_file=None, supabase_url="http://127.0.0.1:1"))
    assert client.get("/api/v1/staff/me", headers=signed_in(staff.admin)).status_code == 503
    client.app.state.tokens = TokenVerifier(Settings(_env_file=None, supabase_url=None))
    assert client.get("/api/v1/staff/me", headers=signed_in(staff.admin)).status_code == 503
