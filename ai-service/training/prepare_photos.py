"""Step 1. Get the team's photos ready for labelling.

    python training/prepare_photos.py PHOTOS_FOLDER READY_FOLDER

PHOTOS_FOLDER holds one folder per kind of photo, and in it one per place:

    photos/rooftop/place01/IMG_1234.jpg
    photos/ordinary/place05/IMG_2000.jpg

READY_FOLDER gets copies named rooftop_place01_1.jpg, upright, at most 1280
pixels, and without hidden details such as the GPS position. The place in the
name keeps photos of one place together later. The originals are not changed.
"""

import re
import sys
from collections import Counter
from pathlib import Path

from common import PHOTO_TYPES
from PIL import Image, ImageOps


def prepare(source: Path, target: Path) -> Counter:
    if target.exists() and any(target.iterdir()):
        raise SystemExit(f"{target} is not empty. Choose a new folder.")
    target.mkdir(parents=True, exist_ok=True)
    done, problems = Counter(), []
    for path in sorted(p for p in source.rglob("*") if p.is_file()):
        parts = path.relative_to(source).parts
        place = re.fullmatch(r"place[ _-]?(\d+)", parts[1], re.IGNORECASE) if len(parts) == 3 else None
        if path.suffix.lower() not in PHOTO_TYPES:
            problems.append(f"{path.relative_to(source)}: not JPEG, PNG or WebP (iPhone HEIC must be exported as JPEG)")
            continue
        if not place:
            problems.append(f"{path.relative_to(source)}: should be KIND/placeNN/photo")
            continue
        kind = re.sub(r"[^a-z]+", "-", parts[0].lower()).strip("-")
        group = f"{kind}_place{int(place[1]):02}"
        try:
            with Image.open(path) as image:
                photo = ImageOps.exif_transpose(image).convert("RGB")
        except Exception as error:
            problems.append(f"{path.relative_to(source)}: cannot be opened ({type(error).__name__})")
            continue
        photo.thumbnail((1280, 1280))
        done[group] += 1
        clean = Image.new("RGB", photo.size)  # copies only the pixels
        clean.paste(photo)
        clean.save(target / f"{group}_{done[group]}.jpg", "JPEG", quality=90)
    for problem in problems:
        print("SKIPPED", problem)
    return done


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    counts = prepare(Path(sys.argv[1]), Path(sys.argv[2]))
    kinds = Counter()
    for group, photos in counts.items():
        kinds[group.split("_")[0]] += photos
    for kind, photos in kinds.items():
        places = sum(group.startswith(f"{kind}_") for group in counts)
        print(f"{kind}: {photos} photos from {places} places" + ("" if places >= 3 else "  <- needs at least 3 places"))
