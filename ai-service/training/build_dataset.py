"""Step 3. Join the old dataset and the team's labelled photos.

    python training/build_dataset.py --old VISTEXT.zip --v1 moshamukto_v1.pt \\
        --new LABELLED.zip --ordinary ORDINARY_FOLDER --out dataset

--old       the VisText-Mosquito download, as it is (a zip with two zips inside)
--new       photos labelled in Roboflow, exported in "YOLO" format (can be repeated)
--ordinary  photos without any object to find, named like ordinary_place05_1.jpg
--v1        version 1 of the model, to mark pots and tyres in the old water photos,
            where only the water was labelled

Photos of one place never end up on both sides of the train/test split.
"""

import argparse
import io
import tempfile
import zipfile
from collections import Counter, defaultdict
from pathlib import Path

from common import CLASSES, Source, group_of, original_name, split_groups

WATER = CLASSES.index("Standing-Water")
NAMES = {name.lower().replace("_", "-").replace(" ", "-"): i for i, name in enumerate(CLASSES)}
NAMES |= {"tyre": CLASSES.index("Tire")}
SPLITS = ("train", "valid", "test")


def read_boxes(text: str, class_ids: dict[int, int], where: str) -> list[tuple]:
    """Read boxes, or outlines turned into boxes, as (class, x, y, width, height)."""
    boxes = []
    for line in text.splitlines():
        values = line.split()
        if not values:
            continue
        try:
            class_id, numbers = class_ids[int(values[0])], [min(max(float(v), 0), 1) for v in values[1:]]
            if len(numbers) == 4:
                x, y, w, h = numbers
            else:
                xs, ys = numbers[::2], numbers[1::2]
                w, h = max(xs) - min(xs), max(ys) - min(ys)
                x, y = min(xs) + w / 2, min(ys) + h / 2
        except (ValueError, KeyError, IndexError) as error:
            raise SystemExit(f"Cannot read the labels of {where}: {line[:60]}") from error
        if w > 0.002 and h > 0.002:
            boxes.append((class_id, x, y, w, h))
    return boxes


def class_ids_of(source: Source) -> dict[int, int]:
    """Match the classes of an export to ours by name, whatever their order."""
    import yaml

    files = [n for n in source.names if n.rsplit("/", 1)[-1] == "data.yaml"]
    if len(files) != 1:
        raise SystemExit(f"{source.path}: expected one data.yaml. Export in YOLO format.")
    names = yaml.safe_load(source.read(files[0]))["names"]
    names = dict(enumerate(names)) if isinstance(names, list) else names
    result = {}
    for i, name in names.items():
        key = str(name).lower().replace("_", "-").replace(" ", "-")
        if key not in NAMES:
            raise SystemExit(f'{source.path}: unknown class "{name}". Use only: {", ".join(CLASSES)}')
        result[int(i)] = NAMES[key]
    return result


class Dataset:
    def __init__(self, folder: Path) -> None:
        if folder.exists() and any(folder.iterdir()):
            raise SystemExit(f"{folder} is not empty. Choose a new folder.")
        self.folder = folder
        self.objects = {split: Counter() for split in SPLITS}
        self.photos = defaultdict(Counter)  # source -> split -> number
        for split in SPLITS:
            (folder / split / "images").mkdir(parents=True)
            (folder / split / "labels").mkdir()

    def add(self, source: str, split: str, photo: bytes, suffix: str, boxes: list[tuple]) -> None:
        # The source in the name lets compare.py report each one separately.
        name = f"{source}_{self.photos[source][split]:05}"
        self.photos[source][split] += 1
        (self.folder / split / "images" / f"{name}{suffix.lower()}").write_bytes(photo)
        lines = [" ".join([str(c), *(f"{v:.6f}" for v in values)]) for c, *values in boxes]
        (self.folder / split / "labels" / f"{name}.txt").write_text("\n".join(lines))
        self.objects[split].update(c for c, *_ in boxes)


