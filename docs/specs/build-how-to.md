# Spec: step-by-step "how to" for every build step

**Status:** Approved by the owner — 2026-12-09 (all recommendations, §13). Decision record: [ADR-0027](../adrs/0027-build-how-to.md).
Tasks: [build-how-to-tasks.md](build-how-to-tasks.md).

## 1. In short

**In short.** A Build step today is a short list of instructions. This plan makes each step
something a person can follow with a drill in one hand and a phone in the other: one sub-step at a
time, with the parts, tools and consumables for it, what to check before moving on, and the right
picture. Electrical steps get connection diagrams (what lands on which terminal, on which wire,
in which order) and a "Before power on" check. Tapping a part in the 3D view opens its inside
(the power cupboard, the fuse block, the battery box, the water heater, the galley). Parts and
steps carry a system tag (structure, 12 V, 120 V, fresh, grey, hot, propane) so a person can look
at one system at a time. Electrical comes first, then roof and wall openings, then plumbing,
propane and the rest. A module with no authored detail keeps showing today's flat text. No video,
no new dependency, no change to wire sizing.

What the owner asked for on 2026-12-06, summarised from the request given to the planner (not a
verbatim quote):

- Every step opens into ordered sub-steps with the picture that fits each one, in 3D, in 2D or
  both.
- Electrical steps show connection diagrams and a check before power on.
- Work in this order: electrical, then roof and wall openings (the roof fan is the example), then
  plumbing, propane and the rest.
- Tapping a part in the 3D view shows its inside.
- Systems show as layers: look at 12 V, 120 V, water or propane alone.
- Works on a phone (one sub-step at a time) and on a desktop.
- Links both ways between the Wiring page and the Build step.
- A task list with each task sized for one run.

**In scope:** the sub-step model, connection data and figures, the Before-power-on checks, the
inside view of a part, system layers, the layouts, links to the Wiring page, where the authored
content lives, and the order in which modules get content.

**Out of scope:** §12 lists the non-goals.

## 2. What exists today

