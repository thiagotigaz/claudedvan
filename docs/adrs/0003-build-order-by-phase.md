# ADR-0003: Every part belongs to a step; steps sit in fixed phases

**Status:** Accepted — 2026-11-30.

## Context

The owner asked to see the build step by step, "everything built in order": insulation, wires,
speaker wire, electrical, plumbing before the walls close; the walls closed before the bed frame.
A wire forgotten before the panels costs a weekend.

## Decision

- Phases are fixed and ordered: `prep`, `floor`, `rough` (walls open), `close`, `furniture`,
  `finish` (`PHASES` in `src/engine/types.ts`).
- Every step has a phase, an `order` inside it, and the step ids it `needs`. Steps from different
  modules interleave by phase then order. compose reports any step that needs a later one.
- Every 3D box, run, fixture, fastening point and shopping line names the step that builds or
  buys it. Things hidden later carry `until`; wall and ceiling layers carry `layer`.
- Modules may add instructions to another module's step with `extend` (e.g. each module adds its
  own marks to the `layout` step).
- Shared step ids other modules depend on: `layout`, `floor-insulate`, `floor-ply`,
  `floor-vinyl`, `wells`, `rivnuts`, `insulate`, `wires`, `rough-check`, `furring`,
  `wall-panels`, `ceiling-panels`.
- Each instruction can point at what it is about (`HowStep.show`); the Build page labels and
  animates those parts, and the voice-over reads the text (ADR-0011).

## Consequences

- Tests assert the order that matters for the van: runs before panels, floor holes before the
  floor, posts after the walls close, and every `show` token names something real.

## Alternatives considered

- **A free dependency graph without phases.** Rejected: modules written by different people
  could create cycles or put wiring after the panels without anyone noticing.
