"""Choose and download labelled real-life photos into data/labelled/.

    python get_labelled.py          choose and download
    python get_labelled.py --list   only count

Sources (their lists must be in data/lists/):
- Open Images V7, validation and test parts. Photos CC BY 2.0, boxes CC BY 4.0 (Google).
- LVIS v1, used for buckets and drums. Boxes CC BY 4.0, photos from COCO.
Only photos whose licence allows commercial use are taken. credits.csv names every photo.
"""

import csv
import hashlib
import io
import json
import sys
import urllib.request
import zipfile
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
LISTS, OUT = HERE / "data" / "lists", HERE / "data" / "labelled"
NAMES = ["Bottle", "Coconut-Exocarp", "Drain-Inlet", "Tire", "Vase", "Water-Container"]
SIDE = 640  # the model looks at 640 pixels

OPEN_IMAGES = {"Bottle": 0, "Coconut": 1, "Tire": 3, "Flowerpot": 4, "Vase": 4, "Barrel": 5}
LVIS = {
    "bottle": 0, "water_bottle": 0, "beer_bottle": 0, "wine_bottle": 0, "coconut": 1, "flowerpot": 4, "vase": 4,
    "bucket": 5, "barrel": 5, "water_jug": 5,  # not "tank": most of those are fuel tanks of motorbikes and trucks
}
VEHICLES = {
    "Car", "Truck", "Bus", "Motorcycle", "Bicycle", "Van", "Taxi", "Vehicle", "Land vehicle", "Wheelchair", "Cart",
    "Ambulance", "Limousine", "Golf cart", "Airplane", "Aircraft", "Tank", "Segway", "Unicycle", "Train", "Wheel",
    "Bicycle wheel", "Helicopter", "Snowmobile", "Jet ski",
}
# Photos with these are not safe as "nothing to find": one of our objects is often near.
UNCLEAR = {
    "Houseplant", "Jug", "Pitcher", "Pitcher (Container)", "Mug", "Coffee cup", "Bowl", "Mixing bowl", "Waste container",
    "Bathtub", "Sink", "Toilet", "Swimming pool", "Teapot", "Container", "Tin can", "Drink", "Beer", "Wine", "Wine glass",
    "Wine rack", "Juice", "Cocktail", "Food", "Table", "Kitchen & dining room table", "Kitchen appliance", "Flower",
    "Plant", "Cosmetics", "Perfume", "Shelf", "Cupboard", "Tableware", "Coffee table", "Countertop", "Box", "Bottle opener",
}
# Found by looking through the photos: tread close-ups, vehicles and other things that are not loose tyres.
REMOVED = {f"oi-{photo}" for photo in (line.strip() for line in (HERE / "removed.txt").read_text().splitlines()) if photo}
MOST = {"Bottle": 500, "Vase": 450, "street": 300, "plain": 250}  # other objects: every suitable photo


def part_of(photo_id: str) -> str:
    """The same photo always lands on the same side: about 75% train, 8% valid, 17% test."""
    value = int(hashlib.sha256(photo_id.encode()).hexdigest()[:8], 16) % 100
    return "test" if value < 17 else "valid" if value < 25 else "train"


def rows(name: str):
    with open(LISTS / name, encoding="utf-8", newline="") as file:
        yield from csv.DictReader(file)


def open_images():
    with open(LISTS / "oi_names.csv", encoding="utf-8", newline="") as file:
        names = dict(row[:2] for row in csv.reader(file))
    for part in ("validation", "test"):
        seen, boxes, bad = defaultdict(set), defaultdict(list), set()
        for row in rows(f"oi_{part}.csv"):
            photo, name = row["ImageID"], names.get(row["LabelName"], "?")
            seen[photo].add(name)
            if name in OPEN_IMAGES:
                x1, x2, y1, y2 = (float(row[k]) for k in ("XMin", "XMax", "YMin", "YMax"))
                boxes[photo].append((OPEN_IMAGES[name], (x1 + x2) / 2, (y1 + y2) / 2, x2 - x1, y2 - y1))
                # One box around a whole group, or a drawing, would teach the wrong thing.
                if row["IsGroupOf"] == "1" or row["IsDepiction"] == "1":
                    bad.add(photo)
        for row in rows(f"oi_{part}_photos.csv"):
            photo = row["ImageID"]
            turned = row["Rotation"] not in ("", "0.0")
            if photo not in seen or photo in bad or turned or "/licenses/by/2.0" not in row["License"]:
                continue
            labels, found = seen[photo], boxes.get(photo, [])
            if found and not labels & VEHICLES:
                # Rare objects decide the kind, so that none of them is lost to the limits.
                kind = NAMES[max(found, key=lambda b: (b[0] in (1, 5), b[3] * b[4]))[0]]
            elif labels & {"Car", "Bus", "Truck", "Motorcycle"} and not labels & (UNCLEAR | (OPEN_IMAGES.keys() - {"Tire"})):
                kind, found = "street", []  # tyres on vehicles are in use, not a breeding place
            elif not found and not labels & (UNCLEAR | VEHICLES):
                kind = "plain"
            else:
                continue
            url = f"https://open-images-dataset.s3.amazonaws.com/{part}/{photo}.jpg"
            yield kind, f"oi-{photo}", url, found, row["License"], row["Author"], row["OriginalLandingURL"]


