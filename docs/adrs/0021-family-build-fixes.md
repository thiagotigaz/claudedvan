# ADR-0021: A power cupboard under the bed, and water tanks held by what surrounds them

**Status:** Proposed — 2026-12-03. Plan: [`specs/family-build-fixes.md`](../specs/family-build-fixes.md).
Amends ADR-0007 (one electrical bay) and ADR-0009 (tank straps) if the owner picks D1 = A and
D4 = A. If the owner picks otherwise, the matching half of this ADR is withdrawn.

## Context

The owner's family build has two problems that the current rules can't solve.

**The electrical bay is too small.** ADR-0007 puts every electrical part in one bay behind a rear
wheel well. Since the ready-made tanks (ADR-0009) reach 4 1/4" past the tub, the bay in the Transit
148 is 8 1/4" wide, 16 3/4" long and 16 1/4" tall. One 300 Ah battery, the inverter, the DC-DC
charger and the amplifier need 35 1/4" of it (#67), and a full night of air conditioning needs a
second battery (#68). No battery size, side or tank model fixes it.

**The tank straps don't hold what they claim.** ADR-0009 straps each tank for 20 times its full
weight: 8 coil straps per tank, each screwed inboard into the floor plywood. The floor plywood is
glued to foam glued to the steel (no screws into the steel, by design), so the load path ends in a
glue line and more straps add no strength (#89). Meanwhile the tank already sits between the wall,
the under-bed carcass side (1/4" away) and the bed ledger (3/4" above it).

## Decision

**Power.**

- A build may split the electrical system in two places: the **bay** on the wall, where every home
  run still starts (fuse block, DC-DC charger, and parts other modules add), and a **power
  cupboard** inside the under-bed carcass, for the heavy-current parts: batteries, class T fuse,
  battery switch, shunt, busbars and inverter.
- One fused 2/0 pair joins them, under the bed deck and between the beams: above the floor, never
  under it, and never through a wall panel.
- Battery straps anchor to the cupboard's frame, which is part of the bed structure, not to the
  floor plywood alone.
- The bay alone stays the default; the cupboard is a module option a recipe picks.

**Water tanks.**

- A tank is held by stops in every direction, each fixed to something anchored to the van's steel
  through rivnuts in the pillars (ADR-0005): the wall outboard, the under-bed carcass or a cleat
  inboard, the bed ledger above, and a 2x4 end cleat at each end bolted to an M8 rivnut in the
  nearest pillar. Straps (the maker's, where included) keep the tank seated; no crash load is
  counted on a fixing that ends in the floor plywood.
- The tank check names each stop and fails when a direction has none.

## Consequences

- ADR-0007's "one electrical bay" becomes "one bay where every run starts, plus an optional
  power cupboard". ADR-0009's "strapped for 20 times its full weight" becomes "held by stops".
  When this ADR is accepted, those two ADRs get a one-line pointer here in the same PR as the code.
- The family build loses one under-bed drawer (the owner doesn't like them, ADR-0012) and gains
  room for two 300 Ah batteries.
- About $130 less in tank straps; two more M8 rivnuts per tank.
- Builds without an under-bed module keep the bay only, and their checks say when it is too small.

## Alternatives considered

- **A second board behind the other wheel well.** The inverter cable crosses the van: about 8 ft
  each way at about 93 A, and the parts end up split across two walls.
- **Rated straps to new floor anchors through the steel.** Strong, but four more holes per tank
  with backing plates, checked from underneath, and new catalog rows to research first.
- **Keep the coil straps.** They look strong; the anchor isn't.
