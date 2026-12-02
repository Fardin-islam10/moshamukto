# DengueWatch BD

> **Turning Community Intelligence into Dengue Prevention.**

An AI-assisted dengue prevention and early-warning platform for Bangladesh. Citizens report possible mosquito breeding sites, health officers verify and act on them, and the community can see where risk is concentrated.

**Team:** VECTORX

---

> [!IMPORTANT]
> **Project status: hackathon prototype (in progress).**
> This repository contains a **frontend prototype that runs on sample data**. There is no live backend, no trained AI model, and no official partnership. Anything labelled 🛠️ *Planned* or 🔬 *Research* is not built yet. Any AI output shown in the prototype is **mock data** and is labelled as such in the UI.

| Link | Status |
|---|---|
| Live prototype | _Coming Day 2 (Vercel/Netlify URL placeholder)_ |
| Demo video (YouTube, ~3 min) | _Coming Day 3 (placeholder)_ |
| Project Idea Document | [docs/project-idea.md](docs/project-idea.md) (a Google Docs copy will follow) |
| Architecture | [docs/architecture.md](docs/architecture.md) |

---

## Table of contents

1. [The problem](#the-problem)
2. [Our solution](#our-solution)
3. [Features: implemented vs. planned](#features-implemented-vs-planned)
4. [How it works](#how-it-works)
5. [Tech stack](#tech-stack)
6. [Repository structure](#repository-structure)
7. [Getting started](#getting-started)
8. [Roadmap](#roadmap)
9. [Responsible AI and privacy](#responsible-ai-and-privacy)
10. [Contributing](#contributing)
11. [License](#license)
12. [Acknowledgements](#acknowledgements)

---

## The problem

Dengue is a recurring public-health emergency in Bangladesh, and recent seasons have reached record levels of hospitalisation and death (see [docs/project-idea.md](docs/project-idea.md#2-problem-statement) for figures and sources, which are being verified against official DGHS data).

*Aedes* mosquitoes breed in small pockets of standing water such as discarded containers, rooftops, construction sites and blocked drains. These sites are:

- **Hyper-local and short-lived**, so periodic inspections miss many of them.
- **Visible to residents** long before they become visible to authorities.
- **Not reported through any simple, structured channel** that ends in action and feedback.

## Our solution

DengueWatch BD closes the loop between **community observation** and **official action**:

1. **Report.** A citizen photographs a possible breeding site, and location and time are captured.
2. **Assist.** *(Planned)* AI checks image quality, flags duplicates, blurs faces and number plates, and suggests a breeding-site category with a confidence score.
3. **Verify.** A health officer or volunteer reviews the report. **AI only suggests; humans decide.**
4. **Act.** Verified reports become tracked actions (clean-up, larvicide, follow-up) with a status.
5. **See.** An interactive map and dashboard show where reports cluster, so effort goes where it is needed.

## Features: implemented vs. planned

Legend: ✅ **Prototype** (in the Day 2 frontend, using sample data) · 🛠️ **Planned** (designed, not built) · 🔬 **Research** (needs validation before being built)

| # | Feature | Status |
|---|---|---|
| F1 | Citizen report form (photo, location, category, notes) | ✅ Prototype |
| F2 | Interactive map of reports (Leaflet + OpenStreetMap) | ✅ Prototype |
| F3 | Admin dashboard with summary charts | ✅ Prototype |
| F4 | Report verification workflow UI | ✅ Prototype |
| F5 | Action assignment and status tracking | ✅ Prototype |
| F6 | Backend API and persistent database | 🛠️ Planned |
| F7 | AI image classification of breeding sites | 🛠️ Planned |
| F8 | Image quality and duplicate detection | 🛠️ Planned |
| F9 | Automatic face and number-plate blurring | 🛠️ Planned |
| F10 | Area Attention Indicator (explainable, rule-based risk score) | 🔬 Research |
| F11 | Authentication and role-based access | 🛠️ Planned |
| F12 | Bangla-language interface | 🛠️ Planned |
| F13 | SMS / low-bandwidth reporting channel | 🔬 Research |

> Status reflects the **plan for this hackathon**. This table will be updated as features are actually completed. ✅ items will be marked as done only once they are deployed.

## How it works

```mermaid
flowchart LR
    C[Citizen] -->|Photo + location| R[Report]
    R -->|Planned| AI[AI assist<br/>quality · duplicates · category]
    AI --> V{Human review}
    R --> V
    V -->|Verified| A[Action assigned]
    V -->|Rejected / needs follow-up| C
    A --> D[Resolved]
    R & A --> M[Map + dashboard]
```

Full details are in **[docs/architecture.md](docs/architecture.md)**, which covers:

- the system context and the prototype vs. target architecture
- the data model and the report lifecycle
- the AI pipeline and its evaluation plan
- the planned API, security and deployment

## Tech stack

| Layer | Prototype (now) | Target (planned) |
|---|---|---|
| Frontend | React (Vite), Tailwind CSS, React Router | Same, plus PWA/offline support |
| Maps | Leaflet + OpenStreetMap tiles | Same, plus PostGIS-backed queries |
| Charts | Recharts | Same |
| Data | Sample JSON, plus localStorage | FastAPI + PostgreSQL/PostGIS |
| AI | Mock output, clearly labelled | PyTorch + OpenCV (transfer learning on MobileNet/ResNet) |
| Storage | None (local only) | S3-compatible object storage |
| Auth | None (demo admin view) | JWT, role-based |
| Ops | Vercel or Netlify static deploy | Docker, GitHub Actions CI |

## Repository structure

The planned layout is below. Today only `docs/`, this README, `LICENSE` and `.gitignore` exist.

```
DengueWatch-BD/
├── docs/
│   ├── project-idea.md      # Project Idea Document (source for the Google Docs version)
│   └── architecture.md      # System architecture and design decisions
├── frontend/                # Day 2: React + Vite prototype
│   └── src/
│       ├── components/      # Reusable UI components
│       ├── pages/           # Route-level views (Report, Map, Dashboard)
│       ├── services/        # Data access layer (sample data now, API later)
│       ├── data/            # Sample JSON (synthetic, not real reports)
│       ├── hooks/
│       └── utils/
├── backend/                 # Planned: FastAPI service (not part of the hackathon build)
├── .gitignore
├── LICENSE
└── README.md
```

## Getting started

> The frontend prototype is being built on **Day 2**. These instructions describe the intended workflow and will be confirmed once the code lands.

**Prerequisites:** Node.js 18+ and npm.

```bash
git clone <repository-url>
cd DengueWatch-BD/frontend
npm install
npm run dev        # start local dev server
npm run build      # production build to dist/
```

No API keys or secrets are needed for the prototype. If any are added later, they will go in a `.env` file that is excluded from version control, alongside a committed `.env.example`.

## Roadmap

| Phase | Scope | Status |
|---|---|---|
| 0 | Hackathon: docs, frontend prototype on sample data, demo | 🚧 In progress |
| 1 | Backend API, database, auth, real report submission | 🛠️ Planned |
| 2 | AI-assist pipeline (quality, duplicates, privacy blur, classification) with a published model card | 🛠️ Planned |
| 3 | Small pilot with a local partner, if one is secured; Bangla UI | 🛠️ Planned |
| 4 | Area Attention Indicator validated with domain experts; low-bandwidth channels | 🔬 Research |

See [docs/project-idea.md](docs/project-idea.md) for the full roadmap, risks and sustainability plan.

## Responsible AI and privacy

- **Human-in-the-loop.** AI output is advisory. No report is verified, rejected or acted on without a human decision.
- **No overclaiming.** No model has been trained yet, and we make no accuracy claims. Before any model is used, we will publish a model card with its data sources, evaluation results and known limitations.
- **Privacy by design.** The planned pipeline blurs faces and number plates, keeps only the location needed, and shows public map data at an aggregated level.
- **Explainability.** The planned risk indicator is rule-based and shows *why* an area is flagged. It is a prioritisation aid, not a medical or epidemiological forecast.
- **Sample data only.** The prototype contains synthetic records. It contains no real personal data or real case data.

## Contributing

Contributions are welcome after the hackathon period. To contribute:

1. Fork the repository and create a feature branch.
2. Keep changes focused. Label each one clearly as a prototype or production-ready change.
3. Do not commit secrets, real personal data or real patient data.
4. Open a pull request that describes what changed and how you tested it.

## License

Released under the **MIT License**. See [LICENSE](LICENSE).

## Acknowledgements

- Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.
- Public-health context comes from the Directorate General of Health Services (DGHS), Bangladesh, and the World Health Organization. See the references in [docs/project-idea.md](docs/project-idea.md).
- Built by **Team VECTORX** for a hackathon. _(Team member names to be added.)_
