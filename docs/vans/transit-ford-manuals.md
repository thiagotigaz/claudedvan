# Ford Transit: what Ford's upfit manuals say (all Transit bodies)

Read on 2026-12-02 from Ford's own PDFs. Profiles that use it: `transit-130-lr`, `transit-130-mr`,
`transit-148-lr`, `transit-148-mr`, `transit-148-hr`, `transit-148el-hr` (and `transit-trail-148-hr`,
which Ford's 2020 and 2021 books don't cover; see the end). Rules: ADR-0010.

## The documents

Ford publishes both on its upfit publications page, https://www.fordpro.com/en-us/upfit/publications/
(opens in a browser; automated fetches get 403). `fordbbas.com`, the address printed in the PDFs, now
serves an unrelated site: do not use it.

| id | document | edition | pages used |
|---|---|---|---|
| BBLB20 | Ford Transit Body Builder Layout Book | MY2020, CHLC14-000000-BBLB-AA-01, last revision 2020-12-28 (ECN/8) | p. 19 (English units), p. 20 (metric) |
| BBLB21 | Ford Transit Body Builder Layout Book, "updated weights" | MY2021 | p. 19: same cargo figures as MY2020 |
| BEMM | Ford Transit 2020 Body and Equipment Mounting Manual, North America (FNA) | published 12/2020 | pp. 9, 51-52, 73, 78-79, 130-132, 141, 146, 148-149, 162-164, 169 |

The PDFs are copyrighted, so they stay out of git: keep local copies in `docs/vans/manuals/`
(gitignored). Only the numbers, with page references, are written here.

## Cargo dimensions (BBLB20 p. 19, "Cargo Capacity", Transit Van columns)

Ford's wheelbase names: **Medium** = 130", **Long** = 148", **Jumbo** = 148" extended (EL). The table
lists the passenger wagon first; its figures (for example 59.8" rear door, 53.7" between wheelhouses)
are not the cargo van's.

| code | Ford's label | 130 LR | 130 MR | 148 LR | 148 MR | 148 HR | 148 EL HR | profile key |
|---|---|---|---|---|---|---|---|---|
| H505 | Cargo Height Maximum | 56.9 | 72.0 | 56.9 | 72.0 | 81.5 | 81.5 | `heightBare` |
| W201 | Cargo Width Between Wheelhouse | 54.8 | 54.8 | 54.8 | 54.8 | 54.8 | 54.8 (1392 mm)¹ | `wellsBare` |
| W203 | Rear Cargo Door Opening Width | 61.7 | 61.7 | 61.7 | 61.7 | 61.7 | 61.7 | `doorOpening` |
| L508 | Side Cargo Door Opening Width, Sliding | 51.2 | 51.2 | 51.2 | 51.2 | 51.2 | 51.2 | `slideWidth` |
| H202 | Rear Cargo Door Opening Height | 49.5 | 64.9 | 49.5 | 64.9 | 74.3 | 74.3 | not a profile value |
| H508 | Side Cargo Door Opening Height | 49.6 | 63.0 | 49.6 | 63.0 | 63.0 | 63.0 | not a profile value |
| L202 | Cargo Length (at Floor) | 126.0 | 126.0 | 143.7 | 143.7 | 143.7 | 172.2 | not a profile value |
| L204 | Cargo Length (at Belt) | 115.9 | 115.9 | 133.6 | 133.6 | 133.6 | 162.0 | not a profile value |

¹ The inch row leaves the EL cell blank; the metric row (p. 20) gives "1392 / 1154" mm, and 1154 mm is
the dual rear wheel van. All values are inches.

Notes:
- `heightBare` in the profiles is "floor rib tops to roof bows". Ford's H505 is the maximum cargo
  height. The two can differ by the depth of a roof bow, so the profile uses Ford's figure as `spec`
  and the note asks the owner to measure under a bow.
- The MY2021 book (p. 19) repeats every cargo figure above. Model years after 2021 were not read.

## Drilling: where not to

- **Boron steel: never drill or weld** (BEMM p. 9 and p. 146, figure E184299). On the van body these
  are the A pillar and the front of the roof rail, the B pillar, and the top of the rear corner pillar
  at the rear door frame; under the floor, the front longitudinal rails and cross members.
- **Floor** (BEMM p. 148, figure E185647C, standard 25.1 gal / 95 L tank). A no-drill zone over the
  fuel tank and its filler. Measured along the van from the B pillar centre line: from 40" in front of
  it (K 32" + J 8") to 63" behind it (H 8" + G 55"), 103" long (F). Across the van: from 5" on one side of
  the centre line (E) to 25" further across (C), and the filler strip at the B pillar reaches a further
  20" (D) to the driver's side sill. The front axle centre line is 50" ahead of the B pillar (A). Which
  side E lies on is read from the drawing, not from the table: check from underneath.
  With the 30.5 gal / 115 L extended range tank (p. 149) the zone is 119" long (G 71"). Ford: use drill
  stops and shields, never point fasteners down toward fuel parts, and use acorn nuts.
