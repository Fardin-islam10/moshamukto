"""Turn an uploaded file into a clean photo that is safe to store."""

from io import BytesIO
from threading import Lock

from fastapi import HTTPException, UploadFile
from PIL import Image, ImageOps

MAX_PHOTO_BYTES = 10 * 1024 * 1024  # the same limit as the report form

# A tiny file can unpack into a huge image and exhaust the server's memory.
# JPEG may be larger because it can be opened at a reduced size; phones use JPEG.
MAX_PIXELS = {"JPEG": 25_000_000, "PNG": 12_000_000, "WEBP": 12_000_000}
MAX_SIDE = 1600  # enough detail to review, small enough for slow connections

# Unpacked photos are large, so handle one at a time on a small server.
_one_at_a_time = Lock()


class PhotoError(ValueError):
    """The upload cannot be used. The message is a code the frontend translates."""


def read_photo(upload: UploadFile) -> bytes:
    """The cleaned photo from a request, or an error the frontend translates."""
    try:
        return clean_photo(upload.file.read(MAX_PHOTO_BYTES + 1))
    except PhotoError as error:
        raise HTTPException(422, str(error)) from error


def clean_photo(data: bytes) -> bytes:
    """Check, rotate, shrink and re-encode a photo as JPEG.

    Only the pixels are copied into the new file. Hidden details such as GPS
    position, phone model and capture time are left behind.
    """
    if len(data) > MAX_PHOTO_BYTES:
        raise PhotoError("photo_too_large")
    try:
        with _one_at_a_time, Image.open(BytesIO(data), formats=tuple(MAX_PIXELS)) as image:
            # The size comes from the file header, before any pixels are unpacked.
            if image.width * image.height > MAX_PIXELS[image.format]:
                raise PhotoError("photo_too_large")
            # Lets JPEGs unpack at a reduced size, which saves a lot of memory.
            image.draft("RGB", (MAX_SIDE, MAX_SIDE))
            image.thumbnail((MAX_SIDE, MAX_SIDE))
            # Phones store rotation as hidden data, so apply it before removing that.
            image = ImageOps.exif_transpose(image)
            clean = Image.new("RGB", image.size, "white")
            rgba = image.convert("RGBA")
            clean.paste(rgba, mask=rgba.getchannel("A"))
    except PhotoError:
        raise
    except Exception as error:  # Pillow raises many different errors for damaged files
        raise PhotoError("photo_invalid") from error
    output = BytesIO()
    clean.save(output, "JPEG", quality=85)
    return output.getvalue()
