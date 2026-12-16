"""Convert the trained .pt model to the .onnx file that the service runs.

Only needed after training a new model:
    pip install -r requirements-export.txt
    python scripts/export_onnx.py models/moshamukto_v1.pt

Open only .pt files you trust: loading one can run code hidden inside it.
"""

import sys

from ultralytics import YOLO

if len(sys.argv) != 2:
    sys.exit(__doc__)
# "dynamic" lets a wide or tall photo keep its shape, as in the original model.
print("Saved", YOLO(sys.argv[1]).export(format="onnx", imgsz=640, dynamic=True, simplify=True, opset=17))
