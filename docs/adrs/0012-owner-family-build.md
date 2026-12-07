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
| Van | Ford Transit T-250 High Roof cargo van (profile today: 148" high roof) | High roof so all four sleep inside. Amended 2026-12-03: the owner confirmed the T-250; Ford sells the passenger van only as a T-350, so this is a cargo van. Colour: Oxford White (Ford code YZ), a sample colour because the owner has no van yet; when a van is bought, its colour replaces it |
| Seats | Folding 2nd-row bench bed with belts (`bench-fold`) | Four belted seats; kids ride there. A cargo van has no factory bench or seat anchors, so the bench bolts through the floor with new holes and steel backing plates, a common conversion step (owner, 2026-12-03). The holes are checked from underneath first: Ford's fuel tank zone is under the bench |
| Sleeping | Fixed lower bed across the rear for two adults; lifting bunk above for two kids | Everyone inside; bunk lifts out of the way by day |
| Bed structure | Ledgers on pillars, beams, posts; rear post feet through the floor on steel plates | ADR-0005 |
| Front posts | Start at the bed frame | Ready-made water tanks fill the wheel wells (ADR-0009) |
| Water | Two NW Conversions 24 gal ready-made tanks over the wheel wells, fresh, 48 gal | Owner's choice; ready-made only (ADR-0009). 16" tall, so they fit under the bed ledgers |
| Under the bed | Kitchen slab at the rear doors plus drawers | Cook outside at the rear. The owner said they don't like the drawers: alternatives (open garage, drawer bank) exist and may replace it |
| Galley | Built counter on the driver side, 56" long, from the bed's front posts to the bench, over the driver tank: the tank stands in a cupboard at the counter's rear end, under a shelf on a wall cleat and a floor panel (nothing rests on the tank); then the sink, an upright fridge, and the family's portable stove on the counter. A 120V water heater sits under the sink (see Hot water below). The camp stove stays; its CO alarm comes from the safety kit (WS-08), since the propane CO alarm task (HW-05) is parked | Owner asked for a configurable galley (D5 = A: reach back over the tank rather than start past it). The counter stays at the bed, the tank's front-end fittings stay reachable through the cupboard door, and an upright fridge leaves a real sink cabinet. The family's camp stove is used on the counter when they cook inside, as well as outside on the rear slab |
| Hot water | A 120V tank water heater under the galley sink (`hotwater: water-heater-120v`). No propane, no rear shower | Owner pick, 2026-12-07 (ADR-0025, spec hot-water-and-propane §6.8). It runs on the 2,000 W inverter and is counted in the daily energy, and it feeds the sink's hot line. The owner picked the 120V variant, so the build has no propane locker, and a shower, if any, stays outdoors and is decided later (see Bathroom). The hot-water step has no voice clip yet |
| Storage | Overhead cabinets on both walls | Owner asked for cabinets and storage options |
| Bathroom | Toilet cabinet with a Porta Potti 565E (portable cassette) and a curtain. No indoor shower, no black tank: a shower, if any, is outdoors and decided later. Passenger side | Smallest bathroom that works for a family; the cassette is emptied at any toilet or RV dump station. Owner decision 2026-12-07 |
| Air conditioning | 12V rooftop unit (Velit 2000R default) | Cools on battery anywhere |
| Heat | VEVOR 2 kW diesel air heater under the bench, own small tank | Owner picked VEVOR; cheapest heater that works |
| Power | Two 300 Ah lithium batteries in the under-bed cupboard (ADR-0021), 50 A alternator charger, 2,000 W inverter | Sized for the AC and the 120V water heater (owner pick, 2026-12-07; the `inverter-size` check passes at 1,440 W on 2,000 W). Two batteries give 540 Ah usable against about 359 Ah a day with the heater, so the AC still runs all night (spec family-build-fixes §2, D2 = A). With 154 Ah a day back from solar and driving, the bank lasts 2.6 days off the grid, a warning the owner accepted for the 120V tank (ADR-0025 estimated about 2.7). It was 3.3 days with the 1,000 W inverter and no hot water |
| Solar | Three 100 W panels around the fan and AC | What fits on the roof |
| Media | 40" 12V TV that drops from the ceiling in front of both beds, behind the 2nd-row seats, hung 5" lower than a stock flip-down mount on a long-arm steel mount (Mount-It! MI-4225XL, rated 44 lb, over twice the TV's weight); four speakers and a subwoofer | Owner's request, wires pulled now. Owner (2026-12-07): keep the 40" and lower it. 5" is the smallest drop that clears the bunk's front edge from the lower bed lying down; 11" and more hits the upper bunk's view. Optional 3D-printed PETG/ASA fold latch, cable cover and bump pads carry no weight |
| Fan | MaxxFan Deluxe, cut before the ceiling | Runs in the rain |
| Floor | Foam in the rib valleys, foam board, plywood, glue-down vinyl | Quiet, warm, no screws into the steel |
| Sound | Butyl deadener on the walls (about a third of each panel), the floor (about 60%) and the whole top and inboard face of the wheel tubs | Owner asked for the floor and wheel wells too (ADR-0013) |

## Consequences

- Prices and checks for this build are the reference budget; keep the sample passing its
  checks or say in its blurb what fails and why.

## Alternatives considered

Recorded per part in the other ADRs and in the modules' alternatives (Setup page).
