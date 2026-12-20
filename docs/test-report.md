# Test report

Final check before Demo Day, 21 December 2026, 2:12 AM (Bangladesh time), on the version in `main`.

## Automatic tests

| Part | Command | Result |
|---|---|---|
| API (`backend/`) | `pytest`, with a test database | 118 passed |
| Photo screening (`ai-service/`) | `pytest` | 32 passed |
| Website (`frontend/`) | `npm test` | 31 passed |
| Translations | `npm run i18n:check` | 714 texts, complete in English and Bangla |

## Live system

| Check | Result |
|---|---|
| AI service | Running `moshamukto_v2` with a 50% limit |
| 6 sample photos sent to the live photo check | 4 accepted, 1 "not sure", 1 refused, as expected |
| 8 pages of the website | All open |
| Staff data without signing in | Refused, as it should be |

## The photo model

Compared with version 1 on photos that neither version was trained on. The [model card](../ai-service/README.md#model-card-moshamukto_v2) has the details, and [`ai/test_model.ipynb`](../ai/test_model.ipynb) shows the same test run in Google Colab.

| Test | Version 1 at 70% | Version 2 at 50% |
|---|---|---|
| Objects found, VisText-Mosquito test photos | 81% | 85% |
| Objects found, real-life photos | 10% | 47% |
| Ordinary photos wrongly accepted | 10% | 7% |
| 13 of our own photos accepted | 2 | 4, and 2 sent to a person |

## Not tested

- Phones other than the team's own.
- Many residents at the same time.
- Photos from residents in real use.
