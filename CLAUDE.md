# Camper Van Workbench

Local Vite + React + TypeScript app for a year-long Ford Transit camper build. See README.md for the user-facing overview.

## Commands

- `npm run dev` (port 5173), `npm test`, `npm run typecheck`, `npm run build`
- `npm run deploy` publishes to https://claudedvan.com: builds, rsyncs `dist/` into a dated release folder on `ubuntu@builder.supercloud.com.br` under `/var/www/claudedvan/releases`, and points `current` at it. Caddy serves `current` (site block in `/etc/caddy/Caddyfile`). Roll back by pointing `current` at an older release. Deploy only when the user asks.
- Repo: git@github.com:thiagotigaz/claudedvan.git, branch `main`.
- `npm run voice` records the ElevenLabs voice-over into `public/voice/` (key in `.env`, not in git). `--dry-run` prints the cost first. See README "Voice-over".
- `npm run shots` screenshots every page into `.shots/` with headless Chrome. Dev server must be running. The Build page goes through `scripts/shot3d.mjs` (DevTools protocol), because plain `--screenshot` often captures WebGL blank. A blank frame now and then is headless flakiness; retake it before debugging.

## Read first

1. `docs/MISSION.md`: where the product is going.
2. `docs/OWNER.md`: who it's for, what they asked for, how they like answers.
3. `docs/adrs/`: every decision made so far and why. Don't contradict one without a new ADR.
4. GitHub issues: open work and its status (ADR-0016). `gh issue list --label agent-ready`; milestones group a plan's tasks.

## Mission

Read `docs/MISSION.md` first. The app is becoming a shareable planner for any US van, starting
with the Ford Transit 250 High Roof. Research tasks write `docs/vans/<van-id>.md` with a source
URL for every number, then the van profile.

## Rules

- **Work and its status live in GitHub issues, not in Markdown (ADR-0016).** Before starting an issue, add the `in-progress` label and comment with your branch name; skip issues already `in-progress` or `mergecrew:in-progress`. `agent-ready` is the owner's approval: add it only to tasks of a plan the owner approved, or to an issue the owner approved (ADR-0016, amended 2026-12-14). The PR says `Closes #N`. Never write status (done, in progress, checkboxes, "shipped") into specs, ADRs or other docs: that is what made parallel PRs conflict. A spec's or ADR's status line changes only in one PR after the last issue of its milestone or plan closes. Anything you find and don't do becomes a new issue labelled `follow-up`, linked from your PR. Each approved plan has an `epic` issue listing its tasks as sub-issues; take only `agent-ready` tasks, never `blocked` ones. When your PR closes an issue, move each task that no longer waits on anything from `blocked` to `agent-ready`. `docs/BACKLOG.md` is retired; don't edit it. Issues are public: no hostnames, IPs, key paths, personal details or secrets.
- **New features are planned before they are built.** The plan is a docs-only spec PR. Once the owner approves it, each task becomes an issue. Ideas waiting for a plan are `needs-plan` issues.

- **Inches everywhere.** Heights from the finished floor, depths forward from the rear door face, widths centered on the van (driver side is negative x).
- **The app is a framework.** Vans in `src/vans/`, modules in `src/modules/`, sample builds in `src/recipes/`, the engine in `src/engine/`. See README "How it is built". The user will change the design often, and wants other campers to use it with their own van and parts.
- **Dimensions come from a van profile or a module option.** Never hard-code a dimension in a view or a page. Bed geometry lives in `src/model/derive.ts`, which reads the resolved `Params` that `compose` builds.
- **Every 3D thing, shopping line and part belongs to a step.** Steps sit in fixed phases (prep, floor, rough, close, furniture, finish), so nothing that goes inside a wall can come after the panels. Shared step ids are listed in the README.
- New geometry gets a test. `src/engine/compose.test.ts` composes every module in every van; keep it passing.
- **Never edit `scripts/budget.json`** (the size budget), not even to lower a number after you made a chunk smaller: budgets keep headroom on purpose, and only the owner changes them. If your change goes over a budget, shrink it or stop and open an issue for the owner. See README "Size budget".
- A van parameter's `source` stays `estimate` until it has a published source (`spec`, with the URL in `ref`) or the user says they measured it on the real van (`measured`). Never invent a number: an unsourced value is `estimate` with a note that says it is a guess.
- Prices live in `data/catalog*.csv` (one file per area, ids unique across files) and purchases in `data/purchases.csv`; keep the column names, the app reads them by header. Modules compute quantities, they never hard-code a price. Several buying options per part, best value as the default, preferred stores first (ADR-0008). A catalog-only PR may re-pin the BOM hash in `src/engine/compose.test.ts` if it lists every BOM line that changed (owner, 2026-12-14).
- View code uses the primitives in `src/draw/prims.tsx`, which take y pointing up. Do not write raw negative y values in views.
- Text in drawings is sized in inches (it zooms with the drawing). Close-up views wrap their content in `ScaleCtx` to shrink text. The one exception: on phones, labels are numbered markers in screen pixels, with a list under the drawing (ADR-0031).
- **After changing any view or page, run `npm run shots` and look at the PNGs.** Check for labels overlapping linework or each other, and that the 3D steps show what they say. The user rejected an earlier drawing for being unreadable; legibility is the acceptance test.
- Part ids link 3D boxes, drawing shapes, callouts, the parts panel and the cut list. Reuse the ids in `derive.ts` `parts`.

## Design constraints that must hold

- Family of four, four belted seats, all four sleep inside. High roof Transit 148.
- The lift rope only moves the bunk. Occupied or parked, it rests on wood or steel. Nothing 3D printed is load-bearing.
- The rear post feet bolt through the floor with steel backing plates, and every hole through the body is checked from underneath before drilling. The user asked for this on 2026-11-30. With tanks over the wheel wells, the front posts start at the bed instead of the wheel tubs (ADR-0009; owner, 2026-12-14).
- The reference van is a T-250 High Roof **cargo** van, so the 2nd-row bench bolts through the floor with new holes and steel backing plates, checked from underneath first (the fuel tank is under it). The user decided this on 2026-12-03.
- No PLA in the van; PETG, ASA or PA-CF.
