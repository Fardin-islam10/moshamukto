"""Download ordinary photos that show none of the five objects into data/ordinary/.

    python get_ordinary.py

Source: COCO 2017 validation photos (https://cocodataset.org). Only photos whose
licence allows commercial use are taken. data/ordinary/credits.csv lists the
licence and the source address of each photo.
"""

import csv
import io
import json
import random
import urllib.request
import zipfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

BASE = "https://s3.amazonaws.com/images.cocodataset.org"
OUT = Path(__file__).resolve().parent / "data" / "ordinary"
HOW_MANY = {"train": 280, "valid": 40, "test": 130}
LICENCES = {4, 5, 7, 8}  # CC BY, CC BY-SA, no known copyright, US government work
# Things that are, hold or often stand beside one of the five objects.
LEAVE_OUT = {
    "bottle", "vase", "potted plant", "bicycle", "car", "motorcycle", "airplane",
    "bus", "train", "truck", "skateboard", "sink", "toilet",
}
# Found by looking through all the photos: a tyre, a robot on tyres, a flower cake, a glass bowl.
REMOVED = {"000000152465.jpg", "000000206218.jpg", "000000453040.jpg", "000000290081.jpg"}


class RemoteFile(io.RawIOBase):
    """Reads parts of an online file, so a 250 MB zip is not downloaded for one list."""

    def __init__(self, url: str) -> None:
        self.url, self.at = url, 0
        with urllib.request.urlopen(urllib.request.Request(url, method="HEAD"), timeout=30) as answer:
            self.size = int(answer.headers["Content-Length"])

    def readable(self):
        return True

    def seekable(self):
        return True

    def tell(self):
        return self.at

    def seek(self, offset, whence=0):
        self.at = offset + (0, self.at, self.size)[whence]
        return self.at

    def readinto(self, buffer):
        end = min(self.at + len(buffer), self.size)
        if end <= self.at:
            return 0
        request = urllib.request.Request(self.url, headers={"Range": f"bytes={self.at}-{end - 1}"})
        with urllib.request.urlopen(request, timeout=60) as answer:
            data = answer.read()
        buffer[: len(data)] = data
        self.at += len(data)
        return len(data)


def main() -> None:
    remote = io.BufferedReader(RemoteFile(f"{BASE}/annotations/annotations_trainval2017.zip"), 1 << 20)
    with zipfile.ZipFile(remote) as archive:
        data = json.loads(archive.read("annotations/instances_val2017.json"))

    unwanted = {c["id"] for c in data["categories"] if c["name"] in LEAVE_OUT}
    skip = {a["image_id"] for a in data["annotations"] if a["category_id"] in unwanted}
    described = {a["image_id"] for a in data["annotations"]}
    photos = [p for p in data["images"] if p["license"] in LICENCES and p["id"] in described - skip]
    random.Random(2026).shuffle(photos)
    print(len(photos), "suitable photos in the list")

    jobs, rest = [], iter(photos)
    for split, number in HOW_MANY.items():
        (OUT / split).mkdir(parents=True, exist_ok=True)
        jobs += [(split, p) for _, p in zip(range(number), rest) if p["file_name"] not in REMOVED]

    def fetch(job):
        split, photo = job
        path = OUT / split / photo["file_name"]
        if not path.exists():
            with urllib.request.urlopen(f"{BASE}/val2017/{photo['file_name']}", timeout=60) as answer:
                path.write_bytes(answer.read())
        return path.stat().st_size

    with ThreadPoolExecutor(12) as pool:
        sizes = list(pool.map(fetch, jobs))
    licences = {x["id"]: x for x in data["licenses"]}
    with open(OUT / "credits.csv", "w", newline="", encoding="utf-8") as file:
        table = csv.writer(file)
        table.writerow(["part", "file", "licence", "licence_url", "source"])
        for split, p in jobs:
            table.writerow([split, p["file_name"], licences[p["license"]]["name"], licences[p["license"]]["url"], p["flickr_url"]])
    print(len(sizes), "photos,", round(sum(sizes) / 1e6), "MB")


if __name__ == "__main__":
    main()
