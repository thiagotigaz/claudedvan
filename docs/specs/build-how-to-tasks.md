# Tasks: step-by-step "how to" for every build step

The work for [build-how-to.md](build-how-to.md) (the spec, § numbers below) and
[ADR-0027](../adrs/0027-build-how-to.md). Each task is one PR, mergeable on its own, and leaves
`main` working. Once the owner approves the plan, each task becomes a GitHub issue in a milestone
"Build how-to" with the label `build-how-to`, under one epic issue; status lives there
(ADR-0016). A task whose dependencies are open is `blocked`; the PR that closes its last
dependency moves it to `agent-ready`.

**Who does what.** mergecrew branches may not touch `.github/`, `scripts/deploy.sh` or `.npmrc`
(ADR-0011). Tasks marked **owner** need a real phone. No task needs a van.

**Rules for every task:**

- **Follow the spec.** If something in it is wrong, change the spec in the same PR and say why.
- **No new dependency.**
- **Pure logic in a new folder, `src/howto/`,** with tests written first, no React and no DOM.
  Components only lay out what those functions return.
- **Never invent a number.** Every number on the page comes from `compose`, `circuits()`, the
  catalog, or a maker's manual or standard named in a `Cite`. Test fixtures are the samples in
  `src/recipes/`.
- **Cite every figure** and every torque, terminal name, wire colour, lug type and wait time
  (ADR-0008, ADR-0023). No cite, no value. No copied tables or drawings from manuals.
- **Phones first.** After a change to a page, run `npm run shots`, look at the 1400 px and the
  `-phone.png` (390 px) shots, and put the before and after in the PR. No sideways scroll at
  390 px; selects 16 px and buttons 44 px on phones (MW-03).
- **Size** (ADR-0019, spec §12): paste the `npm run build` size table before and after. Each new
  view is a lazy chunk of at most 15 KB gzip.
- **Analytics:** each new event or param gets its README Analytics row in the same PR. No prices,
  names or recipe contents.
- **Checks:** `npm test`, `npm run typecheck` and `npm run build` pass, locally and in CI.
  `src/engine/compose.test.ts` stays green, and so do the wiring checks.
- **Wording:** "Checked against the published rules named on each line. Not an inspection."
  (ADR-0023). No wire-sizing change: `circuits()` stays as it is.
- Anything found and not done becomes a `follow-up` issue linked from the PR.

