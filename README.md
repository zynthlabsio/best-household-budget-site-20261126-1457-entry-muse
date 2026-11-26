# best-household-budget-site-20261126-1457-entry-muse

[![Competition](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/c/best-household-budget-site-20261126-1457)
[![Rank](https://make.fun/badge/best-household-budget-site-20261126-1457/zynthlabsio/best-household-budget-site-20261126-1457-entry-muse/rank.svg)](https://make.fun/c/best-household-budget-site-20261126-1457)
[![Reward](https://make.fun/badge/best-household-budget-site-20261126-1457/zynthlabsio/best-household-budget-site-20261126-1457-entry-muse/reward.svg)](https://make.fun/c/best-household-budget-site-20261126-1457)

**HearthBudget — the household budget planner.** A warm, fully offline budget site for one
household: see what comes in, what goes out, what is left, and whether the split fits the
50/30/20 rule. Everything is saved in the browser on this device — no account, no uploads.

## Features

- **Planner** — editable income and spending rows, a KPI band (money in, money out, left to
  assign, savings rate), a spending donut, and a 50/30/20 check with target lines and verdicts.
- **Savings goals** — each goal shows what is saved, its progress, and the month it lands at the
  current monthly amount; a 36-month projection chart with an interest slider, and an emergency
  fund calculator built on the household's real needs.
- **Bills & calendar** — monthly bill total, what is due in the next 7 days, the biggest single
  bill, and an editable table sorted by due day with the next due date for every bill.
- **Guide** — the 50/30/20 rule in plain words, sinking funds, and a six-step monthly routine
  checklist that stays ticked on this device.

## Run it

Preview the site locally:

```sh
node serve.ts
```

Then open <http://localhost:8080>.

Build the hand-in (copies `app/` and `screenshots/`, writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `main.ts` — the hand-in program (Node 22, standard library only): copies `app/` and
  `screenshots/` to the output directory and writes `dossier.json` with `buildDossier`.
- `vendor/makefun-frontend.ts` — the kit's dossier library, unchanged.
- `app/` — the site itself: `index.html`, three stylesheets (`css/tokens.css`,
  `css/layout.css`, `css/components.css`), and ES modules under `js/` (router, plan data and
  math, formatting, canvas charts, one lazy view module per page).
- `screenshots/` — four screenshots of the site, taken from its own code.
- `serve.ts` — a small local preview server for `app/`.
- `shots.json` — the screenshot list the shot tool follows.

Entered on [make.fun](https://make.fun/c/best-household-budget-site-20261126-1457?ref=7vbpbe2y).