def add_old(data: Dataset, path: str, v1: str) -> None:
    from PIL import Image
    from ultralytics import YOLO

    with tempfile.TemporaryDirectory() as folder:
        with zipfile.ZipFile(path) as outer:
            inner = {key: n for n in outer.namelist() for key in ("Breeding", "Water") if n.endswith(".zip") and key in n.rsplit("/", 1)[-1]}
            if len(inner) != 2:
                raise SystemExit(f"{path} is not the VisText-Mosquito download")
            for key, name in inner.items():
                (Path(folder) / f"{key}.zip").write_bytes(outer.read(name))
        main, water = Source(Path(folder) / "Breeding.zip"), Source(Path(folder) / "Water.zip")
        try:
            split_of = {}
            for name, _ in main.photos():
                split_of.setdefault(original_name(name), name.split("/")[-3])
            for name, _ in main.photos():  # a photo used for testing is never trained on
                if name.split("/")[-3] != "train":
                    split_of[original_name(name)] = name.split("/")[-3]
            in_water_set = {original_name(name) for name, _ in water.photos()}

            same = {i: i for i in range(5)}
            for name, label in main.photos():
                original, split = original_name(name), name.split("/")[-3]
                # Skip copies whose water is not labelled when the water set has the
                # same photo with the water marked, and training copies of test photos.
                if original in in_water_set or split_of[original] != split:
                    continue
                data.add("old", split, main.read(name), ".jpg", read_boxes(main.read(label).decode(), same, name))

            model, used = YOLO(v1), set()
            for name, label in water.photos():
                original = original_name(name)
                split = split_of.get(original, "train")
                if split != "train" and original in used:
                    continue  # one copy is enough for testing
                used.add(original)
                photo = water.read(name)
                image = Image.open(io.BytesIO(photo)).convert("RGB")
                found = model.predict(image, conf=0.5, verbose=False)[0].boxes
                objects = [(int(c), *map(float, box)) for c, box in zip(found.cls, found.xywhn, strict=True)]
                data.add("oldwater", split, photo, ".jpg", objects + read_boxes(water.read(label).decode(), {0: WATER, 1: WATER}, name))
        finally:
            for source in (main, water):
                source._zip.close()


def add_new(data: Dataset, sources: list[str], ordinary: list[str]) -> None:
    items = []  # (source name, source, photo, label, class ids)
    for path in sources:
        source = Source(path)
        class_ids = class_ids_of(source)
        items += [("new", source, name, label, class_ids) for name, label in source.photos()]
    for path in ordinary:
        source = Source(path)
        items += [("ordinary", source, name, "", {}) for name, _ in source.photos()]

    without_place = [name for _, _, name, _, _ in items if not group_of(name)]
    splits = split_groups({group_of(name) for _, _, name, _, _ in items} - {None})
    seen, unlabelled = set(), []
    for kind, source, name, label, class_ids in items:
        split = splits.get(group_of(name), "train")
        if split != "train" and original_name(name) in seen:
            continue
        seen.add(original_name(name))
        boxes = read_boxes(source.read(label).decode(), class_ids, name) if label else []
        if kind == "new" and not boxes:
            unlabelled.append(name)
            continue
        data.add(kind, split, source.read(name), Path(name).suffix, boxes)
    for title, names in (
        ("have no place in the name, so they are used for training only", without_place),
        ("have no boxes and were left out. Move photos with nothing to find to the ordinary folder", unlabelled),
    ):
        if names:
            print(f"WARNING: {len(names)} photos {title}, for example {names[0]}")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--old")
    parser.add_argument("--v1")
    parser.add_argument("--new", action="append", default=[])
    parser.add_argument("--ordinary", action="append", default=[])
    parser.add_argument("--out", required=True, type=Path)
    args = parser.parse_args()
    if bool(args.old) != bool(args.v1):
        parser.error("--old and --v1 go together")

    data = Dataset(args.out)
    if args.old:
        add_old(data, args.old, args.v1)
    add_new(data, args.new, args.ordinary)

    lines = [f"path: {args.out.resolve().as_posix()}", "train: train/images", "val: valid/images", "test: test/images", "names:"]
    lines += [f"  {i}: {name}" for i, name in enumerate(CLASSES)]
    (args.out / "data.yaml").write_text("\n".join(lines) + "\n")

    print(f"\n{'Photos':<18}" + "".join(f"{s:>8}" for s in SPLITS))
    for source, counts in data.photos.items():
        print(f"{source:<18}" + "".join(f"{counts[s]:>8}" for s in SPLITS))
    print(f"\n{'Objects':<18}" + "".join(f"{s:>8}" for s in SPLITS))
    for i, name in enumerate(CLASSES):
        few = "  <- few examples, expect weak results" if data.objects["train"][i] < 150 else ""
        untested = "  <- not in the test photos" if not data.objects["test"][i] else ""
        print(f"{name:<18}" + "".join(f"{data.objects[s][i]:>8}" for s in SPLITS) + few + untested)
    print(f"\nReady: {args.out / 'data.yaml'}")


if __name__ == "__main__":
    main()