- **Walls and roof** (BEMM p. 52, figures E188484 left and E188486 right side, long wheelbase high roof):
  wiring runs along the top of the side walls under the roof rail, along the lower wall above the
  floor and over the wheel arch, and up the pillars beside the rear doors and the sliding door. Check
  these before any screw for cladding, furring strips or racking, self-tapping screws included.
- **Dash panel** (BEMM p. 51): three places for extra wires through the dash; added bundles at most
  1/4" (6 mm). Every pass-through in sheet metal gets a sealed grommet with windscreen sealer, never
  tape or adhesive alone. Keep wires 0.4" (10 mm) from fixed parts, 9.8" (250 mm) from the exhaust and
  1.2" (30 mm) from moving parts, and never along the ABS or traction control wiring.

## Mounting points

- **Racking and furniture** (BEMM pp. 162-163, figure E192242): Ford's recommended fixing points are a
  row along the top of each side wall and a row along the lower wall above the floor (a medium roof
  van is drawn; a low roof van lacks the rearmost top one). **The upper fixings are not structural: 30 kg
  (66 lb) at most.** Frames must be rigid, self-supporting and bolted through the floor with
  reinforcement underneath. Bolts must reach the body through the lining with spreader plates. No load
  may hang on the lining alone. Use a cross brace between roof bows to keep stress off the upper sides.
- **Tie-down D rings** (BEMM p. 164, figure E175810) along both walls at floor level, ahead of, beside and
  behind the wheel arches. Ford lists them as extra fixing points.
- **Plywood lining** (BEMM p. 169): 3/8" (9 mm) for the floor, 1/4" (6 mm) for walls and doors, water and
  boil proof, pre-drilled, a floor with no joints. Ford says not to drill the floor to hold the floor
  panel; use the existing lashing points. Linings on the doors may need the hinges reinforced.
- **This build's bunk posts** bolt through the floor with steel backing plates, which matches p. 162
  ("bolted through the floor, use reinforcements on the underfloor"). Before drilling, check each hole
  against the floor zone above and from underneath; the owner's rule already says so.

## Upfitter power: CCP1 and CCP2 (BEMM pp. 130-131)

- Both Customer Connection Points sit **on the driver's seat pedestal, under a cover** (move the seat
  forward to reach it).
- **CCP1: 60 A**, M5 stud, 2.6-3.6 ft lb (3.5-4.5 N·m). Every van has it.
- **CCP2: 175 A**, M8 stud, 8.85 ft lb (12 N·m), with load shedding. Only twin-battery vans and some
  SVO options have it; otherwise order kit KU5T-14D089-B through a Ford dealer.
- Disconnect the battery ground before connecting. Never wire one load to both CCPs.
- **A house battery** (BEMM pp. 78-79): anything over 60 A, which Ford assumes for a camper, must be
  switched by CCP2, Ford's Programmable Battery Guard (200 A) or a relay driven by the load-shedding
  signal. Do not feed a third-party battery from CCP1. Above 175 A (up to 250 A peak) the battery's
  6 mm stud is allowed only with a load-shed relay. A continuous load's fuse must not exceed the
  alternator rating. Supplemental chargers connect straight to the third-party battery. With the
  engine running, system voltage must stay above 13.0 V.
- **Connections** (BEMM p. 73): self-locking crimp hex nuts on high-current studs (no split or nylon
  lock washers), one eyelet per stud where possible and never more than two. No voltage boosters on
  the alternator.
- **Grounds** (BEMM p. 141): only the Ford ground points in figure E185976.
- **Upfitter switches** (BEMM p. 132): four dash switches, 20, 20, 40 and 40 A; Aux 1-3 on ignition,
  Aux 4 with the engine running. Water heaters and inverters must use ignition or engine-run feeds,
  not always-on ones.

## In the app

`src/vans/fordTransitManual.ts` carries these rules for the six Transit profiles (`manual` in each
profile). The build adds each rule, with its page, to the step it belongs to (strip, layout, rivnuts,
wires, power-connect, floor-ply, cabinets, heater-holes, posts), tapes out the fuel tank zones at
layout, adds Ford's drilling care to every step whose floor holes fall in a zone, and the check
"Floor holes clear of the fuel tank" lists them. The zones are placed from the front edge of the
sliding door opening as the B pillar center line, which puts them about 2" further back than Ford's,
on the safe side.

## Transit Trail

The Trail (2023 and later) is not in the MY2020 or MY2021 books. Its profile stays `estimate`; the
regular 148 high roof figures above are the likely values, unconfirmed for the Trail.
