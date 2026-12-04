# Tasks: finishes and paint colours

The work for [finishes.md](finishes.md) (the spec, § numbers below) and
[ADR-0015](../adrs/0015-finishes.md). Each task is one PR, mergeable on its own, and leaves `main`
working. Once the owner approves the plan, each task becomes a GitHub issue in a milestone
"Finishes" with the label `finishes`, under one epic issue; status lives there (ADR-0016). A task
whose dependencies are open is `blocked`; the PR that closes its last dependency moves it to
`agent-ready`.

**Who does what.** mergecrew branches may not touch `.github/`, `scripts/deploy.sh` or `.npmrc`
(ADR-0011). Tasks marked **owner** need the real van, a phone or GA4.

**Rules for every task:**

- **Follow the spec.** If something in it is wrong, change the spec in the same PR and say why.
- **Never invent a number, price, URL or paint code.** Sourced numbers are `NumDef` with `source`
  and `ref` (ADR-0010). Prices follow ADR-0008: several options, best value first, preferred stores
  first, `Price Status` and `Checked` on every row.
- **Inches, and no dimension in a view or page** (CLAUDE.md).
- **Pure logic in `src/finishes/` and `src/engine/`**, with tests, no React and no DOM.
- **Size budget** (ADR-0019, spec §10): paste the `npm run build` size table before and after.
  The whole plan adds at most 6 KB gzip to the shell and 2 KB to the Build 3D chunk.
- **Phones first.** After a change to a page or view, run `npm run shots`, look at the 1400 px and
  the `-phone.png` (390 px) shots, and put the before and after of what changed in the PR. No
  sideways scroll at 390 px; inputs 16 px and buttons 44 px on phones (MW-03). Retake a blank WebGL
  frame before debugging it.
- **No build contents in analytics** (spec §11). Each new event gets its README Analytics row in
  the same PR.
- **README:** "How it is built" and the shared-id lists change with the task that adds the thing.
- **Checks:** `npm test`, `npm run typecheck` and `npm run build` pass, locally and in CI.
  `src/engine/compose.test.ts` stays green.
- Anything found and not done becomes a `follow-up` issue linked from the PR.