| Area | Today | File |
|---|---|---|
| Sub-steps | `Step.how` is a list of `How` (a string or a `HowStep`). A `HowStep` has `text`, and optional `show`, `view` and `cite`. `howOf` turns a string into a `HowStep`. | `src/engine/types.ts` |
| Rest of a step | `Step` also has `why`, `check` (one line), `howEnd`, `needs`, `tools` (catalog ids), `hours`, `view`. | `src/engine/types.ts` |
| Pointing the 3D | `show` names what the 3D view points at: part, run or fixture ids, `prefix*`, `@fixtures`, `@runs`, `@runs:<system>`, `@anchors:<type>`. BuildPage's `spot()` reads it. | `src/engine/types.ts` (comment on `HowStep`), `src/pages/BuildPage.tsx` |
| Power connections | `power-connect` (phase `finish`, order 30, 6 h) has three to seven `how` lines (the cupboard, DC-DC, inverter and shore-charger lines depend on the build), each with `show`, a one-line `check` ("Before switching on: every lug tight, every fuse out…") and a `tools` list. Terminal names, torque, wire colour and order exist only as prose. `power-mount` is the step before it. The wiring spec says the "Fuse sizes" row exists only as step text. | `src/modules/power.ts` |
| Wires step | `wires` (phase `rough`, order 30, 10 h) pulls every run. | `src/modules/electrical.ts` |
| Roof fan | `fan` (phase `prep`, order 35, 4 h): four `how` lines, all `show: ['fan']`, one-line `check` "Hose test it before the ceiling goes in.". | `src/modules/vent.ts` |
| Click a part | `Handlers.click` calls `setSel(id)` and tracks `part_clicked`. `describe()` returns `Described`: `kind`, `title`, `spec?`, `note?`, `step?` and priced `lines`. A part's `PartInfo` is `name`, `note?`, `items?`. Clicking only names the part. | `src/pages/BuildPage.tsx`, `src/engine/describe.ts`, `src/engine/types.ts` |
| Show panel | Four toggles in `<div className="layers">`: `seeThrough` ("See inside the walls"), `only` ("Only this step"), `showAnchors` ("All fastening points"), `open` ("Slab and drawer out"). | `src/pages/BuildPage.tsx` |
| Systems | `RunSystem` is `dc`, `main`, `ac`, `spk`, `cold`, `hot`, `fill`. `Fixture` has `system`. Solids and `PartInfo` have no system. | `src/engine/types.ts` |
| Circuits | `circuits(input: CircuitsInput)` returns `OneLine`; `compose` already calls it and stores the result as `project.circuits`, so readers use that and never call `circuits()` again. A `Branch` has `id` (the run id), `label`, `system` (`dc`, `ac`, `main`, `pv`), `from` (`fuse-block`, `busbar`, `ac-panel`, `ccp`, `pv`), `wire`, `gauge`, `oneWayFt`, `amps`, `fuse`, `fuseFrom`, `maxFuse`, `dropPct`, `step`. `Feed` has `label`, `amps?`, `fuse?`, `page?`, `where?`. `OneLine` has `charging`, `battery?`, `feeders`, `dc`, `ac?`, `notes`. | `src/electrical/circuits.ts` |
| Power parts | `PowerPart` has `kind` (`battery`, `main-fuse`, `switch`, `shunt`, `busbar`, `fuse-block`, `dcdc`, `inverter`, `inverter-charger`, `shore-charger`, `solar-controller`, `pv-breaker`, `station`, `feeder`, `transfer`), `id`, `label`, `item?`, `amps?`, `fuse?`, `wire?`, `ft?`. | `src/engine/types.ts` |
| Runs | `Run` has `id`, `system`, `label`, `from`, `to`, `step`, `pts`, `item`, `ft?`. `from` and `to` are display labels ("Electrical bay", the fixture's label), not part ids. A fixture's run id is `run-<fixture id>`. | `src/engine/types.ts`, `src/modules/electrical.ts` |
| Sources | `Cite` is `name`, `section?`, `url`. `CITES` is the registry of named sources. `HowStep.cite` carries them. Prices and links follow ADR-0008; rules follow ADR-0023. | `src/engine/types.ts`, `docs/specs/wiring-and-safety.md` §8 |
| Wiring page | WS-10 in [wiring-and-safety-tasks.md](wiring-and-safety-tasks.md): address `#wiring`, lazy chunk. Each row links "Pulled in: step" to `#build/<step>`, and the Build page links "Wiring diagram" to `#wiring` on `wires` and `power-connect`. The wiring spec leaves wire colours and terminal-by-terminal diagrams out (§2) and lists them under "Later" (§15). This spec is that follow-up. | `docs/specs/wiring-and-safety.md`, `src/pages/WiringPage.tsx`, `src/components/OneLine.tsx` |
| Phone Build page | `.stepnav` is a fixed bar on phones (buttons 44 px high); selects are 16 px (MW-03). | `src/styles.css`, `src/pages/BuildPage.tsx` |
| Build address | `#build/<step>/<view>/<sel>/<n>`, where `n` is the instruction, counted from 1. The Build page already moves through a step's instructions one at a time (`sub`, `goSub`, the arrow keys, Play and Read aloud). | `src/pages/buildHash.ts` (`parseBuildHash`, `formatBuildHash`), `src/pages/BuildPage.tsx` |
| Voice-over | Read aloud plays only clips recorded by `npm run voice`, keyed by the instruction's text. A changed `how` line stays silent until the owner records it again. | `src/components/speak.ts` |
| Size | Pages are budgeted per ADR-0019. The phone-performance plan aims for 15 KB gzip per lazy page chunk (§4.1); the enforced limit is the `lazy` budget, 25 KB gzip, in `scripts/budget.json`, which only the owner changes. | `docs/specs/phone-performance.md`, `scripts/budget.json` |

What stays: `how` as the list every module already writes, `show` and `view`, `check` and `tools`
on `Step`, `circuits()` as the one source of wire size, amps and fuse, and the Show panel's four
toggles.

## 3. Sub-step model

Extend `HowStep`; keep `Step.how` as the list. Every new field is optional, so every existing
module compiles and renders as it does today.

```ts
// src/engine/types.ts
export interface HowStep {
  text: string;
  show?: string[];
  view?: ViewKey;
  cite?: Cite[];
  /** Parts for this sub-step: catalog ids (bought) or part ids (in the 3D). */
  parts?: string[];
  /** Tools for this sub-step only: catalog ids, a subset of Step.tools. */
  tools?: string[];
  /** Things used up: sealant, tape, screws. Catalog ids. */
  consumables?: string[];
  /** What to verify before the next sub-step. */
  check?: string;
  /** The picture for this sub-step (§9). */
  figure?: Figure;
  /** Electrical sub-steps: the connections this sub-step makes (§4). */
  connect?: Connection[];
  /** A wait that must pass before the next sub-step: "cure 24 h before rain". */
  wait?: { text: string; hours?: number };
  /** The system this sub-step belongs to (§8). Defaults to the step's. */
  system?: SystemId;
}
```

Rules:

- **`how` stays the fallback.** A step whose sub-steps have none of the new fields shows exactly
  what it shows today: the numbered list, `check`, `tools`. The new sub-step view (§10) only
  appears for a step with at least one authored field. Nothing extra is shown for the rest.
- **The step-level fields stay.** `Step.tools` is the union the tool lists read. A sub-step's
  `tools` narrow it and never add a tool the step does not list. A sub-step's `consumables` and
  catalog `parts` may be anything the build buys, in any module and any step (`project.bom`),
  not only the `bom` of the sub-step's own module. No sub-step adds a catalog item the build
  doesn't buy. Example: the fan's primer is `rust-primer`, which the base module buys in step
  `clean`. A test enforces both (`subStepProblems` in `src/howto/model.ts`).
- **A sub-step names parts by id only.** Names, specs and prices come from `PartInfo` and the
  catalog (ADR-0008). Never a price or a number typed into text that the model can compute.
- **`parts` ids that don't exist in the build are dropped silently**, like `needs` ids from
  modules not in the recipe.
- **`Figure`** is §9's type. **`SystemId`** is §8's.
- **`cite`** is the existing field; ADR-0023's rule stands: every rule or number from a standard,
  manual or maker's page names its source.

## 4. Connection diagrams for electrical steps

A `Connection` is one wire between two terminals.

```ts
export interface Terminal { part: string; terminal: string }   // "class-t", "input stud"
export interface Connection {
  id: string;
  from: Terminal;
  to: Terminal;
  /** Wire: gauge and length come from circuits() and Run when the model has them. */
  wire?: { gauge?: string; ft?: number; colour?: string; item?: string };
  /** How the end is made: "ring lug, crimped", "ferrule", "screw terminal". */
  lug?: string;
  /** Torque, N·m, from the maker's manual. Never estimated. */
  torque?: { nm: number; cite: Cite };
  /** Where it falls in the order of connecting (below). */
  order?: 'first' | 'middle' | 'last' | 'after-power-up';
  /** Parts of the model that this connection restates; filled by the generator. */
  run?: string;
  branch?: string;
}
```

Worked line: "Battery + post → Class T fuse, input stud" is a `Connection` from `{ part: 'battery',
terminal: '+ post' }` to `{ part: 'class-t', terminal: 'input stud' }`.

**The order flag** says three things the owner needs on the day:

- what is connected **last** (the battery's plus, once every wire is in, tested for shorts);
- what **stays disconnected** until the end (every fuse out, the battery switch off);
- the **first power-up sequence**: one fuse at a time, checking each socket and light.

**Generated from the model where it can be.**

| What | From |
|---|---|
| The two ends' parts, and which exist in this build | The source end from `Branch.from` (`fuse-block`, `busbar`, `ac-panel`, `ccp`, `pv`), mapped to the `PowerPart` id; the far end from the run id (`run-<fixture id>` names the fixture; `run-main` ends at the van's charging point). `PowerPart.kind` and `id` for the bay. Not `Run.from` and `Run.to`: those are display labels. A build with no power module still has its dc branches and the `run-main` feeder; it only lacks the battery bank's links. |
| Gauge, amps, fuse, voltage drop of a branch | `project.circuits` `Branch` (`gauge`, `amps`, `fuse`, `dropPct`) matched by `Branch.id` = `Run.id` |
| Length | `Run.ft` (= `Branch.oneWayFt`), never recomputed (the same rule `circuits()` follows) |
| Feeders between busbar and fuse block, inverter, DC-DC, controller | `OneLine.feeders`; ratings from `PowerPart` |
| The battery bank's main fuse, switch and shunt | `OneLine.battery` |
| Charging sources' fuses and the maker's connection page | `OneLine.charging` (`Feed`) |

**Written by hand, with a cite, only where the model can't say it:** terminal names ("input stud",
"+ post"), torque values, wire colour, and lug type. These live in the module's `detail` map (§11).
Each hand-written torque or terminal name carries a `Cite` from the maker's manual, registered in
`CITES`. A value with no source is not written (ADR-0010's rule for van numbers, applied here).

**Wire colour** follows a convention the owner picks (§13, question 1). Until then no colour is
shown.

**Sources** follow ADR-0008 (prices and links from the shared catalog; trusted stores) and the
wiring spec's `Cite` registry. Catalog ids for lugs, fuses and wire come from `data/catalog.csv`;
none is added by this spec.

**Consistency rule.** Every generated connection must match `circuits()`: same gauge, same fuse,
same length as the `Branch` and `Run` it comes from. A test over every sample fails if a
connection names a branch that doesn't exist or disagrees with it (§12).

## 5. Before power on

A per-step check for the electrical steps, shown as the last sub-step of the step and again at the
top of the Wiring page's rows (WS-10):

- **Polarity:** battery plus goes to the fuse and the busbar's positive side; minus to the shunt
  and the negative busbar. The figure shows both ends.
- **Every fuse in its holder with the right amps**, read from `Branch.fuse`; for the first
  power-up, every fuse stays out and goes in one at a time.
- **Meter readings to expect:** a short list, each with a "where to put the probes" line and the
  number to expect. Numbers come from the module's `detail` (battery voltage from the model's
  battery) or the maker's manual, with a cite. The `power-connect` text "The battery monitor reads
  13 V or more" is the existing example; HT-05 reuses the `power-connect` `check` text, then splits
  it into checks without changing its meaning.
