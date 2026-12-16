# Training version 2

Version 1 knows bottles, coconut shells, drain openings, tyres and pots. Version 2 adds what is visible on **rooftops and construction sites**:

| Class | Draw a box around |
|---|---|
| `Standing-Water` | The water itself: puddles on roofs, floors and roads, construction pits, blocked drains, water inside a tyre or pot |
| `Water-Container` | The whole bucket, drum, barrel or open water tank, with or without water |
| `Bottle`, `Coconut-Exocarp`, `Drain-Inlet`, `Tire`, `Vase` | The whole object, as in version 1. `Vase` includes flower pots |

## 1. Take the photos

| Kind (folder name) | Goal |
|---|---|
| `rooftop`, `construction`, `road`: standing water | 150 to 200 in total |
| `container`: buckets, drums and tanks | 150 to 200 |
| `ordinary`: streets, rooms, yards and roofs **with none of the seven objects** | 150, from at least 15 places |

- Two to five photos per place, then move on. Many places matter more than many photos.
- Near and far, sunny and cloudy, from different phones.
- No faces or number plates. Ask before photographing private places, and stay away from roof edges and open pits.

Save them like this:

```
photos/rooftop/place01/IMG_1234.jpg
photos/construction/place01/IMG_1301.jpg
photos/ordinary/place05/IMG_2000.jpg
```

One place keeps one number, so two people must not both use `rooftop/place01`.

```powershell
cd ai-service
.venv\Scripts\python training\prepare_photos.py C:\path\photos C:\path\ready
```

This makes copies with clear names and without hidden details such as GPS.

## 2. Label

1. In Roboflow, create an **Object Detection** project. Check first whether your plan makes the photos public.
2. Add the seven classes with **exactly** the names above.
3. Upload the ready photos, **except** the ones named `ordinary_…`. Keep the file names.
4. Box **every** object of all seven classes in each photo. A tyre left without a box teaches the model to ignore tyres.
5. Let a second person look through the boxes.
6. Generate a version **without augmentation** and export it as **YOLO**. Name the file `labelled.zip`.
7. Put the `ordinary_…` photos in `ordinary.zip`. They need no labels.

## 3 to 5. Join, train and compare

Open `train_v2.ipynb` in Google Colab and follow it.

`build_dataset.py` keeps every place on one side of the train/test split. That matters: in the old dataset, 145 of the 148 test photos with a time in their name were taken in the same minute as a training photo, so the old scores look better than real use.

`compare.py` prints PASS or FAIL for each rule. Version 2 replaces version 1 only if it passes.

**Known weakness:** the old photos show some water that is not labelled, for example in drains. This can teach the model to miss water.

## 6. Use the new model

1. Copy it to `models/moshamukto_v2.pt`.
2. Run `scripts/export_onnx.py` and `scripts/make_web_model.py`.
3. Set `MODEL_PATH`, and add the two new classes to the API and the website (`screening.py`, `screening.js`, `boxes.js` and both translation files).
4. Update the model card in `../README.md` with the new results.