| Id | Title | Piece | Depends on | Who |
|---|---|---|---|---|
| FS-01 | Ford Transit paint colours | 1 | — | mergecrew |
| FS-02 | The owner's van colour and model year | 1 | — | owner |
| FS-03 | Finish groups, materials and `Recipe.finishes` | 2 | — | mergecrew |
| FS-04 | Modules tag their parts with finish groups | 2 | FS-03 | mergecrew |
| FS-05 | Finish catalog rows and coverage numbers | 2 | FS-03 | mergecrew |
| FS-06 | `applyFinishes`: lines, steps, `describe`; the fixed `finish` lot goes | 2 | FS-04, FS-05 | mergecrew |
| FS-07 | Builds, files and `checkRecipe` keep finishes | 3 | FS-01, FS-03 | mergecrew |
| FS-08 | Share link v2: finishes and swapped parts | 3 | FS-07 | mergecrew |
| FS-09 | "Colours and finishes" on Setup | 4 | FS-06, FS-07, MW-03 (#129) | mergecrew |
| FS-10 | Real colours in the Build page's 3D | 5 | FS-06, FS-07, PF-04 (#172), PF-05 (#173) | mergecrew |
| FS-11 | The family sample in the owner's colour | 1 | FS-02, FS-07 | mergecrew |
| FS-12 | Try it on a phone; GA4 dimensions | — | FS-08 to FS-11 on dev | owner |

FS-01, FS-02 and FS-03 can start at once. FS-04 and FS-05 run in parallel after FS-03. FS-07 can
run alongside FS-04 to FS-06. FS-09 and FS-10 both read `Project.finishes` and touch different
pages. FS-11 can land any time after FS-02 and FS-07.

---

### FS-01: Ford Transit paint colours

Spec §5. **Depends on:** nothing. **Who:** mergecrew.

**May touch:** `src/vans/paints/ford-transit.ts` (new), `src/vans/paints/index.ts` (new),
`src/engine/types.ts` (`Paint`, `VanProfile.paints?`), `src/vans/transit-*.ts` (point at the list),
`src/vans/index.test.ts`, `src/pages/SourcesPage.tsx` (list each van's paints with links),
`docs/vans/transit-paints.md` (new), `README.md` (Add a van: the paint list).

**Do:**

- `FORD_TRANSIT_PAINTS`: exactly the rows of spec §5.2, Oxford White first, each with `code`,
  `name`, `years`, `ref` (the order guide URL of the newest year that lists it; the paint supplier
  URL only for the four 2020 codes), `hex` and `hexSource: 'estimate'`. Pick each hex by eye from
  the maker's own photos and say so in the file; never a value copied from an unnamed site.
- Every Transit profile (`transit-130-lr`, `transit-130-mr`, `transit-148-lr`, `transit-148-mr`,
  `transit-148-hr`, `transit-148el-hr`, `transit-trail-148-hr`) has `paints`. Sprinter and
  ProMaster profiles have none.
- `docs/vans/transit-paints.md`: the two tables of spec §5.2 and the gaps paragraph.
- Sources page: under each Transit, "Paint colours" with name, code, years and the source link.
- File one `research` follow-up issue: Sprinter and ProMaster paint lists from a maker's order
  guide (spec §5.3).

**Tests:** every paint in every list has a non-empty code and name, a `ref` starting with
`https://`, years in order, and a `#rrggbb` hex; codes are unique within a list; every Transit
profile has the list.

**Done when:** `npm test` passes, and `sources.png` and `sources-phone.png` show the paint list
readable, with no sideways scroll at 390 px.

---

### FS-02: The owner's van colour and model year (owner)

Spec §5.3. **Depends on:** nothing. **Who:** owner. Can be done with #80 (reading the door-jamb
label).

**Do:** on the issue, comment with the van's model year and its colour: Ford's name and the paint
code (on the driver door-jamb label, or the window sticker). Nothing else from the label: no VIN.

**Done when:** the comment is on the issue and FS-11 moves from `blocked` to `agent-ready`.

---

### FS-03: Finish groups, materials and `Recipe.finishes`

Spec §4. **Depends on:** nothing. **Who:** mergecrew.

**May touch:** `src/engine/types.ts`, `src/finishes/materials.ts` (new), `src/finishes/palette.ts`
(new), `src/finishes/resolve.ts` (new), `src/finishes/index.ts` (new),
`src/finishes/finishes.test.ts` (new), `README.md` (How it is built; the finish group ids).

**Do:**

- `FINISH_GROUPS`, `FinishGroupId`, `Solid.finish?`, `Surface.finish?` and `Recipe.finishes?`
  exactly as spec §4.3. Group defaults as the table in §4.
- `MATERIALS` (§4.1): `paint`, `stain`, `clear`, `natural`, `factory`, each with `fits`, whether it
  takes a colour, and a `buys` field typed and left empty (FS-06 fills it).
- `palette.ts`: generic interior swatches and stain tones (§4.2): id, name, hex. No brand names.
- `parseFinish('paint/#2f4f4f')` and `formatFinish` round-trip. `clear` and `natural` take no
  colour; `factory/<code>` only for `exterior`.
- `resolveFinish({ finishes, part, group, paints })` returns `{ material, colour, hex, label,
  from: 'part' | 'group' | 'default' }` and the keys it ignored.
- No visible change, and `sanitizeRecipe` is not touched here (FS-07).

**Tests:** a part key beats its group, a group beats the default; `paint` on `counters` is
ignored and reported; `#GGGGGG`, `#fff`, `javascript:`, a 60-character colour and an unknown palette
id are invalid; an `exterior` code not in the given list is invalid, and with an empty list every
code is; no `FINISH_GROUPS` id equals a part id used by any module in any sample.

**Done when:** `npm test` and `typecheck` pass and the app looks the same.

---

### FS-04: Modules tag their parts with finish groups

Spec §4. **Depends on:** FS-03. **Who:** mergecrew.

**May touch:** `src/modules/*.ts` (add `finish`), `src/engine/geom.ts` (`boxes().as({ finish })`),
`src/engine/compose.test.ts`, `README.md` (Add a module: "tag visible parts with a finish group").

**Do:**

- Every part in the spec §4 table carries its group; `boxes().as({ finish })` sets it for the boxes
  that follow, like `layer` and `until`. Surfaces `wall-panel` → `walls`, `ceiling-panel` →
  `ceiling`. The van's steel → `exterior`.
- If FB-06 (#67, power cupboard under the bed) or FB-10 (#90, galley over the driver tank) is
  merged, tag their new parts as spec §4 says. If not, they tag their own parts when they land:
  the test below makes them.
- No change to steps, shopping list, checks or the 3D.

**Tests** (`compose.test.ts`, a new `describe('finish groups')`): for every sample and every
module in every van, every solid visible at the last step with the walls closed has a `finish`,
except kinds `mark`, `deadener`, `foam`, `insul`, `steel`, `future`, `vinyl`, `mattress`, and an
allow-list of appliance and structural parts (`fridge-unit`, `tv`, `heater*`, `battery*`, `guide`,
`post-foot`, `plate`, tanks, …) kept in the test with a one-line reason each. Every `finish` is in
`FINISH_GROUPS`. The family build's `bom`, `steps` and `checks` are unchanged (ids and totals).

**Done when:** `npm test` passes, and `npm run shots` shows the `b-*.png` shots unchanged.

---

### FS-05: Finish catalog rows and coverage numbers

Spec §6 steps 2–4. **Depends on:** FS-03. **Who:** mergecrew. Research and data only; nothing uses
them until FS-06.

**May touch:** `data/catalog-finish.csv` (new), `data/catalog.csv` (the `finish` row only),
`data/catalog-tools-*.csv` (roller, brush, if missing), `src/finishes/coverage.ts` (new),
`src/finishes/finishes.test.ts`. (`src/engine/catalog.ts` already loads every `data/catalog*.csv`.)

**Do:**

- `data/catalog-finish.csv` with the shared header: primer (quart, gallon), interior paint (quart,
  gallon), wood stain (quart). Each size is its own `Group` with two or more buying options from
  preferred stores, best value first. Every row has `Price Status`, `Checked` and a real link.
- The `finish` row: same id, unit and price; `Item` becomes "Water-based polyurethane, 2 quarts";
  give it a `Group` and add at least one more option to it; drop "Primer and paint extra if you
  paint instead" from its note.
- `coverage.ts`: per material and size, coverage in sq ft as a `NumDef`: `spec` with `ref` when
  read on the default item's product page or label, else `estimate` with a note that says it is a
  guess. Coats and waste are `design` values, read from the product's directions where it gives
  them. Say in the PR which numbers stayed `estimate`.

**Tests:** every row in `catalog-finish.csv` parses with a price, a link and a `Checked` date; ids
are unique across all catalog files; every `spec` coverage has a `ref` starting with `https://`;
each group named in `materials.ts` has at least two options.

**Done when:** `npm test` passes and the size table shows the shell within the plan's 6 KB.

---

### FS-06: `applyFinishes`: lines, steps, `describe`; the fixed `finish` lot goes

Spec §6. **Depends on:** FS-04, FS-05. **Who:** mergecrew.

**May touch:** `src/engine/finishes.ts` (new), `src/engine/finishes.test.ts` (new),
`src/engine/compose.ts` (call it; `Project.finishes`), `src/finishes/materials.ts` (`buys`),
`src/modules/galley.ts`, `bunk.ts`, `platform.ts` (drop `{ item: 'finish' }`; reword cut lines;
`info` items), `src/engine/describe.ts`, `src/tools/index.ts`, `src/purchases/summary.test.ts` (if
PT-02, #142, is merged), `README.md` (shared step ids `wall-finish`, `finish-parts`,
`finish-touchup`).

**Do:**

- `applyFinishes` after `settle` and before step sorting, doing steps 1–7 of spec §6.
- `Project.finishes`: the resolved finish per part id.
- Lines go through the same swap path as module lines (`recipe.swaps` keyed by `asked`).
- Quantities round up to whole units; quarts or gallons plus quarts, whichever is cheaper.
- The clear coat asks for `finish` in two-quart packs; galley, bunk and platform no longer do.
- `wall-finish`, `finish-parts`, `finish-touchup` exactly as the §6 table, only when needed, with
  `tools`, `hours`, plain text with inches as shop fractions, and `show` tokens for the parts they
  finish. Module steps that cut those parts point at "Finish the parts" when it exists.
- `describe(project, id)` returns `finish` and its lines for a tagged part.
- The PR states the family build's total before and after with the defaults, and explains any
  change over $25. It lists the new steps (they show up in the print binder, PB-07 #162, and need
  voice clips, #85).

**Tests:** a 24" x 30" x 3/4" panel's area counts both faces and its edges; a wall ribbon's area is
within 1% of a hand calculation; painting `cabinet-fronts` in the family build adds primer and
paint with quantity = area × coats ÷ coverage, rounded up; `wall-finish` comes after
`ceiling-panels` and before every furniture step, `finish-parts` before every furniture step that
builds a tagged part, `finish-touchup` before `mattresses`; with every group `natural`, none of the
three steps exists and nothing is bought; with the defaults, the family build has a `finish` line
and no paint; every module in every van composes with a random valid finish per group (seeded); if
PT-02 is merged, a purchase recorded against `finish` still matches the clear-coat line.

**Done when:** `npm test` passes; `budget.png` and `budget-phone.png` show the finish lines under
their steps with no overlap; a `b-wallfinish` shot (added to `scripts/shots.sh`) of a build with
painted walls shows the `wall-finish` step.

---

### FS-07: Builds, files and `checkRecipe` keep finishes

Spec §7.1, §7.3. **Depends on:** FS-01, FS-03. **Who:** mergecrew.

**May touch:** `src/engine/compose.ts` (`sanitizeRecipe` only), `src/engine/validate.ts`,
`src/engine/validate.test.ts`, `src/builds/file.ts`, `src/builds/file.test.ts`,
`src/builds/store.test.ts`, `src/components/MyBuilds.tsx` (the dropped-count message only),
`README.md` (build files line).

**Do:**

- `sanitizeRecipe` keeps `finishes` as a string map.
- `checkRecipe` checks the shape of `finishes` (§7.1) and refuses a wrong shape; drops and counts
  unknown materials, palette ids, groups a material doesn't fit, and exterior codes not in the
  van's list, as `droppedFinishes`, in every mode.
- Opening a build file reports dropped finishes next to dropped swaps ("2 colours in this file
  aren't known here, so they use the defaults."). File and store formats stay `v: 1`.

**Tests:** every sample still passes `checkRecipe`; a recipe with finishes round-trips through the
store and through one-build and all-builds files; 201 entries, a 65-character key, and a number
value are refused with a message; an unknown material and an exterior code from another van are
dropped and counted; a file from before this change (no `finishes`) opens.

**Done when:** `npm test` passes; by hand, a build with a finish set through devtools survives a
reload, a Download and an Open a file in a private window.

---

### FS-08: Share link v2: finishes and swapped parts

Spec §7.2. **Depends on:** FS-07. **Who:** mergecrew.

**May touch:** `src/engine/share.ts`, `src/engine/share.test.ts`, `src/App.tsx` (the banner's
dropped line), `src/pages/SetupPage.tsx` (the share fold's guide text only),
`src/gallery/submit.ts` and `src/gallery/submit.test.ts` (if the issue text mentions what a link
carries), `src/analytics.test.ts` (a v2 link cleans to `#setup`).

**Do:**

- First, before changing anything: make three v1 hashes from `main` for `family-four-transit`,
  `bare-bones-transit` and `couple-transit`, and paste them into `share.test.ts` as frozen
  fixtures with a comment: never regenerate.
- `shareHash` writes `v: 2` with `swaps` and `finishes`, each left out when empty; never `done`.
- `decodeShare` reads v1 as today and v2; v2 runs `checkRecipe` with `unknownSwaps: 'drop'` and
  passes the dropped counts on; `v` above 2 fails with the spec's newer-version message.
- The banner shows the dropped line when anything was dropped.
- The share fold's text as spec §7.2 says.

**Tests:** each frozen v1 fixture decodes to the same recipe as today; v2 round-trip for every
sample with random valid finishes and swaps; `done` in the recipe never reaches the payload, and a
`done` typed into a payload is ignored; an unknown swap and an unknown colour are dropped and
counted, an unknown module is still fatal; `v: 3` gives the newer-version message; every sample with
7 group finishes and 10 swaps stays under 4,000 characters; the submit URL for every sample stays
under 8,000 characters.

**Done when:** `npm test` passes; by hand, a link copied on Setup from a build with a swap and a
finish opens in a private window with both.

---

### FS-09: "Colours and finishes" on Setup

Spec §8. **Depends on:** FS-06, FS-07, MW-03 (#129). **Who:** mergecrew.

**May touch:** `src/components/FinishPicker.tsx` (new), `src/pages/SetupPage.tsx` (one
`FoldDef`), `src/components/whatIf.ts` (price change per material), `src/styles.css`,
`src/analytics.ts`, `scripts/shots.sh` (a `setup-finishes` shot with the fold open), `README.md`
(Pages, Analytics: `finish_changed`).

**Do:**

- The fold as spec §8: one block per group with parts in this build, a material select with price
  changes, swatches and a colour input for paint and stain, the van paint select ("Not set" first,
  name · code · years, "approximate colour"; "No maker colours for this van yet" when empty), and
  the per-part list with remove buttons.
- Read-only while previewing, like the rest of Setup.
- `finish_changed` with `group` and `material` only.

**Tests:** picking a material writes `finishes[group]`; picking a colour keeps the material;
picking the default removes the key; remove deletes a part key; a read-only picker writes nothing;
`finish_changed` params are exactly `{ group, material }`.

**Done when:** `setup-finishes.png` and `setup-finishes-phone.png` show every group readable, no
overlapping labels, 44 px swatches and no sideways scroll at 390 px; picking navy for the fronts
adds primer and paint on Budget; the size table is within the plan's budget.

---

### FS-10: Real colours in the Build page's 3D

Spec §9. **Depends on:** FS-06, FS-07, PF-04 (#172), PF-05 (#173). **Who:** mergecrew.

**May touch:** `src/scene/colors.ts` (new, pure), `src/scene/colors.test.ts` (new),
`src/scene/Build3D.tsx` and `src/scene/Scene.tsx` (use it), `src/pages/BuildPage.tsx` (click panel:
finish line, "Change finish"; legend line), `src/components/FinishPicker.tsx` (reuse),
`src/styles.css`, `scripts/shots.sh` (seed a painted build).

**Do:**

- `colorFor(part, step, project, kindColour)` with the rules of spec §9.
- The steel and shell ribbons take the exterior paint when it is set.
- Outlines keep their kind colours; no new meshes.
- The click panel shows the finish and its lines, and "Change finish" (not when read-only), which
  writes a part override and sends `finish_changed`.
- The legend line.
- If the binder's step scene (PB-08, #163) is merged, it uses `colorFor` too.
- `scripts/shots.sh` seeds a build with painted fronts, stained counters and an exterior colour,
  and shoots three of its steps (`wall-finish`, a furniture step, the last step).

**Tests:** a painted part shows its kind colour before its finish step and the finish hex from it
on; `clear` and `natural` parts keep the kind colour; the steel takes the exterior hex only when
set; dark mode changes kind colours and not finish colours.

**Done when:** the `b-*.png` shots of the samples are unchanged; the seeded shots show the colours
at 1400 px and 390 px; `npm run perf -- fps` at step 51 of the family build, plain and with the
seeded colours, is at most 280 draw calls per frame and no slower than before (numbers in the PR);
the Build 3D chunk stays within the plan's 2 KB.

---

### FS-11: The family sample in the owner's colour

Spec §5.3. **Depends on:** FS-02, FS-07. **Who:** mergecrew.

**May touch:** `src/recipes/index.ts` (the `family-four-transit` recipe), `docs/adrs/0012-owner-family-build.md`
(the van row: colour and model year), `src/vans/paints/ford-transit.ts` and
`docs/vans/transit-paints.md` (only if the year isn't covered).

**Do:**

- Read the colour and year from FS-02's comment. If the colour and year are in the list, set
  `finishes: { exterior: 'factory/<code>' }`. If the year is outside the list (before 2020), first
  find that year's Ford order guide or brochure, add its rows with sources, then set it. If no
  source gives the code, stop and say so on the issue; never guess.
- ADR-0012's van row gets the model year and colour name, in the same PR as the recipe.
- No interior colours (spec §14, question 2).

**Tests:** the family sample resolves `exterior` to the owner's code with no dropped entries.

**Done when:** `npm test` passes, and the family build's Build shots show the steel in that colour.

---

### FS-12: Try it on a phone; GA4 dimensions (owner)

**Depends on:** FS-08 to FS-11 on dev. **Who:** owner. **May touch:** GA4 only; problems go in
new issues.

**Do:**

- On a phone: paint the fronts, stain the counter, pick the van's paint, check Budget and the Build
  page; copy the share link and open it on another device: the colours and a swapped part are
  there, the finished steps are not.
- In GA4, register the event-scoped dimensions `group` and `material`.

**Done when:** each problem found is a `bug` issue in the milestone with a screenshot, and the
dimensions exist.