- **The manual pages**, as `cite` links, open from each check.

Wording follows ADR-0023: "Checked against the published rules named on each line. Not an
inspection." The app says what the maker's manual asks. It never says a build is safe.

## 6. Priority order

Content is written module by module, in this order. Each group is its own tasks (§ tasks file) and
mergeable alone.

1. **Electrical:** `power-mount`, `power-connect`, solar, AC (shore inlet, inverter, panel), the
   fuse block, and the `wires` step.
2. **Roof and wall openings:** the roof fan (the worked example in §9), then the other holes: vents,
   windows, the shore inlet, cable glands.
3. **Plumbing, propane and the rest:** water, hot water, propane locker, heater, then every
   remaining module. Propane content (HT-12b) waits for the Propane slot and locker (HW-04,
   HW-05) and the safety rules and kit (WS-08a, WS-08b), which change the same steps.

**The rule for a module without content:** its steps keep today's flat `how` text, `check` and
`tools`; the sub-step view isn't offered; `buildDetailCoverage()` (HT-13) lists every step with no
authored detail so nothing is silently missing. A build is never blocked by a module with no
content.

## 7. Inside view of a part

Click a part in the 3D view to open its inside. Today the click only names it (`describe()`). The
inside view is for the parts a person has to open: the **power cupboard**, **fuse block**,
**battery box**, **water heater** and **galley**; first the power cupboard and fuse block (HT-07).

