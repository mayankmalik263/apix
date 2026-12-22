<p align="center">
  <img src="assets/logo.svg" width="84" height="84" alt="APIx logo">
</p>

<h1 align="center">APIx</h1>

<p align="center">
  <b>A daily, route-level airfare price index for India.</b><br>
  30 fares a day instead of one number a month, every value traceable to the bytes it came from.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Python-3.12-3776AB?style=flat-square&logo=python&logoColor=white" alt="Python 3.12">
  <img src="https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white" alt="FastAPI">
  <img src="https://img.shields.io/badge/SQLite-003B57?style=flat-square&logo=sqlite&logoColor=white" alt="SQLite">
  <img src="https://img.shields.io/badge/ECharts-vendored-AA344D?style=flat-square&logo=apacheecharts&logoColor=white" alt="ECharts">
  <img src="https://img.shields.io/badge/Playwright-collector-2EAD33?style=flat-square&logo=playwright&logoColor=white" alt="Playwright">
  <img src="https://img.shields.io/badge/Deploys%20on-Vercel-000000?style=flat-square&logo=vercel&logoColor=white" alt="Vercel">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-yellow?style=flat-square" alt="MIT License"></a>
</p>

<p align="center">
  <a href="https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fmayankmalik263%2Fapix-airfare-index&env=APIX_SECRET,APIX_ADMIN_EMAIL,APIX_ADMIN_PASSWORD&envDescription=Signing%20secret%20and%20the%20operator%20account%20for%20%2Fconsole&envLink=https%3A%2F%2Fgithub.com%2Fmayankmalik263%2Fapix-airfare-index%2Fblob%2Fmain%2FVERCEL.md">
    <img src="https://vercel.com/button" alt="Deploy with Vercel">
  </a>
</p>

<p align="center">
  <a href="https://apix-fz3l.onrender.com"><b>Live demo</b></a> ·
  <a href="#-why-it-exists">Why</a> ·
  <a href="#-the-booking-curve">Findings</a> ·
  <a href="#%EF%B8%8F-how-it-works">How it works</a> ·
  <a href="#-quick-start">Quick start</a> ·
  <a href="#-api">API</a> ·
  <a href="#-deploy">Deploy</a> ·
  <a href="#-limitations">Limitations</a>
</p>

<p align="center">
  <img src="assets/screenshots/01-index.webp" alt="APIx dashboard: the airfare index at 119.28, a map of six routes, and each route's change">
</p>

---

## 🧭 Why it exists

India's Consumer Price Index tracks domestic air travel as **one national number,
published once a month** (item *"Air fare [normal]: economy class [adult]"*,
basket weight 0.08).

An airline seat doesn't behave like a bag of rice. The same seat can cost ₹6,000
one day and ₹24,000 the next, depending on the route, the weekday and, above all,
how far ahead you book. A monthly national average can't see any of that.

**APIx measures it daily:**

- 📅 **30 observations a day:** 6 routes × 5 booking windows, at a fixed 20:00 IST slot.
- ⚖️ **Standard index maths:** cell medians, Jevons (geometric) within a route, a
  weighted arithmetic mean across routes. The same structure official CPIs use.
- 🔍 **Fully auditable:** every published value walks back to the raw response it
  was parsed from, with its SHA-256.
- 🛡️ **Polite by design:** a compliance gate reads `robots.txt` before any browser
  starts. No CAPTCHA solving, no IP rotation, no bypassing.

> [!NOTE]
> APIx measures, it doesn't predict. There's no machine learning in the index:
> every figure has to be explainable by hand, and one test recomputes the
> published index outside the engine to prove it.

---

## 📈 The booking curve

On most days, the earliest window was the cheapest: 45 days before departure.

Median fare across all six routes, at each booking window, over all 41 days with
fares (3 September to 16 December 2026, 202,877 fares):

```
   T+1    ████████████████████████████████████  ₹18,244
   T+7    █████████████████████████████         ₹14,486
   T+14   █████████████████████████             ₹12,906
   T+21   ████████████████████████████          ₹14,201
   T+45   ███████████████████████               ₹11,478
```

