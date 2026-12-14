# Business model: costs, prices and break-even

**Status: proposal.** The team chose these prices on 14 December 2026. They, and the staffing below, are assumptions to test in a pilot. MoshaMukto has no customers, contracts or revenue yet. Amounts are in Bangladeshi taka (1 lakh = 100,000), before VAT and tax, at an assumed Tk 125 per US dollar.

Each number is marked **[S]** sourced (links at the end, read 14 December 2026), **[A]** our assumption, or **[C]** calculated from the others.

## In short

- Residents never pay. Local governments pay a yearly licence.
- Proposed price: **Tk 15,000 per ward per year** [A], which is Tk 1,250 a month.
- For a 75-ward city that is **Tk 11.25 lakh a year** [C], about **0.18%** of the Tk 64 crore Dhaka South has listed for mosquito control in 2026–27 [C].
- A small full-time team breaks even with **two cities of that size** [C].

## Who pays, and why

| Group | Pays? | What they get |
|---|---|---|
| Residents | Never | An easy way to report standing water and see what happened |
| City corporations | Yearly licence | Checked reports with photo and place, clean-ups assigned and tracked, response times |
| Pourashavas | Shared yearly licence | The same, at a lower cost through a shared installation |
| NGOs and donors | May fund a pilot | A report on response times at the end of the season |

Money is already spent on this problem. Dhaka South's 2026–27 budget lists Tk 50.5 crore for insecticide, Tk 7.5 crore for equipment, Tk 4 crore for fuel and Tk 2 crore for transporting machines [S], Tk 64 crore in total [C]. MoshaMukto does not replace that work. It helps teams decide where to go first. We have **not** measured any saving.

## What it costs to run

### Hosting one installation on paid plans

| Service | Plan | US$ per month |
|---|---|---|
| Render | Server with 2 GB memory | 25 [S] |
| Render | Pro workspace | 25 [S] |
| Supabase | Pro: database, 100 GB of photos, daily backups | 25 [S] |
| Vercel | Pro, one seat | 20 [S] |
| **Total** | | **95** [C] |

With a domain name (about US$ 15 a year [A]) this is about Tk 1.44 lakh a year. We use **Tk 1.5 lakh** [C].

**Is that enough for a big city?** If all 75 wards sent 10 reports a day, that would be about 274,000 photos a year. At about 0.4 MB each [A] they need about 110 GB, and the extra space costs less than US$ 1 a month [C]. This is an estimate; we have not load-tested the service at that size.

Today's prototype runs on free plans, which are suitable for a demonstration only.

### The team, per year

| Item | Calculation | Tk lakh |
|---|---|---|
| Developer | Tk 50,000 a month [A] | 6.50 |
| Support and training officer | Tk 35,000 a month [A] | 4.55 |
| Part-time partnerships lead | Tk 25,000 a month [A] | 3.25 |
| Travel, office, legal and accounts | [A] | 2.50 |
| **Core team** | 13 months' pay, to allow for festival bonuses [A] | **16.80** [C] |

## Proposed prices

| Plan | Price | Yearly cost to serve | Left over for the team |
|---|---|---|---|
| **Ward pilot:** up to 3 wards, 6 months | Tk 2.5 lakh [A] | Tk 1.25 lakh | Tk 1.25 lakh |
| **City licence:** 75 wards | Tk 11.25 lakh a year | Tk 2.5 lakh | **Tk 8.75 lakh** |
| **City licence:** 30 wards | Tk 4.5 lakh a year | Tk 2.5 lakh | Tk 2.0 lakh |
| **Pourashava network:** 10 towns at Tk 60,000 each [A] | Tk 6.0 lakh a year | Tk 3.0 lakh | Tk 3.0 lakh |
| **Setup**, once for each new licence | Tk 2.0 lakh [A] | Tk 1.0 lakh | Tk 1.0 lakh |

"Cost to serve" is hosting plus support visits and training: Tk 0.5 lakh for a pilot, 1.0 lakh for a city and 1.5 lakh for a network [A].

