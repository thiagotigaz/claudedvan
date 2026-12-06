# ADR-0007: One electrical bay, home runs, wires high, water low, cross under the floor

**Status:** Accepted — 2026-12-01.

## Decision

- Every wire starts at one electrical bay (behind a wheel well, side configurable) and runs alone
  to its fixture: easy to find, fuse and change. Wires leave the bay inside a hollow pillar, so
  no screw into the bed or a panel can reach them, then run in a chase high on the wall
  (40" by default) and cross to the other wall over the ceiling, never under the floor.
  Amended by ADR-0021: still one wall bay for the fuse block and the chargers, plus an optional
  power cupboard under the bed that holds the batteries and the inverter; a fused 2/0 pair joins
  the two under the bed deck, never under the floor.
- Water runs low on the tank's side, rises over the wheel well only where it must, and crosses
  the van only in a rib valley under the floor, laid in the floor phase before the foam.
- Modules ask for power or water by publishing fixtures (`system`, `cable`); the electrical and
  plumbing modules route to whatever was asked for.
- Nothing is fixed on the sliding door opening (`g.shell.slider`); a build-wide check fails if it is.
- Every run is pulled, labeled at both ends, continuity- and pressure-tested and photographed in
  `rough-check` before any panel goes on.

## Alternatives considered

- **Daisy-chained circuits.** Less wire, but harder to troubleshoot and fuse; rejected for a
  rough-in that must last without opening the walls.
