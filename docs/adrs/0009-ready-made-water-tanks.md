# ADR-0009: Ready-made water tanks over the wheel wells; front posts start at the bed

**Status:** Accepted — 2026-12-01. Being built (BACKLOG). Amends ADR-0005 for the front posts.

## Context

The owner decided to keep fresh water in tanks over the wheel wells. A first version modeled
custom-made tanks shaped around the wheel tub with a pocket for each front bed post. The owner
then ruled: **only ready-made tanks**, and adapt the project to them.

## Decision

- The `water` slot offers ready-made tanks only (for example Agile Offroad's Transit wheel-well
  tanks, about 44 1/2" x 12 1/2" x 16", 20 to 25 gal, which reach about 4" inboard of the tub
  and cover its top), sold on the trusted stores or, for Transit-specific tanks, the maker's site
  (ADR-0008). No custom-made tanks.
- A ready-made tank has no post pocket, so the front bunk posts start at the bed: they stand on a
  steel angle on the front face of the front bed beam and bolt to it with two 3/8" carriage
  bolts. The bunk's load goes post, beam, ledger, pillar. Only the rear posts go through the floor.
  (`frontPostsOnBed` in `Params`; the bunk's "Front posts stand on" option; a water module sets it.)
- Everything near the wheel wells adapts to the tank's real footprint: the under-bed carcass
  narrows if the tank reaches inboard, and the galley, bathroom and electrical bay move clear of it.

## Alternatives considered

- **Custom tanks with a post pocket.** Rejected by the owner: ready-made only.
- **Tanks under the van.** Possible later as another module; not the owner's choice.
