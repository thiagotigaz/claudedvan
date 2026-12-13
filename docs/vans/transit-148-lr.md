# Ford Transit 148" wheelbase, regular length (Long), low roof, cargo van

Profile: `src/vans/transit-148-lr.ts` (id `transit-148-lr`). Research for ADR-0010: every
value below has its source, confidence and model years. Written 2026-12-01. Same layout as
`docs/vans/transit-148el-hr.md`. This is the regular-length Long body, not the Long-EL: the
extended body is high roof only (Emery, Upfit Supply), so there is no extended low roof. The 130"
low roof is in `docs/vans/transit-130-lr.md`.

## Read this first

- **Five values are `spec`, read in Ford's Body Builder Layout Book** (`heightBare`, `wellsBare`,
  `doorOpening`, `slideWidth`, `slideHeight`; section "Ford's layout book" below). The rest are `estimate`, and
  nothing is `measured`. The figures in the Sources table below are excerpt-only readings and are
  superseded for those four. The other values are copied from the regular 148 high roof
  profile (`docs/vans/transit-148-hr.md`), which is itself mostly estimates. The body is the same
  under a lower roof, so copying is reasonable for the floor, wheel tubs and doors, and not for the
  shape of the roof (see `widthTopBare` and `curveStartBare`).
- **How the sources were read.** I tried to open three pages. The Ford table PDF at
  `jimriehlcommercial.com` came back as binary, so I could not read it. thevansmith.com and
  emerycustombuilds.com returned page text that was cut off before the tables (scripts and menus
  filled the size limit). So **every figure below is an excerpt-only reading**: it comes from the
  text a search returned, not from a page I opened and read to the end. Excerpts can skip rows.
  Re-check each one when you can open the page.
- **Model years.** The pages I saw are 2025 and 2026 pages (Cornerstone Ford 2025, Bell Ford 2025,
  thevansmith 2026, Emery 2026). One Upfit Supply product page lists 2014 to 2024 vans for a 148" low
  roof, which says the body existed then, not that these numbers did. I found no source that ties a
  number to 2020 specifically, and none that shows a number changing between 2015 and 2026. So the
  claim is "2015 to 2026, not checked year by year", not "2020 and later". Check the van's own year
  on the build.
- **The low roof is a different van to build in.** Published interior height is 56.9", against 81.5"
  on the high roof. Nobody stands up.
- **Cargo van only.** The passenger van has different published numbers (141.7" floor, 52.8" cargo
  height on the Long low roof, Cornerstone Ford). Do not use this profile for one.
- **Which 148" length is meant.** Pages give 235.5" and 237.6" as the overall length of a 148" van.
  The pages that name the low roof give 237.6" (thevansmith, Bell Ford, Eurocampers' chart, Van
  Reviewer). Both have the same 143.7" cargo floor. I did not work out why they differ.

## Sources

| Short name | URL | Kind | Read how | Used for |
|---|---|---|---|---|
| Ford table | https://jimriehlcommercial.com/brochures/ford-transit.pdf | Ford spec table, dealer-hosted | fetch returned binary, not read | not used for any number here; the same figures appear on the dealer pages below |
| Cornerstone Ford | https://www.cornerstoneford.com/2025-ford-transit-interior/ | Ford dealer, 2025 cargo dimensions by body | search excerpt | Long Wheelbase / Low Roof row: floor 143.7, wells 54.8, height 56.9; the profile `ref` |
| Bell Ford | https://www.bellford.com/ford-transit-150-crew-specs/ | Ford dealer, 2025 | search excerpt | Long / Low: 237.6 long, 143.7 floor, 54.8 wells, 56.9 high, 28.7 curb load height |
| thevansmith | https://thevansmith.com/blogs/beginners-guide-to-the-vanlife/ford-transit-van-dimensions | upfitter blog, 2026 | fetch cut off, search excerpt | Long / Low row: 237.6 long, 56.9 high, 70.2 wide, 54.8 wells, 143.7 floor; build-up table |
| Emery | https://emerycustombuilds.com/transit-van-conversions/dimensions/ | van builder, updated 2026-11 | fetch cut off, search excerpt | 148" low roof row (about 57, 70, 55, 144); the 148" comes in low, medium and high |
| Eurocampers | https://www.eurocampers.com/ford-transit-roof-height-wheelbase-guide | camper dealer | search excerpt | low roof on 130" and 148"; Long / Low chart row |
| Van Reviewer | https://vanreviewer.co.uk/ford/transit/dimensions/1801/ | UK dimension site | search excerpt | Long / Low overall length 237.6, floor 143.7, wells 54.8 |
| Upfit Supply 148 | https://upfitsupply.com/blogs/measurement-guides/ford-transit-148-wb-interior-cargo-measurements | upfit shop, own measurements | search excerpt | disagrees on several numbers; see rows |
| Upfit Supply 148 Extended | https://upfitsupply.com/blogs/measurement-guides/ford-transit-148-extended-wb-interior-cargo-measurements | upfit shop | search excerpt | says the extended body is high roof only |
| Jenkins & Wynne | https://jenkinsandwynnefordpro.com/p/transit-roof-height | Ford dealer page | search excerpt | height 56.9; side door opening (63.0 x 51.2, high roof); low roof rear door height 49.5 |

