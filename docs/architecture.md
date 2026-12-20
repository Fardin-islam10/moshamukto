# MoshaMukto — System Architecture

**Team:** CODEVANCE
**Document status:** v1.0, updated for the final of Aethermind 2026
**Last updated:** 19 December 2026

> **Scope note.** This document describes the **system that is online** and the **target architecture** it grows into. Every component is marked:
> ✅ **Prototype** — built and deployed ·
> 🛠️ **Planned** — designed, not built ·
> 🔬 **Research** — needs validation before being built.
>
> Feature IDs (F1–F19) refer to the canonical list in the [README](../README.md#features-implemented-vs-planned).
>
> **Build status, 19 December 2026.** The website, the API with its database, staff sign-in and the photo screening service are online. The report form, tracking page, public map and staff area use them. A separate AI service screens each new photo (F7). The open admin demo uses sample data. The rest of the target architecture is planned. [§4.2](#42-build-phase-decisions) lists where the build differs from the original target design.

---

## Contents

1. [Architecture Goals](#1-architecture-goals)
2. [System Context](#2-system-context)
3. [Hackathon Prototype Architecture](#3-hackathon-prototype-architecture)
4. [Target Architecture](#4-target-architecture)
5. [Technology Stack](#5-technology-stack)
6. [Data Model](#6-data-model)
7. [Report Lifecycle](#7-report-lifecycle)
8. [AI Pipeline](#8-ai-pipeline)
9. [Area Attention Indicator (Research)](#9-area-attention-indicator-research)
10. [API Design](#10-api-design)
11. [Security and Privacy](#11-security-and-privacy)
12. [Deployment](#12-deployment)
13. [Folder Structure](#13-folder-structure)
14. [Key Design Decisions](#14-key-design-decisions)
15. [Open Questions](#15-open-questions)

---

## 1. Architecture Goals

| Goal | What it means in practice |
|---|---|
| **Human-in-the-loop** | AI outputs are stored as *suggestions*; only a human reviewer can change a report's verification status. The photo check can refuse a photo before a report exists. |
| **Observations ≠ cases** | Reports describe *possible breeding environments* seen by citizens. The system never presents them as confirmed dengue cases or as a measure of incidence. |
| **Bilingual by default** | Every user-facing string exists in English and Bangla from the first prototype; no screen is English-only (F12). |
| **Mobile-first and lightweight** | Citizen pages must work on low-end Android phones and slow connections. |
| **Privacy by design** | Minimal personal data; images blurred by default; public locations generalised; exact locations and raw images visible only to authorised roles. |
| **Incremental delivery** | The frontend can be demonstrated with sample data now, and switched to a real API later without a rewrite. |
| **Open and low-cost** | Open-source components and open map data; runnable on free or low-cost hosting. |
| **Explainability** | Any score shown to users (AI confidence, area indicator) must be explainable in plain language and shown alongside the raw data behind it. |

---

## 2. System Context

```mermaid
flowchart LR
    Citizen([Citizen / Volunteer])
    Reviewer([Health Worker / Reviewer])
    Officer([City Officer / Coordinator])
    Admin([Administrator])

    subgraph DW[MoshaMukto]
        App[Web Application]
    end

    OSM[(OpenFreeMap and<br/>OpenStreetMap)]
    Weather[(Public weather data)]
    DGHS[(DGHS public dengue reports)]

    Citizen -- submits reports --> App
    Citizen -- "follows the report with a private code" --> App
    Reviewer -- verifies reports --> App
    Officer -- assigns & tracks actions --> App
    Admin -- "all reviewer and officer steps" --> App
    App -- map data --> OSM
    App -. "research, F15" .-> Weather
    App -. "research, F16" .-> DGHS
```

Solid lines are online; dashed lines are research items. Staff sign in to work on real reports. A separate admin demo is open to everyone, uses sample data and is labelled as a demo.

---

## 3. Hackathon Prototype Architecture

✅ *Built for Round 1 (2–5 December 2026). It lives on as the open admin demo and the guided tour.*

The Round 1 prototype was a **static single-page application (SPA)** without a server, database or sign-in. Real reports now use the API described in [§4](#4-target-architecture); this section describes the part that still runs on sample data.

```mermaid
flowchart TB
    subgraph Browser
        UI[React pages<br/>Home · Report · Map · Dashboard]
        Lang[LanguageContext<br/>en.json · bn.json]
        State[In-memory state<br/>+ localStorage]
        Service[Data service layer<br/>src/services/]
        Sample[(Synthetic sample data<br/>src/data/*.json)]
    end
    Tiles[(OpenStreetMap tile server)]

    UI <--> State
    Lang --> UI
    UI --> Service
    Service --> Sample
    UI -- Leaflet --> Tiles
```

| Aspect | Behaviour of the open demo |
|---|---|
| Data | Synthetic sample reports and area data in JSON files, created by the team and labelled **"Sample data"** in the UI. No real reports, people or case data. |
| New reports (F1) | The guided demo adds its sample report to `localStorage`. Real reports have gone to the API since 13 December 2026. |
| Photos | The demo keeps no photos. Photos of real reports are uploaded and stored privately. |
| Map (F2) | The same 3D map as for real reports, filled with sample data; sites are labelled as observations, not cases. |
| Dashboard (F3) | Summary charts computed from sample data with Recharts. |
| AI suggestion | **Mock value** from sample data, labelled **"Demo — not a real model output"**. |
| Verification / actions (F4, F5) | Status changes held in browser state, using the same status values as the target design ([§7](#7-report-lifecycle)). |
| Authentication | None. The reviewer and officer views are openly accessible in the demo and labelled as such. |
| Language (F12) | English / বাংলা switcher; all interface text from translation files; preference kept in `localStorage`. See [§3.1](#31-bilingual-interface-english-and-bangla). |

**Why a service layer?** All components read data through `src/services/` functions (e.g. `getReports()`, `updateReportStatus()`). In the demo these return sample data; for real reports, `api.js` and `staffApi.js` call the FastAPI backend. The same screens serve both.

### 3.1 Bilingual interface (English and Bangla)

✅ *Built, F12. Decision: MoshaMukto provides a bilingual user experience in English and Bangla from its initial frontend prototype. The reasons are set out in [project-idea §5.1](project-idea.md#51-bilingual-by-design).*

**Building blocks**

| Part | Location | Responsibility |
|---|---|---|
| `LanguageContext` | `src/context/LanguageContext.jsx` | Holds the current language (`en` or `bn`), exposes `setLanguage()` and `t(key, params)`, saves the choice in `localStorage`, and sets `<html lang>`. |
| `useTranslation` | `src/hooks/useTranslation.js` | Small hook that returns `{ t, language, setLanguage, formatNumber, formatDate }` from the context. |
| Translation files | `src/translations/en.json`, `src/translations/bn.json` | All user-facing text, grouped by area. Both files must have exactly the same keys. |
| `LanguageSwitcher` | `src/components/LanguageSwitcher.jsx` | The **English / বাংলা** toggle in the navigation bar, on every page. |

**Behaviour**

- **Default and persistence.** Bangla is the initial default. A visitor's own choice is stored in `localStorage` (key `dw.languageChoice`, value `en` or `bn`) and restored on the next visit; any other stored value is ignored.
- **Immediate switching.** Every component reads text through `t()`, so changing the language re-renders the whole interface at once, with no reload.
- **No hard-coded text.** Components contain translation keys, not sentences. This covers navigation, buttons, form labels, form validation, notifications, report statuses, site types, map controls and pop-ups, chart labels, tooltips and dashboard descriptions.
- **Keys, not words, in data.** Stored values stay language-neutral (`status: "verified"`, `siteType: "tyre"`); labels are looked up as `t("status.verified")`. Synthetic area names in the sample data carry both forms (`{ "en": "...", "bn": "..." }`).
- **Interpolation and fallback.** `t("report.submitted", { id })` replaces `{id}` in the string. If a key is missing in Bangla, the English text is shown and a warning is logged in development; a missing key in both shows the key itself, so the gap is visible in testing.
- **Numbers and dates.** Counts, dates and chart axes use `Intl.NumberFormat` and `Intl.DateTimeFormat` with `en-GB` or `bn-BD`, so Bangla mode shows Bangla digits. Report IDs and coordinates stay in Latin digits because they are technical identifiers.
- **Allowed exceptions to "no mixed language".** Proper technical terms (*OpenStreetMap*, *Leaflet*), report IDs, the OpenStreetMap attribution, place names drawn on the map tiles (which come from OpenStreetMap data and cannot be translated by the app) and text written by citizens, which is shown as entered and never machine-translated.

**Typography and layout**

- **Anek Bangla** is self-hosted through the `@fontsource-variable/anek-bangla` package (SIL Open Font License), so no request goes to a third-party font server and the font works offline once cached. It covers Bangla and Latin script, so both languages use it.
- Bangla text gets slightly more line height than English to keep vowel signs readable.
- Layouts must not depend on English text length: no fixed-width buttons, labels may wrap, flex items use `min-w-0`, and the navigation collapses into a menu on small screens.
- Tested at about 360 px width (small phone) and on desktop, with the longest Bangla labels; colour contrast meets WCAG AA (4.5:1 for body text) in both languages.

**Map and charts**

- Map button titles, the legend, filters and site labels use `t()`; the map is re-created when the language changes. MapLibre cannot join Bangla letters correctly, so the browser draws Bangla place names as small images for the map.
- Recharts axis ticks, legends and tooltips use `t()` for labels and the number formatter for values.

**Quality checks**

- A small key-parity script (planned for Day 2/3) compares `en.json` and `bn.json` and fails if a key exists in only one file.
- A manual checklist per page: switch language, check for leftover English, check wrapping on mobile, reload and confirm the choice is remembered.
- All Bangla strings are drafts until reviewed by a native Bangla speaker.

**Draft glossary of core terms** (to be reviewed by a native Bangla speaker; final wording also tracked as an [open question](#15-open-questions)):

| Key | English | বাংলা (draft) |
|---|---|---|
| `status.submitted` | Submitted | জমা দেওয়া হয়েছে |
| `status.under_review` | Under review | পর্যালোচনাধীন |
| `status.verified` | Verified | যাচাইকৃত |
| `status.rejected` | Rejected | বাতিল |
| `status.needs_follow_up` | Needs follow-up | আরও যাচাই প্রয়োজন |
| `status.action_assigned` | Action assigned | ব্যবস্থা নির্ধারিত |
| `status.resolved` | Resolved | সমাধান হয়েছে |
| `siteType.container` | Water container | পানি জমে থাকা পাত্র |
| `siteType.tyre` | Tyre | টায়ার |
| `siteType.construction` | Construction site | নির্মাণস্থল |
| `siteType.drain` | Drain | নালা |
| `siteType.rooftop` | Rooftop | ছাদ |
| `siteType.other` | Other | অন্যান্য |
| `common.potentialSite` | Potential breeding site | সম্ভাব্য প্রজননস্থল |
| `common.sampleData` | Sample data | নমুনা ডেটা |
| `ai.demoLabel` | Demo — not a real model output | ডেমো — প্রকৃত মডেলের ফলাফল নয় |

---

## 4. Target Architecture

*The diagram is the original long-term design. [§4.1](#41-components) shows which parts are online, and [§4.2](#42-build-phase-decisions) where we chose something simpler.*

```mermaid
flowchart TB
    subgraph Client
        Web[React SPA / PWA<br/>Citizen · Reviewer · Officer · Admin views]
    end

    subgraph Backend[FastAPI application]
        API[REST API<br/>auth · reports · reviews · actions · areas]
        Worker[Background worker<br/>image processing · data sync]
    end

    subgraph Storage
        DB[(PostgreSQL + PostGIS)]
        Obj[(Object storage<br/>raw + blurred images)]
    end

    subgraph AI[AI service]
        Pre[OpenCV preprocessing<br/>quality checks · privacy blurring]
        Model[PyTorch image classifier]
    end

    Ext1[(Weather data — research)]
    Ext2[(DGHS public reports — research)]

    Web -- HTTPS / JSON --> API
    API --> DB
    API --> Obj
    API -- enqueue job --> Worker
    Worker --> Pre --> Model
    Worker --> DB
    Worker -. scheduled sync .-> Ext1
    Worker -. manual import .-> Ext2
```

### 4.1 Components

| Component | Responsibility | Status |
|---|---|---|
| **React SPA** | Citizen reporting, map, reviewer queue, officer dashboard, in English and Bangla (F1–F5, F12, F14, F17–F19). | ✅ Deployed |
| **REST API (FastAPI)** | Validation, checks of sign-in tokens, role-based access, reports, reviews, actions and joined reports (F6, F8, F11). | ✅ Deployed |
| **Background worker** | Runs image analysis and data sync jobs outside the request cycle. Today the API does this with background tasks. | 🛠️ Planned |
| **PostgreSQL** | Reports, history, actions, AI results and staff (F6). PostGIS for ward boundaries is planned. | ✅ Deployed |
| **Object storage** | Report photos in a private Supabase bucket. The database stores only keys. Blurred copies are planned. | ✅ Deployed |
| **Image quality and blurring** | Automatic quality and copy checks, face and number-plate blurring (part of F8, F9). | 🛠️ Planned |
| **AI photo screening** | Flags photos that show a potential breeding site (F7). | ✅ Deployed |
| **External data sync** | Weather data and DGHS statistics, stored per area per period (F15, F16). | 🔬 Research |

### 4.2 Build-phase decisions

Made on 12 December 2026 for a ten-day build with free hosting. Where they differ from the target design in this document, these apply to the build.

| Target design | What we built | Why |
|---|---|---|
| PostGIS geometry columns | Plain `lat` / `lng` columns in PostgreSQL | Finding nearby reports at this scale needs only a distance formula. PostGIS can be added later for ward boundaries. |
| Separate worker and AI service | The API screens photos in the background by calling a separate AI service | No queue to run; the AI can fail or be replaced without touching reports. |
| `REVIEW` and `AUDIT_LOG` tables | One `status_history` table | Records who changed a status, when and why, and gives real response times. |
| Citizen accounts | Anonymous reports with a private tracking code | Less personal data and fewer steps for residents. |
| S3-compatible storage and own JWT sign-in | Supabase Storage and Supabase Auth (staff only) | Ready-made and free at this scale. |
| PyTorch on the server | Train with PyTorch, run a small exported model | Free servers have about 512 MB of memory. |
| Leaflet map with status markers | 3D map with MapLibre and OpenFreeMap vector tiles; Leaflet stays as the backup | Waiting time becomes visible as height, labels can follow the language, and the map still works without 3D. The library is about 300 KB compressed and only the map page loads it. |
| No time target | A 7-day clean-up clock (`frontend/src/utils/cleanUpClock.js`) | One rule used by the map, tracking page, Action Center and dashboard. It counts whole days in Bangladesh, because the public map gives only the day of a report to protect residents. |
| Only officers clean sites | A resident may clear the place and send a photo (`resident_clean_ups`); a reviewer's confirmation records *verified* and *resolved* together | Most small containers need no officer visit, and a person still decides. |
| Automatic duplicate detection | Staff join nearby reports by hand (`reports.duplicate_of`) | Distance alone cannot tell two tyres from one. Tracking codes of joined reports show the main report's progress. |

The schema that actually runs is the set of numbered files in [`backend/migrations/`](../backend/migrations/).

---

## 5. Technology Stack

| Layer | Technology | Why | Status |
|---|---|---|---|
| UI framework | **React** (with Vite) | Widely used, component-based, fast dev builds. | ✅ Deployed |
| Styling | **Tailwind CSS** | Fast, consistent, responsive styling. | ✅ Deployed |
| Routing | React Router | Separate pages for citizen and admin views. | ✅ Deployed |
| Language state | **React Context API** + JSON translation files | Built into React; no extra i18n library needed for two languages ([D10](#14-key-design-decisions)). | ✅ Deployed |
| Typeface | **Anek Bangla** (self-hosted via `@fontsource-variable`) | Open licence, good Bangla coverage, no third-party font requests. | ✅ Deployed |
| Icons | **Lucide React** | Open-source, consistent icons; reduces the amount of text needed on small screens. | ✅ Deployed |
| Maps | **MapLibre GL JS** + **OpenFreeMap** (3D map); **Leaflet** + **OpenStreetMap** (report form, backup map) | Open-source, no API key needed. | ✅ Deployed |
| Charts | **Recharts** | Simple declarative React charts. | ✅ Deployed |
| Demo storage | Synthetic sample JSON + browser `localStorage` | The open demo needs no backend; nothing leaves the browser. | ✅ Deployed |
| Hosting | **Vercel** (website), **Render** (API and AI service) | Free tiers, automatic deploys from Git. | ✅ Deployed |
| Offline reporting | PWA with an offline report queue | Patchy connectivity on mobile networks. | 🛠️ Planned |
| Backend | **Python + FastAPI** | Async, automatic OpenAPI docs, same language as AI code. | ✅ Deployed |
| Database | **PostgreSQL** on Supabase | Mature open-source database; PostGIS can be added for ward boundaries. | ✅ Deployed |
| Image storage | Private **Supabase Storage** bucket | Keeps large files out of the database. | ✅ Deployed |
| AI | **YOLO11n (Ultralytics), ONNX Runtime** | Good results with a small model; light enough for a free server. OpenCV planned for F8. | ✅ Deployed |
| Auth | **Supabase Auth**; roles checked by the API | Separate reviewer / officer / admin permissions; residents need no account. | ✅ Deployed |
| Packaging | Docker | Reproducible backend and worker deploys. | 🛠️ Planned |
| CI | GitHub Actions | Lint, test and build on every push. | 🛠️ Planned |

---

## 6. Data Model

*This is the long-term schema. The tables that run today (`areas`, `staff`, `reports`, `status_history`, `actions`, `ai_assessments`, `resident_clean_ups`) are defined in [`backend/migrations/`](../backend/migrations/); [§4.2](#42-build-phase-decisions) explains the differences.*

```mermaid
erDiagram
    USER ||--o{ REPORT : submits
    USER ||--o{ REVIEW : performs
    USER ||--o{ ACTION : "is assigned"
    USER ||--o{ AUDIT_LOG : "acts in"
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
        uuid citizen_id FK "nullable for anonymous reports"
        string status_token_hash "lets an anonymous citizen check, correct or delete"
        geometry location "exact Point, SRID 4326 - restricted roles only"
        geometry location_public "rounded to about 100 m or ward centroid"
        string site_type "container | tyre | construction | drain | rooftop | other"
        text description
        string image_raw_key "admin-only, deleted after 30 days"
        string image_blurred_key "default image shown to reviewers"
        timestamp captured_at "from EXIF or device, before EXIF is stripped"
        string status "submitted | under_review | verified | rejected | needs_follow_up | action_assigned | resolved"
        uuid area_id FK
        timestamp created_at
    }
    AI_ASSESSMENT {
        uuid id PK
        uuid report_id FK
        string model_version
        string predicted_label "site_type values + not_a_breeding_site | unclear_image"
        float confidence
        boolean abstained "true when confidence is below threshold"
        json quality_flags
        timestamp created_at
    }
    REVIEW {
        uuid id PK
        uuid report_id FK
        uuid reviewer_id FK
        string decision "verified | rejected | needs_follow_up"
        text notes
        timestamp created_at
    }
    ACTION {
        uuid id PK
        uuid report_id FK
        uuid assigned_to FK "officer"
        string action_type "clean_up | larvicide | follow_up | other"
        string status "assigned | in_progress | done"
        timestamp due_at
        timestamp completed_at
    }
    AUDIT_LOG {
        uuid id PK
        uuid actor_id FK
        string event "status_change | raw_image_view | delete | correction"
        uuid report_id FK
        json details
        timestamp created_at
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
- The AI's extra labels `not_a_breeding_site` and `unclear_image` exist only in `AI_ASSESSMENT`; a report's `site_type` is always one of the six citizen-facing categories.
- `source` is stored on every external data row so its origin is always visible.
- `CASE_STAT` may only be available at **district level** (or coarser), depending on what DGHS actually publishes — to be confirmed. It must not be joined to ward-level report counts as if they were the same granularity.
- `ENV_OBSERVATION` and `CASE_STAT` belong to research features F15 and F16.

**Prototype sample JSON → planned schema**

| Sample JSON field (prototype) | Planned field | Notes |
|---|---|---|
| `id` | `REPORT.id` | String IDs in the prototype, UUIDs later. |
| `lat`, `lng` | `REPORT.location` / `location_public` | Sample data uses synthetic coordinates only. |
| `siteType` | `REPORT.site_type` | Same six values. |
| `description` | `REPORT.description` | |
| `status` | `REPORT.status` | Same seven values. |
| `area` | `REPORT.area_id` → `AREA.name` | Name in the prototype, foreign key later. |
| `createdAt` | `REPORT.created_at` | ISO 8601. |
| `aiSuggestion` (mock) | `AI_ASSESSMENT.predicted_label`, `confidence`, `abstained` | Always labelled "Demo — not a real model output". |
| `actions[]` | `ACTION` rows | `assignedTo`, `actionType`, `status`. |

---

## 7. Report Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Submitted
    Submitted --> UnderReview: reviewer opens report
    UnderReview --> Verified: potential breeding site confirmed by reviewer
    UnderReview --> Rejected: not a breeding site / spam / duplicate
    UnderReview --> NeedsFollowUp: field visit required
    NeedsFollowUp --> Verified
    NeedsFollowUp --> Rejected
    Verified --> ActionAssigned: officer assigns action
    ActionAssigned --> Resolved: action done, with an after photo
    Resolved --> Verified: resident says it is not clean
    Rejected --> [*]
    Resolved --> [*]
```

- **Resolved can be reopened by the resident only**, once for each clean-up, with the private code. The report becomes *Verified* again, because a reviewer has already confirmed the site and it only needs another action. The history shows that the resident reopened it.
- **Verified** means a reviewer agrees the photo shows a *potential* breeding site. It does not mean larvae or mosquitoes were confirmed, and it is never a dengue case.
- Only **reviewers** may move a report out of `UnderReview`; the AI cannot.
- A report becomes `resolved` automatically when its action is marked `done` by an officer.
- Every change of status is recorded (who, when, why) in the `status_history` table.

**Citizen-facing labels** (F14):

| Internal status | Label shown to the citizen |
|---|---|
| `submitted` | Received |
| `under_review`, `needs_follow_up` | Under review |
| `verified`, `action_assigned` | Verified |
| `rejected` | Not confirmed |
| `resolved` | Action taken |

---

## 8. AI Pipeline

**Built: photo screening (F7).** A YOLO11n object detection model in a separate service ([`ai-service/`](../ai-service/README.md), which holds the model card) checks each photo when the resident chooses it, and again when the report is sent. It does not replace the pipeline below, which remains the plan: quality checks, duplicates (F8) and blurring (F9) are not built, and the open demo still shows mock values.

| Decision | Reason |
|---|---|
| A photo with nothing at 25% or more is refused, and nothing is saved. From 25% to 50% a person decides | Keeps most unrelated photos out, and does not refuse a photo when the AI is in doubt. In our test, 12 of 352 photos of the five objects and 11 of 213 ordinary photos fell in between. The cost: the model knows five kinds of object, so some real sites are refused. The resident is told what it can recognise and can try another photo. |
| The server checks again when the report is sent | The check in the form only gives an early answer and could be skipped. |
| Without an answer in time (60 s in the form, 20 s when sending), the report is accepted | A slow or broken AI service can never lose a report. |
| Only the API calls the service, with a shared key | The website stays simple, and strangers cannot use up the free server. |
| "Not screened" reports join the normal queue; if a late check recognises nothing, they move to a "Not flagged" list | Without an AI answer, people decide. |
| ONNX Runtime instead of PyTorch | Fits the 512 MB of a free server with the same results. |
| The result never changes the status of a saved report | Only a person may verify or reject it (principle: human-in-the-loop). |
| A row in `AI_ASSESSMENT` stores the objects, boxes, threshold and model version; no row means "not screened" | Staff can see why a photo was flagged, also after the model or threshold changes. |

🛠️ *The rest of this section is the plan for F8, F9 and a later classifier.*

**What the AI can and cannot do.** The classifier can only flag **potential water-holding environments** visible in a photo (for example, an open container or a tyre). It cannot see larvae, confirm mosquito breeding, or say anything about dengue cases. Its output is a suggestion to a human reviewer.

```mermaid
flowchart LR
    Img[Uploaded image] --> Q[Quality checks<br/>blur · brightness · size<br/>F8]
    Q --> Dup[Duplicate detection<br/>perceptual hash + nearby reports<br/>F8]
    Dup --> Blur[Privacy blurring<br/>faces · number plates<br/>F9]
    Blur --> Cls[Classifier<br/>pretrained CNN, fine-tuned<br/>F7]
    Cls --> Gate{Confidence<br/>≥ threshold?}
    Gate -- yes --> Out[AI_ASSESSMENT<br/>label · confidence · flags]
    Gate -- no --> Abs[AI_ASSESSMENT<br/>abstained = true]
    Out --> Queue[Reviewer queue]
    Abs --> Queue
```

| Stage | Feature | Method | Notes |
|---|---|---|---|
| Quality checks | F8 | OpenCV (e.g. Laplacian variance for blur, mean brightness). | Flags poor photos; does not reject them. |
| Duplicate detection | F8 | Perceptual image hash + PostGIS distance query. | Flags likely duplicates for the reviewer. |
| Privacy blurring | F9 | Off-the-shelf face / plate detector + blur. | Model choice to be evaluated; blurred copy is the default image for reviewers. |
| Classification | F7 | Transfer learning on a pretrained lightweight CNN (e.g. MobileNet / ResNet family). | Classes: the six `site_type` values plus `not_a_breeding_site` and `unclear_image`. |
| Abstention | F7 | Confidence threshold chosen on the validation set. | Below threshold the UI shows **"No suggestion — review manually"**. |
| Output | F7 | Label + confidence + quality flags, or abstained. | Shown to reviewers as a **suggestion** only. |

### 8.1 Data and evaluation plan

1. **Dataset:** collect consented citizen images and/or identify openly licensed datasets; document licence and provenance for every source. Include negative examples (`not_a_breeding_site`) and poor-quality images (`unclear_image`).
2. **Labelling:** at least two people label each image using a written guideline. An inter-annotator agreement target (Cohen's κ) is **set before labelling starts**; disagreements are resolved and recorded.
3. **Split:** train / validation / held-out test, split by location and time to avoid leakage between near-identical photos.
4. **Class imbalance:** some site types will be rare. Use a weighted loss or oversampling, and report **macro-F1** (not just accuracy) together with per-class precision and recall and a confusion matrix.
5. **Calibration and abstention:** check calibration of confidence scores; choose the abstention threshold on the validation set and report how often the model abstains.
6. **Baseline:** compare against a simple baseline (for example, majority class, or a reviewer working without AI suggestions) so any benefit is measurable.
7. **Monitoring after release:** track how often reviewers override the AI, and watch for drift (new phone cameras, seasons, areas).
8. **Release rule:** a model is only used in the reviewer queue after its evaluation results are published in the repository, alongside a **model card** stating data sources, metrics and known limitations.

---

## 9. Area Attention Indicator (Research)

🔬 *Research (F10). Not a forecast, not a validated risk model.*

The goal is a simple, **explainable** indicator that helps officers decide where to look first. A first version would be a transparent weighted sum of normalised factors, for example:

| Factor | Example signal | Caveat |
|---|---|---|
| Recent verified reports | Verified sites in the area in the last N days. | Depends on how many people report — see reporting bias below. |
| Unresolved sites | Verified sites without completed action. | |
| Weather conditions | Recent rainfall and temperature (F15). | Research; data source and licence not yet confirmed. |
| Historical cases | Reported cases in previous years (F16). | May only be available at district level; cannot be split to wards. |

- **Reporting bias.** Areas with more active or connected residents will produce more reports. Counts must be normalised (for example, by population or by number of active reporters) and the method documented, or the indicator will simply reward participation.
- **Raw counts are always shown** next to the indicator, so officers can see the underlying numbers.
- Weights and thresholds **must be set and reviewed with public-health domain experts**; the team will not choose them alone.
- The UI must always show *why* an area is highlighted (the contributing factors), not just a colour.
- The indicator is a **prioritisation aid, not a forecast** of dengue cases.
- More advanced statistical or machine-learning models would be considered only after this baseline is validated.

---

## 10. API Design

The endpoints that run today are listed in the [live API documentation](https://moshamukto-api.onrender.com/docs). The table below is the original plan and differs in places.

**Online since 13 December 2026:** `POST /api/v1/reports`, `POST /api/v1/track`, `GET /api/v1/map` `GET /api/v1/areas` and the staff endpoints under `/api/v1/staff`, described in [`backend/README.md`](../backend/README.md). Two details differ from the table below: residents check a report by sending its tracking code in the request body, so the code never appears in a web address, and the public map lists verified reports only, rounded to about 100 m and with dates to the day.

| Method | Endpoint | Role | Purpose |
|---|---|---|---|
| `POST` | `/api/v1/reports` | citizen (or anonymous) | Submit a report (multipart: image + JSON). Returns a one-time **status token** for anonymous citizens. |
| `GET` | `/api/v1/reports/{id}/status` | citizen (own report) or holder of the status token | Check report status (citizen-facing label). |
| `PATCH` | `/api/v1/reports/{id}` | citizen (own report) or holder of the status token | Correct description, site type or location while the report is `submitted`. |
| `DELETE` | `/api/v1/reports/{id}` | citizen (own report) or holder of the status token | Delete own report and its images. |
| `GET` | `/api/v1/reports` | reviewer, officer | List/filter reports (status, area, date, bounding box). |
| `GET` | `/api/v1/reports/{id}` | reviewer, officer | Report detail including AI assessment and blurred image. |
| `GET` | `/api/v1/reports/{id}/image/raw` | admin | Raw image, for a stated reason; **every access is written to `AUDIT_LOG`**. |
| `POST` | `/api/v1/reports/{id}/reviews` | reviewer | Record verification decision. |
| `POST` | `/api/v1/reports/{id}/actions` | officer | Assign preventive action. |
| `PATCH` | `/api/v1/actions/{id}` | officer | Update action status; `done` resolves the report. |
| `GET` | `/api/v1/areas` | public | Area boundaries + **aggregated** (non-identifying) counts only. |
| `GET` | `/api/v1/areas/{id}/context` | officer | 🔬 Research: weather, historical cases, indicator breakdown (F10, F15, F16). |
| `GET` | `/api/v1/stats/summary` | officer | Dashboard aggregates. |

Public endpoints return **aggregated or generalised** data only (ward level, or locations rounded to about 100 m).

---

## 11. Security and Privacy

| Area | Online today (✅) | Target (🛠️ planned) |
|---|---|---|
| Secrets | Kept in the hosting provider's settings. `.env` files are git-ignored; `.env.example` holds placeholders only. | Regular change of keys. |
| Authentication | Staff sign in through Supabase Auth; the API checks every request against its own staff list and roles (F11). The open demo has no sign-in and uses sample data only. | Staff accounts managed inside the app. |
| Transport | HTTPS for the website, the API and the AI service. | Unchanged. |
| Location privacy | The public map shows locations rounded to about 100 m and only the day of a report; exact points for signed-in staff only. | Ward-level totals for open data. |
| Image handling | Photos are redrawn when they arrive, which removes GPS and other hidden details, then stored in a private bucket. | Unchanged. |
| Image privacy | Only signed-in staff can open photos; the form asks people to avoid faces. | Faces and number plates blurred; every view of an original logged. |
| Retention | Photos and reports are kept until the team removes them. | Originals deleted after **30 days**; blurred photos kept until the report is resolved **+ 90 days**. Proposed values, subject to legal review. |
| Citizen control | Reports are anonymous and followed with a private code. | Residents can correct or delete their own reports. |
| Consent | Short notice beside the Submit button, with details on the About page. | Full notice: what is collected, who sees it, how long it is kept. |
| Abuse prevention | Rate limits, checks of file type and size, photo screening, human review. | Automatic checks for copied photos. |
| Auditability | Every change of status is recorded with the person and time. | Views, deletions and corrections recorded too. |
| Legal | Not reviewed. | Review against Bangladesh data-protection law and guidance before any pilot. |

### 11.1 Threat model (initial)

| Threat | Example | Planned mitigation |
|---|---|---|
| Spam / fake reports | Bulk or joke submissions. | Rate limiting, duplicate detection, human review before anything is verified. |
| Neighbour targeting | Reporting a neighbour's property to harass them. | Reviewer guideline, `rejected` status, no public exact locations, no public photos. |
| Data leaks | Raw images or exact locations exposed. | Blurred-by-default images, admin-only raw access with logging, short retention. |
| Scraping | Harvesting report locations from public endpoints. | Public endpoints return aggregated/rounded data only; rate limiting. |

---

## 12. Deployment

### 12.1 Online today ✅

```mermaid
flowchart LR
    Dev[Developer] -- git push --> GH[GitHub repository]
    GH -- auto build --> V[Vercel<br/>website]
    GH -- auto build --> A[Render<br/>API]
    GH -- auto build --> M[Render<br/>photo screening]
    V --> User[Browser]
    User --> A --> M
    A --> S[(Supabase<br/>database, photos, sign-in)]
```

- The website is built with `npm run build`; `frontend/vercel.json` sends all paths to `index.html`.
- `render.yaml` holds the settings of both Render services. The API applies new database migrations when it starts.
- The free Render servers sleep after 15 idle minutes. Opening the report form, the tracking page or staff sign-in wakes them.

### 12.2 Target 🛠️

- Frontend: Vercel (unchanged), plus PWA offline queue.
- Backend + worker: containerised (Docker) on a low-cost cloud host that does not sleep.
- Database: managed PostgreSQL with PostGIS extension, with automated daily **backups** and a tested restore.
- Images: S3-compatible object storage with lifecycle rules for retention.
- CI: GitHub Actions for linting, **unit tests** (services, API) and **end-to-end tests** (report → verify → act flow), and builds.
- **Observability:** structured logs, error tracking and basic uptime checks.

### 12.3 Cross-cutting quality targets

| Concern | Plan | Status |
|---|---|---|
| Internationalisation | English and Bangla UI strings in translation files, switchable at any time (F12; see [§3.1](#31-bilingual-interface-english-and-bangla)). Server errors are shown in the chosen language. | ✅ Deployed |
| Accessibility | Keyboard navigation, sufficient colour contrast, labelled form fields; status never shown by colour alone. | ✅ Basics in place |
| Performance budget | Citizen pages usable on a low-end Android phone over a slow mobile connection; budget to be measured once the prototype exists. | 🛠️ Planned |
| Image size | Photos are shrunk on the device before upload. | ✅ Deployed |

---

## 13. Folder Structure

```
moshamukto/
├── backend/
│   ├── app/
│   │   ├── routers/        # API endpoints
│   │   ├── services/       # Photo cleaning, private storage, tracking codes
│   │   ├── domain.py       # Allowed values and status rules
│   │   └── ...             # Settings, database, limits, request and response shapes
│   ├── migrations/         # Database schema, applied in order
│   └── tests/
├── ai-service/             # Photo screening service, model and training tools
├── docs/
├── frontend/
│   ├── public/
│   ├── scripts/            # Translation check, sample-data generator
│   └── src/
│       ├── components/     # Reusable UI
│       ├── context/        # Language, theme, reports, toasts
│       ├── data/           # Synthetic sample data
│       ├── hooks/
│       ├── pages/
│       ├── services/       # The only place that reads or writes report data
│       ├── translations/   # en.json, bn.json
│       └── utils/          # Constants and the priority rule
├── render.yaml             # API deployment settings
├── LICENSE
└── README.md
```

Status and site-type values exist in the frontend constants, `domain.py` and the database. `backend/tests/test_domain.py` fails if they ever disagree.

---

## 14. Key Design Decisions

| # | Decision | Rationale | Trade-off |
|---|---|---|---|
| D1 | Frontend-only prototype for the hackathon. | Three-day timeline; focus on demonstrable user flows. | No real data persistence or multi-user behaviour in the demo. |
| D2 | Service layer abstracts data access. | Swap sample data for API calls without changing UI components. | Small amount of extra code now. |
| D3 | Leaflet + OpenStreetMap rather than a commercial map SDK. | Open-source, no API key or billing. OSM provides free tiles with Bangladesh coverage; coverage quality in target areas to be checked during a pilot. | Fewer built-in features than commercial SDKs. |
| D4 | AI suggestions stored separately from human reviews. | Keeps human authority explicit and auditable. | Slightly more complex schema. |
| D5 | Rule-based, explainable area indicator before any ML risk model. | No validated training data; explainability matters for public-health decisions. | Less sophisticated, but honest and reviewable. |
| D6 | PostgreSQL + PostGIS for the target database. | Native spatial queries (within area, nearest neighbour). | Requires PostGIS-capable hosting. |
| D7 | FastAPI for the backend. | Same language as the AI stack; auto-generated API docs. | Two languages in the project (JS + Python). |
| D8 | The classifier abstains below a confidence threshold. | A wrong confident suggestion can mislead reviewers more than no suggestion. | More reports are reviewed without AI help. |
| D9 | Images are blurred by default; raw access is admin-only and logged. | Photos of homes and streets can identify people and property. | Extra processing step; reviewers occasionally need to request raw access. |
| D10 | Bilingual from the first prototype, with a small custom `LanguageContext` instead of an i18n library. | Bangla is essential for citizen adoption; two languages with simple interpolation do not need a library, and the context is easy to explain and test. | No built-in plural rules or translation-management tooling; can move to a library (e.g. i18next) later if more languages are added. |
| D11 | Self-host Anek Bangla instead of loading it from a font CDN. | No third-party request revealing visitors' IP addresses; works offline once cached. | Slightly larger build output. |
| D12 | Store language-neutral keys in data; translate only at display time. | One data set serves both languages and the future API stays language-independent. | Every label needs a translation key. |

---

## 15. Open Questions

Architecture-specific questions are below. The full list of open research questions is in [project-idea.md §21](project-idea.md#21-open-research-questions).

1. What geographic granularity does DGHS publicly publish for dengue cases, and in what format and licence?
2. Which weather data source offers suitable coverage, resolution and licence terms for Bangladesh?
3. What licence applies to available administrative boundary (ward) datasets?
4. Are there openly licensed image datasets of potential breeding sites suitable for transfer learning, including negative examples?
5. Who would act as reviewers in a pilot, and what verification guideline would they follow?
6. What Cohen's κ target and abstention threshold are realistic for this task?
7. How should report counts be normalised to correct for reporting bias (population, active reporters, or both)?
8. Are the proposed retention periods (30 days raw, resolved + 90 days blurred) compatible with Bangladesh law and partner requirements?
9. How good is OpenStreetMap coverage in the specific wards considered for a pilot?
10. Which Bangla wording for statuses and site types is clearest to citizens and health workers? (The glossary in [§3.1](#31-bilingual-interface-english-and-bangla) is a draft.)
