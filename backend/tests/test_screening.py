"""Reports and the AI service. The service itself is tested in ai-service/tests."""

import json

import httpx
import psycopg
import pytest

from app.config import Settings
from app.services.screening import PhotoScreener, ScreeningError
from tests.test_reports import query, send
from tests.test_staff import review, signed_in, staff  # noqa: F401 (staff is a fixture)

TYRE = {"classId": 3, "class": "Tire", "confidence": 0.91, "box": {"left": 160, "top": 100, "right": 810, "bottom": 300}}
ANSWER = {
    "qualifies": True,
    "message": "Potential breeding site.",
    "threshold": 0.7,
    "modelVersion": "moshamukto_v1",
    "imageWidth": 800,
    "imageHeight": 400,
    "detections": [TYRE],
}
NOTHING = ANSWER | {"qualifies": False, "detections": [TYRE | {"confidence": 0.5}]}
UNSURE = NOTHING | {"unsure": True}


def use_service(client, handler, key="secret"):
    """Connect the app to a pretend AI service."""
    screener = PhotoScreener(Settings(_env_file=None, ai_service_url="http://ai.test", ai_service_key=key))
    screener._client = httpx.Client(
        base_url="http://ai.test", headers=screener._client.headers, transport=httpx.MockTransport(handler)
    )
    screener._pauses = (0, 0)
    client.app.state.screener = screener
    return screener


def reports(client, staff):  # noqa: F811
    return client.get("/api/v1/staff/reports", headers=signed_in(staff.admin)).json()


def test_flagged_photo_is_suggested_but_never_decided(client, photo, staff, database_url):  # noqa: F811
    calls = []
    use_service(client, lambda request: (calls.append(request), httpx.Response(200, json=ANSWER))[1])
    assert send(client, photo).status_code == 201

    (report,) = reports(client, staff)
    assert report["status"] == "submitted"  # only a person may move it
    assert report["screening"] == {
        "flagged": True,
        "threshold": pytest.approx(0.7),
        "modelVersion": "moshamukto_v1",
        # As fractions of the photo, and never outside it.
        "detections": [{"object": "Tire", "confidence": 0.91, "box": [0.2, 0.25, 1, 0.75]}],
    }
    assert query(database_url, "select predicted_label, abstained from ai_assessments") == [("tyre", False)]

    (call,) = calls
    assert call.headers["x-api-key"] == "secret"
    sent = call.read()
    assert b"SecretPhoneMaker" not in sent and b"23.79123" not in sent  # the cleaned photo and nothing else
    assert client.app.state.storage.photos[f"{report['id']}.jpg"] in sent


def check(client, photo):
    return client.post("/api/v1/photos/check", files={"photo": ("a.jpg", photo, "image/jpeg")})


def test_photo_below_the_threshold_is_refused_and_nothing_is_saved(client, photo, database_url):
    use_service(client, lambda request: httpx.Response(200, json=NOTHING))
    refused = send(client, photo)
    assert (refused.status_code, refused.json()) == (422, {"detail": "photo_not_recognised"})
    assert query(database_url, "select count(*) from reports") == [(0,)]
    assert client.app.state.storage.photos == {}


def test_unsure_photo_is_saved_for_a_person_to_decide(client, photo, staff, database_url):  # noqa: F811
    use_service(client, lambda request: httpx.Response(200, json=UNSURE))
    assert send(client, photo).status_code == 201
    (report,) = reports(client, staff)
    assert (report["status"], report["screening"]["flagged"]) == ("submitted", False)
    assert [found["confidence"] for found in report["screening"]["detections"]] == [0.5]  # what the AI was unsure about
    assert query(database_url, "select predicted_label, abstained from ai_assessments") == [(None, True)]
    assert client.get("/api/v1/map").json() == []  # not public until a person verifies it


@pytest.mark.parametrize(
    ("handler", "result"),
    [
        (lambda request: httpx.Response(200, json=ANSWER), "accepted"),
        (lambda request: httpx.Response(200, json=UNSURE), "unsure"),
        (lambda request: httpx.Response(200, json=NOTHING), "rejected"),
        (lambda request: httpx.Response(503), "not_screened"),
    ],
    ids=["accepted", "unsure", "rejected", "not screened"],
)
def test_photo_check_answers_early_and_saves_nothing(client, photo, database_url, handler, result):
    use_service(client, handler)
    assert check(client, photo).json() == {"result": result}  # and never what the AI saw
    assert query(database_url, "select count(*) from reports") == [(0,)]
    assert client.app.state.storage.photos == {}


