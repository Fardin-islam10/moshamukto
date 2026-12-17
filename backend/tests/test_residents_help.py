"""Residents who clear a place themselves, and several reports of one place."""

from types import SimpleNamespace

import pytest

from tests.test_staff import assign, cleaned_up, finish, report, review, signed_in, staff  # noqa: F401 (fixtures)

PLACE = {"siteType": "tyre", "lat": "23.79123", "lng": "90.39456"}


def send_clean_up(client, code, photo):
    files = {"photo": ("after.jpg", photo, "image/jpeg")}
    return client.post("/api/v1/track/clean-up", data={"trackingCode": code}, files=files)


def decide(client, who, clean_up, decision):
    url = f"/api/v1/staff/resident-clean-ups/{clean_up}/decision"
    return client.post(url, json={"decision": decision}, headers=signed_in(who))


def track(client, code):
    return client.post("/api/v1/track", json={"trackingCode": code}).json()


def staff_view(client, who, report_id):
    rows = client.get("/api/v1/staff/reports", headers=signed_in(who)).json()
    return next(row for row in rows if row["id"] == report_id)


def another(client, who, photo, **changes):
    """A second report, by default from the same place."""
    form = PLACE | changes
    created = client.post("/api/v1/reports", data=form, files={"photo": ("a.jpg", photo, "image/jpeg")}).json()
    rows = client.get("/api/v1/staff/reports", headers=signed_in(who)).json()
    row = next(r for r in rows if r["reference"] == created["reference"])
    return SimpleNamespace(id=row["id"], code=created["trackingCode"], reference=created["reference"])


def join(client, who, report_id, of):
    return client.post(f"/api/v1/staff/reports/{report_id}/duplicate", json={"of": of}, headers=signed_in(who))


def test_a_reviewer_confirms_a_residents_clean_up(client, staff, report, photo):
    sent = send_clean_up(client, report.code, photo).json()
    assert (sent["status"], sent["residentCleanUp"]["decision"]) == ("submitted", None)  # nothing closes by itself

    (waiting,) = staff_view(client, staff.reviewer, report.id)["residentCleanUps"]
    seen = client.get(f"/api/v1/staff/resident-clean-ups/{waiting['id']}/photo", headers=signed_in(staff.officer))
    assert seen.headers["content-type"] == "image/jpeg" and b"SecretPhoneMaker" not in seen.content

    assert decide(client, staff.officer, waiting["id"], "confirmed").status_code == 403
    resolved = decide(client, staff.reviewer, waiting["id"], "confirmed").json()
    assert resolved["status"] == "resolved"
    assert [change["status"] for change in resolved["history"]] == ["submitted", "verified", "resolved"]
    assert decide(client, staff.reviewer, waiting["id"], "not_enough").status_code == 409

    after = track(client, report.code)
    assert (after["status"], after["residentCleanUp"]["decision"], after["cleanUp"]) == ("resolved", "confirmed", None)
    assert client.get("/api/v1/map").json()[0]["cleanedOn"]
    assert send_clean_up(client, report.code, photo).status_code == 409


def test_not_enough_keeps_the_report_open_and_allows_another_photo(client, staff, report, photo):
    send_clean_up(client, report.code, photo)
    assert send_clean_up(client, report.code, photo).status_code == 409  # one photo at a time
    (first,) = staff_view(client, staff.reviewer, report.id)["residentCleanUps"]
    open_report = decide(client, staff.reviewer, first["id"], "not_enough").json()
    assert (open_report["status"], len(open_report["history"])) == ("submitted", 1)
    assert track(client, report.code)["residentCleanUp"]["decision"] == "not_enough"
    assert send_clean_up(client, report.code, photo).status_code == 200