**Changed since Round 1.** Our first deck proposed one flat price of about Tk 10 lakh per city and estimated hosting at about Tk 5,400 a month on different services. Pricing by ward is fairer to smaller cities, and hosting now uses the services we actually built on, on their paid plans.

## Break-even

To cover the core team of Tk 16.8 lakh a year from licences alone [C], we need **one** of these:

- **2** cities of 75 wards; or
- **1** city of 75 wards and **3** pourashava networks; or
- **9** cities of 30 wards.

Large cities matter most. Small cities alone would not support a team at this price, which is why pourashavas share an installation.

**If cities only accept a price 30% lower,** we would need 4 large cities instead of 2 [C].

## An example of the first three years

This is a scenario, not a forecast [C].

| | Year 1 | Year 2 | Year 3 |
|---|---|---|---|
| Customers | 2 ward pilots | 1 large city, 1 small city | 2 large cities, 1 small city, 1 network |
| Income | 5.00 | 19.75 | 37.00 |
| Cost to serve and setup | 2.50 | 7.00 | 12.50 |
| Team and overheads | 2.50 | 16.80 | 21.35 |
| **Result (Tk lakh)** | **0.00** | **−4.05** | **+3.15** |

- In year 1 the founders are unpaid. Only overheads are counted.
- Year 3 adds one more support officer.
- Year 2 makes a loss, so the plan needs about **Tk 4–5 lakh** of grant or competition funding to reach year 3.

## How big it can get

Bangladesh has about 13 city corporations and 324–330 pourashavas [S]; sources differ slightly. At these prices, every one of them together would pay roughly **Tk 2.5–3.4 crore a year** [C]. That supports a steady public-service company, not a very large one. The same report, check and clean-up workflow could later serve other municipal problems such as waste or blocked drains. That is an idea, not a plan we have tested.

## Main risks

| Risk | What we would do |
|---|---|
| Government buying is slow | Start with a small pilot paid for by a city, NGO or donor |
| Purchase rules | Public purchases follow the Public Procurement Rules 2025. The simpler quotation method for **goods** goes up to Tk 8 lakh [S]. We have not confirmed the limit for services or software, so ask the ward official |
| Payment arrives late | Ask for setup and the first half-year in advance |
| Few residents report | Begin in 1–3 wards with local volunteers, in Bangla |
| False or repeated reports | A person checks every report before it becomes public |
| A city already has a complaint app, as Dhaka North does | Offer to connect to it, and begin with cities that have none (see [market-evidence.md](market-evidence.md)) |
| The city wants its own system | The code is open source; we earn from hosting, training and support |

## What the team must confirm

1. Are the salaries realistic for the people we would hire? Payscale's 2026 figures for junior engineers in Bangladesh are lower than ours, but they are self-reported and vary widely.
2. Would a ward or city official consider Tk 15,000 per ward reasonable? Ask in the interview.
3. Who approves such a purchase, and from which budget line?

## Sources

- Dhaka South mosquito budget 2026–27 and its 75 wards: [Dhaka Tribune, 30 July 2026](https://www.dhakatribune.com/bangladesh/dhaka/416340/dscc-allocates-tk-50.5-crore-for-mosquito-control)
- Hosting: [Render](https://render.com/pricing), [Supabase](https://supabase.com/pricing), [Vercel](https://vercel.com/pricing)
- Salaries, for comparison: [Payscale](https://payscale.com/research/BD/Job=Junior_Software_Engineer/Salary)
- City corporations: [Prothom Alo](https://en.prothomalo.com/bangladesh/wg4046vrjg). Pourashavas: [Commonwealth Local Government Forum](https://www.clgf.org.uk/regions/clgf-asia/bangladesh), [Wikipedia](https://en.wikipedia.org/wiki/List_of_municipal_corporations_in_Bangladesh)
- Quotation limit for goods: [Bangladesh Public Procurement Authority](https://bppa.gov.bd/upload/standarddocument/2025-10-26-15-21-34-e-PG1.pdf)
- Exchange rate, about Tk 125 in mid-December 2026: [PEXX](https://pexx.com/currency-converter/usd-to-bdt/50)
