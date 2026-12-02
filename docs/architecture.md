# DengueWatch BD — System Architecture

**Team:** VECTORX
**Document status:** Draft v0.1 (Hackathon Day 1)
**Last updated:** 2 December 2026

> **Scope note.** This document describes both the **hackathon prototype** (frontend only, sample data) and the **target architecture** (full system). Every component is marked:
> ✅ **Prototype** — part of the hackathon build · 🛠️ **Planned** — designed, not built · 🔬 **Research** — needs validation before building.

---

## Contents

1. [Architecture Goals](#1-architecture-goals)
2. [System Context](#2-system-context)
3. [Hackathon Prototype Architecture](#3-hackathon-prototype-architecture)
4. [Target Architecture](#4-target-architecture)
5. [Technology Stack](#5-technology-stack)
6. [Data Model](#6-data-model)
7. [Report Lifecycle](#7-report-lifecycle)
8. [AI Pipeline (Planned)](#8-ai-pipeline-planned)
9. [Area Attention Indicator (Research)](#9-area-attention-indicator-research)
10. [API Design (Planned)](#10-api-design-planned)
11. [Security and Privacy](#11-security-and-privacy)
12. [Deployment](#12-deployment)
13. [Frontend Folder Structure](#13-frontend-folder-structure)
14. [Key Design Decisions](#14-key-design-decisions)
15. [Open Questions](#15-open-questions)

---

## 1. Architecture Goals

| Goal | What it means in practice |
|---|---|
| **Human-in-the-loop** | AI outputs are stored as *suggestions*; only a human reviewer can change a report's verification status. |
| **Mobile-first and lightweight** | Citizen pages must work on low-end Android phones and slow connections. |
| **Privacy by design** | Minimal personal data; exact locations and raw images visible only to authorised roles. |
| **Incremental delivery** | The frontend can be demonstrated with sample data now, and switched to a real API later without a rewrite. |
| **Open and low-cost** | Open-source components and open map data; runnable on free or low-cost hosting. |
| **Explainability** | Any score shown to users (AI confidence, area indicator) must be explainable in plain language. |

---

## 2. System Context

```mermaid
flowchart LR
    Citizen([Citizen / Volunteer])
    Reviewer([Health Worker / Reviewer])
    Officer([City Officer / Coordinator])

    subgraph DW[DengueWatch BD]
        App[Web Application]
    end

    OSM[(OpenStreetMap tiles)]
    Weather[(Public Weather API)]
    DGHS[(DGHS public dengue reports)]

    Citizen -- submits reports, views status --> App
    Reviewer -- verifies reports --> App
    Officer -- assigns & tracks actions --> App
    App -- map tiles --> OSM
    App -. planned .-> Weather
    App -. planned .-> DGHS
```

Dashed lines are planned integrations. The prototype uses only OpenStreetMap tiles.

---

## 3. Hackathon Prototype Architecture

The hackathon prototype is a **static single-page application (SPA)**. There is no server, database or authentication.

```mermaid
flowchart TB
    subgraph Browser
        UI[React pages<br/>Home · Report · Map · Dashboard]
        State[In-memory state<br/>+ localStorage]
        Service[Data service layer<br/>src/services/]
        Sample[(Sample data<br/>src/data/*.json)]
    end
    Tiles[(OpenStreetMap tile server)]

    UI <--> State
    UI --> Service
    Service --> Sample
    UI -- Leaflet --> Tiles
```

| Aspect | Prototype behaviour |
|---|---|
| Data | Sample reports and area data in JSON files, created by the team and labelled **"Sample data"** in the UI. |
| New reports | Added to in-browser state (optionally persisted in `localStorage`). Not sent anywhere. |
| Photos | Previewed locally in the browser; not uploaded. |
| AI suggestion | **Mock value** from sample data, labelled **"Demo — not a real model output"**. |
| Verification / actions | Status changes held in browser state. |
| Authentication | None. The admin dashboard is openly accessible in the demo and labelled as such. |

**Why a service layer?** All components read data through `src/services/` functions (e.g. `getReports()`, `updateReportStatus()`). In the prototype these return sample data; later, only these functions change to call the FastAPI backend. This keeps the UI code unchanged when the backend arrives.

---

## 4. Target Architecture

🛠️ *Planned — not built.*

```mermaid
flowchart TB
    subgraph Client
        Web[React SPA<br/>Citizen · Reviewer · Officer views]
    end

    subgraph Backend[FastAPI application]
        API[REST API<br/>auth · reports · reviews · actions · areas]
        Worker[Background worker<br/>image processing · data sync]
    end

    subgraph Storage
        DB[(PostgreSQL + PostGIS)]
        Obj[(Object storage<br/>report images)]
    end

    subgraph AI[AI service]
        Pre[OpenCV preprocessing<br/>quality checks · privacy blurring]
        Model[PyTorch image classifier]
    end

    Ext1[(Weather API)]
    Ext2[(DGHS public reports)]

    Web -- HTTPS / JSON --> API
    API --> DB
    API --> Obj
    API -- enqueue job --> Worker
    Worker --> Pre --> Model
    Worker --> DB
    Worker -- scheduled sync --> Ext1
    Worker -- scheduled / manual import --> Ext2
```

### 4.1 Components

| Component | Responsibility | Status |
|---|---|---|
| **React SPA** | Citizen reporting, map, reviewer queue, officer dashboard. | ✅ Prototype (sample data) |
| **REST API (FastAPI)** | Validation, authentication, role-based access, CRUD for reports, reviews and actions, geospatial queries. | 🛠️ Planned |
| **Background worker** | Runs image analysis and data sync jobs outside the request cycle so uploads stay fast. | 🛠️ Planned |
| **PostgreSQL + PostGIS** | Relational data and spatial queries (reports within an area, nearby duplicates). | 🛠️ Planned |
| **Object storage** | Report images (S3-compatible). Database stores only references. | 🛠️ Planned |
| **AI service** | Image preprocessing, privacy blurring, classification. | 🛠️ Planned |
| **External data sync** | Weather data and DGHS statistics, stored per area per date. | 🛠️ Planned |

---

## 5. Technology Stack

| Layer | Technology | Why | Status |
|---|---|---|---|
| UI framework | **React** (with Vite) | Widely used, component-based, fast dev builds. | ✅ Prototype |
| Styling | **Tailwind CSS** | Fast, consistent, responsive styling. | ✅ Prototype |
| Routing | React Router | Separate pages for citizen and admin views. | ✅ Prototype |
| Maps | **Leaflet** + **OpenStreetMap** | Open-source, lightweight, no API key needed. | ✅ Prototype |
| Charts | **Recharts** | Simple declarative React charts. | ✅ Prototype |
| Hosting (frontend) | **Vercel** or **Netlify** | Free tier, Git-based deploys. | ✅ Prototype |
| Backend | **Python + FastAPI** | Async, automatic OpenAPI docs, same language as AI code. | 🛠️ Planned |
| Database | **PostgreSQL + PostGIS** | Mature open-source spatial database. | 🛠️ Planned |
| AI | **PyTorch + OpenCV** | Standard tools for transfer learning and image processing. | 🛠️ Planned |
| Auth | JWT-based auth with role claims (library to be chosen) | Separate citizen / reviewer / officer / admin permissions. | 🛠️ Planned |

---

## 6. Data Model

🛠️ *Planned schema. The prototype's sample JSON follows the same field names where practical so it can be migrated.*

```mermaid
erDiagram
    USER ||--o{ REPORT : submits
    USER ||--o{ REVIEW : performs
    REPORT ||--o{ REVIEW : "is reviewed in"
    REPORT ||--o| AI_ASSESSMENT : "has suggestion"
    REPORT ||--o{ ACTION : "leads to"
    AREA ||--o{ REPORT : contains
    AREA ||--o{ ENV_OBSERVATION : has
    AREA ||--o{ CASE_STAT : has

    USER {
        uuid id PK
        string role "citizen | reviewer | officer | admin"
        string display_name
        timestamp created_at
    }
    REPORT {
        uuid id PK
        uuid reporter_id FK "nullable for anonymous"
        geometry location "Point, SRID 4326"
        string site_type "container | tyre | construction | drain | rooftop | other"
        text description
        string image_key
        string status "submitted | under_review | verified | rejected | needs_follow_up | action_assigned | resolved"
        uuid area_id FK
        timestamp created_at
    }
    AI_ASSESSMENT {
        uuid id PK
        uuid report_id FK
        string model_version
        string predicted_label
        float confidence
        json quality_flags
        timestamp created_at
    }
    REVIEW {
        uuid id PK
        uuid report_id FK
        uuid reviewer_id FK
        string decision
        text notes
        timestamp created_at
    }
    ACTION {
        uuid id PK
        uuid report_id FK
        string assigned_team
        string status "assigned | in_progress | done"
        timestamp due_at
        timestamp completed_at
    }
    AREA {
        uuid id PK
        string name
        string admin_level "division | district | upazila | ward"
        geometry boundary "MultiPolygon"
    }
    ENV_OBSERVATION {
        uuid id PK
        uuid area_id FK
        date observed_on
        float rainfall_mm
        float temp_c
        float humidity_pct
        string source
    }
    CASE_STAT {
        uuid id PK
        uuid area_id FK
        date period_start
        date period_end
        int reported_cases
        string source
    }
```

**Notes**

- `AI_ASSESSMENT` is a separate table from `REVIEW`, so a machine suggestion can never be confused with a human decision.
- `model_version` is stored with each assessment for traceability.
- `source` is stored on every external data row so its origin is always visible.
- The granularity of `CASE_STAT` depends on what DGHS actually publishes (to be confirmed).

---

## 7. Report Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Submitted
    Submitted --> UnderReview: reviewer opens report
    UnderReview --> Verified: confirmed breeding site
    UnderReview --> Rejected: not a breeding site / spam / duplicate
    UnderReview --> NeedsFollowUp: field visit required
    NeedsFollowUp --> Verified
    NeedsFollowUp --> Rejected
    Verified --> ActionAssigned: officer assigns team
    ActionAssigned --> Resolved: team marks site cleared
    Rejected --> [*]
    Resolved --> [*]
```

- Only **reviewers** may move a report out of `UnderReview`; the AI cannot.
- Every transition is recorded (who, when, why) for auditability. *(Planned)*
- The citizen sees a simplified version: *Received → Under review → Verified / Not confirmed → Action taken*. *(Planned)*

---

## 8. AI Pipeline (Planned)

🛠️ *Planned. No model exists yet, and no accuracy claims are made. In the prototype, AI fields are mock values.*

```mermaid
flowchart LR
    Img[Uploaded image] --> Q[Quality checks<br/>blur · brightness · size]
    Q --> Dup[Duplicate detection<br/>perceptual hash + nearby reports]
    Dup --> Blur[Privacy blurring<br/>faces · number plates]
    Blur --> Cls[Classifier<br/>pretrained CNN, fine-tuned]
    Cls --> Out[AI_ASSESSMENT<br/>label · confidence · flags]
    Out --> Queue[Reviewer queue<br/>sorted by priority]
```

| Stage | Method | Notes |
|---|---|---|
| Quality checks | OpenCV (e.g. Laplacian variance for blur, mean brightness). | Flags poor photos; does not reject them. |
| Duplicate detection | Perceptual image hash + PostGIS distance query. | Flags likely duplicates for the reviewer. |
| Privacy blurring | Off-the-shelf face / plate detector + blur. | Model choice to be evaluated. |
| Classification | Transfer learning on a pretrained lightweight CNN (e.g. MobileNet / ResNet family). | Labels aligned to `site_type`. |
| Output | Label + confidence + quality flags. | Shown to reviewers as a **suggestion**. |

### 8.1 Data and evaluation plan

1. **Dataset:** collect consented citizen images and/or identify openly licensed datasets; document licence and provenance for every source.
2. **Labelling:** labelled by at least two people with a written guideline; disagreements resolved and recorded.
3. **Split:** train / validation / held-out test, split by location and time to avoid leakage between near-identical photos.
4. **Metrics:** per-class precision and recall, confusion matrix, calibration of confidence scores.
5. **Release rule:** a model is only used in the reviewer queue after its evaluation results are published in the repository, alongside a model card stating limitations.

---

## 9. Area Attention Indicator (Research)

🔬 *Research. Not a forecast, not a validated risk model.*

The goal is a simple, **explainable** indicator that helps officers decide where to look first. A first version would be a transparent weighted sum of normalised factors, for example:

| Factor | Example signal |
|---|---|
| Recent verified reports | Count of verified sites in the area in the last N days. |
| Unresolved sites | Verified sites without completed action. |
| Weather conditions | Recent rainfall and temperature. |
| Historical cases | Reported cases in the same area and period of previous years. |

- Weights and thresholds **must be set and reviewed with public-health domain experts**; the team will not choose them alone.
- The UI must always show *why* an area is highlighted (the contributing factors), not just a colour.
- More advanced statistical or machine-learning models would be considered only after this baseline is validated.

---

## 10. API Design (Planned)

🛠️ *Planned REST endpoints (FastAPI). Indicative; may change.*

| Method | Endpoint | Role | Purpose |
|---|---|---|---|
| `POST` | `/api/v1/reports` | citizen (or anonymous) | Submit a report (multipart: image + JSON). |
| `GET` | `/api/v1/reports/{id}/status` | reporter | Check report status. |
| `GET` | `/api/v1/reports` | reviewer, officer | List/filter reports (status, area, date, bounding box). |
| `GET` | `/api/v1/reports/{id}` | reviewer, officer | Report detail including AI assessment. |
| `POST` | `/api/v1/reports/{id}/reviews` | reviewer | Record verification decision. |
| `POST` | `/api/v1/reports/{id}/actions` | officer | Assign preventive action. |
| `PATCH` | `/api/v1/actions/{id}` | officer, field team | Update action status. |
| `GET` | `/api/v1/areas` | public | Area boundaries + aggregated (non-identifying) counts. |
| `GET` | `/api/v1/areas/{id}/context` | officer | Weather, historical cases, indicator breakdown. |
| `GET` | `/api/v1/stats/summary` | officer | Dashboard aggregates. |

Public endpoints return **aggregated or approximate** data only.

---

## 11. Security and Privacy

| Area | Prototype | Target (planned) |
|---|---|---|
| Secrets | No secrets required. `.env` files are git-ignored; `.env.example` holds placeholders only. | Secrets in hosting provider's secret store. |
| Authentication | None (demo admin view clearly labelled). | Token-based auth; role-based access control. |
| Transport | HTTPS via Vercel/Netlify. | HTTPS everywhere. |
| Location privacy | Sample data only. | Public views show area-level or rounded coordinates; exact points for authorised roles only. |
| Image privacy | Images never leave the browser. | EXIF metadata stripped on upload; faces/plates blurred before display. |
| Abuse prevention | n/a | Rate limiting, file type/size validation, duplicate detection. |
| Auditability | n/a | Status-change history stored per report. |
| Data retention | n/a | Retention policy to be defined; raw images deleted after a set period. |

---

## 12. Deployment

### 12.1 Prototype ✅

```mermaid
flowchart LR
    Dev[Developer] -- git push --> GH[GitHub repository]
    GH -- auto build --> Host[Vercel / Netlify]
    Host -- static files over HTTPS --> User[Browser]
```

- Build command: `npm run build` → static output in `dist/`.
- SPA routing handled with a rewrite rule (all paths → `index.html`).

### 12.2 Target 🛠️

- Frontend: Vercel / Netlify (unchanged).
- Backend + worker: containerised (Docker) on a low-cost cloud host.
- Database: managed PostgreSQL with PostGIS extension.
- Images: S3-compatible object storage.
- CI: GitHub Actions for linting, tests and builds.

---

## 13. Frontend Folder Structure

Proposed structure for the Day 2 prototype (to be created after approval):

```
DengueWatch-BD/
├── docs/
│   ├── project-idea.md
│   └── architecture.md
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/     # Reusable UI (Navbar, ReportCard, StatusBadge, MapView, ...)
│   │   ├── pages/          # Home, ReportSite, MapPage, Dashboard, About
│   │   ├── services/       # Data access layer (sample data now, API later)
│   │   ├── data/           # Sample JSON data — clearly labelled as demo data
│   │   ├── hooks/          # Shared React hooks
│   │   ├── utils/          # Formatting, constants
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── backend/                # Planned — not created during the hackathon
├── .gitignore
├── LICENSE
└── README.md
```

Placing the frontend in `frontend/` keeps room for `backend/` and `ai/` later without restructuring.

---

## 14. Key Design Decisions

| # | Decision | Rationale | Trade-off |
|---|---|---|---|
| D1 | Frontend-only prototype for the hackathon. | Three-day timeline; focus on demonstrable user flows. | No real data persistence or multi-user behaviour in the demo. |
| D2 | Service layer abstracts data access. | Swap sample data for API calls without changing UI components. | Small amount of extra code now. |
| D3 | Leaflet + OpenStreetMap rather than a commercial map SDK. | Open-source, no API key or billing, works well in Bangladesh. | Fewer built-in features than commercial SDKs. |
| D4 | AI suggestions stored separately from human reviews. | Keeps human authority explicit and auditable. | Slightly more complex schema. |
| D5 | Rule-based, explainable area indicator before any ML risk model. | No validated training data; explainability matters for public-health decisions. | Less sophisticated, but honest and reviewable. |
| D6 | PostgreSQL + PostGIS for the target database. | Native spatial queries (within area, nearest neighbour). | Requires PostGIS-capable hosting. |
| D7 | FastAPI for the backend. | Same language as the AI stack; auto-generated API docs. | Two languages in the project (JS + Python). |

---

## 15. Open Questions

1. What geographic granularity does DGHS publicly publish for dengue cases, and in what format?
2. Which weather API offers suitable coverage, resolution and licence terms for Bangladesh?
3. What licence applies to available administrative boundary datasets?
4. Are there openly licensed image datasets of mosquito breeding sites suitable for transfer learning?
5. Who would act as reviewers in a pilot, and what verification guidelines would they follow?
6. What data retention period is appropriate for citizen images?
