"""Step 3. Compare a new model with version 1 at the app's 70% rule.

    python evaluate.py NEW_MODEL.pt                    the short training (data/dataset)
    python evaluate.py NEW_MODEL.pt --data data/full   the full training, with a sixth object
    ... --extra FOLDER                                 more pictures with nothing to find
    ... --five                                         switch the sixth object off

The rules below were written before each training, so they cannot be bent to
fit the result. One FAIL means that the older model stays.
"""

import argparse
import sys
from collections import Counter, defaultdict
from pathlib import Path

HERE = Path(__file__).resolve().parent
SERVICE = HERE.parent / "ai-service"
sys.path.insert(0, str(SERVICE / "training"))

from compare import count  # noqa: E402

NAMES = ["Bottle", "Coconut-Exocarp", "Drain-Inlet", "Tire", "Vase", "Water-Container"]
CONTAINER = 5
VERSION_1 = SERVICE / "models" / "moshamukto_v1.pt"
THRESHOLD, SIZE = 0.70, 640


def measure(model_path: Path, folder: Path, extra: Path | None, five: bool) -> dict[str, Counter]:
    """Count right, wrong and missed objects, separately for each group of test photos."""
    from ultralytics import YOLO

    model = YOLO(model_path)
    if list(model.names.values()) != NAMES[: len(model.names)]:
        raise SystemExit(f"{model_path} has other objects: {list(model.names.values())}")
    only = list(range(5)) if five or len(model.names) == 5 else None
    results = defaultdict(Counter)

    def detect(photo: Path) -> list:
        boxes = model.predict(photo, conf=THRESHOLD, imgsz=SIZE, classes=only, verbose=False)[0].boxes
        return [(int(c), tuple(map(float, box))) for c, box in zip(boxes.cls, boxes.xyxyn, strict=True)]

    for photo in sorted((folder / "test" / "images").glob("*.jpg")):
        truth = []
        for line in (folder / "test" / "labels" / f"{photo.stem}.txt").read_text().splitlines():
            class_id, x, y, w, h = (float(v) for v in line.split())
            truth.append((int(class_id), (x - w / 2, y - h / 2, x + w / 2, y + h / 2)))
        found, group = detect(photo), results[photo.name.split("_")[0]]
        group += count(found, truth)
        group["photos"] += 1
        group["accepted"] += bool(found)
    for photo in sorted(extra.rglob("*.jpg")) if extra else []:
        results["extra"]["photos"] += 1
        results["extra"]["accepted"] += bool(detect(photo))
    return results


def found(group: Counter) -> int:
    return sum(group["right", i] for i in range(5))


def correct(group: Counter) -> float:
    return found(group) / max(1, found(group) + sum(group["wrong", i] for i in range(5)))


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("model", type=Path)
    parser.add_argument("--data", type=Path, default=HERE / "data" / "dataset")
    parser.add_argument("--extra", type=Path)
    parser.add_argument("--five", action="store_true")
    args = parser.parse_args()
    both = [measure(path, args.data, args.extra, args.five) for path in (VERSION_1, args.model)]

    print(f"{'':30}{'version 1':>24}{'new model':>24}")
    for group in ("old", "real"):
        for i, name in enumerate(NAMES):
            real = both[0][group]["right", i] + both[0][group]["missed", i]
            if real:
                cells = [f"found {r[group]['right', i]}/{real}, wrong {r[group]['wrong', i]}" for r in both]
                print(f"{group + ' ' + name:30}{cells[0]:>24}{cells[1]:>24}")
    for group in ("old", "real", "ordinary", "extra"):
        if both[0][group]["photos"]:
            cells = [f"{r[group]['accepted']}/{r[group]['photos']}" for r in both]
            print(f"{group + ' photos accepted':30}{cells[0]:>24}{cells[1]:>24}")

    old, real, ordinary, extra = ([r[group] for r in both] for group in ("old", "real", "ordinary", "extra"))
    full = real[0]["photos"] > 0
    share = 0.95 if full else 0.97  # the full model learns from many other photos too
    rules = [
        (f"old photos: finds at least {share:.0%} as many", found(old[1]) >= share * found(old[0]), f"{found(old[0])} -> {found(old[1])}"),
        ("old photos: no object drops by more than 10%", all(old[1]["right", i] >= 0.9 * old[0]["right", i] for i in range(5)), ""),
        ("old photos: right about as often (2 points)", correct(old[1]) >= correct(old[0]) - 0.02, f"{correct(old[0]):.0%} -> {correct(old[1]):.0%}"),
        ("accepts fewer ordinary photos", ordinary[1]["accepted"] < ordinary[0]["accepted"], f"{ordinary[0]['accepted']} -> {ordinary[1]['accepted']}"),
    ]
    if full:
        rules += [
            ("real-life photos: finds more objects", found(real[1]) > found(real[0]), f"{found(real[0])} -> {found(real[1])}"),
            ("real-life photos: right about as often (2 points)", correct(real[1]) >= correct(real[0]) - 0.02, f"{correct(real[0]):.0%} -> {correct(real[1]):.0%}"),
        ]
    if args.extra:
        rules.append(("accepts no more of the extra pictures", extra[1]["accepted"] <= extra[0]["accepted"], f"{extra[0]['accepted']} -> {extra[1]['accepted']}"))
    print()
    for text, passed, numbers in rules:
        print("PASS" if passed else "FAIL", "", text, numbers)
    if full and not args.five:
        right, wrong, missed = (real[1][key, CONTAINER] for key in ("right", "wrong", "missed"))
        good = right >= 0.5 * (right + missed) and right >= 0.7 * (right + wrong)
        print(f"{'KEEP' if good else 'SWITCH OFF'}  water containers: found {right}/{right + missed}, {right}/{right + wrong} correct (needs 50% and 70%)")


if __name__ == "__main__":
    main()
