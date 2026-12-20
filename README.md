# MoshaMukto

> **Turning Community Intelligence into Dengue Prevention.**

MoshaMukto is a community reporting and response tool for dengue prevention in Bangladesh. Citizens report possible mosquito breeding sites with a photo and location, trained reviewers verify them, and officers plan and track preventive action on a shared map and dashboard. The whole interface works in **English and বাংলা (Bangla)**.

**Team:** CODEVANCE · **Country:** Bangladesh · **Licence:** MIT

*MoshaMukto* (মশামুক্ত) means "mosquito-free". The project was called *DengueWatch BD* until 3 December 2026 and was renamed to avoid confusion with Dhaka North City Corporation's "Dengue Watch" dashboard.

---

> [!IMPORTANT]
> **Project status: hackathon prototype.**
> Residents can send **real reports** with a photo, follow them with a private code and see verified reports on the map, using our [API](backend/README.md). Signed-in staff review them and track clean-ups. A separate **open admin demo runs on synthetic sample data**, so anyone can explore it without a password. A trained [photo screening model](ai-service/README.md) checks each photo before it is sent and accepts only those that show a **potential** breeding site; a person reviews every report before it goes on the map. There is no official partnership: city corporations do not receive these reports. AI suggestions in the open demo are **mock values**, labelled *"Demo — not a real model output"* on screen. Anything marked 🛠️ *Planned* or 🔬 *Research* below is not built.

