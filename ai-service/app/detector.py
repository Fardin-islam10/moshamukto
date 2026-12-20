"""Run the trained YOLO11n model with ONNX Runtime.

The preparation steps repeat what Ultralytics does, without needing PyTorch,
which would not fit comfortably in a small free server. The tests compare the
results with those of the original .pt model.
"""

import ast
from dataclasses import dataclass
from pathlib import Path

import numpy as np
import onnxruntime as ort
from PIL import Image

INPUT_SIZE = 640
STRIDE = 32  # the model needs sides that are a multiple of this
OVERLAP_LIMIT = 0.5  # two boxes of one class overlapping more than this are the same object
MAX_DETECTIONS = 50


@dataclass(frozen=True)
class Detection:
    class_id: int
    class_name: str
    confidence: float
    box: tuple[float, float, float, float]  # left, top, right, bottom in pixels


class Detector:
    def __init__(self, model_path: Path, ignored: frozenset[str] = frozenset()) -> None:
        options = ort.SessionOptions()
        options.intra_op_num_threads = 1
        options.enable_cpu_mem_arena = False  # gives memory back after each photo
        self._session = ort.InferenceSession(str(model_path), options, providers=["CPUExecutionProvider"])
        self._input = self._session.get_inputs()[0].name
        # Ultralytics stores the class names inside the exported file.
        names = ast.literal_eval(self._session.get_modelmeta().custom_metadata_map["names"])
        self.class_names: dict[int, str] = {int(key): name for key, name in names.items()}
        self._ignored = [key for key, name in self.class_names.items() if name in ignored]
        self.version = model_path.stem

    def detect(self, image: Image.Image, minimum_confidence: float) -> list[Detection]:
        """Return the detections, most confident first."""
        pixels, scale, left, top = prepare(image)
        output = self._session.run(None, {self._input: pixels})[0][0].T

        # Each row is: centre x, centre y, width, height, then one score per class.
        scores = output[:, 4:]
        class_ids = scores.argmax(axis=1)
        confidences = scores.max(axis=1)
        keep = (confidences >= minimum_confidence) & ~np.isin(class_ids, self._ignored)
        centres, sizes = output[keep, :2], output[keep, 2:4]
        class_ids, confidences = class_ids[keep], confidences[keep]

        # Undo the resizing and padding, so boxes fit the original photo.
        boxes = np.concatenate([centres - sizes / 2, centres + sizes / 2], axis=1)
        boxes = (boxes - [left, top, left, top]) / scale
        boxes = boxes.clip(0, [image.width, image.height] * 2)

        return [
            Detection(
                class_id=int(class_ids[i]),
                class_name=self.class_names[int(class_ids[i])],
                confidence=round(float(confidences[i]), 4),
                box=tuple(round(float(value), 1) for value in boxes[i]),
            )
            for i in remove_duplicates(boxes, confidences, class_ids)[:MAX_DETECTIONS]
        ]


def prepare(image: Image.Image) -> tuple[np.ndarray, float, int, int]:
    """Shrink to 640 pixels on the long side and pad with grey to a multiple of 32."""
    scale = min(INPUT_SIZE / image.width, INPUT_SIZE / image.height)
    width, height = max(1, round(image.width * scale)), max(1, round(image.height * scale))
    resized = resize(np.asarray(image), width, height)

    pad_x, pad_y = -width % STRIDE / 2, -height % STRIDE / 2
    left, top = round(pad_x - 0.1), round(pad_y - 0.1)
    canvas = np.full((height + -height % STRIDE, width + -width % STRIDE, 3), 114, dtype=np.float32)
    canvas[top : top + height, left : left + width] = resized
    return (canvas / 255).transpose(2, 0, 1)[None], scale, left, top


def resize(pixels: np.ndarray, width: int, height: int) -> np.ndarray:
    """Plain bilinear resizing, as in OpenCV, which prepared the training photos.

    Pillow's own version also smooths the image, so the model would see slightly
    different pixels from those it was trained on.
    """

    def neighbours(old: int, new: int) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
        position = ((np.arange(new) + 0.5) * old / new - 0.5).clip(0, old - 1)
        first = position.astype(int)
        return first, np.minimum(first + 1, old - 1), (position - first).astype(np.float32)

    y0, y1, dy = neighbours(pixels.shape[0], height)
    x0, x1, dx = neighbours(pixels.shape[1], width)
    dy, dx = dy[:, None, None], dx[None, :, None]
    # The large photo stays in whole numbers; only the small picks become decimals.
    upper = pixels[y0][:, x0] * (1 - dx) + pixels[y0][:, x1] * dx
    lower = pixels[y1][:, x0] * (1 - dx) + pixels[y1][:, x1] * dx
    return np.round(upper * (1 - dy) + lower * dy)


def remove_duplicates(boxes: np.ndarray, confidences: np.ndarray, class_ids: np.ndarray) -> list[int]:
    """Keep the most confident box where several of one class overlap."""
    areas = (boxes[:, 2] - boxes[:, 0]) * (boxes[:, 3] - boxes[:, 1])
    waiting = np.argsort(-confidences, kind="stable")
    kept = []
    while waiting.size:
        best, others = waiting[0], waiting[1:]
        kept.append(int(best))
        overlap = np.minimum(boxes[best, 2:], boxes[others, 2:]) - np.maximum(boxes[best, :2], boxes[others, :2])
        shared = overlap.clip(0).prod(axis=1)
        ratio = shared / np.maximum(areas[best] + areas[others] - shared, 1e-9)
        waiting = others[(ratio <= OVERLAP_LIMIT) | (class_ids[others] != class_ids[best])]
    return kept
