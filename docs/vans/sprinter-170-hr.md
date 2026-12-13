# Mercedes-Benz Sprinter 170" wheelbase, regular body, high roof, cargo van: van data

Profile: `src/vans/sprinter-170-hr.ts` (`sprinter-170-hr`). Rules: ADR-0010, `docs/MISSION.md`.
Written 2026-12-01.

**Status: unfinished research.** No Mercedes-Benz document could be found or opened, so no value
is `spec`. All 18 values are `estimate`. Five of them carry a `ref` to a page that was opened and
read (`heightBare`, `widthLowBare`, `wellsBare`, `slideWidth`, `slideHeight`); see "Read this first".

**Tests were not run.** This session had no shell, so `npm test` and `npm run typecheck` have not
been run on the new profile. Nothing here claims they pass. Run both before merging.

## Read this first

- **No Mercedes document was read.** The only page whose numbers I read myself is vanometry.com
  (V1), a third-party dimensions site. It says its figures are "published specs", but the sources
  list was cut off in the fetch, so I cannot say which. That is not a manufacturer spec, so under
  ADR-0010 it supports an `estimate` with a `ref`, not `spec`.
- **Most pages came back as page headers only.** Upfit Supply, Titan Vans, DVA Mechanics and
  Emery returned HTTP 200, but the response was cut off inside the page header (scripts and
  navigation), before any measurement. Rusnak Arcadia returned 403. Every number attributed to them
  below is from a search excerpt (given to me in the plan, not seen by me) and is labelled
  "excerpt". Do not promote anything to `spec` from an excerpt.
- **Scope.** This profile is the **170" wheelbase, regular body, high roof, cargo
  van, VS30 (2019 and later)**. Keep out: the 170" extended (V1 says it adds 16" behind the rear
  axle and 15" of cargo floor, so 189" long), the 144", the standard roof, passenger and crew vans.
  V1's 170" High row is the regular body.
- **`buildLength` is a design choice**, not a published figure. The cargo floor is 174" (V1); the
  build stops short of that, at the back of whatever you keep behind the front seats.
- **Nine values have no source at all** and are guesses: `slideRear`, `wellStart`, `pillarFirst`,
  `pillarSpacing`, `wallCavity`, `floorRib`, `curveStartBare`, `widthTopBare`, and `buildLength`
  (design). Their notes in the profile say "Guess".
