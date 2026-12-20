"""The real model runs in these tests. Only the threshold tests use a stand-in."""

from io import BytesIO
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app.config import Settings
from app.detector import Detection, Detector
from app.main import create_app

# An open drain, from the VisText-Mosquito test set (CC BY 4.0, see README).
DRAIN = (Path(__file__).parent / "drain.jpg").read_bytes()


def start(**changes) -> TestClient:
    return TestClient(create_app(Settings(_env_file=None, **changes)))


@pytest.fixture(scope="module")
def client():
    with start() as test_client:
        yield test_client


def send(client, data, name="photo.jpg", kind="image/jpeg", **options):
    return client.post("/predict", files={"image": (name, data, kind)}, **options)


def encode(image: Image.Image, kind: str, **options) -> bytes:
    output = BytesIO()
    image.save(output, kind, **options)
    return output.getvalue()


def stand_in(client, *confidences):
    """Make the model answer with these confidences."""
    found = [Detection(3, "Tire", value, (1.0, 2.0, 3.0, 4.0)) for value in confidences]
    client.app.state.detector.detect = lambda image, minimum: found


def test_flags_an_open_drain_like_the_original_model(client):
    body = send(client, DRAIN).json()
    assert body["qualifies"] is True
    assert body["modelVersion"] == "moshamukto_v2"
    best = body["detections"][0]
    assert best["class"] == "Drain-Inlet"
    # What Ultralytics itself returns for this photo with the .pt file.
    assert best["confidence"] == pytest.approx(0.822, abs=0.02)
    assert list(best["box"].values()) == pytest.approx([127, 122, 343, 363], abs=4)


def test_plain_photo_is_not_flagged(client):
    body = send(client, encode(Image.new("RGB", (800, 600), "steelblue"), "JPEG")).json()
    assert (body["qualifies"], body["detections"]) == (False, [])


@pytest.mark.parametrize(("confidence", "expected"), [(0.4999, False), (0.50, True), (0.95, True)])
def test_threshold_is_included(confidence, expected):
    with start() as client:
        stand_in(client, confidence, 0.3)
        body = send(client, DRAIN).json()
    assert (body["qualifies"], body["threshold"]) == (expected, 0.50)


@pytest.mark.parametrize(("confidences", "unsure"), [((0.4999,), True), ((0.25,), True), ((), False), ((0.8, 0.3), False)])
def test_weaker_detections_make_the_answer_unsure(confidences, unsure):
    with start() as client:
        stand_in(client, *confidences)
        body = send(client, DRAIN).json()
    assert body["unsure"] is unsure
    assert not (body["unsure"] and body["qualifies"])
    assert ("not sure" in body["message"]) is unsure


def test_threshold_can_be_changed(monkeypatch):
    monkeypatch.setenv("CONFIDENCE_THRESHOLD", "0.9")
    with start() as client:
        stand_in(client, 0.85)
        assert send(client, DRAIN).json()["qualifies"] is False


def test_an_object_the_model_does_not_know_well_is_left_out(client):
    detector = client.app.state.detector
    assert "Water-Container" in detector.class_names.values()  # the model was taught it, but failed our test
    assert client.app.state.settings.ignored_objects == {"Water-Container"}
    with start(ignored_objects=frozenset({"Drain-Inlet"})) as other:
        body = send(other, DRAIN).json()
    assert "Drain-Inlet" not in {found["class"] for found in body["detections"]}


def test_never_claims_that_breeding_is_confirmed(client):
    body = send(client, DRAIN).json()
    assert "potential breeding site" in body["message"].lower()
    assert "confirm" not in str(body).lower()


def test_model_is_loaded_once(monkeypatch):
    loads = []
    real = Detector.__init__
    monkeypatch.setattr(Detector, "__init__", lambda self, *args: (loads.append(args), real(self, *args))[1])
    with start() as client:
        for _ in range(3):
            assert send(client, DRAIN).status_code == 200
    assert len(loads) == 1


@pytest.mark.parametrize("kind", ["PNG", "WEBP"])
def test_png_and_webp_work(client, kind):
    data = encode(Image.open(BytesIO(DRAIN)), kind)
    assert send(client, data, name="a", kind="application/octet-stream").json()["qualifies"] is True


def test_sideways_phone_photo_is_turned_upright(client):
    exif = Image.Exif()
    exif[0x0112] = 6
    body = send(client, encode(Image.new("RGB", (400, 300)), "JPEG", exif=exif)).json()
    assert (body["imageWidth"], body["imageHeight"]) == (300, 400)


@pytest.mark.parametrize("size", [(1, 1), (3000, 2), (2, 3000)])
def test_extreme_shapes_do_not_crash(client, size):
    assert send(client, encode(Image.new("RGB", size), "PNG")).status_code == 200


@pytest.mark.parametrize(
    "data",
    [b"", b"not a photo", DRAIN[:2000], encode(Image.new("RGB", (10, 10)), "GIF"), encode(Image.new("RGB", (10, 10)), "BMP")],
    ids=["empty", "text", "cut off", "gif", "bmp"],
)
def test_unusable_files_are_refused(client, data):
    response = send(client, data)  # the name and type claim a JPEG
    assert (response.status_code, response.json()["detail"]) == (422, "photo_invalid")


def test_small_file_that_unpacks_into_a_huge_image_is_refused(client):
    bomb = encode(Image.new("1", (12_000, 12_000)), "PNG")
    assert len(bomb) < 100_000
    assert send(client, bomb).status_code == 413


def test_large_file_is_refused():
    with start(max_photo_bytes=1000) as client:
        assert send(client, b"x" * 1500).status_code == 413  # caught while reading
        assert send(client, b"x" * 50_000).status_code == 413  # caught from the header


def test_photo_is_required(client):
    assert client.post("/predict", data={"other": "1"}).status_code == 422


def test_key_is_checked_when_set():
    with start(api_key="right-key") as client:
        assert send(client, DRAIN).status_code == 401
        assert send(client, DRAIN, headers={"X-API-Key": "wrong"}).status_code == 401
        assert send(client, DRAIN, headers={"X-API-Key": "right-key"}).status_code == 200
        assert client.get("/health").status_code == 200  # the hosting platform has no key


def test_missing_model_stops_the_service(tmp_path):
    with pytest.raises(Exception), start(model_path=tmp_path / "missing.onnx"):
        pass