- **T+1 costs the most:** it was the dearest window on 36 of 41 days. On a typical
  day it cost 62.6% more than the cheapest window.
- **T+45 is the floor:** it was the cheapest window on 26 of 41 days, and it has the
  lowest median on all six routes.
- **T+21 is not the floor:** T+45 cost less than T+21 on 36 of 41 days. The official
  CPI collects domestic airfares at T+21.
- **The curve moves:** in October, T+7 or T+14 was cheapest on 9 of 11 days. In
  December, T+45 was cheapest on all 15 days.

A monthly average flattens that shape completely.

<details>
<summary><b>Route by route, all 41 days</b></summary>

| Route | T+1 | T+7 | T+14 | T+21 | T+45 | T+45 vs T+21 | Days T+45 was cheapest |
|:---|---:|---:|---:|---:|---:|---:|---:|
| **BLR-HYD** | ₹13,950 | ₹10,678 | ₹9,775 | ₹10,476 | **₹6,193** | -40.9% | 32 of 41 |
| **BOM-BLR** | ₹15,301 | ₹14,693 | ₹12,590 | ₹13,949 | **₹11,566** | -17.1% | 24 of 41 |
| **DEL-BLR** | ₹25,854 | ₹15,984 | ₹14,729 | ₹15,378 | **₹13,718** | -10.8% | 23 of 41 |
| **DEL-BOM** | ₹22,577 | ₹12,080 | ₹9,839 | ₹11,720 | **₹9,643** | -17.7% | 20 of 41 |
| **DEL-CCU** | ₹19,630 | ₹16,968 | ₹16,238 | ₹15,105 | **₹11,789** | -22.0% | 33 of 41 |
| **MAA-DEL** | ₹16,303 | ₹14,966 | ₹14,988 | ₹14,712 | **₹12,694** | -13.7% | 31 of 41 |
| **All six, median** | ₹18,244 | ₹14,486 | ₹12,906 | ₹14,201 | **₹11,478** | -19.2% | 26 of 41 |

Cheapest window per route in bold. Each figure is the median, over the 41 days, of
the daily `gold_cell_median` values. The last row first takes the median of the six
routes on each day.

</details>

*Observed, not asserted: six routes, one source and 41 days, with gaps. On any one
day the five windows are five different travel dates, so holidays and season are part
of these numbers. This is what our data shows, not a law about airfares.*

---

## 🖥️ The dashboard

<table>
  <tr>
    <td width="33%" valign="top"><img src="assets/screenshots/02-when-to-book.webp" alt="APIx booking curve for Delhi to Mumbai: cheapest 21 days before departure at ₹8,956"><br><b>When to book.</b> The cheapest day for each route.</td>
    <td width="33%" valign="top"><img src="assets/screenshots/03-price-trail.webp" alt="APIx fare grid of 30 prices, with one price traced back to its stored page and SHA-256"><br><b>Price trail.</b> One price, back to its stored page and SHA-256.</td>
    <td width="33%" valign="top"><img src="assets/screenshots/04-data-quality.webp" alt="APIx data quality page: the seven statuses with row counts, and flagged fares"><br><b>Data quality.</b> Seven statuses, and why a cell is empty.</td>
  </tr>
</table>

Fares shown are from 16 December 2026.

---

## ⚙️ How it works

A medallion pipeline: raw responses are kept forever, everything downstream can
be rebuilt from them.

```mermaid
flowchart LR
    A["11 registered<br/>fare sources"] --> B{"Compliance gate<br/>robots.txt read today?"}
    B -- "refused / unverified" --> X["Recorded as a<br/>coverage gap"]
    B -- "permitted" --> C["Playwright collector<br/>network interception"]
    C --> D[("Bronze<br/>raw JSONL · SHA-256<br/>append-only")]
    D --> E["Silver<br/>parse · 7 statuses<br/>MAD outlier flags"]
    E --> F["Gold<br/>cell medians → route index<br/>→ national APIx"]
    F --> G["Dashboard · /public · /v1"]
    G -. "lineage walk-back" .-> D
    X -. "coverage & confidence" .-> F
```

