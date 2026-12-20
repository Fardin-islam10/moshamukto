# AI training (experiment)

A separate place to train the next photo model. The app itself only uses the finished model in `ai-service/models/`.

**Goal:** accept fewer ordinary photos by mistake, find the five known objects better in real-life photos, and learn a sixth object: water containers (buckets and drums).

## Steps

| Step | Command | What it does |
|---|---|---|
| 1 | `python get_ordinary.py` | Downloads photos with nothing to find (COCO) |
| 2 | `python get_labelled.py` | Downloads labelled real-life photos (Open Images, LVIS). Their lists must be in `data/lists/` |
| 3 | `python prepare_full.py VISTEXT.zip` | Joins them with the photos of version 1 and packs `data/full.zip` |
| 4 | `train_full.ipynb` | Trains in Google Colab on a free graphics card |
| 5 | `python evaluate.py NEW_MODEL.pt --data data/full` | Compares the new model with version 1 and prints PASS or FAIL for each rule |
| 6 | `pack_test.py`, then [`test_model.ipynb`](test_model.ipynb) | Runs the same comparison in Google Colab, with tables and a chart |

Both notebooks are saved with the results of the real runs of 21 December 2026.

The test photos are left out of `full.zip`, so the new model never learns from them. The rules in `evaluate.py` were written before each training.

## First try: short training (20 December 2026)

Four rounds on a laptop (`prepare.py` and `train.py`), with 816 old and 277 ordinary photos. **It failed, so version 1 stayed.**

| At the app's 70% rule | Version 1 | Short model |
|---|---|---|
| Objects found in the old test photos | 342 of 424 | 283 of 424 |
| Right when it names an object | 92% | 97% |
| Ordinary photos wrongly accepted | 15 of 129 | 0 of 129 |

It learned to refuse ordinary photos, but became too careful with real objects.

## Second try: full training (finished 21 December 2026, 12:15 AM)

78 rounds in Google Colab with 2,822 photos. **At 70% it passed six of the seven rules and failed one.**

| At the app's 70% rule, sixth object switched off | Version 1 | New model |
|---|---|---|
| Objects found in the old test photos | 342 of 424 | 330 of 424 |
| Right when it names an object, old test photos | 92% | 94% |
| Objects found in real-life test photos | 32 of 309 | 127 of 309 |
| Right when it names an object, real-life test photos | 48% | 86% |
| Ordinary photos wrongly accepted | 21 of 213 | 11 of 213 |

- **Failed rule:** no object may drop by more than 10% in the old test photos. Bottles fell from 33 to 28 of 50, and tyres from 89 to 79 of 115.
- **Water containers are switched off:** it found 15 of 56, and 50% was needed.
- The real-life test photos come from the same sources as the new training photos, which helps the new model. Neither model has been tested on photos from residents' phones.

**Then the limit was lowered to 50%**, chosen on the checking photos. This fixed the drop in bottles and tyres (37 of 50 and 91 of 115), but missed another rule narrowly: right 90% of the time against 92%, where 2 points were allowed. The team chose this version. Full results: [model card](../ai-service/README.md#model-card-moshamukto_v2).

## Photos and licences

| Source | Used for | Licence |
|---|---|---|
| [VisText-Mosquito](https://data.mendeley.com/datasets/rtsfh7jh7p/3) | The photos of version 1 | CC BY 4.0 |
| [Open Images V7](https://storage.googleapis.com/openimages/web/index.html) | Bottles, pots, vases, tyres, drums, streets and other ordinary photos | Photos CC BY 2.0, boxes CC BY 4.0 |
| [LVIS](https://www.lvisdataset.org/) | Buckets | Boxes CC BY 4.0, photos from COCO |
| [COCO](https://cocodataset.org/) | Ordinary photos | Only photos with CC BY, CC BY-SA or no known restrictions |

The scripts write a `credits.csv` with the licence and source of each photo from Open Images, LVIS and COCO. Photos and trial models stay on this computer (see `.gitignore`).
