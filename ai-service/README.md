# MoshaMukto photo screening

A small, separate FastAPI service. It looks for objects that can hold water in a resident's photo and says whether it shows a **potential breeding site**. Photos that do not are refused; a person reviews every accepted report.

## How it fits in

1. When a resident chooses a photo, the API (`backend/`) removes its hidden details and sends the cleaned photo here. The website never calls this service itself.
2. The API asks again when the report is sent, so the check cannot be skipped.
3. The result decides what happens:

| Result | What happens |
|---|---|
| Any detection at or above the threshold (0.50) | Accepted: *Needs review* in the Action Center, marked "Potential breeding site" |
| Only weaker detections, from 0.25 | Not sure: saved in the *AI not sure* list, where a person decides |
| Nothing at 0.25 or more | Refused: the resident can try another photo, and nothing is saved |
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
  "unsure": false,
  "message": "Potential breeding site. A person must review it.",
  "threshold": 0.5,
  "modelVersion": "moshamukto_v2",
  "imageWidth": 640,
  "imageHeight": 640,
  "detections": [
    {
      "classId": 2,
      "class": "Drain-Inlet",
      "confidence": 0.8222,
      "box": { "left": 126.8, "top": 121.5, "right": 343.1, "bottom": 363.4 }
    }
  ]
}
```

`detections` includes weaker ones, down to 0.25; only those at or above `threshold` count for `qualifies`. Unusable files get `422 photo_invalid`, and large ones `413 photo_too_large`.

| Setting | Default | Meaning |
|---|---|---|
| `CONFIDENCE_THRESHOLD` | 0.50 | Confidence needed for a flag |
| `MINIMUM_CONFIDENCE` | 0.25 | From here up to the threshold the answer is "unsure". Weaker detections are not returned |
| `IGNORED_OBJECTS` | `["Water-Container"]` | Objects the model was taught but does not know well enough |
| `MAX_PHOTO_BYTES` | 10485760 | Upload limit |
| `API_KEY` | empty | Shared secret; empty means anyone can call it |
| `MODEL_PATH` | `models/moshamukto_v2.onnx` | Model file, loaded once at startup |

Photos are processed in memory and never stored here.

## Why ONNX

`moshamukto_v2.pt` is the trained model. The service runs the same model converted to ONNX (`scripts/export_onnx.py`), because PyTorch needs too much memory for a free 512 MB server. On 622 test pictures, both versions returned the same objects and the same answer for every picture. The highest memory use we measured was 283 MB, with version 1, which has the same size, on a Windows laptop with ten 12-megapixel photos.

## Model card: moshamukto_v2

| | |
|---|---|
| Type | YOLO11n object detection, 640-pixel input. Team CODEVANCE continued the training of version 1 with Ultralytics 8.4.239 for 78 rounds (21 December 2026) |
| Objects | Bottle, Coconut-Exocarp, Drain-Inlet, Tire, Vase. It was also taught Water-Container (buckets and drums), but failed our test for it, so that object is switched off |
| Data | 2,822 training photos: [VisText-Mosquito](https://data.mendeley.com/datasets/rtsfh7jh7p/3) by Sayeedi, Jisan and colleagues ([paper](https://arxiv.org/abs/2506.14629)), CC BY 4.0, plus Open Images, LVIS and COCO. [Sources, licences and scripts](../ai/README.md). `tests/drain.jpg` is a VisText-Mosquito test photo, unchanged |

Results on photos that neither version was trained on. A match needs the right object and an overlap of at least 0.5.

| Test | Version 1 at 0.70 | Version 2 at 0.50 (in use) |
|---|---|---|
| VisText-Mosquito, 183 photos: objects found | 342 of 424 (81%) | 361 of 424 (85%) |
| The same photos: right when it names an object | 92% | 90% |
| Real-life photos, 190: objects found | 32 of 309 (10%) | 146 of 309 (47%) |
| The same photos: right when it names an object | 48% | 81% |
| Ordinary photos with none of the objects: wrongly accepted | 21 of 213 (10%) | 14 of 213 (7%) |

We set the rules for replacing version 1 before the training. Version 2 at 0.50 misses one of them narrowly: on the VisText-Mosquito photos it may be right at most 2 points less often, and it is 2.2 points lower. The team chose it because it does better in the other tests. The limit of 0.50 was chosen on separate checking photos.

With the "not sure" group from 0.25 to 0.50, the same test photos split like this:

| | Accepted | Not sure | Refused |
|---|---|---|---|
| 352 photos with one of the five objects | 304 | 12 | 36 |
| 213 ordinary photos | 14 | 11 | 188 |

**Known limits**

- It recognises **objects, not water or mosquitoes**. A dry tyre can be flagged. It can never confirm breeding.
- It does not know rooftops, construction pits, buckets, drums or most other places where water collects, so photos of real sites will be refused. The resident is told what it recognises.
- **Only a very small test on our own photos:** of 13 photos of pots, drums, ponds and drains, it accepted 4 and was not sure about 2 (version 1 accepted 2). Both versions refused a coconut shell at night and an open drain. The name is often wrong: it called a drum a vase. Most of its training photos come from other countries.
- The real-life test photos come from the same collections as part of the training photos, which helps version 2. Many VisText-Mosquito test photos were taken within seconds of a training photo. Results in real use are likely to be lower.
- Some VisText-Mosquito photos appear to come from stock photo sites. The dataset's licence is CC BY 4.0, but we have not checked each photo.

Version 1 stays in `models/`. To go back to it, set `MODEL_PATH=models/moshamukto_v1.onnx` and `CONFIDENCE_THRESHOLD=0.70`.

## Licence

This folder is under the **GNU AGPL 3.0** ([LICENSE](LICENSE)), because the model was trained with Ultralytics YOLO, which uses that licence for its software and for the models it produces. The rest of the repository is under the MIT licence. Selling a closed version would need an [Ultralytics Enterprise licence](https://www.ultralytics.com/license) or a model trained with other software.
