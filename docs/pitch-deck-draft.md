# MoshaMukto — Pitch Deck Draft (Round 1, Aethermind 2026)

**Team:** CODEVANCE · **Category:** 2.2 Medical and Healthcare · **Status:** Draft for the team to edit (3 December 2026)

> **How to use this draft.** This is the content for the 7-slide Lean Canvas / pitch deck PDF due on **5 December 2026**, written against the official Round 1 rubric. Before submitting:
>
> - **Check every figure** against its source; the 🔎 marker means "verify before quoting".
> - **Replace every `[TEAM: …]` placeholder** with your own decision or survey result. Prices and costs here are *assumptions to decide*, not facts.
> - Do not add numbers that you cannot source.

---

## Rubric → where each slide scores

| Round 1 criterion | Weight | Slides |
|---|---|---|
| Problem statement and solution fit | 30% | 1, 4 |
| Market research and target audience | 25% | 2, 3 |
| Business model and scalability | 20% | 5 |
| Technical feasibility and frontend mockup | 15% | 4, 6 |
| UN SDG alignment (target number + measurable indicators) | 10% | 7 |

The rulebook says the deck must show **the problem, how users will use the product, and the business model** (§3.2).

---

## Name: MoshaMukto (মশামুক্ত, "mosquito-free")

Decided on 3 December 2026. The project was previously called *DengueWatch BD*. It was renamed because Dhaka North City Corporation and UNDP launched a dashboard called **"Dengue Watch"** in September 2025 🔎, and judges could have confused the two.

- **On slides:** **MoshaMukto** · *Turning Community Intelligence into Dengue Prevention*. In Bangla: **মশামুক্ত** · সমাজের সচেতনতাকে ডেঙ্গু প্রতিরোধে রূপান্তর.
- **Positioning against DNCC's dashboard:** *"DNCC's Dengue Watch shows the data. MoshaMukto is the citizen-reporting and action layer that could feed it."*
- **Registration:** use the new product name in the hackathon registration.

---

## Slide 1 — The problem

**Headline:** *Residents see mosquito breeding sites first. Getting those sites cleared is still slow and hard to follow.*

- *Aedes* mosquitoes breed in small pockets of standing water near homes: containers, tyres, construction sites, rooftops and drains.
- **Dengue is now a national problem, not only a Dhaka problem.** In mid-2025, more than 75% of reported dengue cases were outside Dhaka (DGHS data reported by The Daily Star) 🔎.
- **Finding sites by inspection is slow and costly.** In one DNCC drive, inspectors checked about 1.31 lakh establishments and found larvae at 691 (TBS) 🔎 *(confirm the date of this drive)*.
- **Root cause:** we found no public service in Bangladesh that takes a resident's report of a breeding site all the way through checking, assignment and tracked clean-up, with feedback to the resident. General complaint apps exist; see [market-evidence.md](market-evidence.md).
- Optional context line, using **DGHS figures only**: `[TEAM: 2025 dengue cases and deaths from the DGHS dashboard]` 🔎. News sources disagree on the totals.

**Visual:** a photo of standing water (your own photo, not AI-generated), with a simple "seen → nothing happens" loop.

---

## Slide 2 — Who we serve and their pain points

| Segment | Role | Pain point | Evidence |
|---|---|---|---|
| **Residents** (users) | Report sites | Don't know where to report; reports disappear; no feedback | `[TEAM: survey %, n = …]` |
| **City corporations and pourashavas** (payers) | Verify and act | Inspection drives cover huge numbers of premises for few positive sites; no shared map of citizen reports | DNCC drive figures (slide 1) 🔎; `[TEAM: interview quote from a ward or health official, if possible]` |
| **Ward health supervisors and field teams** (users) | Clean-up and larvicide | Work assigned without location-level evidence | `[TEAM: interview]` |
| NGOs, donors, CSR partners (secondary payers) | Fund pilots and awareness | Need measurable outcomes | — |

