# ADR-0027: Build steps open into cited sub-steps, connections and inside views come from the model where it can say them, and system layers are a view setting

**Status:** Proposed — 2026-12-07. Becomes Accepted when the owner approves the plan. Builds on
ADR-0008 (sources), ADR-0010 (van numbers need a source), ADR-0016 (status in issues), ADR-0019
(phone budgets) and ADR-0023 (rules are cited, not inspected). Spec:
[`specs/build-how-to.md`](../specs/build-how-to.md). Tasks:
[`specs/build-how-to-tasks.md`](../specs/build-how-to-tasks.md).

## Context

A Build step today is a short list of lines (`Step.how`), a one-line `check` and a list of tools.
Sub-steps can already point the 3D view (`show`, `view`) and carry a source (`cite`). That is
enough to say what to do. It is not enough to do it with a drill in one hand: there is no part
list per sub-step, no picture that fits the job, and for the electrical steps no answer to "which
wire goes on which terminal, in which order". The wiring spec left wire colours and
terminal-by-terminal diagrams out on purpose and listed them under "Later". Clicking a part in 3D
only names it.

The owner asked (2026-12-06) for every step to open into ordered sub-steps with the right picture,
for connection diagrams and a check before power on, for work to start with electrical, then roof
and wall openings, then plumbing and propane, for a part's inside to open when it is tapped, for
systems to show as layers, and for it to work on a phone and on a desktop.

Two things make this risky:

- **Hand-written wiring numbers can disagree with the model.** `circuits()` already works out wire
  size, amps, fuse and drop for each run. A second set of numbers typed into step text would
  drift.
- **Torque values, terminal names and wire colours are not in the model.** They come from the
  makers' manuals, and a wrong one is worse than none.

## Decision

1. **Steps keep `how`; sub-steps gain optional fields** (`parts`, `tools`, `consumables`, `check`,
   `figure`, `connect`, `wait`, `system`) on `HowStep`. A step with none of them shows exactly what
   it shows today. A module without detail falls back to the flat `how`.
2. **Connections and inside views are generated from the model where it can say them** (ends from
   `Branch.from`, the run's fixture and `PowerPart`, gauge, amps and fuse from `circuits()` as
   `compose` stores it in `project.circuits`, length from `Run.ft`) **and
   hand-written, with a cite, only where it can't** (terminal names, torque, wire colour, lug
   type). A hand-written value never overrides a model number; a test checks every generated
   connection against `circuits()`.
3. **A value with no source is not written.** Every figure and every number carries a `Cite`
   (ADR-0008, ADR-0023). The wording stays "checked against the published rules, not an
   inspection".
4. **System layers are a view setting, not recipe data.** A `system` tag on parts, runs and steps;
   the choice lives in `BuildPage` state, optionally in `localStorage`, and never in a recipe or a
   share link.
5. **Authored content lives in a `detail` map next to each module's steps**, keyed by step id and
   the index in the module's own `how` list, and merged before other modules, Ford's rules, the
   finishes and the safety rules append their lines. `src/modules/power.ts` keeps its steps and
   reads its detail from a data-only `power-detail.ts`.
6. **Electrical first**, then roof and wall openings, then plumbing, propane and the rest. A
   coverage check lists the steps with no detail.
7. **The sub-step view, the connection figure and the inside view are lazy chunks**, aiming for
   15 KB gzip each and within the `lazy` size budget (ADR-0019), drawn as HTML and SVG with no
   new dependency and no image files.
8. **No new route.** Sub-steps extend the Build address; links to and from the Wiring page use
   `#build` and `#wiring`.
9. **No change to wire sizing.** `circuits()` stays as it is.

## Consequences

- `HowStep` grows and `Step` and `Solid` gain an optional `system`; every existing module compiles
  unchanged. `compose` merges a module's `detail` into its sub-steps.
- Content is a large authoring job. It is split per module and per PR, with a coverage list so
  nothing is silently missing, and the owner spot-checks the first cited electrical values.
- Three questions stay open for the owner: the wire colour convention, who reviews torque values
  and maker figures, and whether tapping a part opens a panel or a page. The tasks avoid each
  until it is answered (no colour shown, values cited, a panel assumed).
- Analytics gains `substep_next`, `inside_opened` and `system_layer`, each with a README row.
- The wiring spec's non-goal and "Later" line about wire colours and terminal diagrams now point
  here.

## Alternatives considered

- **Write sub-steps as longer text in `how`.** No engine change, but no per-sub-step parts or
  pictures, and numbers typed into prose drift from `circuits()`.
- **Store layers in the recipe.** A saved or shared build would then carry a viewing choice, and
  share links would grow. A view setting costs nothing to share.
- **A separate "Wiring how-to" page for connections.** One more route and a second place to keep
  in step; the connection belongs in the step that makes it, with a link both ways to the Wiring
  page.
- **Video or photos for each step.** Large, hard to keep right as the models change, and a poor fit
  for the phone size budget.
- **Estimate torque values and terminal names.** Faster, but a wrong number in a wiring step is
  worse than a missing one; every value needs a source.
