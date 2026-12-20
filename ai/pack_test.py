"""Pack data/test.zip for test_model.ipynb: the test photos, both models and the test code.

    python pack_test.py          (after prepare_full.py)

The folders inside are the same as in the repository, so evaluate.py works unchanged.
"""

import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CODE = ["ai/evaluate.py", "ai-service/training/compare.py", "ai-service/training/common.py"]
MODELS = ["ai-service/models/moshamukto_v1.pt", "ai-service/models/moshamukto_v2.pt"]


def main() -> None:
    target = ROOT / "ai" / "data" / "test.zip"
    photos = [p for p in sorted((ROOT / "ai/data/full/test").rglob("*")) if p.suffix in (".jpg", ".txt")]
    with zipfile.ZipFile(target, "w", zipfile.ZIP_STORED) as archive:
        for path in [*(ROOT / name for name in CODE + MODELS), *photos]:
            archive.write(path, path.relative_to(ROOT).as_posix())
    print(target, round(target.stat().st_size / 1e6), "MB,", len(photos) // 2, "photos")


if __name__ == "__main__":
    main()