**Why we can reach residents:** BTRC reported about **120.8 million mobile-internet subscribers** at the end of June 2026 🔎. This is a count of subscriptions, not people.

**Most valuable addition in the next 48 hours:** run the survey in [`user-survey.md`](user-survey.md) (30 or more people) and put 2–3 headline results on this slide. Real evidence of user pain points scores directly under the 25% criterion.

---

## Slide 3 — Market and existing alternatives

### Market (who pays)

| Level | Count | Note |
|---|---|---|
| City corporations | 12–13 🔎 | Sources differ (Bogura is listed as the newest). Check the LGD list. |
| Pourashavas (municipalities) | about 330 🔎 | Sources give 328–331. |
| Budget signal | DNCC's combined **mosquito control and healthcare** allocation: Tk 187.75 crore → Tk 208.85 crore proposed for the next fiscal year (TBS) 🔎 | A combined line, not mosquito-only. It shows that budgets for this problem exist. |

Suggested framing (prices are on slide 5):

- **TAM:** every city corporation and pourashava × annual licence.
- **SAM:** city corporations plus the larger pourashavas with dengue burden.
- **SOM (example for the first 3 years):** 2 ward pilots → 2 cities → 3 cities and 1 pourashava network

### Alternatives

| Alternative | What it does | Gap we fill |
|---|---|---|
| **Mosquito Alert** (icddr,b, September 2025) | Citizens send mosquito photos; entomologists validate them and give feedback; public map. Gavi reported 227 participants by mid-April 2026 and "limited scale due to lack of manpower" 🔎 | Research and surveillance focus. No described workflow for authorities to assign and track clean-ups. |
| **DNCC "Dengue Watch" dashboard** (with UNDP, September 2025) 🔎 | City-level data dashboard | Not a citizen-reporting or action-tracking tool, as far as we found. *Confirm its features before claiming this.* |
| **Stop Dengue app** (e-CAB, 2019) | Citizen reporting of breeding places | Current status unclear |
| **Inspection drives, mobile courts and fines** | Manual, periodic | Expensive search; no citizen input between drives |
| **Shobar Dhaka** (Dhaka North, 2021) | General complaint app with photo and location; mosquitoes were its most common complaint in 2023 (TBS) | One city only and covers every city service; phone login; no public map mentioned. *Try the current app before claiming this.* |
| **Phone hotlines** | Advice and complaints | No location, photo, status or map |

**Our position:** *the closed loop:* report → human verification → assigned action → resolved → visible on a map, in Bangla and English, for the local government that has to act.

---

## Slide 4 — Solution: how users use it

Three user journeys (use the prototype screenshots in `docs/images/`):

1. **Resident (mobile, Bangla or English):** photo → category → optional note → location → report ID. *About a minute.*
2. **Reviewer:** Action Center queue sorted by work priority → photo and details → *Verify / Reject / Needs follow-up*.
3. **Officer:** assign a clean-up or larvicide treatment → In progress → Done → the report becomes **Resolved**; the dashboard shows the trend and the areas.

- **Planned AI assist (built 11–20 December):** photo quality check, duplicate detection, privacy blurring, and a site-type suggestion that **abstains when unsure**. The AI only suggests; a human always decides.
- **Live prototype:** `[TEAM: deployed URL]`. Say that it runs on synthetic sample data.

---

## Slide 5 — Business model (Lean Canvas)

| Box | Content |
|---|---|
| **Problem** | Breeding sites near homes found too late; costly manual inspections; no feedback loop to residents |
| **Customer segments** | Payers: city corporations and pourashavas. Users: residents, ward health teams. Early adopters: `[TEAM: one ward or city you can approach]` |
| **Unique value proposition** | *"Residents' eyes, verified and acted on: one closed loop from photo to cleared site."* |
| **Solution** | Bilingual citizen reporting, a reviewer queue with AI triage, action tracking, maps and dashboards |
| **Channels** | Pilot through a city corporation or ward; NGO partners; university volunteer networks; social media during the monsoon season |
| **Revenue streams** | **(1)** Annual software licence per local government, tiered by population. **(2)** One-time setup and training fee. **(3)** Donor-funded or NGO-funded pilots. **(4) Later, to validate:** CSR-sponsored awareness campaigns. *Always free for citizens.* |
| **Cost structure** | Cloud hosting and storage, maintenance and support, training visits, (later) SMS, outreach |
| **Key metrics** | Verified reports per ward per week; median time to verify; median time to resolve; % of verified sites resolved; active reporters |
| **Unfair advantage** | Bangla-first design; the closed-loop workflow; open-source and low-cost; a privacy-by-design posture (blurring, no public exact locations) |

