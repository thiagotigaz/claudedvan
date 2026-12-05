# ADR-0012: The owner's own build: what is picked and why

**Status:** Accepted — 2026-12-01. Changes often; update this file in the same PR as the recipe
(`family-four-transit` in `src/recipes/index.ts`).

## Context

The reference build is a camper for a family of four (two adults, two kids) on weekend trips,
from a used Ford Transit T-250 High Roof cargo van, with a target of about $40,000 including the van. It
assumes a garage, a handy builder and a 3D printer. Everything in this file came from the owner.

## Decision

| Part | Pick | Why |
|---|---|---|
| Van | Ford Transit T-250 High Roof cargo van (profile today: 148" high roof) | High roof so all four sleep inside. Amended 2026-12-03: the owner confirmed the T-250; Ford sells the passenger van only as a T-350, so this is a cargo van |
| Seats | Folding 2nd-row bench bed with belts (`bench-fold`) | Four belted seats; kids ride there. A cargo van has no factory bench or seat anchors, so the bench bolts through the floor with new holes and steel backing plates, a common conversion step (owner, 2026-12-03). The holes are checked from underneath first: Ford's fuel tank zone is under the bench |
| Sleeping | Fixed lower bed across the rear for two adults; lifting bunk above for two kids | Everyone inside; bunk lifts out of the way by day |
| Bed structure | Ledgers on pillars, beams, posts; rear post feet through the floor on steel plates | ADR-0005 |
| Front posts | Start at the bed frame | Ready-made water tanks fill the wheel wells (ADR-0009) |
| Water | Two NW Conversions 24 gal ready-made tanks over the wheel wells, fresh, 48 gal | Owner's choice; ready-made only (ADR-0009). 16" tall, so they fit under the bed ledgers |
| Under the bed | Kitchen slab at the rear doors plus drawers | Cook outside at the rear. The owner said they don't like the drawers: alternatives (open garage, drawer bank) exist and may replace it |
| Galley | Built counter on the driver side, 42" long, starting past the driver tank: sink, upright fridge, no stove | Owner asked for a configurable galley. The family cooks outside on the rear slab with the camp stove, and an upright fridge leaves a real sink cabinet in a 42" counter |
| Storage | Overhead cabinets on both walls | Owner asked for cabinets and storage options |
| Bathroom | Toilet cabinet with a cassette toilet and a curtain, passenger side | Smallest bathroom that works for a family; wet bath kept as an option |
| Air conditioning | 12V rooftop unit (Velit 2000R default) | Cools on battery anywhere |
| Heat | VEVOR 2 kW diesel air heater under the bench, own small tank | Owner picked VEVOR; cheapest heater that works |
| Power | 300 Ah lithium, 50 A alternator charger, 1,000 W inverter | Sized for the AC; one battery doesn't give a full night of AC (open question, BACKLOG) |
| Where the batteries go | In a vented cupboard under the bed that takes the place of the driver-side aisle drawer; the fuse block and DC-DC charger stay in the wall bay, joined by a short fused 2/0 pair | The water tanks leave the wall bay too short for the batteries (ADR-0021, `lifepo4-12v.place`). Amended 2026-12-05 |
| Solar | Three 100 W panels around the fan and AC | What fits on the roof |
| Media | 24" 12V TV that drops from the ceiling in front of both beds, behind the 2nd-row seats; four speakers and a subwoofer | Owner's request, wires pulled now |
| Fan | MaxxFan Deluxe, cut before the ceiling | Runs in the rain |
| Floor | Foam in the rib valleys, foam board, plywood, glue-down vinyl | Quiet, warm, no screws into the steel |
| Sound | Butyl deadener on the walls (about a third of each panel), the floor (about 60%) and the whole top and inboard face of the wheel tubs | Owner asked for the floor and wheel wells too (ADR-0013) |

## Consequences

- Prices and checks for this build are the reference budget; keep the sample passing its
  checks or say in its blurb what fails and why.

## Alternatives considered

Recorded per part in the other ADRs and in the modules' alternatives (Setup page).
