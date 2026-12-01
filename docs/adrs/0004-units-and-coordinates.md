# ADR-0004: Inches, and one coordinate system everywhere

**Status:** Accepted — 2026-11-29.

## Decision

- Inches everywhere, shown as shop fractions to the nearest 1/8 (`fmtIn`).
- `x` runs across the van, driver side negative. `h` is height above the finished floor. `d` is
  depth forward from the inside face of the closed rear doors.
- Van profiles hold bare-steel numbers; compose subtracts the floor, wall and ceiling build-up to
  get finished dimensions (`Params`).
- Step text gives heights for layout marks above the bare steel floor, because the floor isn't in
  yet; everything else is above the finished floor.

## Consequences

- Never hard-code a dimension in a view or page; it comes from a van profile or a module option.
- Three.js gets `z = -d`; that conversion lives only in `src/scene/Scene.tsx` (`V`).
