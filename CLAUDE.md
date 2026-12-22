# APIx — working rules

## Ponytail: always on
The `ponytail` skill (installed as the `ponytail` plugin) is ACTIVE ON EVERY
RESPONSE for this project, at intensity **full**, without needing to be
invoked. Climb the ladder before writing code: does it need to exist → does it
already exist here → stdlib → native → installed dependency → one line → the
minimum that works. Shortest working diff wins. Code first, then at most three
lines of what was skipped and when to add it.

Off only if the user says "stop ponytail" or "normal mode".

Never simplify away: the compliance gate, the 7-status vocabulary, Bronze
immutability, or anything a MoSPI judge would ask us to defend.

## Current state

- **What it is:** the daily airfare price index for India. FastAPI + SQLite, plain HTML/CSS/JS in `webapp/frontend`
  (no build step). Render deploys every push to `main` to https://apix-fz3l.onrender.com.
- **Data:** GitHub Actions (`collect.yml`) collects daily and commits to `data/seed`. 41 days have fares (3 Sep to
  16 Dec 2026). The database is built from the seed files at deploy time.
- **Run it to look at it:** set `APIX_SCHEDULER=off`, run `python -m scripts.bootstrap`, then `python -m webapp.run`.
- **Interface (22 Dec 2026):** airport wayfinding look: black, signal yellow `#FFC80A`, B612 typeface (OFL). Red and
  green mean only dearer and cheaper. The same files are in the repo `apix-airfare-index`.

## Open items

- Cleartrip's fare API has refused the collector (HTTP 403) since 17 Dec 2026. It did the same from 10 Sep to 13 Oct,
  then let it in again. Never disguise the collector. Goibibo refuses too; EaseMyTrip's robots.txt forbids its results
  page. A licensed fare feed is the lasting answer, and it needs a new index base.

## Change log

- **2026-12-22 (booking curve text):** Mayank asked to rewrite this README section from all 41 days of fares. It said
  that early booking did not get cheaper (8 Sep only). Now: T+45 was cheapest on 26 of 41 days, and the curve changed
  between October and December. Calculated with the project's own parser and median rule; the fare count (202,877)
  and the 16 Dec cells match the live dashboard.

- **2026-12-22 (new README pictures):** Four new screenshots from the live site (119.28, 16 Dec) in
  `assets/screenshots/`. `README.md`: alt texts, date and API example follow them.

- **2026-12-22 (level with `apix-airfare-index`):** Copied the remaining files from that repo: README with screenshots,
  LICENSE, wording, `cli.py` fix, Vercel support files. Kept here: the live data, the daily job, the collector, the
  registry, `TEAM/` and the team credits.

- **2026-12-22 (daily collection):** A 403 from the fare API is now `BLOCKED` (it was `FETCH_FAIL`). The runner stops
  after 3 refusals in a row and records the other cells without a request, so the day is always published. `collect.yml`:
  second start at 08:00 IST for skipped dates, 75-minute limit. The hand-recompute test accepts days with no fares.

- **2026-12-22 (new interface):** Replaced `webapp/frontend` with the new look and updated `assets/logo.svg`. The
  measured line now breaks where days have no fares. API, collector and index maths did not change.
