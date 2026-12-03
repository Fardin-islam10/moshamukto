# DengueWatch BD

> **Turning Community Intelligence into Dengue Prevention.**

An AI-assisted dengue prevention and early-warning platform for Bangladesh. Citizens report possible mosquito breeding sites, trained reviewers verify them, and officers plan and track preventive action on a shared map and dashboard. The interface is **bilingual — English and বাংলা (Bangla) — from the first prototype.**

**Team:** VECTORX

---

> [!IMPORTANT]
> **Project status: hackathon prototype (in progress).**
> This repository will contain a **frontend prototype that runs on synthetic sample data**. There is no live backend, no trained AI model and no official partnership. Anything marked 🛠️ *Planned* or 🔬 *Research* is not built. Any AI output shown in the prototype is **mock data**, labelled *"Demo — not a real model output"* in the UI.

| Link | Status |
|---|---|
| Live prototype | _Placeholder — added on Day 2 (Vercel/Netlify URL)_ |
| Demo video (YouTube, ~3 min) | _Placeholder — added on Day 3_ |
| Project Idea Document | [docs/project-idea.md](docs/project-idea.md) (a Google Docs copy will follow) |
| Architecture | [docs/architecture.md](docs/architecture.md) |
| For judges | [How the project maps to the judging criteria](docs/project-idea.md#18-hackathon-judging-criteria-mapping) |

<!-- Screenshot placeholder: add docs/images/prototype.png on Day 2 and uncomment.
![DengueWatch BD prototype screenshot](docs/images/prototype.png)
-->

---

## Table of contents

1. [The problem](#the-problem)
2. [Our solution](#our-solution)
3. [Bilingual by design (English and Bangla)](#bilingual-by-design-english-and-bangla)
4. [Features: implemented vs. planned](#features-implemented-vs-planned)
5. [How it works](#how-it-works)
6. [Tech stack](#tech-stack)
7. [Repository structure](#repository-structure)
8. [Getting started](#getting-started)
9. [Roadmap](#roadmap)
10. [Responsible AI and privacy](#responsible-ai-and-privacy)
11. [Contributing](#contributing)
12. [License](#license)
13. [Acknowledgements](#acknowledgements)

---

## The problem

Dengue is a serious and recurring public-health problem in Bangladesh, and 2023 saw record hospitalisations and deaths according to the Directorate General of Health Services (DGHS). Exact figures and sources are in [docs/project-idea.md](docs/project-idea.md#2-problem-statement) and are still being verified against official DGHS publications.

*Aedes* mosquitoes breed in small pockets of standing water such as discarded containers, tyres, rooftops, construction sites and blocked drains. These sites are:

- **Small, scattered and often short-lived**, so periodic inspections can miss them.
- **Visible to residents** long before they become visible to authorities.
- **Not reported through any simple, structured channel** that leads to action and feedback.

## Our solution

DengueWatch BD closes the loop between **community observation** and **official action**:

1. **Report.** A citizen photographs a possible breeding site; location and time are captured.
2. **Assist.** *(Planned)* AI checks image quality, flags duplicates, blurs faces and number plates, and suggests a site type with a confidence score. The AI can only flag **potential water-holding environments** in a photo; it cannot confirm that mosquitoes are breeding there. When it is not confident, it makes no suggestion.
3. **Verify.** A trained reviewer checks the report. **AI only suggests; humans decide.**
4. **Act.** Verified reports become tracked actions (clean-up, larvicide, follow-up).
5. **See.** A map and dashboard show where verified sites cluster, so limited field effort goes where it is needed.

## Bilingual by design (English and Bangla)

**Decision:** DengueWatch BD provides a bilingual user experience in English and Bangla from its initial frontend prototype. This is a core requirement (F12), not a later add-on.

**Why it matters in Bangladesh**

- **Accessibility.** Bangla is the national language and the language most residents read most comfortably. A citizen-reporting tool that only works in English would exclude many of the people best placed to spot breeding sites.
- **Adoption and trust.** People are more likely to use, and to trust, a public-health tool that speaks their language. Clear Bangla instructions also reduce incorrect or incomplete reports.
- **Professional users.** Reviewers and officers often work with English technical and administrative terms, so they can switch to English at any time.

**How it works in the prototype (Day 2 target)**

- An **English / বাংলা** switcher is available on every page. English is the initial default; the choice is remembered in `localStorage` and applies to the whole interface immediately.
- All interface text (navigation, buttons, form labels and validation, notifications, report statuses, map controls, chart labels and dashboard descriptions) comes from translation files (`en.json`, `bn.json`), not from components.
- Bangla text uses the **Noto Sans Bengali** typeface.
- Citizen-written notes are shown exactly as entered and are not machine-translated.
- Bangla translations are drafts until reviewed by a native Bangla speaker before submission.

Design details: [architecture §3.1](docs/architecture.md#31-bilingual-interface-english-and-bangla).

## Features: implemented vs. planned

Legend:
🎯 **Prototype target (Day 2)** — being built for the hackathon frontend with sample data; changes to ✅ only once deployed ·
✅ **Prototype** — built and deployed ·
🛠️ **Planned** — designed, not built ·
🔬 **Research** — needs validation before being built

This is the **canonical feature list**; the same IDs are used in all project documents.

| # | Feature | Status |
|---|---|---|
| F1 | Citizen report form (photo, location, site type, note) | 🎯 Prototype target |
| F2 | Interactive map of reports (Leaflet + OpenStreetMap) | 🎯 Prototype target |
| F3 | Admin dashboard with summary charts | 🎯 Prototype target |
| F4 | Report verification workflow UI | 🎯 Prototype target |
| F5 | Action assignment and status tracking | 🎯 Prototype target |
| F6 | Backend API and persistent database | 🛠️ Planned |
| F7 | AI image classification (suggestion only) | 🛠️ Planned |
| F8 | Image quality and duplicate detection | 🛠️ Planned |
| F9 | Automatic face and number-plate blurring | 🛠️ Planned |
| F10 | Area Attention Indicator (explainable, rule-based) | 🔬 Research |
| F11 | Authentication and role-based access | 🛠️ Planned |
| F12 | Bilingual interface: English and বাংলা (Bangla) | 🎯 Prototype target |
| F13 | SMS / low-bandwidth reporting channel | 🔬 Research |
| F14 | Report status feedback for citizens | 🛠️ Planned |
| F15 | Environmental (weather) data layer | 🔬 Research |
| F16 | Historical dengue case data layer | 🔬 Research |

In the prototype, all state lives in the browser (sample JSON plus `localStorage`). Nothing is sent to a server.

## How it works

```mermaid
flowchart LR
    C[Citizen] -->|Photo + location| R[Report]
    R -.->|Planned| AI[AI assist<br/>quality · duplicates · site type]
    AI -.-> V{Human review}
    R --> V
    V -->|Verified| A[Action assigned]
    V -->|Rejected| X[Closed]
    V -->|Needs follow-up| F[Field visit] --> V
    A --> D[Resolved]
    R --> M[Map + dashboard]
    A --> M
```

Dashed lines are planned. Full details are in **[docs/architecture.md](docs/architecture.md)**: system context, prototype vs. target architecture, data model, report lifecycle, AI pipeline and evaluation plan, API, security, privacy and deployment.

## Tech stack

Summary only; the full table with rationale is in [architecture §5](docs/architecture.md#5-technology-stack).

| Layer | Prototype (Day 2 target) | Target (planned) |
|---|---|---|
| Frontend | React (Vite), Tailwind CSS, React Router, Lucide React icons | Same, plus PWA with offline report queue |
| Language | English + Bangla via React Context API and JSON translation files; Noto Sans Bengali | Same, plus bilingual server messages and notifications |
| Maps | Leaflet + OpenStreetMap tiles | Same, plus PostGIS spatial queries |
| Charts | Recharts | Same |
| Data | Synthetic sample JSON + `localStorage` | FastAPI + PostgreSQL/PostGIS |
| AI | Mock output, clearly labelled | PyTorch + OpenCV (transfer learning, e.g. MobileNet/ResNet) |
| Images | Previewed in the browser only | S3-compatible object storage |
| Auth | None (demo admin view, labelled) | JWT with role-based access |
| Ops | Vercel or Netlify static deploy | Docker, GitHub Actions CI |

## Repository structure

The `frontend/` prototype was added on Day 2 and follows this layout (same as [architecture §13](docs/architecture.md#13-frontend-folder-structure)). `backend/` does not exist yet.

```
DengueWatch-BD/
├── docs/
│   ├── project-idea.md       # Project Idea Document (source for the Google Docs version)
│   └── architecture.md       # System architecture and design decisions
├── frontend/                 # Day 2: React + Vite prototype
│   ├── public/
│   ├── src/
│   │   ├── components/       # Navbar, LanguageSwitcher, ReportCard, StatusBadge, MapView, ...
│   │   ├── context/          # LanguageContext.jsx (current language + t())
│   │   ├── translations/     # en.json, bn.json — all user-facing text
│   │   ├── pages/            # Home, ReportSite, MapPage, Dashboard, About
│   │   ├── services/         # Data access layer (sample data now, API later)
│   │   ├── data/             # Synthetic sample JSON — not real reports
│   │   ├── hooks/            # useTranslation, ...
│   │   ├── utils/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── backend/                  # Planned: FastAPI service (not built during the hackathon)
├── .gitignore
├── LICENSE
└── README.md
```

## Getting started

> These commands were tested locally on Day 2. The prototype is not deployed yet; the live URL will be added above.

**Prerequisites:** Node.js 20.19+ (or 22.12+) and npm, as required by Vite.

```bash
git clone <repository-url>
cd DengueWatch-BD/frontend
npm install
npm run dev        # start local dev server
npm run build      # checks translations, then builds to dist/
npm run i18n:check # checks that en.json and bn.json have the same keys
```

No API keys or secrets are needed for the prototype. If any are added later, they will go in a git-ignored `.env` file, with placeholders only in a committed `.env.example`.

## Roadmap

| Phase | Scope | Status |
|---|---|---|
| 0 | Hackathon: docs, frontend prototype on sample data (F1–F5) with a complete English / Bangla interface (F12): bilingual citizen reporting, bilingual dashboard and map controls; demo | 🚧 In progress |
| 1 | Working MVP: backend and database (F6), auth and roles (F11), real submissions, citizen status (F14), all kept bilingual (including server validation messages) | 🛠️ Planned |
| 2 | AI assist: quality and duplicates (F8), privacy blur (F9), image classification (F7) with a published model card | 🛠️ Planned |
| 3 | Small supervised pilot, only if a local partner is secured | 🛠️ Planned |
| 4 | Scale and research items: Area Attention Indicator (F10), weather and historical layers (F15, F16), SMS (F13), further accessibility and localisation improvements (e.g. screen-reader testing, user-tested Bangla wording) | 🔬 Research |

The full roadmap, risks and sustainability plan are in [docs/project-idea.md](docs/project-idea.md#12-roadmap).

## Responsible AI and privacy

- **Human-in-the-loop.** AI output is advisory. No report is verified, rejected or acted on without a human decision.
- **No overclaiming.** No model has been trained and we make no accuracy claims. Before any model is used, we will publish a model card with its data sources, evaluation results and known limitations.
- **Location privacy.** Public views will show ward-level counts or locations rounded to about 100 m. Exact coordinates are visible only to authorised reviewers.
- **Image privacy.** Reviewers will see blurred images by default. Raw images will be admin-only, accessed through a logged action, and deleted after a retention period.
- **Observations are not cases.** Reports describe *possible breeding environments* seen by citizens. They are not confirmed dengue cases or a measure of dengue incidence, and the map and dashboard label them that way.
- **Explainability.** The Area Attention Indicator is rule-based, shows *why* an area is highlighted, and is a prioritisation aid, not an outbreak forecast.
- **Sample data only.** The prototype contains synthetic records only. It contains no real personal data and no real case data.

## Contributing

Contributions are welcome after the hackathon period. To contribute:

1. Fork the repository and create a feature branch.
2. Keep changes focused, and say whether each is a prototype or a production-ready change.
3. Do not commit secrets, real personal data or real patient data.
4. Open a pull request that describes what changed and how you tested it.

## License

Released under the **MIT License**. See [LICENSE](LICENSE).

## Acknowledgements

- Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.
- Public-health context draws on publications from the Directorate General of Health Services (DGHS), Bangladesh, and the World Health Organization. See the references in [docs/project-idea.md](docs/project-idea.md#17-references).
- Built by **Team VECTORX** for a hackathon. _(Team member names to be added.)_
