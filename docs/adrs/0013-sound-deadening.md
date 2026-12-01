# ADR-0013: Sound deadener on the walls, floor and wheel wells

**Status:** Accepted — 2026-12-01.

## Context

The owner asked for sound deadening on the floor and the wheel wells, not only the walls. Road
noise in a van comes mostly through the floor and the wheel tubs. Butyl deadener only sticks to
bare, clean steel, so it has to go on before the floor layers, the wheel-well boxes or tanks, and
the insulation.

## Decision

One prep-phase step, `deadener` (walls module), after `clean` and before anything covers the steel:

- **Walls and rear doors:** a patch on each panel between pillars, about a third of the panel.
  More only adds weight; the goal is to stop the panel ringing.
- **Floor:** a 16" x 18" patch on each flat panel between the ribs, about 60% of the floor, rolled
  hard into the valleys. It sits under the floor foam (`until: 'floor-insulate'`).
- **Wheel wells:** the whole top and the inboard face of each steel wheel tub, the loudest panels
  in the van. Covered later by the wheel-well box or tank (`until: 'wells'`).
- Product: Kilmat 80 mil butyl, bought by the 36 sq ft box; the module computes the area
  (walls, floor, tubs) and the number of boxes. Swappable in the catalog group.
- Deadener patches and layout marks are flat on the steel, so they don't count as obstacles for
  other modules' clearance checks (`ctx.solids` leaves them out).

## Consequences

- About 70 sq ft in the family Transit build: two boxes.
- The floor patches add a little height under the foam; at 80 mil it fits within the rib height.

## Alternatives considered

- **Full coverage everywhere.** Rejected: twice the weight and cost for little more quiet;
  30% on walls and about 60% on the floor is the usual balance.
- **Spray deadener.** Messier in an enclosed van, and harder to keep off threads and rivnut holes.