- **`heightBare` disagrees by 1".** 79" (V1, read; also Rusnak, Emery, Titan excerpts) against 78"
  (DVA, from the page's meta description, read; the DVA body was not). Neither is defined as floor
  rib tops to roof bows. The profile uses 79" (the majority). If your van measures lower, change it.
- **`wellsBare` disagrees by 3".** 53" (V1, read; Upfit Supply 53.1" excerpt; Emery "51 to 53"
  excerpt) against about 56" (Titan Vans excerpt). The profile uses 53": it agrees with V1's own
  arithmetic (70" wide, about 8.5" per well, so 53") and is the narrower, safer figure for tank fit.
- **Model years.** Scope is 2019 and later. V1 gives one set of numbers with no year split. DVA's
  page is titled 2022; Rusnak's is 2024 (excerpt). Nothing opened shows the cargo box changed
  between years, but nothing opened shows it did not.
- **Naming.** Mercedes calls the generation VS30 (2019 on). The 170" is sold as a 2500 or 3500,
  and the extended body is called "170 EXT" by V1.

## Sources

"Opened" means I fetched the page in this session and read the text. Anything else is labeled.

| id | what | URL | opened? |
|---|---|---|---|
| V1 | Vanometry, "Mercedes Sprinter cargo van interior dimensions (144″ and 170″)". Third-party site; its own source list was cut off. | https://vanometry.com/dimensions/sprinter-van-dimensions | **Yes.** Fetched (200) and the table, per-size text and FAQ read. 170" High: length 174", width 70", height 79", between the wheel wells 53", side door 50" wide x 72" tall, payload about 3,814 lb. FAQ: each rear wheel well takes about 8.5". Extended: 189" long, adds 16" behind the rear axle. Its cross-section drawing is of the 144" High only. |
| U1 | Upfit Supply, Mercedes-Benz Sprinter (170 WB) interior cargo measurements (upfit shop) | https://upfitsupply.com/blogs/measurement-guides/mercedes-benz-sprinter-170wb-interior-cargo-measurements | **No.** Fetched (200) but the response was cut off in the page header; only the title and description were read, no measurements. Figures are from the plan's search excerpt: side door opening 51.5", rear door opening 61", wheel wells 36" W x 12" H x 9" D, 53.1" between the wells, inside roof height 72". |
| T1 | Titan Vans, "Mercedes Sprinter Specs for Camper Van Conversions: 144 vs 170" (builder) | https://www.titanvans.com/blog-articles/sprinter-specs-camper-van | **No.** Fetched (200), cut off in the navigation. Only the title and description (144 and 170 dimensions, interior height) were read. Figures are from the plan's excerpt: about 70" maximum floor width, roughly 56" between the wheel wells. |
| R1 | Rusnak Arcadia, 2024 Mercedes-Benz Sprinter dimensions (dealer) | https://www.rusnakarcadia.com/mercedes-benz-information/2024-mercedes-benz-sprinter-dimensions/ | **No.** 403. Figures are from the plan's excerpt: 70" maximum width at the floor, 79" interior height, 170" high roof load height 27" (ground to cargo floor, unloaded). |
| D1 | DVA Mechanics, 2022 Sprinter 170 high roof (roof rack maker) | https://dvamechanics.com/blogs/sprinter/2022-mercedes-sprinter-170-high-roof-dva | **Partly.** Fetched (200), cut off in the page header. The meta description was read: 78" headroom, 170" cargo, 330 lb roof limit, fits the VS30 factory points. The body was not. The 51.875" factory roof rail spacing is from the plan's excerpt. |
| E1 | Emery Custom Builds, Sprinter van dimensions (builder) | https://emerycustombuilds.com/sprinter-van-conversions/dimensions/ | **No.** Fetched (200), cut off in the navigation. Only the title and description (144, 170 and 170 Extended interior measurements) were read. Figures are from the plan's excerpt: about 70" wide at shoulder height, 51 to 53" between the wheel wells. |
| M1 | Mercedes-Benz Sprinter body builder / upfitter guide, or the US spec sheet | none found | **Not found.** The plan did not have a URL and I did not invent one. This is the document that would settle most rows. |

A URL goes in `ref` only after someone has read the number there. The `ref` on an `estimate` is
the page where the number was read.

## The 18 values

Columns: key; profile value (inches); `source`; confidence; model years; every figure found, with
its source; and which one the profile uses and why.

| key | profile value | `source` | confidence | years | figures found, and choice |
|---|---|---|---|---|---|
| `heightBare` | 79 | estimate, `ref` V1 | medium | not year-checked | 79" (V1, read, "bare interior" height; R1 and E1 and T1 excerpts); 78" (D1 meta description, read, "headroom"; the plan's DVA excerpt also says about 78"); 72" (U1 excerpt, "inside roof height"; does not match any other source, probably a standard roof or a height under a partition, not used); V1 also gives about 77" once about 1" of insulation and paneling is allowed. **Uses 79":** the majority and the only one read in a table labelled bare. It is a max cargo height, not floor rib tops to roof bows, so it stays `estimate`. If it is wrong, it is wrong on the tall side. Measure it. |
| `widthLowBare` | 70 | estimate, `ref` V1 | medium | not year-checked | 70" (V1, read, "70 inches wide at its widest point"; R1, T1, E1 excerpts say the same). Everyone agrees. It is the widest point, not necessarily pillar face to pillar face, so it stays `estimate`. V1 gives about 68" once insulation and paneling are allowed. Measure. |
| `widthTopBare` | 62 | estimate | low | n/a | **No source found. Guess.** No figure for the width at the roof. V1's 144" High cross-section drawing (not a measurement, and not this van) is drawn with a top about 60" wide; read as a rough hint only. Measure. |
| `curveStartBare` | 45 | estimate | low | n/a | **No source found. Guess.** No published figure. V1's drawing (see above) puts the start of the lean-in at roughly 28" above the floor, much lower than the 45" guess; a drawing is not evidence either way. E1 says "70" wide at shoulder height" (excerpt), which says nothing about the height. Measure from the steel floor. |
| `wellsBare` | 53 | estimate, `ref` V1 | medium | not year-checked | **Disagree.** 53" (V1, read, table and FAQ; V1 ties it to 70" less about 8.5" per well); 53.1" (U1 excerpt); 51 to 53" (E1 excerpt); about 56" (T1 excerpt). **Uses 53":** three sources agree, one is read, and it is the safer figure for tank fit. Wheel tub covers or trim could narrow the gap in a finished build. Measure. |
| `wellStart` | 40 | estimate | low | n/a | **No source found. Guess.** No figure for the distance from the rear doors to the front of the wheel tub. V1 says the extended body adds 16" behind the rear axle, which confirms the regular body is shorter behind the axle but does not give the distance. Measure. |
| `wellLength` | 36 | estimate | low | n/a | U1 excerpt: wheel wells "36 W x 12 H x 9 D", where W is probably the length along the van. Unopened, so no `ref`. Uses 36" because it is the only figure and it matches the Transit profiles. Measure. |
| `wellTub` | 12 | estimate | low | n/a | U1 excerpt: 12" high (same row as the 36" and 9" figures), not said where from. If it is from the steel floor, 12" is right; if from the ground, it says nothing. V1's 8.5" per well is the depth, not the height. Unopened, no `ref`. Measure. |
| `doorOpening` | 61 | estimate | low | n/a | 61" (U1 excerpt, rear door opening). The only figure. Unopened, no `ref`. Measure. |
| `slideRear` | 114 | estimate | low | n/a | **No source found. Guess.** Worked out from V1's 174" floor, a roughly 10" gap behind the front seats and the 50" opening: 174 - 10 - 50 = 114. The 10" gap is itself a guess. Passenger side. Measure: it decides where a bathroom can go. |
| `slideWidth` | 50 | estimate, `ref` V1 | medium | not year-checked | **Disagree slightly.** 50" (V1, read, 170" High side door 50" x 72"); 51.5" (U1 excerpt). **Uses 50":** read, and the narrower figure. Measure. |
| `slideHeight` | 72 | estimate, `ref` V1 | medium | not year-checked | 72" (V1, read, 170" High side door 50" x 72"). One page, so `estimate`. From the steel floor. Measure it. |
| `floorAboveGround` | 27 | estimate | low | n/a | 27" (R1 excerpt, ground to cargo floor on the 170" high roof; the plan reads it as an unloaded load height). Page not read (403), so no `ref`. Loaded will be lower. Measure, loaded. |
| `floorRib` | 0.25 | estimate | low | n/a | **No source found. Guess.** Lay a straightedge across two ribs and measure down to the valley. |
| `buildLength` | 141 | estimate | n/a | n/a | **Design choice, not a published figure.** The cargo floor is 174" long (V1, read; the Transit 148 EL (172.2" floor, 139.5" build) and ProMaster 159 (145.9" floor, 113" build) profiles stop about 33" short of the floor, and 174 - 33 = 141). Do not use 174" here. |
| `wallCavity` | 2.5 | estimate | low | n/a | **No source found. Guess.** Depth of the cavity that holds insulation, wires and pipes. V1's 1" per surface insulation figure is a finish allowance, not the cavity. Measure. |
| `pillarFirst` | 20 | estimate | low | n/a | **No source found. Guess.** Measure. |
| `pillarSpacing` | 24 | estimate | low | n/a | **No source found. Guess.** D1 excerpt gives a factory roof rail spacing of 51.875" (VS30), which is the roof points, not the wall pillars. Measure each pillar. |