### Unit economics (75-ward city; worked out in [business-model.md](business-model.md))

| Item | Per local government per year | Your number |
|---|---|---|
| Licence price (revenue) | `P` | Tk 11.25 lakh (Tk 15,000 per ward) |
| Setup and training (one-time revenue) | `S` | Tk 2 lakh |
| Hosting and storage cost | `H` | Tk 1.5 lakh |
| Support and maintenance cost | `M` | Tk 1 lakh |
| **Gross margin per customer** | `P − H − M` | **Tk 8.75 lakh** |
| **Customers needed to cover a core team of `T` per year** | `T ÷ (P − H − M)` | Tk 16.8 lakh ÷ 8.75 = **2 cities** |

> Present these as **assumptions to be validated in a pilot**, and state them clearly as assumptions on the slide. Judges reward realistic, explained numbers more than large ones.

**Path to scale across Bangladesh:** 1 ward pilot → 1 city corporation → other city corporations → pourashavas. The bilingual interface and the low-cost open stack make each new local government a configuration change, not a rebuild.

---

## Slide 6 — Technology and the 10-day build plan (11–20 December)

The rulebook bans backend, database and AI code before **11 December, 12:00 PM**, and requires commits on at least **8 of the 10 build days**, from each coder's own GitHub account.

**Architecture:** React frontend (already built) → FastAPI REST API → PostgreSQL + PostGIS → object storage for images → a background worker for AI jobs.

**AI components that are more than a prompt wrapper** (finals: AI Integration 15%):

| Component | Method | Our own logic |
|---|---|---|
| Photo quality check | OpenCV blur and brightness measures | Thresholds tuned on our own test photos |
| Duplicate detection | Perceptual image hash + distance search in PostGIS | Combined image-and-location rule |
| Privacy blur | Open-source face and plate detector | Blurred copy is the default image for reviewers |
| Site-type triage | Pretrained open vision model (zero-shot or lightly fine-tuned) mapped to our 6 categories plus *not a breeding site* and *unclear* | **Abstains below a confidence threshold**; evaluated on a small team-labelled set; macro-F1 reported |
| Work-priority queue | Rule-based, using status, waiting time and duplicate clusters | Transparent, and explained in the UI |

| Days | Plan |
|---|---|
| 1–2 | API, database schema, authentication, report upload |
| 3–4 | Connect the existing frontend to the API; image storage |
| 5–7 | AI worker: quality, duplicates, blur, triage + evaluation |
| 8–9 | Action workflow end to end; dashboard on real data; tests |
| 10 | Deploy, demo script, polish |

---

## Slide 7 — SDG impact and roadmap

**SDG 3: Good Health and Well-being**

- **Target 3.3:** includes ending the epidemics of neglected tropical diseases. Dengue is among the NTDs counted in **indicator 3.3.5** (people requiring interventions against NTDs) 🔎.
- **Target 3.d:** strengthen capacity for early warning and management of health risks (**indicator 3.d.1**, IHR capacity) 🔎.

**How we measure our own contribution** (in a pilot):

| Project indicator | Linked to |
|---|---|
| Verified potential breeding sites found per ward per month | 3.3: prevention |
| Median days from report to resolved | 3.d: response capacity |
| Share of verified sites resolved within 7 days | 3.d |
| Active citizen reporters per ward | Community participation |

State clearly that these are **intended outcomes to be measured in a pilot**, not results.