It shows:

- the parts inside (from `PartInfo.items` and `PowerPart`), each with its rating;
- the **terminals**, **wires** and **hoses** that reach it (from `Run` where `from` or `to` is the
  part, from `Fixture` ends, from `Branch`);
- **what connects to what**: for each terminal, the wire (gauge, length), the other end and the
  fuse.

**Built from** `Run`, `Fixture` and `PowerPart`, by extending `describe()` and `PartInfo`:

```ts
export interface Described { /* … */ inside?: Inside }
export interface Inside {
  title: string;
  parts: { id: string; label: string; rating?: string }[];
  links: Connection[];            // §4, the same type
}
export interface PartInfo { /* … */ inside?: boolean }   // marks a part that opens
```

Terminals the model doesn't know come from the module's `detail` (§11), with a cite.

**How inside views are drawn.** Both, in this order of build:

1. **A generated 2D schematic** (HT-06's figure component): boxes for parts, lines for wires, labels
   at both ends. It is HTML and CSS, works on a phone and costs no 3D. This is what ships first.
2. **A zoomed 3D crop** of the same part with the cupboard door and panels hidden, using the
   existing `seeThrough` behaviour and `spot()`. Built after the 2D figure, for the same parts.

A part with `inside` unset still only names itself, as today.

**Panel or full page** is an open question (§13, question 3). The plan assumes a panel over the
Build page on desktop and a full-screen sheet on a phone, and either way the Back button closes
it.

## 8. Systems as layers

A **system** tag on parts, runs and steps lets a person look at one system.

```ts
export type SystemId =
  | 'structure' | 'dc' | 'ac' | 'plumbing-fresh' | 'plumbing-grey' | 'plumbing-hot'
  | 'propane' | 'heat' | 'vent';
```

- **Reuse `RunSystem`** for runs and map it: `dc` and `main` to `dc`; `ac` to `ac`; `cold` and
  `fill` to `plumbing-fresh`; `hot` to `plumbing-hot`; `spk` to `dc`. One pure function
  `systemOfRun(run)`. No `RunSystem` is grey, so `plumbing-grey` comes only from part tags
  (below).
- **Add a part-level tag**: `Solid.system?: SystemId` and `PartInfo.system?: SystemId`, set by
  modules for the parts they place. An untagged solid is `structure`.
- **Steps** take the system of their module by default (`Step.system?`, overridable per sub-step
  with `HowStep.system`).

**On the Build page**, a "Systems" group in the Show panel with one toggle per system present in
this build (a system with no parts isn't listed):

- In 3D, parts of systems that are switched off **fade** (the `seeThrough` look); with "Only this
  system" they **hide**.
- Step text, the sub-step list, the parts and tools list and "Buy for this step" **filter** to
  the chosen system: a sub-step of another system is folded under "Other systems (n)".
- **With the existing four toggles:** `only` ("Only this step") and the systems filter combine
  with AND: only this step's parts, only of the chosen systems. `seeThrough` and `open` act as
  today inside what remains. `showAnchors` shows anchors of the chosen systems only.
- **Stored:** a `useState` in `BuildPage`, optionally kept in the browser's `localStorage` under
  its own key (ids only, like the purchases key in ADR-0020 and unlike the saved recipe of
  ADR-0014). **Never in a recipe** and never in a share link. Analytics carry the system id and
  nothing else.

## 9. Which picture for which sub-step

```ts
export interface Figure {
  kind: 'connection' | 'schematic' | 'drawing' | 'photo';
  /** Generated figures name what to draw; drawn ones name a file in the lazy chunk. */
  of?: string[];
  src?: string;
  caption?: string;
  cite?: Cite[];
}
```

| Sub-step kind | Picture | Generated or drawn |
|---|---|---|
| **Connect** (wire to a terminal) | 2D connection figure; plus 3D zoom on the two parts so the person sees where in the van | Generated from `Connection[]` (§4) |
| **Cut or drill** | 3D zoom on the spot, from `view`, with the marked outline; 2D only when a template or dimension drawing helps | 3D generated from `show`; the 2D template drawn once per module, cited |
| **Fasten** (screw, bolt, rivnut) | 3D with `@anchors:<type>` | Generated |
| **Seal** (tape, sealant, grommet) | 2D figure of the layers in order (flange, tape, screw, sealant), with the wait | Drawn once per module, cited |
| **Plumb** (hose, fitting, tank) | 3D with `@runs:<system>`; 2D schematic of the fittings in order | 3D generated; schematic generated from `Run` ends |
| **Mount** (a part on a board or wall) | 3D zoom with the part and its anchors | Generated |

A sub-step names what is visible through `show` (as today). `figure.of` only adds what `show`
can't say, for example the two terminals of a connection.

**Worked example: the roof fan** (`fan` step in `src/modules/vent.ts`). The existing four lines
become sub-steps:

1. *Mark the hole.* 3D from above (`view: 'top'`), `show: ['fan']`. Check from inside that no bow
   or wire is under it (already in the first `how` line). The hole's size and position come from
   the module, as today.
2. *Drill the corners from inside.* 3D zoom on the spot. Tools: `drill`, `step-drill`. Check: four
   holes, one per corner.
3. *Cut with a jigsaw and a metal blade, from the roof.* 3D from above; a 2D template of the cut,
   drawn once, cited. Tools: `jigsaw`, `metal-blades`, `ladder`.
4. *File the edge, prime it, let it dry.* Tools: `deburr`. Consumable: `rust-primer`, already in
   the catalog ("Bare edges of every hole you drill") and bought by the base module in step
   `clean` (`src/modules/base.ts`), so no new catalog row is needed. A `wait` with the drying time
   from the primer's label, cited. No time invented.
5. *Seal and fasten.* 2D layer figure: butyl tape under the flange, screws, lap sealant over every
   screw and the flange edge. Consumables: `butyl-tape`, `dicor` (both already in the module's
   `bom`). Tool: `caulk-gun`.
6. *Check.* "Hose test it before the ceiling goes in." (the existing `check`), with a figure that
   shows where water will show first.

The 12 V wire to the fan (`fan-power`, a fixture on a run) is an electrical `Connection` pulled
in the `wires` step, not in this one.

## 10. Layout

**Phone, 390 px.** One sub-step at a time. The **figure above the text**, then the text, then the
parts and tools for this sub-step, then the "before moving on" check, then a large **"Next ›"**
button inside thumb reach (44 px or more high, in the `.stepnav` bar's reach), and "‹ Back".
Selects stay 16 px and buttons 44 px (MW-03). It builds on `.stepnav` and the existing step
navigation, and stays inside ADR-0019's size budget: the sub-step view is a lazy chunk and the
step text appears before the figure and the 3D.

**Desktop.** The sub-step list stays beside the 3D view. The current sub-step is highlighted and
its `show` drives the 3D, as `spot()` does today. The figure sits above the sub-step's text in the
side panel.

**Links both ways.**

- **Build to Wiring:** a "Wiring diagram" link on the `wires` and `power-connect` steps (WS-10
  added it, to `#wiring`); HT-14 makes it open on the row for the connection the sub-step makes.
- **Wiring to Build:** each Wiring row links "Pulled in: step" to `#build/<step>` (WS-10,
  `src/components/OneLine.tsx`); HT-14 turns it into a "Do this step" link to the step and
  sub-step that makes the connection (`Branch.step`).
- Both use the existing `#wiring` and `#build` routes; the sub-step is already part of the Build
  address (`#build/<step>/<view>/<sel>/<n>`, built with `formatBuildHash`), not a new route.

## 11. Storage per module

Authored content lives next to each module's steps in a `detail` map:

```ts
// in a module, beside its steps
detail: {
  'power-connect': {
    1: { terminals: [...], torque: [...], order: 'last', cite: [...] },
    2: { /* … */ },
  },
}
```

- Keyed by **step id and sub-step index**, so changing prose doesn't lose the figure. The index
  is the 0-based place in the `how` list the module itself returns. A module whose list depends
  on its options (`power-connect` has a different number of lines per build) works out its
  indices in its own `build`. A test fails if a key names a step or index that doesn't exist.
- **`compose` merges** `detail` into the module's own `HowStep`s right after it pushes that
  module's steps, **before** other modules' `extend` lines, Ford's rules (`applyManual`), the
  finishes and the safety rules (`applySafety`, WS-08a) are appended. Those lines come after the
  module's own, so they never shift an index. The merge is generic (HT-01), so every content
  task uses it. The merge is `mergeDetail` in `src/howto/detail.ts`, called from the module loop
  in `compose` right after the module's steps are pushed. It reports a problem for a key that
  names a missing step or an index past the list; HT-04 does not add it. The generated parts (§4) are added after, so hand-written values never override
  a model number; a conflict fails a test.
- **Keep the `how` texts.** Read aloud plays recorded clips keyed by text, so a changed line goes
  silent until the owner runs `npm run voice`. Content goes into the new fields; a task that must
  change a line lists it in its PR.
- **Every figure and every number has a cite.** A figure with no `cite` fails the test.
- **`src/modules/power.ts`** is about 600 lines and carries the most electrical detail. HT-04
  splits the new content into `src/modules/power-detail.ts` (data only, no logic) and leaves the
  steps where they are, so the step diff stays small. It is tested with the existing module
  tests and `src/engine/compose.test.ts`, which composes every module in every van.

## 12. Size, analytics, tests, non-goals

- **Size.** The sub-step view, the figure component and the inside view are lazy chunks, aiming
  for 15 KB gzip each (the phone-performance target) and never over the `lazy` budget of 25 KB
  gzip in `scripts/budget.json` (ADR-0019; only the owner changes the budget). Every PR pastes the
  `npm run build` size table. Figures are inline SVG or HTML, no images.
- **Analytics.** A README Analytics row for every new event, as in the Compare tasks: for example
  `substep_next` (`step_id`, `index`), `inside_opened` (`part_id`), `system_layer` (`system`,
  `on`). No prices, names or recipe contents.
- **Tests.** Pure logic goes in new folders with tests first. `src/engine/compose.test.ts` stays
  green. Every generated connection matches `circuits()` (§4). Every module composes in every van.
  A step with no detail renders as today (a snapshot).
- **Non-goals.**
  - No video.
  - No change to wire sizing: `circuits()` stays as it is, and so does every module's wire pick.
  - No inspection or "passes code" wording (ADR-0023).
  - No editing of connections or fuses on the page: it is drawn from the build.
  - No new dependency and no image files for figures.
  - No new route: `#wiring` and `#build` only.

## 13. Owner's answers

The owner took every recommendation on 2026-12-09.

| # | Question | Options | Decision |
|---|---|---|---|
| 1 | Which wire colour convention? | A. Red for positive and black for negative, plus a named colour per 12 V circuit group. B. Red and black only. C. Match what the maker's cable comes in (the catalog's wire rows). | **B**, red and black only, to start. It matches what the catalog sells; a colour per circuit needs a source for each and can come later. |
| 2 | Who reviews torque values and the makers' figures? | A. The owner reads each cited page. B. mergecrew cites, the owner spot-checks the first group (HT-04). C. A licensed electrician reviews the electrical group before the app shows it. | **B**: mergecrew cites every value; the owner spot-checks the first electrical group (HT-04). **C** for HT-04 and HT-10 if the owner finds an electrician. The app never invents a torque. |
| 3 | Does tapping a part open a panel or a full page? | A. A panel over Build (a sheet on phones). B. A page with its own address. | **A**, a panel (a sheet on phones). Back closes it; no new route. |

## 14. Risks

| Risk | What stops it |
|---|---|
| A torque or terminal name is wrong | Every value has a `Cite`; none is written without one; the owner spot-checks (§13, question 2); wording rule of §5 |
| Hand-written and generated numbers disagree | The merge never overrides the model; a test fails on a conflict; every connection is checked against `circuits()` |
| Too much content at once | Content is per module, in the §6 order, with a coverage list; a module with none falls back |
| The phone sub-step view is too heavy | A lazy chunk aiming for 15 KB, within the 25 KB `lazy` budget; figures are HTML or SVG; the phone shot at 390 px is the acceptance test |
| Layers confuse the Show panel | They combine by one stated rule (§8); the four existing toggles keep their meaning |
| Copyright of maker's manuals | Cite page numbers and use our own words and our own figures; copy no tables or drawings |

## 15. Later, not in this plan

- Video or animated steps.
- A wire colour per circuit, once the owner picks a convention.
- Printing sub-steps in the binder ([print-binder.md](print-binder.md)).
- Automatic wire sizing (wiring spec, open question 2).