def test_an_officer_takes_over_from_the_resident(client, staff, report, photo):
    review(client, staff.reviewer, report.id, "under_review")
    review(client, staff.reviewer, report.id, "verified")
    send_clean_up(client, report.code, photo)
    assigned = assign(client, staff.officer, report.id, staff.officer).json()
    assert assigned["residentCleanUps"][0]["decision"] == "not_enough"
    assert send_clean_up(client, report.code, photo).status_code == 409
    assert finish(client, staff.officer, assigned["actions"][0]["id"], photo).json()["status"] == "resolved"


def test_a_failed_clean_up_photo_leaves_nothing_behind(client, staff, report, photo):
    stored = set(client.app.state.storage.photos)
    assert send_clean_up(client, "AAAA-AAAA-AAAA", photo).status_code == 404
    assert send_clean_up(client, report.code, b"not a photo").json()["detail"] == "photo_invalid"
    client.app.state.storage.broken = True
    assert send_clean_up(client, report.code, photo).status_code == 503
    assert set(client.app.state.storage.photos) == stored
    assert track(client, report.code)["residentCleanUp"] is None


def test_joined_reports_follow_the_main_report(client, staff, report, photo):
    second = another(client, staff.admin, photo, lat="23.79150")  # about 30 m away
    joined = join(client, staff.reviewer, second.id, report.id).json()
    assert joined["duplicateOf"] == report.row["reference"]
    # Staff can work only on the main report.
    assert review(client, staff.reviewer, second.id, "under_review").status_code == 409

    cleaned_up(client, staff, report, photo)
    mine = track(client, second.code)
    assert (mine["reference"], mine["status"], mine["shared"]) == (second.reference, "resolved", True)
    assert [change["status"] for change in mine["history"]].count("submitted") == 1
    assert mine["cleanUp"]["hasPhoto"] is True
    assert track(client, report.code)["shared"] is False

    (place,) = client.get("/api/v1/map").json()  # one place, not two
    assert place["reports"] == 2

    # Either resident can say that it is not clean.
    body = {"trackingCode": second.code, "answer": "not_clean"}
    assert client.post("/api/v1/track/answer", json=body).json()["status"] == "verified"
    assert staff_view(client, staff.admin, report.id)["status"] == "verified"


def test_reports_can_be_separated_again(client, staff, report, photo):
    second = another(client, staff.admin, photo)
    join(client, staff.reviewer, second.id, report.id)
    assert join(client, staff.reviewer, second.id, None).json()["duplicateOf"] is None
    assert track(client, second.code)["shared"] is False


@pytest.mark.parametrize("other_place", [{"lat": "23.79323"}, {"lng": "90.39656"}])
def test_places_too_far_apart_cannot_be_joined(client, staff, report, photo, other_place):
    second = another(client, staff.admin, photo, **other_place)
    assert join(client, staff.reviewer, second.id, report.id).json()["detail"] == "reports_too_far_apart"


def test_joining_is_refused_when_it_makes_no_sense(client, staff, report, photo):
    second, third = another(client, staff.admin, photo), another(client, staff.admin, photo)
    assert join(client, staff.reviewer, report.id, report.id).status_code == 409
    assert join(client, staff.officer, second.id, report.id).status_code == 403
    assert join(client, staff.reviewer, second.id, "00000000-0000-0000-0000-000000000000").status_code == 404
    # A chain is never built: what was joined to `second` moves with it.
    join(client, staff.reviewer, third.id, second.id)
    join(client, staff.reviewer, second.id, report.id)
    assert staff_view(client, staff.admin, third.id)["duplicateOf"] == report.row["reference"]
    assert join(client, staff.reviewer, report.id, second.id).status_code == 409

    # A report with a photo waiting, or a place already cleaned, stays separate.
    fourth = another(client, staff.admin, photo)
    send_clean_up(client, fourth.code, photo)
    assert join(client, staff.reviewer, fourth.id, report.id).status_code == 409
    cleaned_up(client, staff, report, photo)
    assert join(client, staff.reviewer, another(client, staff.admin, photo).id, report.id).status_code == 409
