"""Open an uploaded photo safely."""

from io import BytesIO

from PIL import Image, ImageOps

# A tiny file can unpack into a huge image and exhaust the server's memory.
# JPEG may be larger because it can be opened at a reduced size.
MAX_PIXELS = {"JPEG": 25_000_000, "PNG": 12_000_000, "WEBP": 12_000_000}
MAX_SIDE = 1600  # the model looks at 640 pixels, so more detail is not needed


class PhotoError(ValueError):
    """The upload cannot be used. The message is a short code for the caller."""


def open_photo(data: bytes) -> Image.Image:
    """Return an upright RGB image. The real file type is read from its content,
    because a file name or declared type can be wrong."""
    try:
        with Image.open(BytesIO(data), formats=tuple(MAX_PIXELS)) as image:
            # The size comes from the file header, before any pixels are unpacked.
            if image.width * image.height > MAX_PIXELS[image.format]:
                raise PhotoError("photo_too_large")
            image.draft("RGB", (MAX_SIDE, MAX_SIDE))
            return ImageOps.exif_transpose(image).convert("RGB")
    except PhotoError:
        raise
    except Exception as error:  # Pillow raises many different errors for damaged files
        raise PhotoError("photo_invalid") from error
