# Tasks: hot water and propane

The work for [hot-water-and-propane.md](hot-water-and-propane.md) (the spec, § numbers below) and
[ADR-0025](../adrs/0025-hot-water-and-propane.md). Each task is one PR, mergeable on its own, and
leaves `main` working. Once the owner approves the plan, each task becomes a GitHub issue in a
milestone "Hot water and propane" with the label `hot-water`, under one epic issue; status lives
there (ADR-0016). A task whose dependencies are open is `blocked`; the PR that closes its last
dependency moves it to `agent-ready`.

**Who does what.** mergecrew branches may not touch `.github/`, `scripts/deploy.sh` or `.npmrc`
(ADR-0011). Tasks marked **owner** need the owner and a phone. No task needs a real van: the
owner has no van yet (2026-12-03).

**Rules for every task:**

- **Follow the spec.** If something in it is wrong, change the spec in the same PR and say why.
- **Never invent a number, price, URL or code section.** A size or rate from a maker is a constant
  with its URL in a comment; a guess says *estimate*. Prices follow ADR-0008: several options per
  group, best value first, preferred stores first (Amazon, Home Depot, Lowe's, Grainger,
  AliExpress, eTrailer), a maker or dealer only when none of them sells it; `Price Status` and
  `Checked` on every row.
- **Inches, and no dimension in a view or page** (CLAUDE.md). Sizes live in the module or the van
  profile.
- **Every 3D thing, shopping line and part belongs to a step** in a fixed phase. Holes through the
  floor are `holes`, checked from underneath (`CHECK_UNDER`), so the fuel tank zone check sees them.
- **New geometry gets a test.** `src/engine/compose.test.ts` (every module in every van, every
  sample passes every check) stays green.