def lvis_list(text: str, key: str):
    """Read one table of the list. The annotations are read one by one to save memory."""
    decoder = json.JSONDecoder()
    at = text.index(f'"{key}": [') + len(key) + 5
    while True:
        while text[at] in ", \n":
            at += 1
        if text[at] == "]":
            return
        item, at = decoder.raw_decode(text, at)
        yield item


def lvis():
    for part in ("train", "val"):
        with zipfile.ZipFile(LISTS / f"lvis_{part}.zip") as archive:
            name = next(n for n in archive.namelist() if n.endswith(".json") and "__" not in n)
            text = archive.read(name).decode("ascii")  # one byte per letter, about 1 GB for "train"
        classes = {c["id"]: LVIS[c["name"]] for c in lvis_list(text, "categories") if c["name"] in LVIS}
        photos = {p["id"]: p for p in lvis_list(text, "images") if p["license"] in (4, 5, 7, 8)}
        licences = {x["id"]: x["url"] for x in lvis_list(text, "licenses")}
        boxes = defaultdict(list)
        for a in lvis_list(text, "annotations"):
            if a["category_id"] in classes and a["image_id"] in photos:
                p, (x, y, w, h) = photos[a["image_id"]], a["bbox"]
                W, H = p["width"], p["height"]
                boxes[a["image_id"]].append((classes[a["category_id"]], (x + w / 2) / W, (y + h / 2) / H, w / W, h / H))
        del text
        for photo, found in boxes.items():
            p = photos[photo]
            unfinished = set(p.get("not_exhaustive_category_ids", [])) & classes.keys()
            if any(b[0] == 5 for b in found) and not unfinished and len(found) <= 15:
                url = p["coco_url"].replace("http://images.cocodataset.org", "https://s3.amazonaws.com/images.cocodataset.org")
                yield "Water-Container", f"lvis-{photo}", url, found, licences[p["license"]], "", p.get("flickr_url", "")


def choose() -> list:
    by_kind = defaultdict(list)
    for item in [*open_images(), *lvis()]:
        kind, found = item[0], item[3]
        # The main object must be easy to see, as in a photo that a resident takes on purpose.
        main = [b for b in found if NAMES[b[0]] == kind]
        biggest = max((b[3] * b[4] for b in main), default=1)
        if biggest >= 0.015 and not any(item[1].endswith(photo[3:]) for photo in REMOVED):
            by_kind[kind].append(item)
    chosen = []
    for kind, items in sorted(by_kind.items()):
        items.sort(key=lambda item: hashlib.sha256(item[1].encode()).hexdigest()[8:])
        taken = items[: MOST.get(kind, len(items))]
        print(f"{kind:16} {len(items):6} suitable, {len(taken):4} taken", flush=True)
        chosen += taken
    return chosen


def fetch(item):
    kind, photo, url, found, *_ = item
    part = part_of(photo)
    group = "real" if found else "ordinary"
    path = OUT / part / "images" / f"{group}_{kind.split('-')[0].lower()}-{photo}.jpg"
    if not path.exists():
        for attempt in range(3):
            try:
                with urllib.request.urlopen(url, timeout=40) as answer:
                    image = Image.open(io.BytesIO(answer.read())).convert("RGB")
                break
            except Exception:
                if attempt == 2:
                    return None
        image.thumbnail((SIDE, SIDE))
        image.save(path, quality=88)
    label = OUT / part / "labels" / f"{path.stem}.txt"
    label.write_text("\n".join(" ".join(str(round(v, 6)) for v in box) for box in found))
    return part, kind, path.name, item


def main() -> None:
    chosen = choose()
    if "--list" in sys.argv:
        return
    for part in ("train", "valid", "test"):
        for folder in ("images", "labels"):
            (OUT / part / folder).mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(24) as pool:
        done = [row for row in pool.map(fetch, chosen) if row]
    keep = {Path(row[2]).stem for row in done}
    for path in [*OUT.glob("*/images/*.jpg"), *OUT.glob("*/labels/*.txt")]:
        if path.stem not in keep:
            path.unlink()  # left over from an earlier choice
    with open(OUT / "credits.csv", "w", newline="", encoding="utf-8") as file:
        out = csv.writer(file)
        out.writerow(["part", "kind", "file", "licence", "author", "source"])
        out.writerows([part, kind, name, *item[4:]] for part, kind, name, item in done)
    print(len(done), "of", len(chosen), "photos ready")
    for (part, kind), number in sorted(Counter(row[:2] for row in done).items()):
        print(f"{part:6} {kind:16} {number}")


if __name__ == "__main__":
    main()