### Geometry check (done by reading, not by running)

- `curveStartBare` 45 < `heightBare` 79.
- `widthTopBare` 62 < `widthLowBare` 70.
- `wellStart` 40 + `wellLength` 36 = 76 < `buildLength` 141.
- `slideRear` 114 + `slideWidth` 50 = 164 < the 174" floor length (V1). It is more than
  `buildLength`; the Transit 148 EL profile does the same (118.5 + 51.2 against 139.5).
- Every value sits inside the range already used by a profile that passes `npm test`: width 70
  (ProMaster 75.6, Transit 71.5), height 79 (ProMaster 76.1, Transit 81.5), wells 53 (ProMaster
  49.6, Transit 54.8), `buildLength` 141 (Transit EL 139.5).

### Why nine values have no source

`buildLength` is where this build stops, so it is a design number. `pillarFirst`,
`pillarSpacing`, `wallCavity`, `floorRib`, `widthTopBare`, `curveStartBare`, `wellStart` and
`slideRear` are structural details inside the body. The figures found are about the cargo box
(length, width, height, door openings, wheel wells); none describes pillar positions, rib depth,
where the walls start to lean, or where the wheel tub and sliding door sit from the rear doors.
Builders measure these on a real van, or they are in Mercedes' body builder guide, which was not
found.

Other figures seen and not used by the profile: payload about 3,814 lb for the 170" High (V1, a
rating or estimate, not a dimension), 330 lb roof load limit and VS30 factory roof points (D1 meta
description), insulated and paneled interior of about 173 x 68 x 77" (V1).

## How this was researched

On 2026-12-01 these were fetched: V1 (read), U1, T1, D1 and E1 (200, but cut off inside the page
header; only title and description read), R1 (403). Search excerpts supplied everything marked
excerpt. No Mercedes body builder guide was read, and I did not find an address for one.

## Open gaps

1. Find and read Mercedes-Benz's Sprinter body builder / upfitter guide or the US spec sheet (the
   VS30 guide, not the older NCV3 one). Record the URL that opens, the page and the model years.
   Then set `source: 'spec'` with `ref` for `widthLowBare`, `wellsBare`, `doorOpening`,
   `slideWidth`, and `heightBare` if the guide's definition matches floor rib tops to roof bows.
2. Open U1, T1, D1, E1 and R1 in a browser and confirm the excerpt numbers (rear door 61", side
   door 51.5", wheel well 36 x 12 x 9, 56" versus 53" between the wells, 27" load height, 78"
   versus 79" height, the 51.875" roof rail spacing, the 72" "inside roof height").
3. Settle `wellsBare` (53 or 56") and `heightBare` (78 or 79") with a measurement or the guide.
4. Check whether anything changed in the cargo box between 2019 and 2026.
5. The owner measures the real van and sets `measured`: `widthLowBare`, `widthTopBare`,
   `curveStartBare`, `wellsBare`, `wellStart`, `wellLength`, `wellTub`, `slideRear`,
   `floorAboveGround`, `floorRib`, `wallCavity`, `pillarFirst`, `pillarSpacing`.
6. Run `npm test` and `npm run typecheck`; compose `RECIPES[0]` with `van: 'sprinter-170-hr'` and
   list the `checks` that are not `ok` (the wheel-well tank fit is the likeliest). Neither was run
   here.