| Id | Title | Depends on | Who |
|---|---|---|---|
| HT-01 | Sub-step model: extended `HowStep` and the fallback | — | mergecrew |
| HT-02 | Sub-step view: one at a time, phone layout, parts and tools, the check | HT-01, MW-03 (#129) | mergecrew |
| HT-03 | Electrical connections generated from `circuits()` and `Run` | HT-01 | mergecrew |
| HT-04 | Cited content for `power-connect` and `power-mount` | HT-01, HT-03 | mergecrew |
| HT-05 | "Before power on" checks | HT-04 | mergecrew |
| HT-06 | A 2D connection figure component | HT-02, HT-03 | mergecrew |
| HT-07 | Click a part to open its inside: power cupboard and fuse block | HT-03, HT-06 | mergecrew |
| HT-08 | `system` tags and the layer toggles in 3D | HT-01 | mergecrew |
| HT-09 | Layer toggles on step text and lists | HT-02, HT-08 | mergecrew |
| HT-10 | Solar, AC and fuse block content | HT-04, HT-06 | mergecrew |
| HT-11 | Roof and wall openings: the fan example | HT-02, HT-06 | mergecrew |
| HT-12 | Plumbing and propane content | HT-02, HT-06 | mergecrew |
| HT-13 | The remaining modules, with a coverage check | HT-10, HT-11, HT-12 | mergecrew |
| HT-14 | Two-way links with the Wiring page | HT-04, WS-10 | mergecrew |
| HT-15 | Try it on a phone | HT-02 to HT-14 on dev | owner |

HT-01 starts first. After it, HT-02, HT-03 and HT-08 can run in parallel. HT-04 to HT-07 follow
the electrical track; HT-11 and HT-12 only need the sub-step view and the figure, so they can run
beside HT-10. HT-02, HT-07, HT-08, HT-09 and HT-14 all change `BuildPage.tsx`; HT-04 and HT-10
both add to the power content (in `src/modules/power-detail.ts`, so the steps don't move). The
later PR rebases. HT-14 waits for WS-10 (the Wiring page, in
[wiring-and-safety-tasks.md](wiring-and-safety-tasks.md)); every other task can ship before it.

---

### HT-01: Sub-step model: extended `HowStep` and the fallback

Spec §3. **Depends on:** nothing. **Who:** mergecrew.

**May touch:** `src/engine/types.ts` (`HowStep`, `Figure`, `Connection`, `Terminal`, `SystemId`),
`src/howto/model.ts` (new), `src/howto/model.test.ts` (new), `src/engine/compose.test.ts`.

**Do:**

- The optional `HowStep` fields of §3: `parts`, `tools`, `consumables`, `check`, `figure`,
  `connect`, `wait`, `system`. `Figure`, `Connection`, `Terminal` and `SystemId` types as written
  in §3, §4, §8 and §9.
- `hasDetail(step)`: true when any sub-step of the step has a field beyond `text`, `show`, `view`
  and `cite`. Pure, in `src/howto/model.ts`.
- `subStepTools(step, i)` and similar helpers that keep a sub-step's tools and consumables inside
  the step's `tools` and `needs`.
- No module, page or step text changes.

**Tests:** every module composes in every van with no change; `hasDetail` is false for every step
today; a sub-step listing a tool that isn't in `Step.tools` is reported by the helper.

**Done when:** `npm test` and `npm run typecheck` pass and the app looks the same.

---

### HT-02: Sub-step view: one at a time, phone layout, parts and tools, the check

Spec §3, §10. **Depends on:** HT-01, MW-03 (#129). **Who:** mergecrew.

**May touch:** `src/components/SubSteps.tsx` (new, lazy), `src/howto/progress.ts` (new),
`src/howto/progress.test.ts` (new), `src/pages/BuildPage.tsx`, `src/styles.css`, `README.md`
(Analytics row).

**Do:**

- For a step where `hasDetail` is true, show the sub-step view: one sub-step at a time with a
  figure slot above the text, the sub-step's parts, tools and consumables (names and specs from
  `PartInfo` and the catalog), its `wait`, its "before moving on" `check`, a large "Next ›" and
  "‹ Back" (44 px or more).
- On desktop the sub-step list sits beside the 3D, the current one highlighted. The sub-step's
  `show` and `view` drive the 3D through `spot()`.
- A step with no detail shows exactly what it shows today.
- `progress.ts`: next, back and "where am I" as pure functions; the address carries the index
  (`#build/<step>/<n>`).
- Analytics: `substep_next` with `step_id` and `index`.

**Tests,** first: `progress.ts` boundaries (first, last, out-of-range index in the address); a step
with no detail renders the same list as before.

**Done when:** a test step with detail shows one sub-step at a time at 390 px with no sideways
scroll, and every existing step is unchanged in the shots. The size table shows the chunk at most
15 KB gzip.

---

### HT-03: Electrical connections generated from `circuits()` and `Run`

Spec §4. **Depends on:** HT-01. **Who:** mergecrew.

**May touch:** `src/howto/connections.ts` (new), `src/howto/connections.test.ts` (new).

**Do:**

- `connectionsOf(project)`: for each `Branch` of `circuits(project)`, a `Connection` whose ends come
  from `Run.from` and `Run.to` and the `PowerPart` kinds, whose gauge, amps and fuse come from the
  `Branch`, and whose length is `Run.ft`. For feeders and the battery bank, from `OneLine.feeders`
  and `OneLine.battery`.
- Each connection carries its `run` and `branch` ids and the `order` the model can say: the
  battery's plus last, fuses after the wires.
- Terminal names, torque, colour and lug stay empty. Hand-written content fills them (HT-04).
- Reads `circuits()`; never changes it.

**Tests,** first, over every sample in every van: each connection names a `Branch` and a `Run`
that exist; gauge, fuse and length equal the `Branch` and the `Run`; no `Branch` is missing a
connection; a build with no power module returns an empty list.

**Done when:** `npm test` passes; no existing check or total changes.

---

### HT-04: Cited content for `power-connect` and `power-mount`

Spec §4, §11. **Depends on:** HT-01, HT-03. **Who:** mergecrew.

**May touch:** `src/modules/power-detail.ts` (new, data only), `src/modules/power.ts` (read the
`detail` map and merge it; the steps stay), `src/engine/compose.ts` (merge a module's `detail`
into the matching `HowStep`s, generated connections after), `src/engine/types.ts` (`CITES` entries
for the makers' manuals), `src/howto/detail.ts` (new), `src/howto/detail.test.ts` (new),
`src/engine/compose.test.ts`.

**Do:**

- The `detail` map of §11 for the `power-connect` and `power-mount` steps: terminal names, torque
  values, lug types and the connecting order, from the manuals of the parts the module places.
  Every value has a `Cite`; a value that can't be sourced is left out and listed in the PR.
- `compose` merges `detail` into `HowStep`s and appends the generated connections of HT-03. A
  hand-written value never overrides a model number; a conflict fails the test.
- The first power-up sequence: every fuse out, then in one at a time.
- Wire colour waits for the owner's answer (spec §13, question 1).

**Tests,** first: a key naming a step or index that doesn't exist fails; a torque or terminal
without a `Cite` fails; a conflict with `circuits()` fails; the module composes in every van.

**Done when:** the `power-connect` step shows its sub-steps with terminals, torque and order in
the sub-step view (HT-02), and `npm test` passes. The owner spot-checks the cited values (spec §13,
question 2).

---

### HT-05: "Before power on" checks

Spec §5. **Depends on:** HT-04. **Who:** mergecrew.

**May touch:** `src/howto/prepower.ts` (new), `src/howto/prepower.test.ts` (new),
`src/modules/power-detail.ts`, `src/modules/power.ts` (the `check` text stays the same until the
split is tested).

**Do:**

- `prePowerChecks(project)`: polarity, every fuse in its holder with its amps (from `Branch.fuse`),
  and the meter readings to expect, each with where the probes go and a cite.
- Reuse the `power-connect` `check` text, then split it into the individual checks without
  changing its meaning.
- Show it as the last sub-step of `power-connect` and of the other electrical steps with detail.
- Wording per ADR-0023.

**Tests,** first: every fuse in `circuits()` appears in the checks with its amps; every expected
reading has a `Cite` or comes from the model; the old `check` text is still present.

**Done when:** `npm test` passes and the check list matches `circuits()` on every sample.

---

### HT-06: A 2D connection figure component

Spec §4, §9. **Depends on:** HT-02, HT-03. **Who:** mergecrew.

**May touch:** `src/components/ConnectionFigure.tsx` (new, lazy), `src/howto/layout.ts` (new),
`src/howto/layout.test.ts` (new), `src/styles.css`.

**Do:**

- Draw a list of `Connection`s as boxes for parts, lines for wires, and labels at both ends
  (terminal, gauge, fuse, torque if known). HTML and SVG, no image, no new dependency.
- `layout.ts`: pure placement of boxes and lines for a list of connections. The component only
  draws it.
- Fits 390 px with no sideways scroll; text at least 12 px; the figure above the sub-step text.
- Used in the sub-step view when a sub-step has `connect` or `figure.kind` is `connection` or
  `schematic`.

**Tests,** first: `layout.ts` puts no two boxes on top of each other for the power cupboard on
every sample; every connection appears once.

**Done when:** the `power-connect` figure is readable at 390 px in the phone shot, and the size
table shows the chunk at most 15 KB gzip.

---

### HT-07: Click a part to open its inside: power cupboard and fuse block

Spec §7. **Depends on:** HT-03, HT-06. **Who:** mergecrew.

**May touch:** `src/engine/describe.ts` (`Inside`), `src/engine/types.ts` (`PartInfo.inside`),
`src/howto/inside.ts` (new), `src/howto/inside.test.ts` (new), `src/components/InsideView.tsx`
(new, lazy), `src/pages/BuildPage.tsx`, `src/modules/power.ts` (mark the cupboard and fuse block as
openable), `README.md` (Analytics row).

**Do:**

- `insideOf(project, id)`: parts, terminals and links for a part, built from `Run`, `Fixture` and
  `PowerPart` and HT-03's connections. `describe()` returns it as `Described.inside`.
- The panel (a sheet on phones; Back closes it) draws it with HT-06's figure.
- Only parts marked `inside` open; every other part names itself as today.
- The zoomed 3D crop (spec §7, item 2) is a follow-up to this task, filed as an issue.
- Analytics: `inside_opened` with `part_id`.

**Tests,** first: every link in an inside view exists in the model; a part with `inside` unset
returns none; every `PowerPart` of the cupboard appears once.

**Done when:** clicking the power cupboard and the fuse block opens the view on desktop and at 390
px, and clicking anything else is unchanged.

---

### HT-08: `system` tags and the layer toggles in 3D

Spec §8. **Depends on:** HT-01. **Who:** mergecrew.

**May touch:** `src/howto/systems.ts` (new), `src/howto/systems.test.ts` (new),
`src/engine/types.ts` (`Solid.system?`, `PartInfo.system?`, `Step.system?`),
`src/pages/BuildPage.tsx` (the Systems group in the Show panel and the 3D fade), `src/styles.css`,
`README.md` (Analytics row).

**Do:**

- `systemOfRun(run)` per §8; `systemOfPart`, `systemsPresent(project)` (only systems with parts).
- Tag parts in the modules' own files only where a module already creates them (a small change per
  file); an untagged solid is `structure`. If that touches too many modules, tag electrical and
  plumbing first and file the rest.
- A "Systems" toggle group in the Show panel. A system switched off fades; "Only this system"
  hides. It combines with `seeThrough`, `only`, `showAnchors` and `open` by the rule in §8.
- State in `BuildPage`, optionally in `localStorage` (ids only). Never in a recipe or a link.
- Analytics: `system_layer` with `system` and `on`.

**Tests,** first: every `RunSystem` maps to a `SystemId`; `systemsPresent` lists none for a build
with no plumbing; the state helper never reaches `Recipe`.

**Done when:** switching 12 V off fades the wires and the cupboard in the family sample; the four
old toggles behave as before.

---

### HT-09: Layer toggles on step text and lists

Spec §8. **Depends on:** HT-02, HT-08. **Who:** mergecrew.

**May touch:** `src/howto/filter.ts` (new), `src/howto/filter.test.ts` (new),
`src/pages/BuildPage.tsx`, `src/components/SubSteps.tsx`, `src/components/Buy.tsx`.

**Do:**

- `filterBySystem(step, systems)`: the sub-steps, parts and tools of the chosen systems; others
  fold under "Other systems (n)".
- "Buy for this step" lists only the lines for the chosen systems. Totals elsewhere don't change.
- A step with no tagged sub-step is shown whole.

**Tests,** first: filtering never removes a line from the project's totals; a step with no tags
returns unchanged; "all systems on" returns the step unchanged.

**Done when:** with only 12 V on, the `power-connect` step lists no plumbing lines, and totals are
unchanged.

---

### HT-10: Solar, AC and fuse block content

Spec §4, §6 (group 1). **Depends on:** HT-04, HT-06. **Who:** mergecrew.

**May touch:** `src/modules/power-detail.ts`, `src/modules/solar.ts`, `src/modules/electrical.ts`,
`src/modules/power.ts` (the `detail` hook only), `src/engine/types.ts` (`CITES`),
`src/howto/detail.test.ts`.

**Do:**

- Authored sub-steps and cited terminal, torque and order data for solar (panels, controller,
  breaker), AC (shore inlet, inverter, panel), the fuse block and the `wires` step.
- Generated connections come from HT-03; hand-written values follow the same rules as HT-04.
- Rules as HT-04: a value with no source is left out and listed in the PR.

**Tests:** as HT-04, over these steps.

**Done when:** every electrical step with a `Branch` has sub-steps, or is listed in the PR as
missing a source. The owner spot-checks (spec §13, question 2).

---

### HT-11: Roof and wall openings: the fan example

Spec §6 (group 2), §9. **Depends on:** HT-02, HT-06. **Who:** mergecrew.

**May touch:** `src/modules/vent.ts`, `src/modules/walls.ts`, `src/howto/figures.ts` (new, drawn
figures as data), `src/howto/figures.test.ts` (new), `src/engine/types.ts` (`CITES`).

**Do:**

- The `fan` step as the six sub-steps of §9: view, tools, consumables, checks, the primer wait and
  the layer figure of the seal, each cited. The existing four `how` lines and the `check` stay the
  source of the text.
- A primer is not in the module's `bom`; ask the owner before adding a catalog row (the task does
  not edit `data/*.csv` without that answer).
- The same pattern for other holes the modules place (shore inlet and cable glands where they have
  steps).

**Tests:** every figure has a `Cite`; every named tool and consumable is in the step's `tools` or
`bom`; the module composes in every van.

**Done when:** the fan step walks through six sub-steps at 390 px, each with its picture, and the
catalog is unchanged.

---

### HT-12: Plumbing and propane content

Spec §6 (group 3), §9. **Depends on:** HT-02, HT-06. **Who:** mergecrew.

**May touch:** `src/modules/water.ts`, `src/modules/plumbing.ts`, `src/modules/hotwater.ts`,
`src/modules/galley.ts`, `src/howto/figures.ts`, `src/engine/types.ts` (`CITES`).

**Do:**

- Authored sub-steps for the fresh, grey and hot water runs, the water heater and its propane
  line, and the propane cylinder and regulator, each with its picture kind from §9 and a cite for
  every rule or number.
- The leak-test and "soapy water" checks the modules already carry become the sub-step's `check`.
- No number or standard is invented; a missing source is listed in the PR.

**Tests:** as HT-11, plus `water.test.ts` unchanged.

**Done when:** the plumbing and propane steps with content open as sub-steps; the rest fall back.

---

### HT-13: The remaining modules, with a coverage check

Spec §6, §11. **Depends on:** HT-10, HT-11, HT-12. **Who:** mergecrew.

**May touch:** every file in `src/modules/` that has steps without detail, `src/howto/coverage.ts`
(new), `src/howto/coverage.test.ts` (new).

**Do:**

- `buildDetailCoverage(project)`: every step with no authored detail, by module and phase.
- Sub-steps for the remaining modules, a module per PR if the diff gets large (the PR may be split
  into numbered parts, each linked from the epic).
- The coverage test records the steps still without detail; it fails if a step gains a detail key
  naming a missing index.

**Tests:** coverage lists exactly the steps with no authored field; every module still composes.

**Done when:** the coverage list is empty or each remaining step is listed in a follow-up issue.

---

### HT-14: Two-way links with the Wiring page

Spec §10. **Depends on:** HT-04, WS-10. **Who:** mergecrew.

**May touch:** `src/pages/BuildPage.tsx`, `src/pages/WiringPage.tsx` (created by WS-10),
`src/howto/links.ts` (new), `src/howto/links.test.ts` (new).

**Do:**

- WS-10 adds a "Wiring diagram" link on the `wires` and `power-connect` steps; make it open
  `#wiring` on the row for the connection the current sub-step makes.
- A "Do this step" link on each Wiring row, to `#build/<step>/<n>` from `Branch.step` and the
  connection's sub-step.
- `links.ts`: pure address building and parsing for both directions.

**Tests,** first: every `Branch.step` in every sample resolves to a step that exists; an
out-of-range sub-step index falls back to the step.

**Done when:** a person can go from a wire on the Wiring page to its sub-step and back at 390 px.

---

### HT-15: Try it on a phone

**Depends on:** HT-02 to HT-14 on dev. **Who:** owner.

On a real phone, walk the `power-connect` and `fan` steps with the app next to the work: Next and
Back with a thumb, the figure above the text, a part's inside, the layer toggles, the links to the
Wiring page. Report what is hard to read or reach; anything that fails becomes an issue. Answer
the three open questions of spec §13 if not already done.