def test_photo_check_without_an_ai_service_or_with_a_broken_file(client, photo):
    assert check(client, photo).json() == {"result": "not_screened"}
    broken = check(client, b"not a photo")
    assert (broken.status_code, broken.json()) == (422, {"detail": "photo_invalid"})


def test_photo_checks_are_limited(client, photo):
    client.app.state.check_limiter.limit = 1
    assert [check(client, photo).status_code for _ in range(2)] == [200, 429]


def test_resident_does_not_wait_longer_than_allowed(client):
    calls = []
    screener = use_service(client, lambda request: (calls.append(1), httpx.Response(503))[1])
    screener._pauses = (5, 15, 30)
    assert screener.try_screen(b"x", 2) is None  # the 5-second pause would already be too long
    assert len(calls) == 1


def after_saving(answer):
    """Fails while the resident waits (3 tries), then answers."""
    tries = []

    def handler(request):
        tries.append(1)
        return httpx.Response(503) if len(tries) <= 3 else answer()

    return handler


def test_late_answer_below_the_threshold_keeps_the_report_for_staff(client, photo, staff):  # noqa: F811
    use_service(client, after_saving(lambda: httpx.Response(200, json=NOTHING)))
    assert send(client, photo).status_code == 201
    (report,) = reports(client, staff)
    assert report["screening"]["flagged"] is False
    assert report["screening"]["detections"][0]["confidence"] == 0.5
    assert review(client, staff.reviewer, report["id"], "under_review").json()["screening"]["flagged"] is False


def refuse(request):
    raise httpx.ConnectError("down")


def too_slow(request):
    raise httpx.ReadTimeout("slow")


@pytest.mark.parametrize(
    "handler",
    [
        refuse,
        too_slow,
        lambda request: httpx.Response(503),
        lambda request: httpx.Response(401, json={"detail": "api_key_invalid"}),
        lambda request: httpx.Response(200, text="<html>starting</html>"),
        lambda request: httpx.Response(200, json=ANSWER | {"threshold": 7}),
        lambda request: httpx.Response(200, json=ANSWER | {"detections": "none"}),
    ],
    ids=["down", "slow", "error", "wrong key", "web page", "bad number", "bad list"],
)
def test_report_is_kept_as_not_screened_when_the_service_fails(client, photo, staff, handler):  # noqa: F811
    use_service(client, handler)
    assert send(client, photo).status_code == 201
    (report,) = reports(client, staff)
    assert (report["screening"], report["status"], report["hasPhoto"]) == (None, "submitted", True)


def test_report_works_without_an_ai_service(client, photo, staff):  # noqa: F811
    assert send(client, photo).status_code == 201
    assert reports(client, staff)[0]["screening"] is None


def test_waking_service_is_asked_again(client):
    answers = [httpx.Response(502), httpx.Response(503), httpx.Response(200, json=ANSWER)]
    assert use_service(client, lambda request: answers.pop(0)).screen(b"x").qualifies is True


def test_wrong_key_is_not_tried_again(client):
    calls = []
    screener = use_service(client, lambda request: (calls.append(1), httpx.Response(401))[1])
    with pytest.raises(ScreeningError):
        screener.screen(b"x")
    assert len(calls) == 1


def test_wake_is_passed_on_at_most_once_a_minute(client):
    calls = []
    use_service(client, lambda request: (calls.append(request.url.path), httpx.Response(200))[1])
    for _ in range(3):
        assert client.post("/wake", content=b"").status_code == 202
    assert calls == ["/health"]
    client.get("/health")  # called all day by the hosting platform
    assert calls == ["/health"]


def test_residents_never_see_the_screening(client, photo):
    use_service(client, lambda request: httpx.Response(200, json=ANSWER))
    created = send(client, photo).json()
    tracked = client.post("/api/v1/track", json={"trackingCode": created["trackingCode"]}).json()
    for body in (created, tracked, client.get("/api/v1/map").json()):
        assert "Tire" not in json.dumps(body) and "screening" not in json.dumps(body)


def test_result_for_a_deleted_report_is_ignored(client, photo, database_url):
    def delete_then_answer():
        with psycopg.connect(database_url) as conn:
            conn.execute("delete from reports")
        return httpx.Response(200, json=ANSWER)

    use_service(client, after_saving(delete_then_answer))
    assert send(client, photo).status_code == 201
    assert query(database_url, "select count(*) from ai_assessments") == [(0,)]
