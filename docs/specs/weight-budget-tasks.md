# Tasks: weight and payload budget

The work for [weight-budget.md](weight-budget.md) and [ADR-0017](../adrs/0017-weight-budget.md).
Each task is one PR, mergeable on its own, and leaves `main` working. Once the owner approves the
plan, each task becomes a GitHub issue in a milestone "Weight budget"; status lives there
(ADR-0016).

**Who does what.** mergecrew branches may not touch `.github/`, `scripts/deploy.sh` or `.npmrc`
(ADR-0011), and never edit `docs/BACKLOG.md` (CLAUDE.md). Tasks marked **owner** need the real van.

**Rules for every task:**

- **Follow the spec.** If something in it is wrong, change the spec in the same PR and say why.
- **No new runtime dependency.**
- **Every number has a source** (ADR-0010, spec §4.1): `spec` with a URL, `measured` by the owner,
  or `estimate` with a note that says how it was worked out or that it is a guess. Never invent a
  weight.
- **Catalog columns are read by header.** Keep the existing columns and their order; the three
  weight columns go after `Notes`.
- **After a change to a page or view,** run `npm run shots` and look at the PNGs (CLAUDE.md).
  Check 1400 px and phone width.
- **Checks:** `npm test`, `npm run typecheck` and `npm run build` pass, locally and in CI.
  `src/engine/compose.test.ts` keeps passing for every module in every van.
- **Analytics:** each new event gets its row in the README Analytics table in the same PR. Event
  params carry no build names, recipes or weights.

