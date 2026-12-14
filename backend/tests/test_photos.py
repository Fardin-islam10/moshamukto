from io import BytesIO

import pytest
from PIL import Image

from app.services import photos
from app.services.photos import PhotoError, clean_photo


def encode(image: Image.Image, kind: str) -> bytes:
    output = BytesIO()
    image.save(output, kind)
    return output.getvalue()


def test_hidden_details_are_removed(photo):
    original = Image.open(BytesIO(photo))
    assert original.getexif().get_ifd(0x8825), "the test photo must contain GPS data"
    cleaned = clean_photo(photo)
    result = Image.open(BytesIO(cleaned))
    assert dict(result.getexif()) == {}
    assert "exif" not in result.info
    assert b"SecretPhoneMaker" in photo and b"SecretPhoneMaker" not in cleaned


def test_sideways_photo_is_turned_upright(photo):
    assert Image.open(BytesIO(clean_photo(photo))).size == (600, 800)


def test_large_photo_is_shrunk():
    result = Image.open(BytesIO(clean_photo(encode(Image.new("RGB", (4000, 3000)), "JPEG"))))
    assert result.format == "JPEG"
    assert result.size == (1600, 1200)


@pytest.mark.parametrize("kind", ["PNG", "WEBP"])
def test_transparent_images_become_jpeg_on_white(kind):
    result = Image.open(BytesIO(clean_photo(encode(Image.new("RGBA", (20, 20), (0, 0, 0, 0)), kind))))
    assert result.format == "JPEG"
    assert min(result.getpixel((5, 5))) > 250


@pytest.mark.parametrize("data", [b"", b"not a photo", b"<svg xmlns='http://www.w3.org/2000/svg'/>"])
def test_files_that_are_not_photos_are_refused(data):
    with pytest.raises(PhotoError, match="photo_invalid"):
        clean_photo(data)


def test_damaged_and_unsupported_images_are_refused(photo):
    for data in (photo[: len(photo) // 2], encode(Image.new("RGB", (9, 9)), "GIF")):
        with pytest.raises(PhotoError, match="photo_invalid"):
            clean_photo(data)


@pytest.mark.parametrize("kind", ["JPEG", "PNG", "WEBP"])
def test_huge_dimensions_are_refused(monkeypatch, kind):
    monkeypatch.setitem(photos.MAX_PIXELS, kind, 100)
    assert clean_photo(encode(Image.new("RGB", (10, 10)), kind))
    with pytest.raises(PhotoError, match="photo_too_large"):
        clean_photo(encode(Image.new("RGB", (11, 10)), kind))


def test_small_file_that_unpacks_to_a_huge_image_is_refused():
    data = encode(Image.new("RGB", (5000, 5000)), "PNG")
    assert len(data) < 200_000
    with pytest.raises(PhotoError, match="photo_too_large"):
        clean_photo(data)
