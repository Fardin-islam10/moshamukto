import re

import psycopg
import pytest

from app.limits import MAX_BODY_BYTES, RateLimiter
from app.services.tracking import hash_code, new_code

FORM = {"siteType": "tyre", "lat": "23.79123", "lng": "90.39456", "area": "mirpur", "description": "Old tyres"}


def send(client, photo, **changes):
    form = {key: value for key, value in (FORM | changes).items() if value is not None}
    return client.post("/api/v1/reports", data=form, files={"photo": ("a.jpg", photo, "image/jpeg")})


def query(database_url, sql, *values):
    with psycopg.connect(database_url) as conn:
        return conn.execute(sql, values).fetchall()


def test_report_is_saved_with_its_photo_and_history(client, photo, database_url):
    response = send(client, photo)
    assert response.status_code == 201
    body = response.json()
    assert re.fullmatch(r"DW-\d+", body["reference"])
    assert body["status"] == "submitted"

    (row,) = query(database_url, "select id, lat, lng, area_id, description, tracking_hash, photo_key from reports")
    assert row[1:5] == (23.79123, 90.39456, "mirpur", "Old tyres")
    assert row[5] == hash_code(body["trackingCode"]) != body["trackingCode"]
    assert list(client.app.state.storage.photos) == [row[6]]
    assert query(database_url, "select from_status, to_status, changed_by from status_history where report_id = %s", row[0]) == [
        (None, "submitted", None)
    ]


@pytest.mark.parametrize(
    "changes",
    [
        {"siteType": "pond"},
        {"siteType": None},
        {"lat": "51.5"},
        {"lat": "nan"},
        {"lng": None},
        {"area": "atlantis"},
        {"description": "x" * 501},
    ],
)
def test_bad_reports_leave_nothing_behind(client, photo, database_url, changes):
    assert send(client, photo, **changes).status_code == 422
    assert query(database_url, "select count(*) from reports") == [(0,)]
    assert client.app.state.storage.photos == {}


def test_fake_photo_is_refused(client):
    response = send(client, b"not a photo")
    assert (response.status_code, response.json()["detail"]) == (422, "photo_invalid")


def test_line_breaks_count_once_and_area_is_optional(client, photo, database_url):
    assert send(client, photo, description="a\r\n" * 249 + "b", area=None).status_code == 201
    assert query(database_url, "select char_length(description), area_id from reports") == [(499, None)]


def test_report_is_not_saved_when_photo_storage_fails(client, photo, database_url):
    client.app.state.storage.broken = True
    response = send(client, photo)
    assert (response.status_code, response.json()["detail"]) == (503, "photo_storage_unavailable")
    assert query(database_url, "select count(*) from reports") == [(0,)]


def test_oversized_upload_is_refused_with_cors_headers(client):
    response = client.post(
        "/api/v1/reports", content=b"x" * (MAX_BODY_BYTES + 1), headers={"Origin": "https://app.example"}
    )
    assert (response.status_code, response.json()["detail"]) == (413, "photo_too_large")
    assert response.headers["access-control-allow-origin"] == "https://app.example"


def test_tracking_works_with_any_spacing_and_hides_private_details(client, photo):
    created = send(client, photo).json()
    untidy = created["trackingCode"].lower().replace("-", " ")
    body = client.post("/api/v1/track", json={"trackingCode": untidy}).json()
    assert body["reference"] == created["reference"]
    assert [change["status"] for change in body["history"]] == ["submitted"]
    assert set(body) == {"reference", "siteType", "area", "status", "createdAt", "history", "cleanUp",
                         "residentCleanUp", "shared"}


def test_report_number_or_wrong_code_does_not_open_a_report(client, photo):
    reference = send(client, photo).json()["reference"]
    for guess in (reference, new_code()):
        assert client.post("/api/v1/track", json={"trackingCode": guess}).status_code == 404


def test_map_shows_only_verified_reports_with_rounded_positions(client, photo, database_url):
    reference = send(client, photo).json()["reference"]
    shown = {}
    for status in ("submitted", "under_review", "needs_follow_up", "rejected", "verified", "action_assigned", "resolved"):
        with psycopg.connect(database_url) as conn:
            conn.execute("update reports set status = %s where reference = %s", (status, reference))
        shown[status] = client.get("/api/v1/map").json()
    assert [status for status, rows in shown.items() if rows] == ["verified", "action_assigned", "resolved"]
    (row,) = shown["verified"]
    assert len(row.pop("reportedOn")) == len("2026-12-18")  # the day only, never the time
    assert row == {
        "lat": 23.791,
        "lng": 90.395,
        "siteType": "tyre",
        "area": "mirpur",
        "status": "verified",
        "isSample": False,
        "cleanedOn": None,
        "reports": 1,
    }


def test_map_dates_are_days_in_bangladesh(client, photo, database_url):
    reference = send(client, photo).json()["reference"]
    with psycopg.connect(database_url) as conn:
        # 1 a.m. on 14 December in Dhaka is still 13 December in UTC.
        (report_id,) = conn.execute(
            "update reports set status = 'resolved', created_at = '2026-12-13T19:00Z' where reference = %s returning id",
            (reference,),
        ).fetchone()
        for day in (16, 18):  # cleaned twice: the latest one counts
            conn.execute(
                "insert into status_history (report_id, to_status, changed_at) values (%s, 'resolved', %s)",
                (report_id, f"2026-12-{day}T20:00Z"),
            )
    (row,) = client.get("/api/v1/map").json()
    assert (row["reportedOn"], row["cleanedOn"]) == ("2026-12-14", "2026-12-19")


def test_too_many_reports_are_refused(client, photo):
    client.app.state.report_limiter = RateLimiter(limit=2, seconds=60)
    assert [send(client, photo).status_code for _ in range(3)] == [201, 201, 429]


def test_rate_limit_is_per_visitor_and_expires():
    clock = [0.0]
    limiter = RateLimiter(limit=1, seconds=10, now=lambda: clock[0])
    limiter.check("a")
    limiter.check("b")
    with pytest.raises(Exception, match="too_many_requests"):
        limiter.check("a")
    clock[0] = 10
    limiter.check("a")


def test_tracking_codes_are_unique_and_easy_to_read():
    codes = {new_code() for _ in range(1000)}
    assert len(codes) == 1000
    assert all(re.fullmatch(r"([2-9A-HJKMNP-TV-Z]{4}-){2}[2-9A-HJKMNP-TV-Z]{4}", code) for code in codes)