| Id | Title | Depends on | Who |
|---|---|---|---|
| WB-01 | Weight engine: types, catalog columns, materials, the checks | — | mergecrew |
| WB-02 | Weights for `data/catalog.csv` | — | mergecrew |
| WB-03 | Weights for the other catalog files, and `data/materials.csv` sources | — | mergecrew |
| WB-04 | Modules: water, fuel and propane as `mass`; `part` on heavy lines; the Weigh the van step | WB-01 | mergecrew |
| WB-05 | Van ratings: Transit profiles and the family build | WB-01 | mergecrew |
| WB-06 | Setup: the checks, the Weight table, ratings and trip load inputs | WB-01, WB-04, WB-05 | mergecrew |
| WB-07 | Budget column, Compare builds row, weight chips on options | WB-06 | mergecrew |
| WB-08 | Read the labels and weigh the van | — (#80) | owner |

WB-01, WB-02 and WB-03 can run in parallel: the CSV columns are ignored until WB-01 reads them.
WB-04 and WB-05 can run in parallel after WB-01. WB-06 waits for WB-02 and WB-03 too, so its
screenshots show real numbers, not "unknown".

---

### WB-01: Weight engine: types, catalog columns, materials, the checks

**May touch:** `src/engine/weight.ts` (new), `src/engine/weight.test.ts` (new),
`src/engine/types.ts`, `src/engine/catalog.ts`, `src/engine/compose.ts`, `data/materials.csv`
(new).

**Acceptance:**

- `CatalogItem` gains `weightLb?: number`, `weightSource?: 'spec' | 'measured' | 'estimate' | 'off'`
  and `weightRef?: string`, read from `Weight Lb`, `Weight Source`, `Weight Ref`. Missing
  columns read as unknown, so nothing breaks before WB-02 and WB-03.
- `data/materials.csv` with the spec §4.2 rows and header; `material(id)` returns a row.
- Types from spec §4.3 (`BomLine.part`, `Mass`, `Contribution.mass`) and §4.4
  (`WeightKey`, `VanProfile.weights`).
- `LOAD_DEFS` (spec §4.5) in `weight.ts`, with `kids` defaulting to the beds' `sleeps` minus
  adults, at least 0. `Ctx` gains `load`, the resolved values, so modules can read the water fill.
- Pure functions in `weight.ts`, no React:
  - `positionOf(...)` per spec §5.2 (the line's `part`, then `info.items`, then the module's
    solids, then the middle of the build area; marks and `future` solids don't count);
  - `axleSplit(w, d, dR, W)`;
  - `weighBuild(...)` returning lines with lb, source, position and front and rear shares;
    groups by slot group; totals; unknown lines; load center height; roof pounds;
  - `weightChecks(...)` returning the payload and axle `Check`s with the spec §5.3 wording.
- `compose` keeps the per-module lines (after swaps, before the merge), collects `mass`, and puts
  the result on `Project.weight`. **It does not add the checks to `project.checks` yet** (WB-06
  does), so Setup doesn't show "unknown" before the data lands.

**Tests:**

- The lever rule: a weight on the rear axle is 100% rear; one at the front axle 100% front; one
  behind the rear axle gives a negative front share.
- Statuses at 89.9%, 90%, 100% and 100.1%.
- Unknown ratings give an amber "unknown"; payload falls back to `gvwr − curbFront − curbRear`.
- A swapped item uses the swapped row's weight.
- `off` rows never count; blank rows count as unknown and are listed.
- A merged line (one item from two modules) puts each module's share at its own solids.
- `compose` for every sample sets `project.weight` without throwing.

**Verify:** `npm test`.

---

### WB-02: Weights for `data/catalog.csv`

**May touch:** `data/catalog.csv` only.

**Acceptance:**

- The three columns added after `Notes`. Every row has a `Weight Source`.
- Heavy rows first and best sourced: plywood, lumber, furring, foam board, vinyl, mattresses, the
  fan, the AC, the fridges, the bench, the countertop, the toilet, the TV, the subwoofer. Each is
  `spec` with a URL, or an `estimate` that says how it was worked out.
- Sheet and board rows worked out from `data/materials.csv` say so in `Weight Ref` (spec §4.1).
- Tools and the sandbags are `off`.
- Weights already written in `Spec` or `Notes` are used, with `link`.

**Tests:** none new (WB-01's coverage test arrives with WB-06).

**Verify:** `npm test`. Spot-check five heavy rows against their pages.

---

### WB-03: Weights for the other catalog files, and `data/materials.csv` sources

**May touch:** `data/catalog-power.csv`, `data/catalog-water.csv`, `data/catalog-heat.csv`,
`data/catalog-storage.csv`, `data/catalog-tools-hand.csv`, `data/catalog-tools-power.csv`,
`data/materials.csv` (sources only, after WB-01 creates it; before that, leave it).

**Acceptance:**

- The three columns in every file. Tools files: every row `off`.
- Batteries, inverters, chargers, panels, tanks, heaters, water heaters, slides: `spec` where the
  page gives a weight (many rows already state it in `Spec`).
- `materials.csv`: a source for `spf` (USDA Wood Handbook), `steel` and `aluminum`, and a better
  one for `diesel` if found.

**Verify:** `npm test`.

---

### WB-04: Modules: water, fuel and propane as `mass`; `part` on heavy lines; the Weigh the van step

**May touch:** `src/modules/water.ts`, `src/modules/heat.ts`, `src/modules/hotwater.ts`,
`src/modules/galley.ts`, `src/modules/bathroom.ts`, `src/modules/power.ts`,
`src/modules/climate.ts`, `src/modules/solar.ts`, `src/modules/vent.ts`, `src/modules/seats.ts`,
`src/modules/base.ts`, their tests.

**Acceptance:**

- `mass` per spec §4.3: fresh water (gallons x `load.water` % x `water`, the fill read from
  `ctx.load`), heater diesel, propane, toilet flush water. Grey tanks count empty.
- `part` on the heavy BOM lines in the spec §4.3 table.
- Densities come from `material()`, never a number in the module.
- **Weigh the van** step in `BASE`, finish phase, last: weigh at a truck scale, loaded for a trip,
  front and rear axle on separate pads; compare with Setup > Checks; type the numbers in. Every
  `show` token names something real. No price line.

**Tests:**

- The family build's water mass is 48 x 8.34 lb at 100% and half that at 50%.
- A grey tank adds no water.
- Every `mass` names a step in the build (compose's `known` check covers it).

**Verify:** `npm test`, `npm run shots` (the new step).

---

### WB-05: Van ratings: Transit profiles and the family build

**May touch:** `src/vans/transit-*.ts`, `src/vans/index.test.ts`, `src/recipes/index.ts`,
`docs/adrs/0012-owner-family-build.md` (only the line that says which numbers the family build
uses), `docs/vans/transit-250-hr-options.md` (only to point at where the profile uses it).

**Acceptance:**

- `weights` on the Transit profiles that `docs/vans/transit-250-hr-options.md` and
  `transit-lineup.md` give numbers for, as `estimate` with the Ford URL in `ref` and a note that
  the PDF was read in an excerpt only (that doc's evidence status). Spec §4.4 table.
- `frontSeats` and `rowTwo` on `transit-148-hr` as `estimate` guesses that say so.
- GAWRs and per-axle curb weights are left out (unknown).
- The family build's values set the T-350 passenger GVWR and payload from the same doc, with a
  comment pointing at #80.
- Other vans get no `weights`. File follow-up issues for Sprinter and ProMaster research
  (spec §11).

**Tests:** every `weights` value is a finite number with a `source`; `spec` values have a `ref`.

**Verify:** `npm test`.

---

### WB-06: Setup: the checks, the Weight table, ratings and trip load inputs

**May touch:** `src/engine/compose.ts` (add the weight checks to `project.checks`),
`src/engine/weight.test.ts`, `src/pages/SetupPage.tsx`, `src/components/WeightTable.tsx` (new),
`src/styles.css`, `src/analytics.ts`, `README.md` (Analytics; a short "Weight" paragraph),
`scripts/shots.sh` (only to open the Checks fold if needed).

**Acceptance:**

- Payload, Front axle and Rear axle checks in `project.checks`, per spec §5.3.
- **Coverage test:** every catalog row used by any module in any van has a `Weight Source`.
- The Weight table in the Checks fold, folded by default, per spec §6: groups, people, gear, water
  and fuel, taken out; lb, front, rear, % estimate; total, load center, roof load. The trip load
  inputs under it.
- **Weight ratings** `<details>` in Your van, with `ParamInput` for each key and its source badge.
  Values save under `<van id>.<key>`, as shell dimensions do.
- Analytics: `weight_rating_entered` (spec §8), once per input per page load.
- If the family build fails the payload check, its blurb says what it takes (spec §10, question 7).

**Tests:** the family build has a payload check; the trip load inputs change it; a van with no
`weights` shows "unknown".

**Verify:** `npm run shots` with the Checks fold open and the Weight table open. Labels must not
overlap at 1400 px or 390 px. The numbers must match a hand sum of three groups.

---

### WB-07: Budget column, Compare builds row, weight chips on options

**May touch:** `src/pages/BudgetPage.tsx`, `src/components/Buy.tsx`,
`src/components/CompareBuilds.tsx`, `src/components/whatIf.ts`, `src/pages/SetupPage.tsx`
(the option facts only), `src/styles.css`.

**Acceptance:**

- Budget: a Weight column (qty x each, or "?"), a "guess" tag for `estimate` weights, and a
  Weight total in the totals bar. Column widths still fit at 1400 px.
- Compare builds: a **Payload used** row ("2,480 lb, 93%", or "unknown").
- Each option on Setup: a weight chip ("+45 lb", "−120 lb") next to the price difference, from the
  same what-if compose that gives the price.

**Tests:** a battery swap changes the Budget total weight by the difference of the two rows.

**Verify:** `npm run shots` (Budget, Setup with a slot open, Compare builds).

---

### WB-08: Read the labels and weigh the van (owner)

**May touch:** `src/recipes/index.ts` and `src/vans/transit-148-hr.ts`, through a PR an agent
writes from the owner's numbers.

**Acceptance:**

- From the door-jamb labels: model (T-250 or T-350), GVWR, front and rear GAWR, and the payload
  line of the tire placard. This is #80; close it with the same PR.
- From a truck scale: the empty van per axle, full fuel, no people. Then the van loaded for a trip.
- The numbers go in the family build's values (spec §10, question 2). The profile changes only if
  the owner answers that question the other way; then they are `measured` there.
- ADR-0012 says which series the van is.
