# ADR-0028: Modules declare moving parts closed, with a travel; views slide them without composing again

**Status:** Proposed — 2026-12-06. Spec: [moving-parts.md](../specs/moving-parts.md).

## Context

The owner, on 2026-12-06: Setup only shows the van from above, the under-bed options look the same
from there, and nothing shows a drawer pulled out. They want to see it from the rear doors, and to
click a drawer on Setup and on Build and watch it slide open and closed.

Today "open" is one boolean passed to `compose`. Each module decides what to pull out when it is
true, and pulls one drawer per row by a guessed `0.75 × length` so that "both states show". The
Build page's "Slab and drawer out" checkbox composes the whole build again, so parts jump instead of
sliding, and nothing can open one drawer at a time.

## Decision

- **A module adds every moving part closed** and declares it as a `Mover`: an id, a label, its step
  and a **travel** in inches along x, h and d, with a `source` like van numbers. Every box that moves
  with it carries the mover's id (`Solid.mover`).
- **Views move parts; `compose` doesn't.** A view draws a mover's boxes shifted by
  `fraction × travel`, `fraction` from 0 to 1, through one helper (`placed`). Opening, closing and
  sliding never compose the build again. The `open` option of `compose` is removed once nothing
  uses it.
- **Travel comes from the hardware.** A full-extension slide moves the part its own length, so a
  drawer's travel is its slide's length from `slideFor`; the slab keeps its option. Anything else is
  `estimate` with a note. No guessed fractions.
- **Every slide-out part is a mover,** not one per row; showing open and closed side by side is a
  view's choice.
- **Setup gets a rear-doors elevation** computed from the solids (`elevation()`, the twin of
  `layout()`), not a hand-drawn view, so every under-bed option draws itself.
- **Only slides in this decision.** Hinged parts need a pivot and an angle; they get their own
  decision when planned. The bunk lift keeps its `t` slider.

## Consequences

- One description of how a part moves serves the plan, the rear view, the 3D and a clearance check.
- Animation is cheap: the 3D eases a group's position and redraws only while something moves.
- Modules must tag every box that moves with a part; a test catches a front left behind.
- "Open" stops being a build setting and becomes view state, so it isn't in the share link or a
  saved build.

## Alternatives considered

- **Keep the `open` boolean and animate between two composed builds.** Every frame or every state
  would compose again, and still no per-drawer control.
- **A fraction per mover passed to `compose`.** Correct, but each tap would compose the whole build
  and rebuild every mesh; too slow on phones (ADR-0019).
- **Reuse the hand-drawn `RearView` on Setup.** It only knows the kitchen-slab layout, so it can't
  tell the under-bed options apart, which is the point.
