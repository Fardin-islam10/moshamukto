"""Shared by the training scripts."""

import hashlib
import re
import zipfile
from collections.abc import Iterator
from pathlib import Path, PurePosixPath

# The first five keep the order of version 1. Never change the order of a trained model.
CLASSES = ["Bottle", "Coconut-Exocarp", "Drain-Inlet", "Tire", "Vase", "Standing-Water", "Water-Container"]
PHOTO_TYPES = (".jpg", ".jpeg", ".png", ".webp")
PLACE = re.compile(r"^(?P<group>[a-z]+(?:-[a-z]+)*_place\d+)", re.IGNORECASE)


class Source:
    """Reads files from a folder or a zip file in the same way."""

    def __init__(self, path: str | Path) -> None:
        self.path = Path(path)
        if not self.path.exists():
            raise SystemExit(f"Not found: {self.path}")
        self._zip = None if self.path.is_dir() else zipfile.ZipFile(self.path)
        self.names = (
            [n for n in self._zip.namelist() if not n.endswith("/")]
            if self._zip
            else [p.relative_to(self.path).as_posix() for p in sorted(self.path.rglob("*")) if p.is_file()]
        )

    def read(self, name: str) -> bytes:
        return self._zip.read(name) if self._zip else (self.path / name).read_bytes()

    def photos(self) -> Iterator[tuple[str, str]]:
        """Every photo with the name of its label file (Roboflow's YOLO layout)."""
        known = set(self.names)
        for name in self.names:
            path = PurePosixPath(name)
            if path.suffix.lower() not in PHOTO_TYPES or "__MACOSX" in path.parts:
                continue
            parts = ["labels" if part == "images" else part for part in path.parts[:-1]]
            label = str(PurePosixPath(*parts, f"{path.stem}.txt"))
            yield name, label if label in known else ""


def original_name(name: str) -> str:
    """Roboflow adds ".rf.<code>" to each copy of a photo. This removes it."""
    return re.sub(r"\.rf\..*$", "", PurePosixPath(name).name)


def group_of(name: str) -> str | None:
    """"rooftop_place03_2.jpg" belongs to "rooftop_place03"."""
    match = PLACE.match(PurePosixPath(name).name)
    return match["group"].lower() if match else None


def split_groups(groups: set[str]) -> dict[str, str]:
    """Put whole places in train, valid or test (70/15/15), separately for each
    kind of photo. The same names always give the same split."""
    result = {}
    for kind in sorted({g.split("_")[0] for g in groups}):
        places = sorted(
            (g for g in groups if g.split("_")[0] == kind), key=lambda g: hashlib.sha256(g.encode()).hexdigest()
        )
        held_back = max(1, round(len(places) * 0.15)) if len(places) >= 3 else 0
        for i, place in enumerate(places):
            result[place] = "test" if i < held_back else "valid" if i < 2 * held_back else "train"
    return result