| Layer | What happens |
|---|---|
| **Compliance gate** | Fetches and hashes each source's `robots.txt`, stores it verbatim, and refuses any source not cleared *today*. |
| **Bronze** | The fare response exactly as received, one JSONL file per day, never modified. A fare can't be collected retrospectively, so this is the asset. |
| **Silver** | Base fare, taxes and fees split out. Every row carries one of seven statuses (`OK`, `SOLD_OUT`, `NO_SERVICE`, `SOURCE_DISALLOWED`, `FETCH_FAIL`, `BLOCKED`, `PARSE_FAIL`), with no NULLs. Outliers are flagged with MAD (\|z\| > 3.5), never deleted. |
| **Gold** | Cell medians, price relatives against the base, route and national indices, plus coverage and an A/B/C confidence grade. |

### The maths

1. **Cell median:** $P(r,w,t) = \text{median}\{\text{fares with status OK}\}$
2. **Price relative:** $R(r,w,t) = P(r,w,t) \,/\, P(r,w,0)$
3. **Route index (Jevons):** $I(r,t) = 100 \cdot \left(\prod_w R(r,w,t)\right)^{1/W}$
4. **National index:** $\text{APIx}(t) = \sum_r \omega_r \, I(r,t)$, with $\sum_r \omega_r = 1$

Medians, not means: in one DEL-BOM search the mean was around ₹8,900, a price
almost nobody paid; the median was ₹7,675. Full derivation in
[METHODOLOGY.md](METHODOLOGY.md).

### The basket

| Routes | Booking windows |
|---|---|
| DEL ⇄ BOM · DEL ⇄ BLR · BOM ⇄ BLR<br>DEL ⇄ CCU · BLR ⇄ HYD · MAA ⇄ DEL | T+1 · T+7 · T+14 · T+21 · T+45 |

Held constant: 1 adult, economy, lowest available fare. Routes and weights live in
[`config/basket.yml`](config/basket.yml): configuration, not code.

---

## 🚀 Quick start

Needs Python 3.12+.

```bash
git clone https://github.com/mayankmalik263/apix.git
cd apix
pip install -r requirements-web.txt   # serving only; use requirements.txt to collect
python -m scripts.bootstrap           # seed → Bronze → Silver → Gold, ~10 s
python -m webapp.run
```

| URL | What's there |
|---|---|
| <http://localhost:8000/> | Dashboard: index, lead-time curve, basket heatmap, data quality |
| <http://localhost:8000/docs> | Interactive OpenAPI docs |
| <http://localhost:8000/console> | Operator console (API keys, runs, access log) |

Create an operator account for the console:

```bash
python -m apix.cli useradd --email you@example.com --name "You" --generate-password
```

**Collecting live fares** needs the full requirements and a browser:

```bash
pip install -r requirements.txt && python -m playwright install chromium
python -m apix.cli compliance --check
python -m apix.cli collect --today --live
```

Run the tests with `python -m pytest tests/`.

---

## 🔌 API

Every data endpoint is mounted twice: **open** under `/public` (rate-limited, no
key) and **keyed** under `/v1` (attributable, scoped, revocable).

```bash
curl https://apix-fz3l.onrender.com/public/apix/latest
```

```json
{
  "available": true,
  "source_class": "LIVE",
  "observation_date": "2026-12-16",
  "apix": 119.2819,
  "change_pct": 3.4003,
  "coverage": 1.0,
  "n_expected": 30,
  "n_observed": 30,
  "confidence": "B"
}
```

```bash
curl -H "Authorization: Bearer apix_live_..." https://<your-deployment>/v1/apix/latest
```

| Endpoint | Returns |
|---|---|
| `/apix/latest` | The latest published index with coverage and confidence |
| `/apix/series?freq=daily\|weekly\|monthly` | The series at any frequency |
| `/routes/{code}/series` | One route's index over time (e.g. `DEL-BOM`) |
| `/windows/{days}/series` | One booking window across all routes |
| `/lead-time` | Median fare against booking window |
| `/composition` | Base fare vs taxes and fees |
| `/lineage/{date}/{route}/{window}` | Gold → Silver rows → Bronze payload and its SHA-256 |
| `/compliance/report` | Today's verdict per source, with the robots.txt hash |
| `/mospi` | The official monthly airfare index, for comparison |

