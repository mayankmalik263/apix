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

- The daily collection has stopped at its 45-minute limit on every run since 16 Dec 2026 (22:17 UTC).
- `tests/test_hand_recompute.py` divides by zero on days with no fares. All 41 days with fares match the hand result.

## Change log

- **2026-12-22 (new interface):** Replaced `webapp/frontend` with the new look and updated `assets/logo.svg`. The
  measured line now breaks where days have no fares. API, collector and index maths did not change.
