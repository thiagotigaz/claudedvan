# ADR-0009: Ready-made water tanks over the wheel wells; front posts start at the bed

**Status:** Accepted — 2026-12-01. Amends ADR-0005 for the front posts. Tank straps amended by ADR-0021 (tanks held by what surrounds them).

## Context

The owner decided to keep fresh water in tanks over the wheel wells. A first version modeled
custom-made tanks shaped around the wheel tub with a pocket for each front bed post. The owner
then ruled: **only ready-made tanks**, and adapt the project to them.

## Decision

- The `water` slot (`src/modules/water.ts`) offers ready-made tanks only, as models with their
  real sizes (`TANK_MODELS`): NW Conversions 24 gal Transit tank (44 1/2" x 12 1/2" x 16", the
  default: shaped for the Transit wheel well), TORVA 20 gal (cheaper, Amazon), TORVA 33 gal (most
  water, but 20" tall: it fails under a bunk build's ledgers), and a plain 20 gal rectangular tank
  that stands ahead of the wheel well. Each side picks fresh, grey or none and a model. The same
  tank is sold by several stores; the catalog lists them in one Group (ADR-0008). No custom-made
  tanks.
- A wheel-well tank is centered over the tub, back to the wall, on a 1/2" foam pad, and strapped
  for 20 times its full weight (superseded by ADR-0021: the tank is boxed in by stops, not strapped). A check compares the tub with the tank's arch; arches the makers
  don't publish are flagged to measure before buying.
- A ready-made tank has no post pocket, so the front bunk posts start at the bed: they stand on a
  steel angle on the front face of the front bed beam and bolt to it with two 3/8" carriage
  bolts. The bunk's load goes post, beam, ledger, pillar. Only the rear posts go through the floor.
  (`frontPostsOnBed` in `Params`; the bunk's "Front posts stand on" option; a water module sets it.)
- Everything near the wheel wells adapts to the tank's real footprint: the water module sets
  `tankDepth`, and the under-bed carcass narrows to clear it (`g.under.half`); the electrical bay
  ends where the tank starts; the bathroom starts past the tank's front end. The family build's
  galley is shortened to start past the driver tank.
- The floor module builds no wheel-well boxes when tanks are picked; the tubs stay bare with
  their deadener.

## Alternatives considered

- **Custom tanks with a post pocket.** Rejected by the owner: ready-made only.
- **Tanks under the van.** Possible later as another module; not the owner's choice.
