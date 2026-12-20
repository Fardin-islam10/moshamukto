"""Step 2. Continue training version 1 for a few rounds.

    python train.py

A small learning rate keeps what version 1 already knows. Photos are shown whole
(no mosaic), because ordinary photos must be seen on their own to teach "nothing here".
"""

from pathlib import Path

from ultralytics import YOLO

HERE = Path(__file__).resolve().parent


def main() -> None:
    model = YOLO(HERE.parent / "ai-service" / "models" / "moshamukto_v1.pt")
    model.train(
        data=str(HERE / "data" / "dataset" / "data.yaml"),
        project=str(HERE / "runs"), name="short", exist_ok=True,
        epochs=5, imgsz=640, batch=16, nbs=16,
        optimizer="AdamW", lr0=0.0005, lrf=0.1, warmup_epochs=0.5, mosaic=0.0,
        device="cpu", workers=2, cache="ram", seed=2026, plots=False,
    )


if __name__ == "__main__":
    main()
