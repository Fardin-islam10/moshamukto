"""The training scripts. Training itself is not run here."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent / "training"))

from common import group_of, original_name, split_groups  # noqa: E402
from compare import count  # noqa: E402


def test_photos_of_one_place_share_a_group_after_roboflow_renames_them():
    assert group_of("train/images/rooftop_place03_2_jpg.rf.0123abc.jpg") == group_of("rooftop_place03_9.jpg") == "rooftop_place03"
    assert group_of("IMG_1234.jpg") is None
    assert original_name("a/b_jpg.rf.0123abc.jpg") == original_name("b_jpg.rf.9999.jpg")


def test_every_kind_with_three_places_is_tested_and_mostly_trained():
    places = {f"{kind}_place{i:02}" for kind, n in (("rooftop", 20), ("ordinary", 3), ("container", 2)) for i in range(n)}
    split = split_groups(places)
    kinds = lambda name: [g.split("_")[0] for g in places if split[g] == name]  # noqa: E731
    assert kinds("test").count("rooftop") == kinds("valid").count("rooftop") == 3
    assert kinds("test").count("ordinary") == kinds("valid").count("ordinary") == kinds("train").count("ordinary") == 1
    assert kinds("train").count("container") == 2  # too few places to hold any back
    assert split == split_groups(places)


def test_detections_are_matched_once_and_by_class():
    tyre, far = (3, (0, 0, 1, 1)), (3, (5, 5, 6, 6))
    result = count([tyre, tyre, (4, (0, 0, 1, 1))], [tyre, far])
    assert (result["right", 3], result["wrong", 3], result["missed", 3], result["wrong", 4]) == (1, 1, 1, 1)
