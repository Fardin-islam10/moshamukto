"""Step 5. Compare two models on the test photos, at the threshold the app uses.

    python training/compare.py dataset moshamukto_v1.pt moshamukto_v2.pt

"new" photos come from places neither model has seen, so they are the fairest
test. The "old" test photos were mostly taken within a minute of a training
photo, so their results look better than real use.
"""

import argparse
import sys
from collections import Counter, defaultdict
from pathlib import Path

from common import CLASSES, PHOTO_TYPES


def overlap(a, b) -> float:
    w, h = min(a[2], b[2]) - max(a[0], b[0]), min(a[3], b[3]) - max(a[1], b[1])
    if w <= 0 or h <= 0:
        return 0
    area = lambda box: (box[2] - box[0]) * (box[3] - box[1])  # noqa: E731
    return w * h / (area(a) + area(b) - w * h)


def count(found: list, truth: list) -> Counter:
    """Match each detection, strongest first, to a real object of the same class."""
    result, left = Counter(), list(truth)
    for class_id, box in found:
        match = max((t for t in left if t[0] == class_id), key=lambda t: overlap(t[1], box), default=None)
        if match and overlap(match[1], box) >= 0.5:
            result["right", class_id] += 1
            left.remove(match)
        else:
            result["wrong", class_id] += 1
    for class_id, _ in left:
        result["missed", class_id] += 1
    return result


def measure(model_path: str, folder: Path, threshold: float, size: int) -> dict:
    from ultralytics import YOLO

    model = YOLO(model_path)
    if list(model.names.values()) != CLASSES[: len(model.names)]:
        raise SystemExit(f"{model_path} has other classes or another order: {list(model.names.values())}")
    results = defaultdict(Counter)
    for photo in sorted(p for p in (folder / "test" / "images").iterdir() if p.suffix.lower() in PHOTO_TYPES):
        source = photo.name.split("_")[0]
        truth = []
        for line in (folder / "test" / "labels" / f"{photo.stem}.txt").read_text().splitlines():
            class_id, x, y, w, h = (float(v) for v in line.split())
            truth.append((int(class_id), (x - w / 2, y - h / 2, x + w / 2, y + h / 2)))
        boxes = model.predict(photo, conf=threshold, imgsz=size, verbose=False)[0].boxes
        found = [(int(c), tuple(map(float, box))) for c, box in zip(boxes.cls, boxes.xyxyn, strict=True)]
        results[source] += count(found, truth)
        results[source]["photos"] += 1
        results[source]["flagged"] += bool(found)
    return results


def share(part: int, whole: int) -> str:
    return f"{part}/{whole} ({part / whole:.0%})" if whole else "-"


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("dataset", type=Path)
    parser.add_argument("models", nargs=2)
    parser.add_argument("--threshold", type=float, default=0.70)
    parser.add_argument("--size", type=int, default=640, help="416 is the setting of the phone scanner")
    args = parser.parse_args()

    both = [measure(path, args.dataset, args.threshold, args.size) for path in args.models]
    names = [Path(path).stem for path in args.models]
    print(f"Confidence {args.threshold:.2f}, picture size {args.size}\n")
    print("| Test photos | Object | " + " | ".join(f"{n}: found | {n}: correct" for n in names) + " |")
    print("|---" * 6 + "|")
    for source in ("old", "oldwater", "new"):
        for i, name in enumerate(CLASSES):
            cells, real = [], 0
            for result in both:
                right, wrong, missed = (result[source][key, i] for key in ("right", "wrong", "missed"))
                real = right + missed
                cells += [share(right, real), share(right, right + wrong)]
            if real:
                print(f"| {source} | {name} | " + " | ".join(cells) + " |")
    print("\n| Ordinary photos wrongly flagged | " + " | ".join(names) + " |\n|---|---|---|")
    ordinary = [result["ordinary"] for result in both]
    print("| | " + " | ".join(share(o["flagged"], o["photos"]) for o in ordinary) + " |")

    print("\nUse the second model only if it:")
    for source in ("old", "new"):
        found = [sum(r[source]["right", i] for i in range(5)) for r in both]
        verdict = "????" if not found[0] else "PASS" if found[1] >= 0.97 * found[0] else "FAIL"
        print(f"  {verdict}  still finds the first five objects in {source} photos: {found[0]} -> {found[1]}")
    if ordinary[0]["photos"] >= 20:
        print(f"  {'PASS' if ordinary[1]['flagged'] <= ordinary[0]['flagged'] else 'FAIL'}  raises no more false alarms: {ordinary[0]['flagged']} -> {ordinary[1]['flagged']}")
    else:
        print(f"  ????  raises no more false alarms: only {ordinary[0]['photos']} ordinary test photos, at least 20 are needed")
    for i in (5, 6):
        right, wrong, missed = (both[1]["new"][key, i] for key in ("right", "wrong", "missed"))
        good = right >= 0.5 * (right + missed) and right >= 0.7 * (right + wrong)
        verdict = "????" if right + missed < 10 else "PASS" if good else "FAIL"
        print(f"  {verdict}  finds half of {CLASSES[i]} in new photos and is right 70% of the time: {share(right, right + missed)}, {share(right, right + wrong)}")
    print('  "????" means too few test photos to judge.')


if __name__ == "__main__":
    sys.exit(main())