## What is copied and why

The regular 148 HR and 148 LR are the same body: same wheelbase, same rear overhang, same floor
(143.7" long on both, Cornerstone Ford lists the same floor length for the low, medium and high roof
Long rows). Only the roof differs. So `wellStart`, `wellLength`, `wellTub`, `doorOpening`, `slideRear`,
`slideWidth`, `floorAboveGround`, `floorRib`, `buildLength`, `wallCavity`, `pillarFirst`,
`pillarSpacing` are copied from `src/vans/transit-148-hr.ts`. They are as good, and as unsourced, as
those. That the roof does not move the floor or the sliding door is an inference, not something a
source says. A roof can change the load height slightly through weight; not checked.

## The 18 values

Confidence: **medium** = a published figure agreed by several dealer or builder pages, seen only
as search excerpts. **guess** = copied from the regular 148 HR profile, no source at all. **high** = read
in Ford's Body Builder Layout Book (`spec`).

| Param | Value (in) | Profile source | Confidence | Model years | Source and notes |
|---|---|---|---|---|---|
| `heightBare` | 56.9 | `spec` | high (Ford BBLB p. 19, H505) | 2015 to 2026, not checked year by year; seen on 2025 and 2026 pages | Cornerstone Ford (2025, Long / Low Roof row), Bell Ford (2025), thevansmith (2026, Long / Low row), Eurocampers, Van Reviewer, Jenkins & Wynne give 56.9" (max cargo height, low roof); Emery says about 57. Excerpt only. **Disagree:** Upfit Supply 53" (its "inside roof height" for the low roof, own measurement). **Used: 56.9**, the published figure that many pages agree on. It is "max cargo height" and may not be measured from the floor-rib tops the way the profile defines it. Builders say 1.5 to 3" of floor and 1 to 2" of ceiling build-up (thevansmith: 51.9 to 54.4" usable; Emery: 53 to 54"), which is what the build modules take off. |
| `widthLowBare` | 71.5 | `estimate` | guess | n/a | Copied from the regular 148 HR profile. No source for pillar-face to pillar-face. Published interior width is 70.2" on every length and roof (thevansmith, Van Reviewer; about 70 on Emery). That is probably to the trim, not between bare pillar faces, so it is not used. It is odd that the guess is wider than the published figure; both are unverified. Measure. |
| `widthTopBare` | 64 | `estimate` | guess | n/a | Copied from the regular 148 HR profile, where it was guessed for a high roof. No source. A low roof's top may be shaped differently. Not changed, because the only alternative is another guess. Measure. |
| `curveStartBare` | 36 | `estimate` | guess | n/a | **Not copied.** The high roof guess is 51". With a 56.9" roof that leaves under 6" of curve, which is wrong for any roof. 36 is 51 scaled by 56.9 / 81.5 (35.6, rounded up). That is a made-up scaling, not a measurement, so it is a guess and the profile says so. The profile caps it at 45 (`max`): `derive.ts` divides by the roof height minus this value, so it must stay below `heightBare` less the ceiling build-up. Measure. |
| `slideRear` | 90 | `estimate` | guess | n/a | Copied from the regular 148 HR profile: same body, so the sliding door is at the same place. Passenger side. Measure: it decides where a bathroom can go. |
| `slideWidth` | 51.2 | `spec` | high (Ford BBLB p. 19, L508) | MY2020, MY2021 | Ford's Body Builder Layout Book, p. 19, L508 Side Cargo Door Opening Width, Sliding, Long wheelbase, low roof. Earlier readings: Jenkins & Wynne lists a 63.0 x 51.2 side door opening on a high roof page without labelling width and height; 51.2 is read as the width. That is a reading, not a fact, and it is for the high roof. **Disagree:** Upfit Supply 48" on its 148 page (own measurement, probably the narrowest point). Profile uses Ford's 51.2. |
| `wellsBare` | 54.8 | `spec` | high (Ford BBLB p. 19, W201) | 2015 to 2026, not checked year by year | Cornerstone Ford (2025) Long / Low Roof row, Bell Ford, Van Reviewer, thevansmith, Emery (about 55 on its 148" low roof row): 54.8" between the wheelhouses, single rear wheel. Ford's Body Builder Layout Book, p. 19, W201, gives the same 54.8. **Disagree:** Upfit Supply 54" (own measurement, rounded). **Used: 54.8.** The same number is listed for every length, so it is a shared figure. |
| `wellStart` | 27 | `estimate` | guess | n/a | Copied from the regular 148 HR profile: same body, same wheels. Measure. |
| `wellLength` | 36 | `estimate` | guess | n/a | Copied from the regular 148 HR profile. **Disagree:** Upfit Supply 35 (SRW). Profile keeps 36: neither origin is known and the difference is 1". Measure. |
| `wellTub` | 12.625 | `estimate` | guess | n/a | Copied from the regular 148 HR profile. **Disagree:** Upfit Supply 11" high. Profile keeps the taller value so a part drawn to clear it is not too tight. Measure. |
| `doorOpening` | 61.7 | `spec` | high (Ford BBLB p. 19, W203) | MY2020, MY2021 | Ford's Body Builder Layout Book, p. 19, W203 Rear Cargo Door Opening Width, Long wheelbase, low roof. Replaces the 61 copied from the regular 148 HR profile. **Disagree:** Upfit Supply 61.5" on its 148 page (close). The regular 148 HR profile's notes also list 59.8 from a 2020 brochure excerpt. Profile uses Ford's 61.7. |
| `slideHeight` | 49.6 | `spec` | high (Ford BBLB p. 19, H508) | MY2020, MY2021 | Ford's Body Builder Layout Book, p. 19, H508 Side Cargo Door Opening Height, Long wheelbase, low roof column, from the steel floor. The overhead cabinets take their door top from this, less the new floor. |
| `floorAboveGround` | 27.875 | `estimate` | guess | n/a | Copied from the regular 148 HR profile, "van loaded". No source. Bell Ford lists a 28.7" curb load height for this body; it is an unloaded figure, so it is not comparable and not used. Measure. |
| `floorRib` | 0.375 | `estimate` | guess | n/a | Copied from the regular 148 HR profile. No source. Measure with a straightedge. |
| `buildLength` | 111 | `estimate` | guess | n/a | **What it measures: rear doors to the back of the 2nd-row bench**, the same definition and value as the regular 148 HR profile. It is a design choice, not a Ford figure, and not the 143.7" cargo floor length. Measure. |
| `wallCavity` | 2.5 | `estimate` | guess | n/a | Copied from the regular 148 HR profile. No source. Measure. |
| `pillarFirst` | 22 | `estimate` | guess | n/a | Copied from the regular 148 HR profile. Not checked. Measure. |
| `pillarSpacing` | 24 | `estimate` | guess | n/a | Copied from the regular 148 HR profile. Transit pillars are not evenly spaced. No source. Measure each pillar. |

The profile has `min: 50` on `heightBare`, as the other Transit profiles do. 56.9 is above it. If the
owner types 50 in Setup, the wall curve in `derive.ts` still has room: `curveStartBare` is capped at 45
and the roof height is 50 less the ceiling build-up (about 1").

## Not used

- Cargo volume (277.7 cu ft behind the first row, thevansmith, Bell Ford, Cornerstone Ford). Not a profile parameter.
- Exterior numbers (237.6" long, 82.9" tall). Other pages say 83.2" or 83.6" for the low roof
  height; none is a profile parameter.
- Rear door opening height on a low roof (49.5", Jenkins & Wynne). No profile parameter holds it. The
  cabinets module does not need it: with its `doorTop` option at 0 it takes the sliding door
  height from the van's `slideHeight` (49.6", Ford H508), less the new floor.
- Cargo length at the belt (133.6", Cornerstone Ford, Bell Ford). No profile parameter holds it.
- The passenger van figures and the Long-EL (see `docs/vans/transit-148el-hr.md`).

## What would raise confidence

1. Read the dimension drawings (cargo area plan and sections) in Ford's Body Builder Layout Book for
   the roof top width, the height where the walls start curving, the wheel tub start and the sliding
   door's rear edge. Searched 2026-12-13: Ford's upfit page returned 403 and its Wayback copy has no
   PDF links; a 2020 copy of the book on a Ford-linked document host was too large for the fetch tool,
   so only search excerpts were seen (dimension labels, no values or drawings). Nothing was read, so
   `widthTopBare`, `curveStartBare`, `wellStart` and `slideRear` keep their values.
2. The pillar and sliding door positions are shared with the 148 HR profile, so one read promotes both.
3. The owner measures the real van. That is the only way to get `measured`.

## Ford's layout book (read 2026-12-02)

The owner downloaded Ford's Transit Body Builder Layout Book (MY2020, rev. 2020-12-28; MY2021 has the
same figures) from https://www.fordpro.com/en-us/upfit/publications/, and it was read in full. Its
"Transit Van, Long, Low roof" column on p. 19 supersedes the excerpts above for these four values, now `spec`
in the profile:

| key | Ford | Ford's label |
|---|---|---|
| `heightBare` | 56.9" | H505 Cargo Height Maximum (the profile measures to the roof bows, which can be a little lower: measure) |
| `wellsBare` | 54.8" | W201 Cargo Width Between Wheelhouse |
| `doorOpening` | 61.7" (was 61") | W203 Rear Cargo Door Opening Width |
| `slideWidth` | 51.2" | L508 Side Cargo Door Opening Width, Sliding |

Also from p. 19 (`slideHeight`, 49.6", is the side door opening height, H508): rear door opening
height 49.5" is not a profile value, nor is the cargo length at the floor 143.7". Drill zones, mounting points and upfitter power (CCP1/CCP2), which
apply to every Transit body: `docs/vans/transit-ford-manuals.md`. Every other value in the profile
is still an estimate.
