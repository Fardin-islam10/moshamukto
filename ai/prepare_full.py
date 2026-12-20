"""Build data/full, the photo set of the full training, and pack it as data/full.zip.

    python prepare_full.py "C:/path/VisText-Mosquito ....zip"

It joins three sources. Every photo keeps its side (train, valid or test):
- old_       the photos of version 1, one copy of each (the download repeats them with small edits)
- real_      labelled real-life photos from get_labelled.py
- ordinary_  photos with nothing to find, from get_ordinary.py and get_labelled.py
"""

import io
import re
import shutil
import sys
import zipfile
from collections import Counter
from pathlib import Path, PurePosixPath

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "ai-service" / "training"))

from build_dataset import read_boxes  # noqa: E402
from get_labelled import NAMES  # noqa: E402

DATA, OUT = HERE / "data", HERE / "data" / "full"
SAME = {i: i for i in range(5)}  # the first five objects keep the order of version 1


def add_old_photos(download: str) -> None:
    with zipfile.ZipFile(download) as outer:
        inner = next(n for n in outer.namelist() if n.endswith("Breeding Place Detection.zip"))
        old = zipfile.ZipFile(io.BytesIO(outer.read(inner)))
    names = sorted(n for n in old.namelist() if "images" in PurePosixPath(n).parts and not n.endswith("/"))
    known, used, number = set(old.namelist()), set(), Counter()
    for name in names:
        part = next(p for p in ("train", "valid", "test") if p in PurePosixPath(name).parts)
        original = (part, re.sub(r"\.rf\..*$", "", PurePosixPath(name).name))
        if part != "test" and original in used:
            continue
        used.add(original)
        label = name.replace("images/", "labels/", 1).rsplit(".", 1)[0] + ".txt"
        boxes = read_boxes(old.read(label).decode(), SAME, label) if label in known else []
        stem = f"old_{number[part]:04}"
        number[part] += 1
        (OUT / part / "images" / f"{stem}.jpg").write_bytes(old.read(name))
        write_label(part, stem, boxes)


def write_label(part: str, stem: str, boxes: list) -> None:
    text = "\n".join(" ".join(str(round(v, 6)) for v in box) for box in boxes)
    (OUT / part / "labels" / f"{stem}.txt").write_text(text)


def main(download: str) -> None:
    if OUT.exists():
        shutil.rmtree(OUT)  # made by this script only
    for part in ("train", "valid", "test"):
        for folder in ("images", "labels"):
            (OUT / part / folder).mkdir(parents=True)
    add_old_photos(download)
    for part in ("train", "valid", "test"):
        for path in (DATA / "labelled" / part / "images").glob("*.jpg"):
            shutil.copy(path, OUT / part / "images")
            shutil.copy(path.parents[1] / "labels" / f"{path.stem}.txt", OUT / part / "labels")
        for path in (DATA / "ordinary" / part).glob("*.jpg"):
            shutil.copy(path, OUT / part / "images" / f"ordinary_coco-{path.name}")
            write_label(part, f"ordinary_coco-{path.stem}", [])

        photos, boxes = Counter(), Counter()
        for label in (OUT / part / "labels").glob("*.txt"):
            classes = [int(line.split()[0]) for line in label.read_text().splitlines()]
            photos.update({NAMES[c] for c in classes})
            boxes.update(NAMES[c] for c in classes)
            photos[label.name.split("_")[0] + " photos"] += 1
        print(part, dict(photos))

    # "path" is left out, so the set works from any folder.
    (OUT / "data.yaml").write_text(f"train: train/images\nval: valid/images\ntest: test/images\nnames: {NAMES}\n")
    with zipfile.ZipFile(DATA / "full.zip", "w", zipfile.ZIP_STORED) as archive:
        for path in sorted(OUT.rglob("*")):
            # The test photos stay here, so the new model can never learn from them.
            if path.is_file() and path.suffix != ".cache" and "test" not in path.relative_to(OUT).parts:
                archive.write(path, path.relative_to(OUT).as_posix())
        archive.write(HERE.parent / "ai-service" / "models" / "moshamukto_v1.pt", "moshamukto_v1.pt")
    print("full.zip", round((DATA / "full.zip").stat().st_size / 1e6), "MB")


if __name__ == "__main__":
    main(sys.argv[1])
