# MoshaMukto photo screening

A small, separate FastAPI service. It looks for objects that can hold water in a resident's photo and says whether it shows a **potential breeding site**. Photos that do not are refused; a person reviews every accepted report.

## How it fits in

1. When a resident chooses a photo, the API (`backend/`) removes its hidden details and sends the cleaned photo here. The website never calls this service itself.
2. The API asks again when the report is sent, so the check cannot be skipped.
3. The result decides what happens:

| Result | What happens |
|---|---|
| Any detection at or above the threshold (0.70) | Accepted: *Needs review* in the Action Center, marked "Potential breeding site" |
| Nothing at or above it | Refused: the resident can try another photo, and nothing is saved |
| Service down, slow or giving a bad answer | Accepted: *Needs review*, marked "Not screened", and checked once more in the background |

## Run locally

```powershell
cd ai-service
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements-dev.txt
.venv\Scripts\python -m uvicorn app.main:app --port 8001
.venv\Scripts\python -m pytest
```

Set `AI_SERVICE_URL=http://localhost:8001` in `backend/.env` to connect the API.

| Endpoint | Purpose |
|---|---|
| `GET /health` | The model is loaded; shows its version and the threshold |
| `POST /predict` | Form field `image` (JPEG, PNG or WebP, up to 10 MB). Needs the `X-API-Key` header when `API_KEY` is set |

```json
{
  "qualifies": true,
  "message": "Potential breeding site. A person must review it.",
  "threshold": 0.7,
  "modelVersion": "moshamukto_v1",
  "imageWidth": 640,
  "imageHeight": 640,
  "detections": [
    {
      "classId": 2,
      "class": "Drain-Inlet",
      "confidence": 0.8241,
      "box": { "left": 127.0, "top": 149.9, "right": 328.9, "bottom": 357.1 }
    }
  ]
}
```

`detections` includes weaker ones, down to 0.25; only those at or above `threshold` count for `qualifies`. Unusable files get `422 photo_invalid`, and large ones `413 photo_too_large`.

| Setting | Default | Meaning |
|---|---|---|
| `CONFIDENCE_THRESHOLD` | 0.70 | Confidence needed for a flag |
| `MINIMUM_CONFIDENCE` | 0.25 | Weaker detections are not returned |
| `MAX_PHOTO_BYTES` | 10485760 | Upload limit |
| `API_KEY` | empty | Shared secret; empty means anyone can call it |
| `MODEL_PATH` | `models/moshamukto_v1.onnx` | Model file, loaded once at startup |

Photos are processed in memory and never stored here.

## Why ONNX

`moshamukto_v1.pt` is the trained model. The service runs the same model converted to ONNX (`scripts/export_onnx.py`), because PyTorch needs too much memory for a free 512 MB server. On the 183 test photos, both versions returned the same objects and the same flag for every photo. The highest memory use we measured was 283 MB, on a Windows laptop with ten 12-megapixel photos.

## Model card: moshamukto_v1

| | |
|---|---|
| Type | YOLO11n object detection, 640-pixel input, trained by Team CODEVANCE with Ultralytics 8.4.239 for 50 epochs |
| Objects | Bottle, Coconut-Exocarp, Drain-Inlet, Tire, Vase |
| Data | [VisText-Mosquito](https://data.mendeley.com/datasets/rtsfh7jh7p/3) breeding place detection set, by Sayeedi, Jisan and colleagues ([paper](https://arxiv.org/abs/2506.14629)), CC BY 4.0. `tests/drain.jpg` is one of its test photos, unchanged |
| Team's test result | Precision 0.903, recall 0.857, mAP50 0.921 |
| At the 0.70 threshold | Precision 0.92 and recall 0.81 per object on the 183 test photos (a match needs the right object and an overlap of at least 0.5) |

**False alarms on ordinary pictures: 6 of 29 were flagged.** These were Windows wallpapers and one portrait, not phone photos, and some are versions of the same picture. The figure is only a warning, not an error rate. A proper check with ordinary street and home photos is still to be done.

**Known limits**

- It recognises **objects, not water or mosquitoes**. A dry tyre can be flagged. It can never confirm breeding.
- It does not know rooftops, construction pits, buckets or most other places where water collects, so photos of real sites will be refused. The resident is told what it recognises. Version 2 is meant to reduce this.
- Nearly all test photos contain one of the five objects, so the test says little about ordinary photos.
- The test photos come from the same collection as the training photos, and many were taken within seconds of each other. Results on residents' photos are likely to be lower.
- Some photos in the dataset appear to come from stock photo sites. The dataset's licence is CC BY 4.0, but we have not checked each photo.

## Licence

This folder is under the **GNU AGPL 3.0** ([LICENSE](LICENSE)), because the model was trained with Ultralytics YOLO, which uses that licence for its software and for the models it produces. The rest of the repository is under the MIT licence. Selling a closed version would need an [Ultralytics Enterprise licence](https://www.ultralytics.com/license) or a model trained with other software.
