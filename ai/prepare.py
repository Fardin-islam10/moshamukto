"""Step 1. Build data/dataset from the old photos and the ordinary photos.

    python prepare.py "C:/path/VisText-Mosquito ....zip"

The download is a zip that holds two more zips. Only "Breeding Place Detection"
is used here. Photos keep the side (train, valid or test) they had when version 1
was trained, so the test photos are new to both models.
"""

import io
import random
import re
import shutil
import sys
import zipfile
from collections import Counter
from pathlib import Path, PurePosixPath

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "ai-service" / "training"))

from build_dataset import read_boxes  # noqa: E402

OUT, ORDINARY = HERE / "data" / "dataset", HERE / "data" / "ordinary"
NAMES = ["Bottle", "Coconut-Exocarp", "Drain-Inlet", "Tire", "Vase"]
SAME = {i: i for i in range(len(NAMES))}  # the order of the objects does not change
PHOTOS_PER_OBJECT = {"train": 200, "valid": 24, "test": None}  # None: use every photo


def choose(photos: dict[str, set[int]], per_object: int | None, rng: random.Random) -> list[str]:
    """Pick photos until every object appears in enough of them, rarest first."""
    if per_object is None:
        return sorted(photos)
    # Copies of one original photo differ only after ".rf.". One copy is enough.
    originals = {re.sub(r"\.rf\..*$", "", name): name for name in sorted(photos)}
    waiting = sorted(originals.values())
    rng.shuffle(waiting)
    waiting.sort(key=lambda name: -len(photos[name]))
    seen, chosen = Counter(), []
    for name in waiting:
        if any(seen[c] < per_object for c in photos[name]):
            chosen.append(name)
            seen.update(photos[name])
    return chosen


def main(download: str) -> None:
    rng = random.Random(2026)  # the same photos every time
    with zipfile.ZipFile(download) as outer:
        inner = next(n for n in outer.namelist() if n.endswith("Breeding Place Detection.zip"))
        old = zipfile.ZipFile(io.BytesIO(outer.read(inner)))
    names = {n for n in old.namelist() if not n.endswith("/")}

    if OUT.exists():
        shutil.rmtree(OUT)  # made by this script only
    for split, per_object in PHOTOS_PER_OBJECT.items():
        images, labels = OUT / split / "images", OUT / split / "labels"
        images.mkdir(parents=True)
        labels.mkdir()
        photos, texts = {}, {}
        for name in names:
            path = PurePosixPath(name)
            if split in path.parts and "images" in path.parts:
                label = name.replace("/images/", "/labels/").rsplit(".", 1)[0] + ".txt"
                # A few labels are outlines. read_boxes turns them into boxes.
                boxes = read_boxes(old.read(label).decode(), SAME, label) if label in names else []
                texts[name] = "\n".join(" ".join(str(round(v, 6)) for v in box) for box in boxes)
                photos[name] = {box[0] for box in boxes}
        chosen = choose(photos, per_object, rng)
        for i, name in enumerate(chosen):
            (images / f"old_{i:04}.jpg").write_bytes(old.read(name))
            (labels / f"old_{i:04}.txt").write_text(texts[name])

        ordinary = sorted((ORDINARY / split).glob("*.jpg"))
        for path in ordinary:
            shutil.copy(path, images / f"ordinary_{path.name}")
            (labels / f"ordinary_{path.stem}.txt").write_text("")  # empty: nothing to find
        count = Counter(c for name in chosen for c in photos[name])
        print(split, len(chosen), "old +", len(ordinary), "ordinary |", {NAMES[c]: count[c] for c in sorted(count)})

    (OUT / "data.yaml").write_text(
        f"path: {OUT.as_posix()}\ntrain: train/images\nval: valid/images\ntest: test/images\nnames: {NAMES}\n"
    )


if __name__ == "__main__":
    main(sys.argv[1])
