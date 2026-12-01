# ADR-0002: The app is a framework: van profiles, swappable modules per slot, recipes

**Status:** Accepted — 2026-11-30.

## Context

It started as one hard-coded design for one Transit. The owner said the design "is going to
change like 100 times", disliked parts of it (the under-bed drawers), and wants other campers to
use the tool with their own van, picking parts and comparing prices.

## Decision

- **Van profile** (`src/vans/*.ts`): the bare steel shell of one van model, every number with a
  `source` (see ADR-0010).
- **Slots** (`SLOTS` in `src/engine/types.ts`): the parts of a build in evaluation order: floor,
  walls, vent, bed, underbed, water, galley, bathroom, climate, heat, hotwater, media, power,
  solar, audio, storage, electrical, plumbing.
- **Module** (`src/modules/*.ts`): one way to fill a slot. It declares options and returns steps,
  3D solids and surfaces, wire and pipe runs, fixtures, fastening points, shopping lines, cut-list
  parts, checks and power loads. Modules talk to each other only through `ctx`: the resolved
  dimensions, the bed geometry, and the fixtures and solids of modules earlier in slot order.
- **Recipe** (`src/recipes/index.ts`): a van id, a module id per slot, changed option values,
  swapped catalog items, steps done. Plain JSON, shareable.
- **compose** (`src/engine/compose.ts`) turns a recipe into a Project: dimensions, ordered steps,
  priced shopping list, checks, problems. Pages only render a Project.

## Consequences

- A new option is a new module or a new choice on an existing one; nothing else changes.
- `src/engine/compose.test.ts` composes every module in every van, so a module that breaks
  another van fails CI.
- Modules must not assume a Transit; they read the shell from `ctx.g`.

## Alternatives considered

- **Keep one design with many parameters.** Rejected: alternatives (open garage vs drawers,
  12V vs 120V AC) differ in structure, steps and parts, not just numbers.