- **Phones first** (spec §9). After a change to what a page shows, run `npm run shots`, look at
  Setup, Budget and the Build steps you added at 1400 px and 390 px (the `-phone.png` shots once
  MW-01, #127, is merged; else Chrome's device emulation at 390 px), and put before and after in
  the PR. No sideways scroll; check labels under 36 characters, step titles under 40.
- **Size budget** (ADR-0019): if PF-02 (#170) is merged, paste the `npm run build` size table before
  and after. The whole plan adds at most 5 KB gzip to the shell.
- **README:** slot list, shared step ids, run systems and "How it is built" change with the task
  that adds the thing.
- **Recipe changes** to `family-four-transit` update ADR-0012 in the same PR.
- **New steps** have no voice clip: list them in the PR for #85. They print in the binder (#167)
  with no extra work.
- **Checks:** `npm test`, `npm run typecheck` and `npm run build` pass, locally and in CI.
- Anything found and not done becomes a `follow-up` issue linked from the PR.

| Id | Title | Depends on | Who |
|---|---|---|---|
| HW-01 | 120V loads know the inverter: `Load.acW` and the `inverter-size` check | — | mergecrew |
| HW-02 | The 120V water heater as its manual says: under the sink, upright, expansion tank | HW-01 | mergecrew |
| HW-03 | Hot and cold shower at the rear doors | — | mergecrew |
| HW-04 | The Propane slot and the propane locker | — | mergecrew |
| HW-05 | Propane appliances use the locker; the camp stove gets the propane alarm | HW-04 | mergecrew |
| HW-06 | Induction plate on the galley counter | HW-01 | mergecrew |
| HW-07 | A propane sample build | HW-05 | mergecrew |
| HW-08 | The family build: 120V hot water and a 2,000 W inverter (owner's pick, 2026-12-07) | FB-06 (#67), FB-07 (#68), FB-10 (#90) | mergecrew |
| HW-09 | Try it on a phone: the 120V hot water and the inverter | HW-08 deployed | owner |
| HW-10 | Not needed: the owner picked 120V and 2,000 W on 2026-12-07 (spec, scope change) | — | — |
| HW-11 | Not needed: see HW-10 | — | — |

**Order.** HW-01, HW-03 and HW-04 start at once. HW-02 and HW-06 follow HW-01; HW-05 follows HW-04;
HW-07 follows HW-05. HW-08 sets the owner's pick of 2026-12-07 (120V tank, 2,000 W inverter; spec,
scope change), so it no longer waits on HW-10 and HW-11. HW-03 to HW-07 are options for other
campers; the family build uses none of them. HW-01 and HW-08 edit `src/modules/power.ts` or the family recipe, which FB-06 and FB-07 also edit; HW-05 and HW-06 edit
`src/modules/galley.ts`, which FB-10 also edits; HW-04 edits `src/scene/Scene.tsx`, which FB-01
(#92), MW-04 (#130) and FS-10 (#190) also edit. Whichever lands second rebases; keep each edit to
its own lines.

When the owner picks a non-recommended answer (spec §11), the agent taking the task follows the
pick; the spec section lists what each option changes. When the last task closes, one PR changes
the spec's status line and ADR-0025's (ADR-0016).

---

### HW-01: 120V loads know the inverter

Spec §6.1. **Depends on:** nothing. **Who:** mergecrew.

**May touch:** `src/engine/types.ts` (`Load.acW`), `src/engine/energy.ts`, `src/engine/energy.test.ts`,
`src/modules/power.ts` (inverter ratings, `settle`), `src/modules/hotwater.ts` (the 120V heater's
load and `tanks` option; drop `wh-power`), `src/engine/compose.test.ts`, `README.md` (How it is
built: `acW`).

**Do:**

- `Load.acW?: number`, the watts at 120V while it runs.
- A table of continuous inverter watts next to `IDLE` in `power.ts`, each with its source in a
  comment: the MultiPlus 12/2000 1,600 W at 25 °C (Victron datasheet, spec §6.1); the Renogy
  2,000 and 3,000 W from their catalog rows; the Victron Phoenix 12/1200 and the MultiPlus-II
  12/3000 from their datasheets (read them; if not readable, *estimate* with a note).
- In `settle` (both the battery bank and the power station): loads whose `acW` is above the
  inverter's rating, or any `acW` load with no inverter, are left out of `budget()`. A new check
  `inverter-size` (label "Inverter for the 120V loads"): ok when every `acW` load fits; warn naming
  each load that doesn't, its watts, and the smallest inverter choice that runs it.
- `water-heater-120v`: option `tanks` (design, 0.5 to 3, default 1, "Tanks heated a day"); a load
  of 1,440 ÷ 0.9 W for `tanks` x 0.3 h with `acW: 1440` (Bosch manual: about 20 minutes); remove
  the fixed `wh-power` check.

**Tests:** a 1,440 W load with a 1,000 W inverter is not in `energy-day` and `inverter-size` warns
and names 2,000 W; with a 2,000 W inverter it is counted (37 Ah for one tank, ±1) and
`inverter-size` is ok; with no inverter, it warns; the family build's `energy-day` and
`energy-days` are unchanged (it has no `acW` load yet); every sample's energy numbers before and
after are listed in the PR.

**Done when:** `npm test` passes; Setup's checks at 390 px show `inverter-size` readable for a
build with the 120V heater and a 1,000 W inverter.

---

### HW-02: The 120V water heater as its manual says

Spec §6.2. **Depends on:** HW-01. **Who:** mergecrew.

**May touch:** `src/modules/hotwater.ts`, `src/modules/heat.ts` (`places`, `findSpot` `upright`
option, a `sink` region from the galley's sink bay), `src/modules/galley.ts` (publish the sink bay
and, if FB-10 is merged, the over-tank cupboard as solids `places` can find; no other change),
`data/catalog-water.csv` (expansion tank rows), `src/modules/hotwater.test.ts` (new),
`src/engine/compose.test.ts`, `scripts/shots.sh` and `scripts/shots-builds.json` (a seeded shot).

**Do:**

- `where` gains `sink` ("Under the galley sink"), first in `auto`; then the galley's other door
  bays; then the over-tank cupboard (FB-10, if merged); then under the bed.
- `findSpot` takes `upright: true` and never turns the box's height; the heater uses it.
- An expansion tank on the cold side: read Shurflo's sheet for the 24 oz accumulator and the
  Bosch manual's 0.5 gal; add the rows that meet the manual (group `wh-expansion`, two or more
  options, Home Depot first if it has it), bought at `hot-water`.
- `hot-water` step text from the Bosch manual (spec §5.1): upright; strapped to the cabinet frame;
  relief line ends within 6" above or anywhere below the structural floor, never capped; fill
  before plugging in; its own outlet, no power strip.
- `wh-fit` detail gives the weight full (38 lb *estimate*: 2.7 gal x 8.34 + 15.5); `wh-freeze`
  (warn): drain it below freezing; frost damage isn't under warranty.

**Tests:** in the family build with the heater added, it lands under the sink and doesn't overlap
the pump, the trap's keep-out or the fridge; it is never placed turned on its side in any van;
`wh-fit` fails with the reason when the galley has no sink and no bed module; every module in every
van still composes.

**Done when:** `npm test` passes, and a Build shot of the `hot-water` step (add `b-hotwater` to
`scripts/shots.sh` with the heater seeded) shows the heater under the sink at 1400 px and 390 px.

---

### HW-03: Hot and cold shower at the rear doors

Spec §6.3. **Depends on:** nothing. **Who:** mergecrew.

**May touch:** `src/modules/plumbing.ts`, `data/catalog-water.csv` (`shower-box-ext` group),
`src/engine/compose.test.ts`, `README.md` (Layout options: the rear shower).

**Do:**

- `rinse` choices: `no`, `yes` ("Cold rinse valve", the same id as today), `shower` ("Hot and cold
  shower").
- With `shower`: fixtures `rinse` (cold) and `rinse-hot` (hot) at today's spot; a recessed box in
  the wall panel, drawn and in the parts list; its line passes behind the electrical bay sleeved,
  as the rinse note says today.
- Without a `water-heater` fixture, the hot stub is capped and a check `rinse-hot` warns "No water
  heater yet: the shower runs cold".
- Catalog `shower-box-ext`: eTrailer PF247201 and Home Depot SHWRBOX-1-WHT (spec §6.3), each page
  read and the cutout written in `Spec`. If the box is deeper than the wall build-up
  (`wallBuild` + `cavity`), it surface-mounts on the under-bed carcass side and the step says so.

**Tests:** `shower` composes in every van; with a 120V heater the `rinse-hot` run starts at the
heater; without one, it is capped and warns; `yes` still gives one cold valve.

**Done when:** `npm test` passes; the Build shot of the plumbing step shows both lines to the rear
doors at 1400 px and 390 px.

---

### HW-04: The Propane slot and the propane locker

Spec §6.4, §7. **Depends on:** nothing. **Who:** mergecrew.

**May touch:** `src/engine/types.ts` (`SLOTS`: `propane` after `hotwater`; `RunSystem` `lp`;
`Fixture.btu?`), `src/modules/propane.ts` (new), `src/modules/index.ts`, `src/modules/heat.ts`
(`lpAlarm` beside `coAlarm`), `src/scene/Scene.tsx` (colour token and label for `lp`),
`src/styles.css` (`--p-lp`, light and dark), `src/engine/geom.ts` (run tail for `lp`),
`data/catalog-water.csv` (locker parts, vent fittings, backing plates if not in the catalog,
20 lb cylinder, manifold, test gauge), `data/catalog-tools-hand.csv` (low-pressure test gauge),
`src/modules/propane.test.ts` (new), `src/engine/compose.test.ts`, `scripts/shots.sh` and
`scripts/shots-builds.json` (seeded shots), `README.md` (slot list, run systems, shared step ids
`lp-holes`, `lp-test`).

**Do:**

- `propane-locker` exactly as spec §6.4: options, locker, two floor vents sized from the cylinder,
  hold-down for 8 times the full cylinder bolted through the floor on steel backing plates,
  regulator in the locker, `lp` runs from a manifold to each `lp` fixture (low, inside furniture,
  never in a closed wall, under the floor, through the electrical bay or power cupboard, or across
  the sliding door opening), steps `lp-holes`, `lp-locker`, `lp-lines`, `lp-test`, checks
  `lp-locker-fit`, `lp-vents`, `lp-hold`, `lp-demand`, `lp-days`, `lp-alarm`, `lp-diy`, `lp-none`.
- `lpAlarm(ctx, step)`: buys `lp-co-alarm` once, places it low by the bed at the height from the
  MTI 35-742 manual (read it; cite the page; if no copy is readable, keep 18" as *estimate* and say
  so). Uses the existing `coAlarm` pattern.
- Read the NFPA 1192 numbers of spec §7.1 against the 2026 edition if it can be read; step and
  check text names each rule in plain words and its section, with the edition.
- Catalog: the built locker's parts (a gasketed box that holds the 11 lb cylinder, two vent
  fittings of the right size, cylinder bracket and strap), each with two options where stores
  have them; the Trident 1601-0011 (Fisheries Supply: no preferred store sells a locker, say so in
  `Notes`); a 20 lb cylinder; check `propane-regulator`'s UL 144 listing and say it in `Spec`, or
  add a listed regulator first in its group. `propane-line` stays `estimate` until a hose and
  fittings are priced.
- Tag the built locker `cabinet-boxes` if FS-04 (#184) is merged; put the Trident locker and the
  cylinder on its allow-list.

**Tests:** with a propane appliance fixture faked in a test build: the locker fits under the bed
of the platform build; both vents are `holes` with free area ≥ 0.5 in² per 7 lb (0.79 and
1.43 in²); `lp-vents` fails when a vent is 30" from the diesel heater's intake and passes at 40";
`lp-hold` reports 8 x the full cylinder; every `lp` run stays above the floor steel, out of the
walls and out of the sliding door opening; `lp-test` comes after `lp-lines`, and `lp-holes` before
`floor-insulate`; the alarm is bought once with both `coAlarm` and `lpAlarm` callers; the module in
every van composes, and with no `lp` fixture it adds only `lp-none`.

**Done when:** `npm test` passes; shots of the four new steps in a seeded propane build (add them to
`scripts/shots.sh`) are readable at 1400 px and 390 px, the yellow `lp` runs visible.

---

### HW-05: Propane appliances use the locker; the camp stove gets the propane alarm

Spec §6.5, §7.2. **Depends on:** HW-04. **Who:** mergecrew.

**May touch:** `src/modules/galley.ts` (cooktop `lp` fixture; portable stove alarm and text),
`src/modules/hotwater.ts` (`water-heater-propane`), `src/modules/underbed.ts` (slab stove step
text only), `data/catalog-water.csv` (Girard GSWH-2 rows in the `water-heater-propane` group),
`src/modules/hotwater.test.ts` (new if HW-02 isn't merged), `src/engine/compose.test.ts`.

**Do:**

- The built-in cooktop and the propane water heater publish an `lp` fixture with `btu` (RecPro
  2 x 6,500; Camplux 65,000) and their assumed use, for `lp-days`.
- With a propane module: they stop buying `propane-cylinder`, `propane-regulator`, `propane-line`
  and `lp-co-alarm`; `propane-locker` and the built-in `galley-gas` warning go; their propane
  hookup moves to `lp-lines` and their first lighting to `lp-test`.
- With none: today's purchases stay, and they warn "No propane supply drawn: pick the propane
  locker under Propane".
- `water-heater-propane` checks from the Camplux manual: `wh-door-clear` (12" from the sliding
  door opening and windows, 36" from the locker vents, not on a swing door); `wh-listing` (warn,
  spec §6.5). Girard GSWH-2 rows: read its page and manual; if its 13 x 13 opening differs from the
  Camplux cutout, note "SIZE DIFFERS" as other rows do.
- `stove: portable` asks for `lpAlarm`. `galley-gas` and the slab's stove step say the cylinder
  rules of spec §7.2.

**Tests:** cooktop plus propane water heater plus locker buy one cylinder, one regulator and one
alarm; without the locker each buys as today and warns; the family build's checks don't fail and
its total changes only by the alarm if its galley has `stove: portable`; every module in every van
composes.

**Done when:** `npm test` passes; Budget at 390 px shows the propane lines under their steps once.

---

### HW-06: Induction plate on the galley counter

Spec §6.6. **Depends on:** HW-01. **Who:** mergecrew.

**May touch:** `src/modules/galley.ts`, `data/catalog-storage.csv` (`induction-1` group),
`src/engine/compose.test.ts`.

**Do:**

- `stove` gains `induction` ("Induction plate, used on the counter"); a `meals` option (design,
  0 to 3, default 1).
- The plate drawn where the camp stove goes; fixture `galley-induction` (`ac`, `wire-12-3`,
  `ac-outlet`); a load of 1,200 ÷ 0.9 W for 0.5 h x `meals` with `acW: 1800`, the note saying the
  30 minutes for a family meal is an *estimate* (spec §5.2).
- Catalog `induction-1`: Duxtop 8100MC (default), Duxtop 9600LS, NuWave Flex (spec §5.2), each
  page read, a second store for each where one exists.
- Step text: stow it in a drawer for driving; on an inverter under 1,800 W, cook at level 7
  (1,200 W) or lower.

**Tests:** with the 1,000 W inverter, `inverter-size` names the plate and it isn't in
`energy-day`; with 2,000 W it is counted; `galley-stove` gives the same counter space as the
portable stove in the same spot; every van composes.

**Done when:** `npm test` passes and Setup at 390 px shows the new stove choice without overflow.

---

### HW-07: A propane sample build

Spec §6.7. **Depends on:** HW-05. **Who:** mergecrew.

**May touch:** `src/recipes/index.ts` (a new recipe only), `src/engine/compose.test.ts`,
`README.md` (sample list, if it has one).

**Do:**

- Recipe "Couple with propane, Transit 148" on `transit-148-hr`: platform bed, open garage,
  galley with the built-in cooktop, `water-heater-propane`, `propane-locker` under the bed,
  the VEVOR diesel heater, plumbing, electrical, power. A short blurb that says what is different.
- Tune only its own values until it passes every check; never loosen a check to pass. If a check
  can't pass for a real reason, stop and file a `follow-up` issue with the numbers.

**Tests:** the sample's "composes without problems" and "passes every check" (existing loops); its
`lp-vents`, `lp-locker-fit` and `wh-door-clear` are `ok`.

**Done when:** `npm test` passes and the Explore and Build shots of the new sample are readable at
1400 px and 390 px.

---

### HW-08: The family build: hot water and inverter as the owner picks

Spec §6.8, §11. **Depends on:** FB-06 (#67), FB-07 (#68), FB-10 (#90). **Who:** mergecrew. The owner
picked 120V-2000 on 2026-12-07 (spec, scope change), so this task sets that variant with no HW-10
or HW-11, and the camp stove's CO alarm comes from the safety kit (WS-08b), not HW-05.

**May touch:** `src/recipes/index.ts` (`family-four-transit` only),
`docs/adrs/0012-owner-family-build.md`, `src/engine/compose.test.ts`.

**Do:**

- Read the owner's pick on HW-11's issue and set that variant from HW-10: `hotwater` (120V under
  the sink, or propane on demand with the locker) and `lifepo4-12v.inverter` (`'2000'` or
  `'3000'`). Keep the camp stove; its propane and CO alarm comes with HW-05. No rear shower.
- If `bay-fit` or the power cupboard's check fails with the picked inverter, stop: comment the
  numbers on the issue and leave the recipe unchanged.
- Blurb and ADR-0012 (Galley, Power, a new Hot water row): where the hot water comes from, and the
  days off the grid with the AC all night (the owner accepted about 2.7 days for the 120V tank).
- State the family total before and after in the PR, line by line.

**Tests:** the family build passes every check (`energy-days` may warn); `inverter-size` is ok;
the hot line starts at the heater and reaches the sink.

**Done when:** `npm test` passes; Build shots of `hot-water`, the plumbing step and the galley at
1400 px and 390 px show the heater and the hot line.

---

### HW-09: Try it on a phone (owner)

**Depends on:** HW-08 deployed. **Who:** owner. **May touch:** nothing; problems go in new issues.

**Do:** on a phone, open the family build: Setup (Hot water, and the 2,000 W inverter under
Batteries and charging), the checks (`inverter-size` and the water heater's), Budget's hot water
lines, the Build steps `hot-water`, `wh-relief-hole` and the plumbing step. Swap the inverter to
1,000 W: `inverter-size` warns and names the water heater; swap back. The propane, shower and
induction options get their own phone check if a later plan brings them into a build.

**Done when:** each problem found is a `bug` issue in the milestone with a screenshot.

---

### HW-10: Family build: 120V or propane hot water, 2,000 or 3,000 W, side by side

Not needed: the owner picked 120V-2000 on 2026-12-07 (spec, scope change). Kept here as the plan
was approved.

Spec §6.8, §11. **Depends on:** HW-02, HW-05, FB-06 (#67). **Who:** mergecrew.

**May touch:** a test or script that isn't shipped (for example `src/engine/hotwater-compare.test.ts`),
and the spec if a number in it is wrong. No change to the family recipe.

**Do:**

- Compose the family build four ways: 120V tank under the sink or propane on demand through the
  wall with the HW-04 locker, each with a 2,000 W and a 3,000 W inverter.
- Post one table on this issue with the rows of spec §6.8: cost line by line against today,
  weight, days off the grid, propane use a weekend, fit (`bay-fit`, the power cupboard), holes in
  the body, steps and hours, checks that warn or fail, safety items. Numbers from the composed
  builds, with their sources; a guess says so.
- End with a short, plain recommendation and why, and move HW-11 to the owner.

**Done when:** the table is on the issue and HW-11 has the `owner` label without `blocked`.

---

### HW-11: Pick the family build's hot water and inverter (owner)

Not needed: see HW-10.

**Depends on:** HW-10. **Who:** owner.

**Do:** read HW-10's table and comment one variant: 120V-2000, 120V-3000, LP-2000 or LP-3000.

**Done when:** the pick is on the issue and HW-08 moves from `blocked` to `agent-ready`.