| Link | |
|---|---|
| Live prototype | **[moshamukto-fardin-2d35.vercel.app](https://moshamukto-fardin-2d35.vercel.app/)**, or open [`?tour=1`](https://moshamukto-fardin-2d35.vercel.app/?tour=1) for the 60-second guided demo |
| API documentation | [moshamukto-api.onrender.com/docs](https://moshamukto-api.onrender.com/docs) (free hosting: the first visit can take about a minute) |
| Video pitch (YouTube, 2:24) | [youtu.be/qtDiv4YVvZw](https://youtu.be/qtDiv4YVvZw) |
| Pitch deck (PDF, 7 slides) | [Google Drive](https://drive.google.com/file/d/1QSb0dDKMmXgIc3208op075uVckndebMa/view?usp=sharing) |
| Project Idea Document | [docs/project-idea.md](docs/project-idea.md) |
| Architecture | [docs/architecture.md](docs/architecture.md) |
| Pitch deck draft and user survey | [docs/pitch-deck-draft.md](docs/pitch-deck-draft.md) · [docs/user-survey.md](docs/user-survey.md) |
| Business model | [docs/business-model.md](docs/business-model.md): costs, proposed prices and break-even · [docs/market-evidence.md](docs/market-evidence.md): published evidence, with sources |
| For judges | [How the project maps to the judging criteria](docs/project-idea.md#18-hackathon-judging-criteria-mapping) · On the live prototype, click **See it in 60 seconds** (or add `?tour=1` to the address) for a guided demo of the whole workflow |
| AI tools and APIs used | [Disclosure](#ai-tools-and-apis-disclosure) |

![MoshaMukto home page in English](docs/images/home-en.png)

---

## Table of contents

1. [The problem](#the-problem)
2. [UN Sustainable Development Goal](#un-sustainable-development-goal)
3. [Our solution](#our-solution)
4. [Features: implemented vs. planned](#features-implemented-vs-planned)
5. [Screenshots](#screenshots)
6. [Bilingual by design (English and Bangla)](#bilingual-by-design-english-and-bangla)
7. [Tech stack](#tech-stack)
8. [Getting started](#getting-started)
9. [Deployment](#deployment)
10. [Repository structure](#repository-structure)
11. [Known limitations](#known-limitations)
12. [Roadmap](#roadmap)
13. [Responsible AI and privacy](#responsible-ai-and-privacy)
14. [AI tools and APIs disclosure](#ai-tools-and-apis-disclosure)
15. [Team](#team)
16. [Contributing](#contributing)
17. [License](#license)
18. [Acknowledgements](#acknowledgements)

---

## The problem

Dengue is a serious and recurring public-health problem in Bangladesh, and 2023 saw record hospitalisations and deaths according to the Directorate General of Health Services (DGHS). Exact figures and sources are in [docs/project-idea.md](docs/project-idea.md#2-problem-statement) and are still being verified against official DGHS publications.

*Aedes* mosquitoes breed in small pockets of standing water such as discarded containers, tyres, rooftops, construction sites and blocked drains. These sites are:

- **Small, scattered and often short-lived**, so periodic inspections can miss them.
- **Visible to residents** long before they become visible to authorities.
- **Not reported through any simple, structured channel** that leads to action and feedback.

## UN Sustainable Development Goal

MoshaMukto supports **SDG 3, Good Health and Well-being**:

| Target | How the product helps | What it already measures |
|---|---|---|
| **[3.3](https://sdgs.un.org/goals/goal3)**: includes ending the epidemics of neglected tropical diseases, a group in which WHO includes dengue | Breeding places are found and cleared within a 7-day target, before eggs can become adult mosquitoes | Confirmed sites cleaned in time; time from report to clean-up |
| **[3.d](https://sdgs.un.org/goals/goal3)**: stronger early warning and management of health risks | Reports from residents show where water is standing now, on a shared map | Reports per area; time from report to decision |

These figures appear on the staff dashboard. They cover only our own test reports so far, so we make **no claim of measured health impact**.

## Our solution

MoshaMukto closes the loop between **community observation** and **official action**:

1. **Report.** A citizen photographs a possible breeding site and marks its location.
2. **Verify.** AI checks the photo before it is sent, and a trained reviewer decides about every report.
3. **Act.** An officer clears the site within a 7-day target and finishes with a photo. Where it is safe, the resident can clear it and send the photo instead.
4. **Confirm.** The resident sees the officer's photo and answers "Is it clean now?". "No" opens the report again.
5. **See.** A 3D map and a dashboard show which sites are still waiting and for how long.

An **AI photo screening** step checks each photo before the report is sent. It looks for five kinds of object that can hold water and accepts photos that show a **potential breeding site**. If it is not sure, a person decides; if it recognises nothing, the resident is asked for another photo and nothing is saved. It cannot confirm mosquito breeding. *(Planned, not built:)* photo quality checks, and blurring of faces and number plates.

```mermaid
flowchart TD
    C[Citizen] -->|Photo| AI[AI photo screening]
    AI -->|Nothing recognised| C
    AI -->|Potential site, or AI not available| R[Report with location]
    R --> V{Human review}
    V -->|Verified| A[Officer cleans<br/>and sends a photo]
    V -->|Rejected| X[Closed]
    V -->|Needs follow-up| F[Field visit] --> V
    R -->|Safe to clear| Y[Resident cleans<br/>and sends a photo] --> V
    V -->|Photo shows it is clean| D[Resolved]
    A --> D
    D -->|Resident: not clean| A
    V --> M[3D map + dashboard]
```

Full design: **[docs/architecture.md](docs/architecture.md)**.

## Features: implemented vs. planned

Legend:
🎯 **Prototype target** — built and tested locally on sample data; changes to ✅ once publicly deployed ·
✅ **Prototype** — built and deployed ·
🛠️ **Planned** — designed, not built ·
🔬 **Research** — needs validation before being built

This is the **canonical feature list**; the same IDs are used in all project documents.

| # | Feature | Status | What exists today |
|---|---|---|---|
| F1 | Citizen report form | ✅ Deployed | Four-step form: photo from the camera or gallery (shrunk on the device, then uploaded), category, optional description, location from the device or by tapping the map; translated validation; clear messages when sending is slow or fails; a private tracking code on success. No contact details are collected. |
| F2 | Intelligence map | ✅ Deployed | A 3D map (MapLibre with OpenStreetMap data) in day and night colours, with place names in English or Bangla. Each site is a column that grows with every day it waits and drops when the site is clean; **Play** replays the period. Area, category and state filters; a details panel for the selected report; locations rounded to about 100 m. Devices without 3D get a flat Leaflet map with the same sites and colours. **Real reports** (verified only, from the API) and **sample data** are separate views. |
| F3 | Admin dashboard | ✅ Deployed | KPI cards; daily trend; geographic distribution (**raw counts per area, not a risk score**); status breakdown; work-priority indicators; recent reports; area and category filters. In the staff area it uses real reports and adds **response times**: report to decision, report to clean-up, and the longest current wait. |
| F4 | Report verification workflow | ✅ Deployed | In the **Action Center**: Start review → Verify / Reject / Needs follow-up, with a private note. The server refuses skipped steps and records who made each change. Real reports need a staff sign-in; the open demo uses sample data. |
| F5 | Action assignment and tracking | ✅ Deployed | In the **Action Center**: assign an action type to an officer → In progress → Done, which resolves the report; progress bar and history per report. For real reports, an officer gets a link to directions, a **route through the most urgent confirmed sites** (up to four, in Google Maps), and **can finish only with a photo taken after the work**. |
| F6 | Backend API and persistent database | ✅ Deployed | [`backend/`](backend/README.md): reports with photos, private tracking codes, the public map, reviews, actions and the staff dashboard use the API. |
| F7 | AI photo screening | ✅ Deployed | [`ai-service/`](ai-service/README.md): a YOLO11n model trained by the team finds bottles, coconut shells, drain openings, tyres and pots. At 50% confidence or more the photo is accepted and the report goes to the review queue as a potential breeding site, with the object outlined on the photo. Between 25% and 50% the AI is not sure: the report is saved in the "AI not sure" list and a person decides. Below that the photo is refused and the resident can try another. If the service is down, the report is accepted as "not screened". The open demo still shows mock values. |
| F8 | Repeated reports of one place | ✅ Deployed | Staff see other reports within 50 m and can join them. The work is then done once, every resident follows it with their own code, and the map shows one site with the number of reports. A place that was cleaned before is pointed out. A person decides; nothing is joined automatically. Automatic checks for blurred or copied photos are 🛠️ planned. |
| F9 | Automatic face and number-plate blurring | 🛠️ Planned | — |
| F10 | Area Attention Indicator (explainable, rule-based) | 🔬 Research | — (only raw counts are shown) |
| F11 | Authentication and role-based access | ✅ Deployed | Staff sign in through Supabase Auth. The API checks every request against its own staff list and one of three roles: reviewer, officer or admin. |
| F12 | Bilingual interface: English and বাংলা (Bangla) | ✅ Deployed | Full English / Bangla switch, remembered per browser; Bangla digits and dates; light and dark themes. |
| F13 | SMS / low-bandwidth reporting channel | 🔬 Research | — |
| F14 | Report status feedback for citizens | ✅ Deployed | *Track your report* page: enter the private code to see Received → Under review → Verified → Action taken (or Not confirmed), with dates. Codes are also remembered on the device that sent the report. After a clean-up the resident sees the officer's photo and answers **"Is it clean now?"** once; "No" sends the report back to the officers. |
| F15 | Environmental (weather) data layer | 🔬 Research | — |
| F16 | Historical dengue case data layer | 🔬 Research | — |
| F17 | 7-day clean-up clock | ✅ Deployed | A mosquito egg takes [about 7 to 10 days to become an adult](https://www.cdc.gov/mosquitoes/about/life-cycle-of-aedes-mosquitoes.html), so every site has a target: clean within 7 days of the report. Residents, staff and the map show the same countdown; the Action Center lists the sites with the least time left first; the dashboard counts confirmed sites cleaned in time. It is a target, **not a prediction**: nobody knows when the water collected. |
| F18 | Fix it yourself | ✅ Deployed | Until an officer has the job, the resident sees three safe steps for the kind of place they reported, based on [CDC advice](https://www.cdc.gov/mosquitoes/mosquito-control/mosquito-control-at-home.html), and can send a photo of the cleared place. A reviewer compares the photos and confirms it or asks for more. Residents are told **not** to clear drains or building sites. |
| F19 | Do reviewers agree with the AI? | ✅ Deployed | The staff dashboard shows how many AI-flagged reports reviewers confirmed, out of those already decided. |

**Work priority (not a risk score).** The dashboard and Action Center show *High / Medium / Low* priority. It is a simple, visible rule based only on a report's status and how long it has waited (for example, *verified but no action yet* is High). It tells staff what to look at first; it says nothing about dengue risk.

## Screenshots

Taken on 18 December 2026 from the running app. The maps, dashboards and Action Center show synthetic sample data; the tracking page shows a test report.

| Intelligence map (English) | Admin dashboard (Bangla) |
|---|---|
| ![3D map of Dhaka with a column for each reported site, a legend and a replay bar](docs/images/map-en.png) | ![Admin dashboard in Bangla with KPI cards, trend and priority indicators](docs/images/dashboard-bn.png) |

| Action Center (English) | Dashboard (English) |
|---|---|
| ![Action Center with report table and review panel](docs/images/actions-en.png) | ![Admin dashboard in English](docs/images/dashboard-en.png) |

| Report form (Bangla, mobile) | Fix it yourself (Bangla, mobile) | Map (Bangla, mobile) |
|---|---|---|
| ![Citizen report form in Bangla on a phone](docs/images/report-bn-mobile.png) | ![Three safe steps to clear a tyre, in Bangla on a phone](docs/images/track-bn-mobile.png) | ![3D map in Bangla on a phone](docs/images/map-bn-mobile.png) |

## Bilingual by design (English and Bangla)

**Decision:** MoshaMukto provides a bilingual user experience in English and Bangla from its first prototype. This is a core requirement (F12), not an add-on.

**Why it matters in Bangladesh**

- **Accessibility.** Bangla is the national language and the language most residents read most comfortably. An English-only reporting tool would exclude many of the people best placed to spot breeding sites.
- **Adoption and trust.** People are more likely to use, and to trust, a public-health tool in their own language. Clear Bangla instructions also reduce incomplete reports.
- **Professional users.** Reviewers and officers often use English technical terms, so they can switch at any time.

**How it works**

- An **English / বাংলা** switch on every page changes the whole interface immediately. Bangla is the default; a visitor's own choice is remembered in the browser. A link ending in `?lang=en` opens the app in English.
- All interface text lives in `frontend/src/translations/en.json` and `bn.json`. `npm run build` fails if the two files ever have different keys, or if the code uses a key that does not exist.
- Both languages use the **Anek Bangla** typeface, which was designed for Bangla and Latin script together (bundled with the app, no external font request). Bangla text has Bangla digits and dates.
- Allowed exceptions: proper names (MoshaMukto, OpenStreetMap), report IDs, place names printed on the map tiles, and notes written by citizens, which are shown as written and never machine-translated.
- The Bangla wording is the team's draft and still needs review by a native Bangla speaker.

Design details: [architecture §3.1](docs/architecture.md#31-bilingual-interface-english-and-bangla).

## Tech stack

Full table with rationale: [architecture §5](docs/architecture.md#5-technology-stack).

| Layer | Built and online | Planned later |
|---|---|---|
| Frontend | React 19 (Vite), Tailwind CSS 4, React Router, Lucide React icons | Offline report queue (PWA) |
| Design | Anek Bangla for both languages, self-hosted; light theme by default, optional dark theme | — |
| Language | React Context API + JSON translation files | — |
| Maps | MapLibre with OpenFreeMap data (3D map); Leaflet with OpenStreetMap tiles (report form and backup map) | Ward boundaries with PostGIS |
| Charts | Recharts | — |
| API | FastAPI (Python 3.13) | Docker, GitHub Actions CI |
| Data | PostgreSQL on Supabase; synthetic sample JSON + browser `localStorage` for the open admin demo only | — |
| Photos | Hidden details such as GPS removed, then stored in a private Supabase bucket | Blurring of faces and number plates |
| AI | YOLO11n (trained with Ultralytics), run with ONNX Runtime in a separate FastAPI service; mock values in the open demo | Photo quality checks; a second model trained on local photos |
| Staff sign-in | Supabase Auth; the API checks three roles: reviewer, officer and admin | — |
| Hosting | Vercel (website), Render (API and AI service) | — |

## Getting started

**Prerequisites:** Node.js 20.19+ (or 22.12+) and npm, as required by Vite.

```bash
git clone https://github.com/Fardin-islam10/moshamukto.git
cd moshamukto/frontend
npm install
npm run dev          # local dev server at http://localhost:5173
npm run build        # checks translations, then builds to dist/
npm run preview      # serves the production build at http://localhost:4173
npm run i18n:check   # checks that en.json and bn.json have the same keys
npm test             # unit tests for the 7-day clock, response times, routes and screening rules
```

The API and the photo screening service run separately, each with its own Python environment and tests: see [backend/README.md](backend/README.md#run-locally) and [ai-service/README.md](ai-service/README.md).

- **The website needs no API keys or secrets.** In development it expects the API at `http://localhost:8000` ([how to run it](backend/README.md)); set `VITE_API_URL` to use another address. The admin area and guided demo work without it.
- Pages: `/` home · `/report` report form · `/track` track a report · `/map` intelligence map · `/for-cities` for city corporations (proposed plans and cost calculator) · `/about` · `/staff` and `/staff/dashboard` real reports (staff sign-in) · `/admin` and `/admin/actions` open admin demo on sample data.
- To restore the original sample data, use **Reset sample data** in the admin console.
- The app opens in Bangla. Add `?lang=en` to any address to open it in English.
- `node scripts/generate-sample-data.mjs src/data/sampleReports.json` regenerates the synthetic data (fixed seed, so the output is identical).

## Deployment

The website runs on Vercel; the API and the photo screening service run on Render:

| Host | Settings |
|---|---|
| **Vercel** | Import the repository → Root directory `frontend` → Framework preset *Vite* → Build command `npm run build` → Output directory `dist`. `frontend/vercel.json` makes page links work after a reload. |
| **Render** (API and photo screening) | **New → Blueprint** → choose the repository. `render.yaml` holds the settings; enter the database address and Supabase values when asked. |

## Repository structure

The project has three parts that run separately: the website, the API and the photo screening service.

```mermaid
flowchart LR
    W["<b>frontend/</b><br/>React website<br/>(Vercel)"] -->|reports, photos| B["<b>backend/</b><br/>FastAPI service<br/>(Render)"]
    B -->|photo| A["<b>ai-service/</b><br/>YOLO11n model<br/>(Render)"]
    B --> S[("Supabase<br/>database, private photos,<br/>staff sign-in")]
    W -->|map data| O["OpenFreeMap,<br/>OpenStreetMap"]
```

```
moshamukto/
├── frontend/                       # Website: React, Vite, Tailwind CSS
│   ├── public/                     # Favicon
│   ├── scripts/
│   │   ├── check-i18n.mjs          # Checks before every build that both languages are complete
│   │   └── generate-sample-data.mjs
│   ├── src/
│   │   ├── pages/                  # One file per page: Home, ReportSite, TrackReport, MapPage,
│   │   │                           #   ForCities, About, StaffSignIn, Dashboard, ActionCenter
│   │   ├── components/             # Building blocks, for example:
│   │   │                           #   MapStage, CityMap (3D), FlatMap (backup)
│   │   │                           #   CleanUpClock (7-day target), PhotoStep (AI check)
│   │   │                           #   SelfCleanUp (fix it yourself), CleanUpResult ("Is it clean now?")
│   │   │                           #   ReportDetail, ResidentPhotoReview, SamePlace (staff)
│   │   ├── context/                # Shared state: language, theme, sample reports, real reports
│   │   ├── services/               # api.js, staffApi.js, auth.js (real); reportService.js (sample data)
│   │   ├── utils/                  # Rules with unit tests: clock, response times, routes, screening
│   │   ├── translations/           # en.json and bn.json: all text of the interface
│   │   ├── data/                   # Synthetic sample reports
│   │   └── hooks/                  # useTranslation
│   └── vercel.json
├── backend/                        # API: FastAPI, PostgreSQL
│   ├── app/
│   │   ├── main.py                 # Starts the API
│   │   ├── routers/                # reports.py (residents), staff.py, areas.py, health.py
│   │   ├── services/               # Photo cleaning, AI screening, private storage, tracking codes
│   │   ├── domain.py               # Allowed statuses and steps
│   │   ├── auth.py                 # Staff sign-in and roles
│   │   └── migrate.py              # Applies new database migrations when the API starts
│   ├── migrations/                 # Database tables, as numbered SQL files
│   └── tests/
├── ai-service/                     # Photo screening (AGPL-3.0)
│   ├── app/                        # FastAPI service around the model
│   ├── models/                     # moshamukto_v2 (online) and v1, with the files the server runs
│   ├── training/                   # Helpers shared by the training and test scripts
│   ├── scripts/                    # Converts a trained model for the server
│   └── tests/
├── ai/                             # Training and testing the photo model, with the Colab notebooks
├── docs/
│   ├── project-idea.md             # Project Idea Document
│   ├── architecture.md             # Architecture and design decisions
│   ├── test-report.md              # Results of the final check before Demo Day
│   ├── business-model.md           # Costs, proposed prices and break-even
│   ├── market-evidence.md          # Published evidence for the problem and alternatives
│   ├── user-survey.md              # Quick user survey
│   ├── pitch-deck-draft.md         # Round 1 deck content
│   └── images/                     # README screenshots
├── render.yaml                     # Deployment settings for the API and the AI service
├── LICENSE                         # MIT (ai-service/ has its own licence)
└── README.md
```

More detail: [backend/README.md](backend/README.md) and [ai-service/README.md](ai-service/README.md).

## Known limitations

- **Response times are early figures.** They cover only our own test reports so far, and the dashboard says so while fewer than 10 reports are measured. The staff area shows the newest 500 reports.
- **No self-service staff accounts.** An admin creates each account in Supabase and adds it to the staff list with a command.
- **Photos are not blurred yet.** Hidden details such as GPS are removed and photos are private, but faces are not blurred. The form asks people to avoid them.
- **No automatic deletion.** Reports and photos are kept until the team removes them.
- **The free servers sleep** after 15 idle minutes, so the first request can take about a minute. If the AI service does not answer while the resident waits, the report is accepted without a check and the AI is tried once more in the background. If it then recognises nothing, staff find the report under "Not flagged".
- **The AI makes mistakes and misses things.** It knows five kinds of object, not water itself, so **real sites are refused** when they show only a bucket, a drum, a rooftop puddle or a construction pit. It also accepted 14 of 213 ordinary photos in our test. On 13 of our own photos it accepted only 4, and it often gives the wrong name. See its [model card](ai-service/README.md#model-card-moshamukto_v2). AI suggestions on sample reports are fixed mock values.
- **No risk scoring.** The dashboard shows raw counts per area and a work-priority rule only; area counts can reflect how many people report, not how many breeding sites exist.
- **No map clustering.** With a few dozen sample points it is not needed; it would be added if real data volumes required it.
- **Many buildings on the map have the same height,** because OpenStreetMap often has no height for them. Such buildings are drawn 5 m tall.
- **Sample dates move.** The sample reports are shifted by whole days so that the newest one is always from yesterday; otherwise all of them would look overdue.
- **Six listed areas only,** all in Dhaka. Reports can come from anywhere in Bangladesh, but outside these areas they show "Outside the listed areas".
- **Maps need an internet connection.** The 3D map comes from OpenFreeMap, a free public service without an uptime guarantee; if it does not answer, the flat map from OpenStreetMap's servers is shown. Place names come from OpenStreetMap data: the 3D map shows the English or Bangla name where one exists, and the flat maps show the names printed on the tiles.
- **Bangla wording** has not yet been reviewed by a native speaker or tested with citizens.
- **Testing.** The backend has an automated test suite; the AI service has its own tests, and the frontend has unit tests for the 7-day clock, response times, routes and screening rules and scripted in-browser checks for the rest.

## Roadmap

| Phase | Scope | Status |
|---|---|---|
| 0 | Hackathon: docs, frontend prototype on sample data (F1–F5) with a complete English / Bangla interface (F12), demo | ✅ Round 1 deliverables ready: prototype deployed, deck and video published |
| 1 | Working MVP: backend and database (F6), auth and roles (F11), real submissions, private status codes for citizen tracking (F14), all kept bilingual | ✅ Online since 14 December 2026 |
| 2 | AI assist: photo screening (F7) with a published model card, repeated reports (F8), privacy blur (F9) | 🛠️ F7 and F8 deployed; automatic photo quality checks and F9 planned |
| 3 | Small supervised pilot, only if a local partner is secured | 🛠️ Planned |
| 4 | Area Attention Indicator (F10), weather and historical layers (F15, F16), SMS (F13), further accessibility and localisation work | 🔬 Research |

Full roadmap, risks and sustainability plan: [docs/project-idea.md](docs/project-idea.md#12-roadmap).

## Responsible AI and privacy

- **Human-in-the-loop.** The AI decides only whether a photo is accepted, and the resident is told at once and can try another. Every accepted report is verified, rejected and acted on by a person.
- **No overclaiming.** The app says "potential breeding site", never "confirmed". The [model card](ai-service/README.md#model-card-moshamukto_v2) gives the data source, results and known limits, including false alarms.
- **Location privacy.** The map rounds locations to about 100 m; exact coordinates appear only to signed-in staff. The map shows the day of a report, never the time.
- **Image privacy.** Photos are private and only signed-in staff can open them; the resident who reported a site can also see the officer's photo of it. Hidden details such as GPS are removed. *Planned:* blurred faces and number plates, and deletion after a fixed time.
- **Observations are not cases.** Reports describe *possible breeding environments*. They are not dengue cases or a measure of incidence, and the map and dashboard say so.
- **Real reports, kept small.** The form stores a photo, location, category and note, and asks for no names or contact details. Everything in the open admin demo is synthetic, and there is no real case data.

## AI tools and APIs disclosure

**AI tools used to build the project**

| Tool | What it was used for |
|---|---|
| **Claude (Anthropic), via Claude Code** | An AI coding assistant, working under the direction of Team CODEVANCE. It drafted and edited the documentation (`README.md`, `docs/project-idea.md`, `docs/architecture.md`), wrote most of the frontend code, wrote the backend and photo screening service code and their tests, drafted the Bangla translations, generated the synthetic sample data script, ran the build and the in-browser tests, and captured the screenshots. |
| **ElevenLabs** | AI-generated narration voice for the video pitch. The script was written by the team with Claude; the screen recording is a real capture of the prototype, not AI-generated video. |

The Bangla text is an AI-assisted draft and has not yet been reviewed by a native speaker. Team CODEVANCE is responsible for the project's content and decisions.

**AI and external services used by the running app**

| Service | Used for | Notes |
|---|---|---|
| **Our own YOLO11n model** | Photo screening of real reports | Trained by the team with Ultralytics 8.4.239 (AGPL-3.0) on the [VisText-Mosquito](https://data.mendeley.com/datasets/rtsfh7jh7p/3) dataset (CC BY 4.0), and on photos from Open Images, LVIS and COCO ([sources and licences](ai/README.md#photos-and-licences)). It runs on our own service; no photo is sent to an outside AI company. The "AI suggestion" boxes in the open admin demo show **fixed mock values** stored in the sample data, labelled *"Demo — not a real model output"*. |
| [OpenFreeMap](https://openfreemap.org) | 3D map data and label fonts | Free public service, no API key, commercial use allowed, attribution shown on the map. |
| OpenStreetMap tile servers | Background of the report form's map and the flat backup map | Public tiles, no API key, attribution shown on every map. |

No other APIs, analytics, trackers or third-party scripts are used. The font (Anek Bangla) is bundled with the app from an npm package, so no font request leaves the site.

**Images**

- The neighbourhood map and the other drawings on the home page are SVG code written with AI assistance. No image generator was used.
- The screenshots in `docs/images/` are real screenshots of the running prototype (captured with headless Google Chrome), not AI-generated images.

**Open-source tools used**

| Tool | Version | Licence | Used for |
|---|---|---|---|
| [React](https://react.dev) and React DOM | 19.3 | MIT | User interface |
| [Vite](https://vite.dev) and @vitejs/plugin-react | 8.4 / 6.3 | MIT | Development server and production build |
| [Tailwind CSS](https://tailwindcss.com) and @tailwindcss/vite | 4.3 | MIT | Styling |
| [React Router](https://reactrouter.com) | 7.18 | MIT | Page routing |
| [MapLibre GL JS](https://maplibre.org) | 6.22 | BSD-3-Clause | 3D map |
| [Leaflet](https://leafletjs.com) | 1.9 | BSD-2-Clause | Report form map and flat backup map |
| [React Leaflet](https://react-leaflet.js.org) | 5.0 | Hippocratic License 2.1 | React components for Leaflet (an ethics-based licence, not OSI-approved; it does not change this project's MIT licence) |
| [Recharts](https://recharts.org) | 3.11 | MIT | Dashboard charts |
| [Lucide React](https://lucide.dev) | 1.86 | ISC | Icons |
| [Fontsource: Anek Bangla](https://fontsource.org/fonts/anek-bangla) | 5.3 | SIL Open Font License 1.1 | Typeface for Bangla and English |
| [OpenStreetMap](https://www.openstreetmap.org/copyright) data and tiles | — | ODbL (data) | Map background |
| [FastAPI](https://fastapi.tiangolo.com) and [Uvicorn](https://www.uvicorn.org) | 0.168 / 0.56 | MIT / BSD-3-Clause | Backend API and server |
| [Psycopg](https://www.psycopg.org) | 3.3 | LGPL-3.0 | PostgreSQL connection |
| [Pillow](https://python-pillow.org) | 13.0 | MIT-CMU | Checking, shrinking and cleaning photos |
| [HTTPX](https://www.python-httpx.org) | 0.29 | BSD-3-Clause | Calls to photo storage |
| [PyJWT](https://pyjwt.readthedocs.io) with [cryptography](https://cryptography.io) | 2.15 / 51.0 | MIT / Apache-2.0 or BSD-3-Clause | Checking staff sign-in tokens |
| [pydantic-settings](https://github.com/pydantic/pydantic-settings), [python-multipart](https://github.com/Kludex/python-multipart) | 2.16 / 0.0.34 | MIT / Apache-2.0 | Settings and form uploads |
| [pytest](https://pytest.org) | 9.2 | MIT | Backend tests |

The backend uses [Supabase](https://supabase.com) as its hosted PostgreSQL database, private photo storage and staff sign-in, and runs on [Render](https://render.com).

Exact versions are pinned in `frontend/package-lock.json` and `backend/requirements.txt`.

## Team

**Team CODEVANCE**

| Name | Role |
|---|---|
| _[Team member 1]_ | _[Role]_ |
| _[Team member 2]_ | _[Role]_ |
| _[Team member 3]_ | _[Role]_ |

_(Names and roles to be added by the team.)_

## Contributing

Contributions are welcome after the hackathon period:

1. Fork the repository and create a feature branch.
2. Keep changes focused, and add every new piece of interface text to **both** `en.json` and `bn.json`.
3. Do not commit secrets, real personal data or real patient data.
4. Open a pull request that describes what changed and how you tested it.

## License

Released under the **MIT License**. See [LICENSE](LICENSE).

## Acknowledgements

- Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, served by [OpenFreeMap](https://openfreemap.org) in the [OpenMapTiles](https://openmaptiles.org) format. Maps rendered with [MapLibre](https://maplibre.org) and [Leaflet](https://leafletjs.com).
- Typeface: [Anek Bangla](https://fonts.google.com/specimen/Anek+Bangla) (SIL Open Font License).
- Public-health context draws on publications from the Directorate General of Health Services (DGHS), Bangladesh, and the World Health Organization. See the references in [docs/project-idea.md](docs/project-idea.md#17-references).
