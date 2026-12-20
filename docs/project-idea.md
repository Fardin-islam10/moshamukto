# MoshaMukto — Project Idea Document

**Team:** CODEVANCE
**Tagline:** *Turning Community Intelligence into Dengue Prevention.*
**Document status:** v1.0, updated for the final of Aethermind 2026
**Last updated:** 19 December 2026
**Language:** UK English

> **Reading this document.** Status markers are used throughout and match the [README](../README.md#features-implemented-vs-planned):
> ✅ **Prototype**: built and deployed ·
> 🛠️ **Planned**: designed, not built ·
> 🔬 **Research**: needs validation before being built.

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
18. [Hackathon Judging Criteria Mapping](#18-hackathon-judging-criteria-mapping)
19. [Demo Storyboard (3 minutes)](#19-demo-storyboard-3-minutes)
20. [What We Built](#20-what-we-built)
21. [Open Research Questions](#21-open-research-questions)

---

## 1. Executive Summary

Dengue is a recurring public-health threat in Bangladesh. The *Aedes* mosquitoes that spread it breed in small pockets of standing water, such as discarded containers, tyres, construction sites, rooftops and blocked drains. These sites are scattered across thousands of neighbourhoods and are hard for authorities to find in time.

**MoshaMukto** is a web platform that lets citizens report possible mosquito breeding sites with a photo and location. A photo screening model trained by the team checks each photo, trained reviewers decide about each report, and officers plan and track preventive action on a shared map and dashboard. Weather data and historical dengue statistics are research items; neither is built.

The platform's principle is simple: **AI assists; humans decide.** The AI decides only whether a photo is accepted. A person reviews every accepted report before any action is taken.

The [working prototype](https://moshamukto-fardin-2d35.vercel.app) is online: citizen reporting, photo screening, a 3D map, staff sign-in with three roles, verification, action tracking and proof of clean-up, all with a **complete English and Bangla interface** (F12). [Section 20](#20-what-we-built) lists what exists. There is no partnership with a city corporation yet, and no pilot has taken place.

---

## 2. Problem Statement

### 2.1 Context

- Dengue transmission in Bangladesh is generally associated with the monsoon season. Reports suggest cases are increasingly seen outside the traditional season and outside Dhaka *[source needed: to be confirmed against DGHS/WHO publications]*.
- 2023 saw record dengue hospitalisations and deaths in Bangladesh according to the Directorate General of Health Services (DGHS) *(figures to be confirmed against official DGHS publications before they are quoted; see [References](#17-references))*.
- Prevention depends heavily on **source reduction**: finding and eliminating breeding sites. This is labour-intensive and relies on timely local information.

### 2.2 The gaps we are addressing

| Gap | Effect |
|---|---|
| **Information arrives late.** Breeding sites are often discovered after cases appear. | Preventive action becomes reactive response. |
| **Citizens see the problem but lack a channel.** Residents notice standing water every day, but there is no simple, structured way to report it. | Valuable local knowledge is lost. |
| **Data is fragmented.** Case statistics, weather data and field reports live in separate places and formats. | It is hard to see where attention is needed. |
| **Limited field capacity.** Inspectors and cleaning teams cannot visit everywhere. | Resources need prioritisation, which needs data. |
| **No feedback loop.** Citizens rarely learn what happened to their complaint. | Public participation drops over time. |

### 2.3 Problem statement

> *How might we turn everyday observations from citizens into verified, prioritised and actionable information that helps Bangladeshi authorities prevent dengue outbreaks before they happen?*

---

## 3. Proposed Solution

MoshaMukto connects seven building blocks into one workflow. Dashed lines are research items.

```mermaid
flowchart LR
    C[Citizen photo] --> AI[AI photo screening]
    AI -->|Nothing recognised| C
    AI -->|Potential site| V{Human verification}
    V -->|Verified| A[Preventive action<br/>within 7 days]
    A --> M[3D map and dashboard]
    V --> M
    A -->|Photo of the clean place| FB[Resident answers:<br/>is it clean now?]
    FB -->|No| A
    ENV[Weather and historical<br/>case context] -.->|Research F15-F16| M
```

| # | Building block | What it does | Status |
|---|---|---|---|
| 1 | **Citizen reporting** | A mobile-friendly form to submit a photo, location, site type and short note. | ✅ F1 |
| 2 | **AI photo screening** | Our own model looks for five kinds of object that can hold water and accepts only photos that show a **potential breeding site**. It cannot confirm that mosquitoes are breeding there. | ✅ F7 |
| 3 | **Environmental data** | Rainfall, temperature and humidity as area context. | 🔬 F15 |
| 4 | **Historical dengue statistics** | Publicly reported case data as area context (possibly only at district level). | 🔬 F16 |
| 5 | **Geospatial visualisation** | Reports, verification status and waiting time on a 3D map. | ✅ F2, F17 |
| 6 | **Human verification** | Trained reviewers mark each report Verified, Rejected or Needs follow-up. | ✅ F4 |
| 7 | **Preventive action management** | Verified sites become actions that officers assign, finish with a photo and track to Resolved. The resident sees the result and can reopen it. | ✅ F5, F14 |

---

## 4. Target Users and Stakeholders

| User | Needs | How MoshaMukto helps | System role |
|---|---|---|---|
| **Citizens and community volunteers** | A quick, simple way to report; confirmation that the report mattered. | Low-effort reporting form; a private code to follow the report (F14); safe steps to clear a place themselves (F18). | `citizen` (no account needed; anonymous status check via a per-report status token) |
| **Field health workers / inspectors** | A prioritised list of locations to check. | Action Center that lists the sites with the least time left first, and a route through the most urgent ones. | `reviewer` |
| **City corporation / local government officers** | Area overview to allocate cleaning and larvicide work. | Dashboard with report counts, verification status and action progress. Officers record field updates. | `officer` |
| **Platform administrators** | Manage users, settings and sensitive data access. | Staff list with roles; photos open only for signed-in staff. | `admin` |
| **Public-health analysts and researchers** | Structured, anonymised data. | Planned aggregated, privacy-preserving export. | *(no direct access; aggregated export only)* |

> **Note:** No partnership with any government body or organisation currently exists. The stakeholders above are the intended users we are designing for. The four system roles (`citizen`, `reviewer`, `officer`, `admin`) are used consistently across all project documents.

---

## 5. Core Features

This is the **canonical feature list** shared with the [README](../README.md#features-implemented-vs-planned) and [architecture](architecture.md). Status legend: ✅ Prototype (built and deployed) · 🛠️ Planned · 🔬 Research.

| # | Feature | Description | Status |
|---|---|---|---|
| F1 | Citizen report form | Photo, location (map pin or device GPS), site type, note. Stored in our database; no name or phone number is asked. | ✅ Prototype (deployed) |
| F2 | Interactive map of reports | 3D map (MapLibre + OpenStreetMap data) showing how long each site has waited, with a flat backup map. | ✅ Prototype (deployed) |
| F3 | Admin dashboard | Summary cards, Recharts charts, report table. | ✅ Prototype (deployed) |
| F4 | Report verification workflow | Reviewer marks a report Verified / Rejected / Needs follow-up. The server records each step. | ✅ Prototype (deployed) |
| F5 | Action assignment and status tracking | An action is assigned to an officer, who finishes it with a photo taken after the work. | ✅ Prototype (deployed) |
| F6 | Backend API and persistent database | FastAPI + PostgreSQL on Supabase. | ✅ Prototype (deployed) |
| F7 | AI photo screening | A YOLO11n model trained by the team checks photos of real reports and refuses those in which it recognises nothing ([model card](../ai-service/README.md#model-card-moshamukto_v2)); the open demo uses mock output, labelled *"Demo — not a real model output"*. | ✅ Prototype (deployed) |
| F8 | Repeated reports of one place | Staff join nearby reports, so the work is done once and every resident follows it. Automatic blur and copy checks are planned. | ✅ Prototype (deployed) |
| F9 | Automatic face and number-plate blurring | Applied before any reviewer sees an image. | 🛠️ Planned |
| F10 | Area Attention Indicator (explainable, rule-based) | Shows why an area may need attention; not a forecast. | 🔬 Research |
| F11 | Authentication and role-based access | Staff sign-in through Supabase Auth; the API checks three roles: reviewer, officer and admin. | ✅ Prototype (deployed) |
| F12 | Bilingual interface (English and Bangla) | English / বাংলা switcher; every user-facing label, message, status, map control and chart label available in both languages. See [§5.1](#51-bilingual-by-design). | ✅ Prototype (deployed) |
| F13 | SMS / low-bandwidth reporting channel | For users without smartphones or reliable data. | 🔬 Research |
| F14 | Report status feedback for citizens | Citizen follows a report with a private code, sees the photo of the clean place and answers "Is it clean now?". | ✅ Prototype (deployed) |
| F15 | Environmental (weather) data layer | Public weather API data per area. | 🔬 Research |
| F16 | Historical dengue case data layer | Public DGHS data; granularity to be confirmed. | 🔬 Research |
| F17 | 7-day clean-up clock | Every site has a target of 7 days from the report, shown to residents, staff and on the map. A target, not a prediction. | ✅ Prototype (deployed) |
| F18 | Fix it yourself | Safe steps for the resident and a photo of the cleared place, confirmed by a reviewer. | ✅ Prototype (deployed) |
| F19 | Do reviewers agree with the AI? | Share of AI-flagged reports that reviewers confirmed. | ✅ Prototype (deployed) |

### 5.1 Bilingual by design

**Decision.** MoshaMukto provides a bilingual user experience supporting English and Bangla from its initial frontend prototype. Bilingual support is a core product requirement, not an optional future feature.

**Why it matters for accessibility and adoption in Bangladesh**

- **Reaching the people who see the sites.** Bangla is the national language of Bangladesh and the language most residents read most comfortably. Many of the citizens best placed to spot standing water, including older residents and people with less formal schooling, may find an English-only form hard or impossible to use.
- **Better reports.** Instructions, site types and validation messages that people fully understand lead to more complete and more accurate reports, which saves reviewer time.
- **Trust.** A public-health tool in the user's own language is more likely to be trusted and used again.
- **Working professionals.** Reviewers, officers and technical staff often use English terms at work, so they can choose English at any time.

**What this means in the app**

- An **English / বাংলা** switcher on every page; Bangla is the initial default; the choice is remembered in the browser (`localStorage`) and the whole interface changes immediately.
- No hard-coded user-facing text in components: navigation, buttons, form labels, form validation, notifications, report statuses, map controls, chart labels and dashboard descriptions all come from translation files.
- **Anek Bangla** for Bangla text, tested on desktop and mobile, including long Bangla labels.
- No mixed-language screens, except proper technical terms (for example *OpenStreetMap*), report IDs, and text written by citizens, which is shown as entered and never machine-translated.
- Bangla wording is treated as a draft until a native Bangla speaker has reviewed it.

Implementation details are in [architecture §3.1](architecture.md#31-bilingual-interface-english-and-bangla).

---

## 6. How It Works — User Journeys

### 6.1 Citizen

1. Opens MoshaMukto on a phone browser and, if needed, switches the language to **বাংলা** (the choice is remembered).
2. Taps **Report a Site** and takes or uploads a photo.
3. Location is captured from the device (with permission) or chosen on the map.
4. Selects a site type (*water container*, *tyre*, *construction site*, *drain*, *rooftop* or *other*) and optionally adds a note.
5. Submits and receives a report ID. *(Planned, F14: later checks the status, shown as **Received**, **Under review**, **Verified**, **Not confirmed** or **Action taken**.)*

### 6.2 Reviewer (health worker / authorised volunteer)

1. Opens the **Admin Dashboard** and sees a queue of new reports.
2. Each report shows a **blurred** photo (planned, F9), the location, time and site type. *(Planned, F7: an AI suggestion with its confidence, or "No suggestion — review manually" when the model abstains.)*
3. Checks the report, remotely from the photo or after a field visit, and marks it **Verified**, **Rejected** or **Needs follow-up**.

### 6.3 Officer / coordinator

1. Views the map and dashboard to see where verified sites are concentrated.
2. Assigns an action (for example clean-up or larvicide) to a verified report.
3. Records field updates and tracks the action until the report is **Resolved**.

---

## 7. Role of AI (and Its Limits)

### 7.1 What the AI is for

The AI component **screens photos** before a report is sent (✅ F7). It keeps photos without a potential breeding site out of the review queue. It never verifies, rejects or closes a report.

| AI task | Approach | Output | Feature |
|---|---|---|---|
| Photo screening | YOLO11n object detection, trained with Ultralytics and run with ONNX Runtime on our own service. | Accepted, with the object outlined, or refused. | F7 ✅ |
| Quality checks | Simple OpenCV heuristics (blur, darkness) and near-duplicate detection. | "Low quality photo" / "Possible duplicate" flags. | Part of F8 🛠️ |
| Privacy blurring | Pretrained face and number-plate detectors. | Blurred image for reviewers. | F9 🛠️ |
| Area context | A transparent, rule-based weighted indicator first; statistical/ML models only after validation. | Explainable Area Attention Indicator. | F10 🔬 |

### 7.2 Planned design for a later model

The plan for a later model, trained on photos from residents. The model that runs today is described in its [model card](../ai-service/README.md#model-card-moshamukto_v2).

- **Classes.** The six site types (`container`, `tyre`, `construction`, `drain`, `rooftop`, `other`) plus two negative/uncertain classes: `not_a_breeding_site` and `unclear_image`. The model labels a photo as a *potential water-holding environment*, never as a confirmed breeding site.
- **Confidence abstention.** Below a confidence threshold, set on validation data, the model makes no suggestion and the UI shows *"No suggestion — review manually"*.
- **Human verification.** Every accepted report is decided by a reviewer. Reviewer overrides are recorded and used to measure and retrain the model.
- **Class imbalance.** Some site types will be rare. We plan to use a weighted loss or oversampling and to report **macro-F1** and per-class precision/recall rather than accuracy alone.
- **Label quality.** A subset of images will be labelled by two people independently. We will report **Cohen's κ**, with a target agreement level set *before* labelling starts.
- **Baseline.** The model must beat a simple baseline (for example, always predicting the most common class, or the citizen's own chosen site type) to be worth using.
- **Monitoring.** Track drift in class distribution and override rates after deployment.
- **Model card.** Published before any model is used, covering data sources, evaluation results and known limitations.

### 7.3 What the AI is **not**

- It is **not** a diagnostic tool. It does not detect mosquitoes, larvae or dengue cases.
- It does **not** confirm breeding. It can only flag environments that might hold water.
- It does **not** predict outbreaks. The Area Attention Indicator is a prioritisation aid, not a forecast.
- It does **not** take action automatically. Every report is decided by a human.

### 7.4 Current status — honest disclosure

*Updated 19 December 2026.*

- **Our second model is trained and online**: YOLO11n object detection on the openly licensed VisText-Mosquito dataset, which includes photos taken in Bangladesh, and on open photo sets from other countries. Its results and limits are in the [model card](../ai-service/README.md#model-card-moshamukto_v2).
- It flags a **potential** breeding site for human review. It recognises five kinds of object, not water or mosquitoes.
- It has **not** been tested properly on ordinary photos with no breeding site, and a first small check showed false alarms.
- In the open admin demo, any AI suggestion shown is still **mock output**, labelled *"Demo — not a real model output"*.

---

## 8. Data Sources

All data in the hackathon prototype is **synthetic sample data created by the team** and is labelled as such in the interface. The sources below are **candidates for future integration**; their licensing, access terms and suitability must be confirmed before use.

| Data | Candidate source | Use | Status |
|---|---|---|---|
| Base map | OpenStreetMap (via Leaflet) | Map tiles and geography. | Prototype target (attribution required). OSM provides free tiles with Bangladesh coverage; coverage quality in target areas to be checked during a pilot. |
| Administrative boundaries | Openly published Bangladesh boundary datasets (e.g. via HDX) | Grouping reports by ward or area. | 🛠️ Planned, to be confirmed |
| Weather | Public weather APIs (e.g. Open-Meteo, NASA POWER) | Rainfall, temperature, humidity context (F15). | 🔬 Research, to be confirmed |
| Dengue case statistics | DGHS public dengue situation reports | Historical context per area (F16). May only be available at district level. | 🔬 Research, format and granularity to be confirmed |
| Breeding-site images | Citizen submissions (with consent) and/or openly licensed datasets | Training and evaluating the image model (F7). | Not yet available |

> **Observations are not cases.** Citizen reports describe *possible breeding environments*. They are not confirmed dengue cases and not a measure of dengue incidence. The map and dashboard will label them as reported observations, and any case data (F16) will be shown as a separate, clearly sourced layer.

---

## 9. Innovation and Differentiation

1. **One closed loop.** Reporting, verification, action and (planned) feedback in a single workflow, rather than a standalone reporting app or a standalone dashboard.
2. **Human-in-the-loop AI by design.** AI is planned to prioritise scarce reviewer time. It shows confidence, abstains when unsure, and never makes the final decision.
3. **Context-rich prioritisation** *(🔬 research)*. The platform is designed to later show each report alongside weather and historical case context for its area, through an explainable indicator that also shows raw counts.
4. **Feedback to citizens** *(🛠️ planned)*. Citizens learn the outcome of their report, which is intended to sustain participation.
5. **Open and low-cost stack.** Built on open-source tools and open map data under the MIT License, so other cities or countries can adapt it.

---

## 10. Expected Impact

These are **intended outcomes**, not measured results. They can only be tested in a supervised pilot.

- Faster discovery of potential breeding sites by drawing on many more "eyes" in the community.
- Better use of limited field capacity through prioritised review queues.
- Better situational awareness for local authorities through a single map and dashboard.
- Greater public engagement in dengue prevention through visible feedback.

**Proposed pilot metrics.** Targets will be agreed with pilot partners **before** the pilot starts; we do not set numbers now.

| Metric | Definition | Data source | Target |
|---|---|---|---|
| Participation | Reports submitted per ward per week. | Report records | Set before pilot |
| Time to verification | Median hours from submission to a reviewer decision. | Report and review timestamps | Set before pilot |
| Time to resolution | Median days from Verified to Resolved. | Review and action timestamps | Set before pilot |
| Report precision | Share of reviewed reports marked Verified. | Review decisions | Set before pilot |
| Repeat participation | Share of citizens who submit a second report within 60 days (where a returning user can be identified with consent). | Report records | Set before pilot |

A pilot would also track AI-specific measures (override rate, abstention rate, macro-F1 on newly labelled data) once a model is in use.

---

## 11. Feasibility and Hackathon Scope

> Sections 11.1–11.5 are the plan we wrote for **Round 1** (2–5 December 2026), when only a frontend was allowed. The backend, database, staff sign-in and photo screening were built in the build phase from 12 December. See [Section 20](#20-what-we-built) for the result.

### 11.1 Three-day plan for Round 1

| Day | Focus | Deliverables |
|---|---|---|
| **Day 1** | Documentation and setup | Project idea document, architecture, README, GitHub repository under the MIT License. |
| **Day 2** | Frontend prototype | F1–F5 on sample data with a complete English / Bangla interface (F12); deployment to Vercel or Netlify. See [§11.5](#115-day-2-build-order). |
| **Day 3** | Testing and presentation | Testing, 3-minute demo video on YouTube, [What We Built](#20-what-we-built), submission checks. |

### 11.2 In scope for Round 1

- React (Vite) + Tailwind CSS + React Router frontend prototype, with Lucide React icons.
- Bilingual English / Bangla interface (F12) using the React Context API, JSON translation files and Anek Bangla.
- Leaflet + OpenStreetMap map.
- Recharts dashboard charts.
- Synthetic sample JSON, with changes kept in `localStorage` (clearly labelled).
- A small service layer (`src/services`, e.g. `getReports()`, `updateReportStatus()`) so a real API can replace the sample data later.
- Mock AI output labelled *"Demo — not a real model output"*.
- Public deployment and open-source repository.

### 11.3 Out of scope for Round 1

- Live backend, database and authentication.
- Trained AI model, image blurring or duplicate detection.
- Live integration with weather or DGHS data.
- Any real-world deployment with citizens or authorities.

### 11.4 Why the full vision is feasible

The full system uses mature, widely used open-source technologies (React, FastAPI, PostgreSQL/PostGIS, PyTorch, OpenCV, Leaflet). The main challenges are not technical but **data, validation and institutional adoption**, which the roadmap and risk sections address.

### 11.5 Day 2 build order

Work is done in priority order, so that if time runs out the most important parts already work. The language system is set up **first** because every later screen depends on it: writing each screen bilingual once is cheaper than adding translations at the end.

| Order | Work | Done when |
|---|---|---|
| 0 | Scaffold (Vite, Tailwind, React Router), `LanguageContext`, `en.json` / `bn.json`, language switcher, Anek Bangla, synthetic sample data and service layer. | Switching language changes the app shell immediately and survives a page reload. |
| 1 | **Citizen reporting workflow (F1).** | A report can be submitted in either language, with translated validation, and appears in the data. |
| 2 | **Interactive map (F2).** | Reports show on the map with status filters, translated controls and translated pop-ups. |
| 3 | **Admin dashboard (F3, F4, F5).** | Summary cards and charts with translated labels; a reviewer can verify a report and an officer can assign and complete an action. |
| 4 | **Complete bilingual pass (F12).** | No untranslated text remains; long Bangla labels checked on mobile and desktop. |
| 5 | **Deployment.** | Live URL on Vercel or Netlify, linked from the README. |

Visual polish and animations come last and are dropped if time is short.

---

## 12. Roadmap

Feature IDs match [Section 5](#5-core-features). Timelines are indicative.

| Phase | Timeline (indicative) | Scope | Status |
|---|---|---|---|
| **0 — Round 1 prototype** | 2–5 December 2026 | Docs; frontend prototype on sample data (F1–F5) with a complete **English and Bangla interface** (F12): bilingual citizen reporting, bilingual dashboard and map controls; demo video. | ✅ Done |
| **1 — Working MVP** | 12–18 December 2026 | Backend and database (F6), authentication and roles (F11), real submissions and image storage, citizen status (F14), 7-day clock (F17), fix it yourself (F18). | ✅ Online |
| **2 — AI assist** | Started 16 December 2026 | Photo screening (F7) with a published model card and joined reports (F8) are online. Still planned: ethical collection of local photos, automatic quality checks and privacy blur (F9). | ✅ F7, F8 · 🛠️ F9 |
| **3 — Supervised pilot** | Subject to partnerships | Small pilot in one ward with local health stakeholders, only if a partner is secured; measure the [pilot metrics](#10-expected-impact). | 🛠️ Planned |
| **4 — Scale and research** | Subject to pilot results | Area Attention Indicator (F10), weather and historical layers (F15, F16), SMS (F13), aggregated open data export, further accessibility and localisation improvements (screen-reader testing, Bangla wording tested with citizens). | 🔬 Research |

---

## 13. Risks and Mitigations

| Risk | Mitigation |
|---|---|
| False or spam reports | Human verification, duplicate detection (F8), rate limiting. |
| AI misclassification | AI is advisory only; confidence shown; abstention when unsure; reviewers decide; model evaluated (macro-F1, baseline) before use. |
| Lack of labelled training data | Start without AI; collect consented data; evaluate openly licensed datasets; measure label agreement (Cohen's κ). |
| Reporting bias | More reports come from areas with more active users, not necessarily more breeding sites. The Area Attention Indicator will normalise for this (e.g. per active user or per population) and always show raw counts. |
| Privacy of citizens and residents | Data minimisation; ward-level or ~100 m rounded locations in public views; blurred images by default (F9). |
| Misuse and neighbour targeting | No public "shaming" of households; no exact locations or images in public views; reviewers can reject reports that target individuals; abuse reporting and rate limits. |
| Children or bystanders in photos | Guidance to photograph the site, not people; automatic face blurring (F9); raw images admin-only and deleted after a retention period. |
| Low adoption by authorities | Design with stakeholder input; start with a small pilot; keep the tool simple. |
| Digital divide | Mobile-first, lightweight UI; English and Bangla interface from the first prototype (F12); SMS reporting researched (F13). |
| Poor or inconsistent Bangla translation | One shared glossary of key terms; a check that `en.json` and `bn.json` contain the same keys; review by a native Bangla speaker before submission; citizen text never machine-translated. |
| Over-reliance on an unvalidated indicator | F10 kept rule-based and explainable, labelled experimental until validated with domain experts. |

---

## 14. Ethics, Privacy and Responsible AI

- **Consent:** Citizens will be told how their photo and location are used before submitting.
- **Data minimisation:** Only data needed to locate and verify a site is collected. Citizen identity is never shown publicly.
- **Location privacy:** Public views show ward-level counts or locations rounded to about 100 m. Exact coordinates are visible only to authorised reviewers and officers.
- **Image privacy:** Reviewers see blurred images by default (F9, planned). Raw images are admin-only, and each access is a logged action.
- **Retention (proposed, to be confirmed):** raw images deleted after 30 days; blurred images kept until the report is resolved plus 90 days.
- **Deletion and correction:** Citizens will be able to ask for their report to be corrected or deleted using their report ID and status token.
- **Legal review:** Applicable Bangladesh data-protection and ICT law will be reviewed before any pilot.
- **Observations are not cases:** Reports are shown as reported observations, never as dengue incidence.
- **Human oversight:** No automated enforcement and no public "shaming" of households or property owners.
- **Transparency:** AI suggestions always show confidence, are labelled as suggestions, and abstain when unsure.
- **Security:** No secrets in the repository; JWT-based role access (F11, planned).

---

## 15. Sustainability

- **Open source:** Released under the MIT License (see [LICENSE](../LICENSE)) to allow reuse and community contribution.
- **Low running cost:** Open-source stack and free-tier hosting for early stages.
- **Possible future models (to be explored, not committed):** support from public-health programmes, NGO collaboration or research grants. No such arrangement exists today.

---

## 16. Team

**Team CODEVANCE**

Undergraduate students from Bangladesh, competing in Aethermind 2026 in category 2.2, Medical and Healthcare.

---

## 17. References

> **Status: to be confirmed.** Every reference and link must be checked by the team before final submission. No figures are quoted from these sources until they have been verified.

1. Directorate General of Health Services (DGHS), Government of Bangladesh: dengue press releases and situation reports. <https://dghs.gov.bd> *(to be confirmed)*
2. World Health Organization: Disease Outbreak News, *Dengue – Bangladesh* (2023). <https://www.who.int/emergencies/disease-outbreak-news> *(to be confirmed; specific item to be linked)*
3. World Health Organization: Dengue and severe dengue fact sheet. <https://www.who.int/news-room/fact-sheets/detail/dengue-and-severe-dengue> *(to be confirmed)*
4. OpenStreetMap contributors. <https://www.openstreetmap.org/copyright>

---

## 18. Hackathon Judging Criteria Mapping

The headings are the official Demo Day criteria of Aethermind 2026 (rulebook, section 6.3).

| Criterion | Weight | Where to look |
|---|---|---|
| **Working product** | 35% | [Live prototype](https://moshamukto-fardin-2d35.vercel.app), with a [60-second tour](https://moshamukto-fardin-2d35.vercel.app/?tour=1) · [What we built](#20-what-we-built) · [feature list](../README.md#features-implemented-vs-planned) · [API](https://moshamukto-api.onrender.com/docs) |
| **Business model, scalability and practicality** | 30% | [Business model](business-model.md) · [market evidence](market-evidence.md) · [risks](#13-risks-and-mitigations) |
| **AI integration** | 15% | Our own trained model, not an outside AI API: [model card](../ai-service/README.md#model-card-moshamukto_v2) · [role and limits of the AI](#7-role-of-ai-and-its-limits) |
| **Real problem and SDG impact** | 10% | [Problem](#2-problem-statement) · [SDG targets](../README.md#un-sustainable-development-goal) · [pilot metrics](#10-expected-impact) |
| **Final presentation** | 10% | Demo Day, 21 December 2026 |

---

## 19. Demo Storyboard (3 minutes)

The script of the **Round 1** video (5 December 2026), when the prototype still ran on sample data.

| Time | Scene | What we show / say |
|---|---|---|
| 0:00–0:20 | Problem | Standing water is everywhere; citizens see it before authorities do. State that 2023 was a record year per DGHS (no figures until verified). |
| 0:20–0:40 | Idea | The closed loop: report → verify → act → see. "AI assists; humans decide." |
| 0:40–1:15 | Citizen (F1, F12) | Switch to **বাংলা**, then submit a report in Bangla on a phone-sized screen: photo, location, site type, note; receive a report ID. |
| 1:15–1:45 | Map (F2) | The report appears on the map; filter by status; note approximate public locations. |
| 1:45–2:15 | Reviewer (F4) | Open the queue, see the mock AI suggestion labelled *"Demo — not a real model output"*, mark Verified. |
| 2:15–2:40 | Officer (F3, F5) | Dashboard charts (briefly shown in both languages); assign an action; mark it done so the report becomes Resolved. |
| 2:40–3:00 | Honesty and next steps | What is prototype vs. planned (backend, real AI, pilot); MIT open source; call to action. |

---

## 20. What We Built

Checked on 19 December 2026. The [README feature table](../README.md#features-implemented-vs-planned) describes each feature.

| Part | What is online |
|---|---|
| [Website](https://moshamukto-fardin-2d35.vercel.app) | Report form with photo check, private tracking page, 3D map with a 7-day clean-up clock, staff area, open admin demo on sample data; all in Bangla and English (F1–F5, F12, F14, F17, F18) |
| [API](https://moshamukto-api.onrender.com/docs) | Reports, photos, reviews, clean-ups, joined reports and staff roles, on PostgreSQL (F6, F8, F11) |
| [Photo screening](../ai-service/README.md) | Our YOLO11n model on its own service; the staff dashboard shows how often reviewers agree with it (F7, F19) |
| Automated tests | 116 for the API, 27 for photo screening and 27 for the website; all passed on 19 December 2026 |
| Not built | Face and number-plate blurring (F9), attention indicator (F10), SMS (F13), weather and case data (F15, F16) |
| Known limitations | Listed in the [README](../README.md#known-limitations) |

---

## 21. Open Research Questions

1. Is there an openly licensed image dataset suitable for Bangladeshi breeding-site environments, or must one be collected?
2. What inter-annotator agreement (Cohen's κ) is achievable for the eight image classes, and what target should be set?
3. What confidence threshold gives a useful trade-off between abstention rate and error rate?
4. At what spatial granularity are DGHS dengue statistics publicly available (district, upazila, ward)?
5. How should reporting bias be normalised in the Area Attention Indicator (per active user, per population, or both)?
6. Which weather variables and time lags, if any, add useful context for prioritisation, according to domain experts?
7. Which Bangladesh data-protection and ICT laws apply, and what do they require for images and location data?
8. Are the proposed retention periods (30 days raw, resolved + 90 days blurred) appropriate for partners and law?
9. Is OpenStreetMap coverage adequate in candidate pilot wards?
10. Can SMS reporting (F13) capture enough location information to be useful?
11. Which Bangla terms for site types and report statuses do citizens and health workers understand most easily? (To be tested with users; the current wording is a draft.)