| Tier | Path | Access |
|---|---|---|
| Public | `/`, `/public/*` | Open, rate-limited |
| Keyed | `/v1/*` | API key with scopes `read:index`, `read:lineage`, `read:compliance` |
| Operator | `/console` | Signed session. scrypt passwords, lockout after 5 failures |

API keys are 256 random bits, shown once and stored only as a SHA-256 hash.

---

## ☁️ Deploy

**Vercel**: click the button at the top, or import the repo. It's detected as
FastAPI, the build rebuilds the database from `data/seed` in about ten seconds, and
the whole app runs as one function. Set `APIX_SECRET`, `APIX_ADMIN_EMAIL` and
`APIX_ADMIN_PASSWORD`. Details and caveats: [VERCEL.md](VERCEL.md).

**Render / Docker**: [`render.yaml`](render.yaml) and the [`Dockerfile`](Dockerfile)
are included. See [DEPLOY.md](DEPLOY.md).

**Daily collection** runs from GitHub Actions
([`.github/workflows/collect.yml`](.github/workflows/collect.yml)): compliance check,
30 cells, commit the raw file, redeploy. Its schedule is off by default; run it from
the Actions tab or uncomment the cron.

---

## 📁 Project layout

```
apix/                 measurement pipeline
├─ collect/           compliance gate, collectors, Bronze archive
├─ load/              Bronze → Silver parser, outlier flags
├─ index/             Gold: the index engine
└─ cli.py             one CLI for everything
webapp/
├─ backend/           FastAPI app, auth, API keys, scheduler
└─ frontend/          dashboard + console (no build step, ECharts vendored)
config/basket.yml     routes, windows, weights
compliance/           source registry, daily verdicts, stored robots.txt files
data/seed/            the live collection days, gzipped
db/                   SQLite schema (and a PostgreSQL target schema)
scripts/              bootstrap, Vercel build, dry run
tests/                index maths, lineage, web tiers, parser resilience
```

---

## ⚠️ Limitations

Stated up front:

1. **Gaps in the live history.** Fares exist for 41 days between 3 September and
   16 December 2026. A further 90 days are generated by a deterministic replay
   model, labelled `SIMULATED` everywhere and drawn dashed, never mixed into live
   figures.
2. **Provisional weights.** All six routes are weighted equally until city-pair
   passenger volumes are loaded, and every affected row says so
   (`weights_provisional = true`).
3. **Partial source coverage.** Of 11 registered sources, 5–6 clear the compliance
   gate on a given day. The rest are reported as unobserved, not worked around.
4. **One source, and it can refuse.** The source refused the collector from
   10 September to 13 October, and again since 17 December 2026. Refused days are
   published as empty with coverage 0, not filled in.

More in [METHODOLOGY.md](METHODOLOGY.md) and [GUIDE.md](GUIDE.md).

---

## 👥 The Team

**Smart India Hackathon 2026** — Problem Statement **SIH26056**  
**Organisation:** Ministry of Statistics & Programme Implementation (MoSPI)  
**Team:** `TouchGrass.exe` · UPES Dehradun  

* **Mayank Malik** — Team Lead · System Architecture, Compliance Gate, Collection Pipeline, Dashboard & API  
* **Bharat** — Database Architecture, Storage Pipeline, Index Engine & Webapp  
* **Ayush** — Mathematical Formulation, Index Methodology & Computational Framework  
* **Vidushi** — Presentation Deck, Research & Data Validation  
* **Riya** — Presentation Deck, Research & Data Validation  
* **Kritika** — Presentation Deck, Research & Data Validation

---

## 📄 License

[MIT](LICENSE). The vendored ECharts (Apache-2.0) and fonts (SIL OFL) keep
their own licenses.

---

<p align="center">
  <img src="assets/logo.svg" width="28" height="28" alt=""><br>
  <sub>Built with medians, not means.</sub>
</p>
