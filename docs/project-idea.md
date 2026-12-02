# DengueWatch BD — Project Idea Document

**Team:** VECTORX
**Tagline:** *Turning Community Intelligence into Dengue Prevention.*
**Document status:** Draft v0.1 (Hackathon Day 1)
**Last updated:** 2 December 2026

---

## Contents

1. [Executive Summary](#1-executive-summary)
2. [Problem Statement](#2-problem-statement)
3. [Proposed Solution](#3-proposed-solution)
4. [Target Users and Stakeholders](#4-target-users-and-stakeholders)
5. [Core Features](#5-core-features)
6. [How It Works — User Journeys](#6-how-it-works--user-journeys)
7. [Role of AI (and Its Limits)](#7-role-of-ai-and-its-limits)
8. [Data Sources](#8-data-sources)
9. [Innovation and Differentiation](#9-innovation-and-differentiation)
10. [Expected Impact](#10-expected-impact)
11. [Feasibility and Hackathon Scope](#11-feasibility-and-hackathon-scope)
12. [Roadmap](#12-roadmap)
13. [Risks and Mitigations](#13-risks-and-mitigations)
14. [Ethics, Privacy and Responsible AI](#14-ethics-privacy-and-responsible-ai)
15. [Sustainability](#15-sustainability)
16. [Team](#16-team)
17. [References](#17-references)

---

## 1. Executive Summary

Dengue is a recurring and growing public-health threat in Bangladesh. The *Aedes* mosquitoes that spread it breed in small pools of standing water — discarded containers, tyres, construction sites, rooftops and blocked drains — that are spread across thousands of neighbourhoods and are difficult for authorities to find in time.

**DengueWatch BD** is a web platform that lets citizens report potential mosquito breeding sites with a photo and location, uses AI to help triage those reports, combines them with environmental and historical dengue data, and presents everything on a map and dashboard so that health workers and city authorities can verify reports and plan preventive action.

The platform's principle is simple: **AI assists; humans decide.** Every AI output is a suggestion that a trained person verifies before any action is taken.

For this hackathon we are delivering a **frontend prototype** that demonstrates the citizen reporting flow, an interactive map and an admin dashboard using clearly labelled sample data. The backend, AI model and live data integrations are designed in this document and in [`architecture.md`](architecture.md), and are planned for post-hackathon development.

---

## 2. Problem Statement

### 2.1 Context

- Dengue transmission in Bangladesh is seasonal, typically rising with the monsoon, but recent years have seen cases reported outside the traditional season and outside Dhaka.
- 2023 was the most severe dengue year on record for Bangladesh. The Directorate General of Health Services (DGHS) reported more than 300,000 hospitalised cases and more than 1,700 deaths that year *(see References; figures to be re-verified against the official DGHS source before final submission)*.
- Prevention depends heavily on **source reduction** — finding and eliminating breeding sites — which is labour-intensive and relies on timely local information.

### 2.2 The gaps we are addressing

| Gap | Effect |
|---|---|
| **Information arrives late.** Breeding sites are often discovered after cases appear. | Preventive action becomes reactive response. |
| **Citizens see the problem but lack a channel.** Residents notice standing water every day, but there is no simple, structured way to report it. | Valuable local knowledge is lost. |
| **Data is fragmented.** Case statistics, weather data and field reports live in separate places and formats. | It is hard to see where risk is concentrating. |
| **Limited field capacity.** Inspectors and cleaning teams cannot visit everywhere. | Resources need prioritisation, which needs data. |
| **No feedback loop.** Reporters rarely learn what happened to their complaint. | Public participation drops over time. |

### 2.3 Problem statement

> *How might we turn everyday observations from citizens into verified, prioritised and actionable information that helps Bangladeshi authorities prevent dengue outbreaks before they happen?*

---

## 3. Proposed Solution

DengueWatch BD connects seven building blocks into one workflow:

```
 Citizen report ─► AI-assisted triage ─► Human verification ─► Preventive action
        ▲                   │                     │                    │
        │                   ▼                     ▼                    │
        └──── Status feedback ◄── Map & dashboard (+ environmental and ◄┘
                                   historical dengue context)
```

1. **Citizen reporting** — a mobile-friendly form to submit a photo, location and short description of a potential breeding site.
2. **AI-assisted image analysis** — a computer-vision model suggests whether the photo likely shows a breeding-site type (e.g. container, tyre, stagnant water) and a confidence score, to help reviewers prioritise.
3. **Environmental data** — rainfall, temperature and humidity, which influence mosquito breeding conditions.
4. **Historical dengue statistics** — publicly reported case data, used as context for each area.
5. **Geospatial visualisation** — reports, verification status and area-level context on an interactive map.
6. **Human verification** — health workers or authorised volunteers confirm, reject or flag each report.
7. **Preventive action management** — verified sites are assigned, tracked and closed, and the reporter is notified of the outcome.

---

## 4. Target Users and Stakeholders

| User | Needs | How DengueWatch BD helps |
|---|---|---|
| **Citizens and community volunteers** | A quick, simple way to report; confirmation that the report mattered. | Low-effort reporting form; status tracking for their reports. |
| **Field health workers / inspectors** | A prioritised list of locations to check. | Map and queue sorted by AI suggestion, recency and area context. |
| **City corporation / local government officers** | Area-level overview to allocate cleaning and spraying teams. | Dashboard with report density, verification status and action progress. |
| **Public-health analysts and researchers** | Structured, anonymised data. | Planned open data export (aggregated, privacy-preserving). |

> **Note:** No partnership with any government body or organisation currently exists. The stakeholders above are the intended users we are designing for.

---

## 5. Core Features

Status legend: ✅ **Prototype** = will be demonstrated in the hackathon frontend prototype with sample data · 🛠️ **Planned** = designed, not yet built · 🔬 **Research** = requires further validation before building.

| # | Feature | Description | Hackathon status |
|---|---|---|---|
| F1 | Citizen report form | Photo upload, location (map pin or device GPS), site type, description. | ✅ Prototype (no real submission backend) |
| F2 | Interactive map | Leaflet + OpenStreetMap map with report markers and status filters. | ✅ Prototype |
| F3 | Admin dashboard | Summary cards, charts (Recharts) and a report review table. | ✅ Prototype |
| F4 | Verification workflow UI | Reviewer can mark a report as verified / rejected / needs follow-up. | ✅ Prototype (state held in browser only) |
| F5 | Action tracking | Assign a verified site to a team and mark it resolved. | ✅ Prototype (simplified) |
| F6 | Report status for citizens | Reporter can see what happened to their report. | 🛠️ Planned |
| F7 | AI image triage | CNN-based classifier suggesting breeding-site likelihood. | 🛠️ Planned (UI placeholder only in prototype) |
| F8 | Environmental data layer | Weather data per area from a public API. | 🛠️ Planned |
| F9 | Historical dengue layer | District/area-level reported cases from public DGHS data. | 🛠️ Planned |
| F10 | Area risk indicator | Transparent, explainable index combining report density, weather and historical cases. | 🔬 Research — must be validated with domain experts before use |
| F11 | Backend API and database | FastAPI + PostgreSQL/PostGIS. | 🛠️ Planned |
| F12 | Bangla language support | Full Bangla UI. | 🛠️ Planned |
| F13 | SMS / low-bandwidth reporting | For users without smartphones or reliable data. | 🔬 Research |

---

## 6. How It Works — User Journeys

### 6.1 Citizen

1. Opens DengueWatch BD on a phone browser.
2. Taps **Report a Site**, takes or uploads a photo.
3. Location is captured from the device (with permission) or chosen on the map.
4. Selects a site type (e.g. *water container*, *tyre*, *construction site*, *drain*, *rooftop*, *other*) and optionally adds a note.
5. Submits and receives a report ID. *(Planned: later sees status changes — "Under review", "Verified", "Action taken".)*

### 6.2 Reviewer (health worker / authorised volunteer)

1. Opens the **Admin Dashboard** and sees a queue of new reports.
2. Each report shows the photo, location, time, site type and *(planned)* the AI suggestion with its confidence.
3. Inspects the report — remotely from the photo or after a field visit — and marks it **Verified**, **Rejected** or **Needs follow-up**.

### 6.3 Officer / coordinator

1. Views the map and dashboard to see where verified sites are concentrating.
2. Assigns verified sites to a field team.
3. Tracks progress until the site is marked **Resolved**.

---

## 7. Role of AI (and Its Limits)

### 7.1 What the AI is for

The AI component is a **triage assistant**. Its job is to help reviewers decide which reports to look at first — not to make decisions on its own.

| AI task | Approach (planned) | Output |
|---|---|---|
| Image triage | Transfer learning on a pretrained CNN (e.g. a ResNet or MobileNet family model in PyTorch), with OpenCV preprocessing. | Suggested category + confidence score. |
| Quality checks | Simple OpenCV heuristics (blur, darkness) and duplicate-image detection. | "Low quality photo" / "possible duplicate" flags. |
| Area context | A transparent, rule-based weighted index first; statistical/ML models only after validation. | Explainable "attention" indicator per area. |

### 7.2 What the AI is **not**

- It is **not** a diagnostic tool and does not detect mosquitoes, larvae or dengue cases.
- It does **not** predict outbreaks. Any area indicator is a prioritisation aid, not a forecast.
- It does **not** take action automatically. Every report is verified by a human.

### 7.3 Current status — honest disclosure

- **No model has been trained yet.** We do not currently have a labelled dataset of Bangladeshi breeding-site images.
- A dataset will need to be collected and labelled with consent, or an existing openly licensed dataset identified, before training. Its suitability for Bangladeshi conditions must be evaluated.
- Model accuracy will be reported only after evaluation on a held-out test set. **We make no accuracy claims at this stage.**
- In the hackathon prototype, any AI suggestion shown in the UI is **mock output, clearly labelled as such**.

---

## 8. Data Sources

All data used in the hackathon prototype is **sample data created by the team for demonstration**, and is labelled as such in the interface. The sources below are **candidate sources for future integration**; their licensing, access terms and suitability must be confirmed before use.

| Data | Candidate source | Use | Status |
|---|---|---|---|
| Base map | OpenStreetMap (via Leaflet) | Map tiles and geography. | Used in prototype (attribution required) |
| Administrative boundaries | Openly published Bangladesh boundary datasets (e.g. via HDX) | Grouping reports by area. | Planned — to be confirmed |
| Weather | Public weather APIs (e.g. Open-Meteo, NASA POWER) | Rainfall, temperature, humidity context. | Planned — to be confirmed |
| Dengue case statistics | DGHS public dengue situation reports | Historical context per area. | Planned — format and granularity to be confirmed |
| Breeding-site images | Citizen submissions (with consent) and/or openly licensed datasets | Training and evaluating the image model. | Not yet available |

---

## 9. Innovation and Differentiation

1. **One closed loop.** Reporting, triage, verification, action and feedback in a single workflow, rather than a standalone reporting app or a standalone dashboard.
2. **Human-in-the-loop AI by design.** AI is used to prioritise scarce reviewer time, with confidence scores shown and final decisions always made by people.
3. **Context-rich prioritisation.** Each report is seen alongside environmental conditions and historical case data for its area.
4. **Feedback to citizens.** Reporters learn the outcome of their report, which is intended to sustain participation.
5. **Open and low-cost stack.** Built on open-source tools and open map data, so it can be adapted by other cities or countries.

---

## 10. Expected Impact

These are **intended outcomes**, not measured results. They will need to be tested in a pilot.

- Faster discovery of breeding sites by drawing on many more "eyes" in the community.
- Better use of limited field capacity through prioritised review queues.
- Better situational awareness for local authorities through a single map and dashboard.
- Greater public engagement in dengue prevention through visible feedback.

**Proposed metrics for a future pilot:**

| Metric | Why it matters |
|---|---|
| Number of reports submitted per area per week | Measures community participation. |
| Median time from report to verification | Measures reviewer responsiveness. |
| Median time from verification to resolution | Measures action effectiveness. |
| Share of reports verified as genuine breeding sites | Measures report quality and AI triage usefulness. |
| Repeat reporter rate | Measures whether feedback sustains engagement. |

---

## 11. Feasibility and Hackathon Scope

### 11.1 Three-day plan

| Day | Focus | Deliverables |
|---|---|---|
| **Day 1** | Documentation and setup | Project idea document, architecture, README, GitHub repository with open-source license. |
| **Day 2** | Frontend prototype | Citizen reporting, interactive map, admin dashboard; deployment to Vercel or Netlify. |
| **Day 3** | Testing and presentation | Testing, 3-minute demonstration video on YouTube, submission verification. |

### 11.2 In scope for the hackathon

- React + Tailwind CSS frontend prototype.
- Leaflet + OpenStreetMap map.
- Recharts dashboard charts.
- Sample data stored in the frontend (clearly labelled).
- Public deployment and open-source repository.

### 11.3 Out of scope for the hackathon

- Live backend, database and authentication.
- Trained AI model.
- Live integration with weather or DGHS data.
- Any real-world deployment with citizens or authorities.

### 11.4 Why the full vision is feasible

The full system uses mature, widely used open-source technologies (React, FastAPI, PostgreSQL/PostGIS, PyTorch, OpenCV, Leaflet). The main challenges are not technical but **data, validation and institutional adoption**, which we address in the roadmap and risk sections.

---

## 12. Roadmap

| Phase | Timeline (indicative) | Goals |
|---|---|---|
| **Phase 0 — Hackathon prototype** | Now (3 days) | Frontend prototype with sample data, documentation, open-source repository. |
| **Phase 1 — Working MVP** | Following ~2–3 months | FastAPI backend, PostgreSQL/PostGIS, authentication and roles, real report submission, image storage, Bangla UI. |
| **Phase 2 — Data and AI** | Following ~3–6 months | Ethical image data collection and labelling, first image triage model with published evaluation, weather and DGHS data layers. |
| **Phase 3 — Pilot** | Subject to partnerships | Small, supervised pilot in one ward or community with local health stakeholders; measure pilot metrics. |
| **Phase 4 — Scale** | Subject to pilot results | Additional areas, SMS/low-bandwidth reporting, open data exports. |

---

## 13. Risks and Mitigations

| Risk | Mitigation |
|---|---|
| False or spam reports | Human verification, duplicate detection, rate limiting, optional reporter reputation. |
| AI misclassification | AI is advisory only; confidence shown; reviewers make the decision; model evaluated before use. |
| Lack of labelled training data | Start with rule-based triage; collect consented data; evaluate openly licensed datasets. |
| Privacy of reporters and residents | Minimal data collection, location blurring on public views, no faces/number plates stored publicly (planned blurring). |
| Low adoption by authorities | Design with stakeholder input; start with a small pilot; keep the tool simple. |
| Digital divide | Mobile-first, lightweight UI; planned Bangla support and SMS reporting. |
| Over-reliance on an unvalidated risk score | Risk indicator kept rule-based and explainable, labelled as experimental until validated by domain experts. |

---

## 14. Ethics, Privacy and Responsible AI

- **Consent:** Reporters will be told how their photo and location are used before submitting.
- **Data minimisation:** Only data needed to locate and verify a site is collected. Reporter identity is not shown publicly.
- **Location privacy:** Public map views will show approximate locations; exact coordinates only to authorised reviewers.
- **Image privacy:** Planned automatic blurring of faces and vehicle number plates before images are shown to reviewers.
- **Human oversight:** No automated enforcement or public "shaming" of households or property owners.
- **Transparency:** AI suggestions always show confidence and are labelled as suggestions.
- **Security:** No secrets in the repository; role-based access for reviewers and officers (planned).

---

## 15. Sustainability

- **Open source** (license to be finalised — MIT proposed) to allow reuse and community contribution.
- **Low running cost:** open-source stack, free-tier hosting for early stages.
- **Possible future models (to be explored, not committed):** support from public-health programmes, NGO collaboration, or research grants. No such arrangement exists today.

---

## 16. Team

**Team VECTORX**

| Name | Role |
|---|---|
| *[Team member 1]* | *[e.g. Team lead / frontend]* |
| *[Team member 2]* | *[e.g. AI / data]* |
| *[Team member 3]* | *[e.g. Design / documentation]* |

*(To be completed by the team.)*

---

## 17. References

> All references must be checked and links confirmed by the team before final submission.

1. Directorate General of Health Services (DGHS), Government of Bangladesh — Dengue press releases and situation reports. <https://dghs.gov.bd>
2. World Health Organization — Disease Outbreak News: *Dengue – Bangladesh* (2023). <https://www.who.int/emergencies/disease-outbreak-news>
3. World Health Organization — Dengue and severe dengue fact sheet. <https://www.who.int/news-room/fact-sheets/detail/dengue-and-severe-dengue>
4. OpenStreetMap contributors. <https://www.openstreetmap.org/copyright>