**Roadmap:** Round 1 prototype (now) → working MVP with AI (11–20 December) → ward pilot with a partner → city corporation → national scale.

---

## Video script outline (3 minutes, following rulebook §3.3)

| Time | Section | Content |
|---|---|---|
| 0:00–0:30 | Introduction | Team CODEVANCE, MoshaMukto, the problem (slide 1 in one sentence) |
| 0:30–2:25 | How it works and the tech | Live walk-through of the prototype: **report in Bangla** → map → Action Center (verify → assign → resolved) → dashboard. Then the architecture diagram and the AI plan (slide 6). Say once that it runs on **synthetic sample data**. |
| 2:25–2:45 | UN SDG target | Targets 3.3 and 3.d, with the measurable indicators |
| 2:45–3:00 | Future plan | Pilot → city corporation → pourashavas; the revenue model in one sentence |

---

## Judge Q&A prep

| Likely question | Short answer |
|---|---|
| Why would a city corporation pay? | It targets inspections and clean-ups using citizen evidence, and gives a record of response times. `[TEAM: add an official's view if you get one]` |
| How is this different from Mosquito Alert? | Mosquito Alert identifies mosquitoes for research. We run the **operational loop** for the local government that has to clean up sites. The two could complement each other. |
| What about fake or spam reports? | Human verification before any action; duplicate detection; rate limiting (planned). |
| Privacy? | Public map rounded to about 100 m; no contact details collected; images blurred by default (planned); raw images kept briefly. |
| Your AI has no training data. | Start with a pretrained model that **abstains** when unsure; collect consented, labelled photos during the pilot; publish metrics before relying on it. |
| Is it just a dashboard? | No. The value is the closed workflow with assignment and status, not the charts. |

---

## Sources

- Aethermind 2026 [website](https://aethermind.bracucc.org/) and [official rulebook](https://media.aethermind.bracucc.org/Aethermind%202026%20Official%20Rulebook.pdf)
- [Gavi VaccinesWork, "Bangladesh has a dengue-fighting mobile app" (28 April 2026)](https://www.gavi.org/vaccineswork/bangladesh-has-dengue-fighting-mobile-app)
- [UNDP Bangladesh, "UNDP, DNCC launch data-driven dengue dashboard"](https://www.undp.org/bangladesh/press-releases/undp-dncc-launch-data-driven-dengue-dashboard) (could not be read automatically; confirm details)
- [Prothom Alo, "Mobile app inaugurated to fight dengue"](https://en.prothomalo.com/bangladesh/Mobile-app-inaugurated-to-fight-dengue) (Stop Dengue, 2019)
- [DGHS HEOC dengue dashboard](https://dashboard.dghs.gov.bd/pages/heoc_dengue_v1.php)
- [The Daily Star, "Dengue cases surge outside the capital"](https://www.thedailystar.net/health/news/dengue-cases-surge-outside-capital-3914651)
- [TBS, "DNCC fines Tk10 lakhs after finding Aedes larvae in 691 establishments"](https://www.tbsnews.net/bangladesh/dncc-fines-tk10-lakhs-after-finding-aedes-larvae-691-establishments-122050)
- [TBS, "Dhaka north budget shrinks 25%, but waste and mosquito control allocations rise"](https://www.tbsnews.net/node/1490166)
- [Wikipedia, List of city corporations in Bangladesh](https://en.wikipedia.org/wiki/List_of_city_corporations_in_Bangladesh) and [Municipalities of Bangladesh](https://en.wikipedia.org/wiki/Municipalities_of_Bangladesh) (check against the official LGD list)
- [Internet in Bangladesh (BTRC figures)](https://en.wikipedia.org/wiki/Internet_in_Bangladesh)
- UN SDG metadata: [indicator 3.3.5](https://unstats.un.org/sdgs/metadata/files/Metadata-03-03-05.pdf), [indicator 3.d.1](https://unstats.un.org/sdgs/metadata/files/Metadata-03-0D-01.pdf)
