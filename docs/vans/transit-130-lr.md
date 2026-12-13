# Ford Transit 130" wheelbase, regular length, low roof, cargo van

Profile: `src/vans/transit-130-lr.ts` (id `transit-130-lr`). Research for ADR-0010: every
value below has its source, confidence and model years. Written 2026-12-01. Same layout as
`docs/vans/transit-148el-hr.md`; the regular 148 high roof is in `docs/vans/transit-148-hr.md`.

## Read this first

- **Five values are `spec`, read in Ford's Body Builder Layout Book** (`heightBare`, `wellsBare`,
  `doorOpening`, `slideWidth`, `slideHeight`; section "Ford's layout book" below). The rest are `estimate`, and
  nothing is `measured`. The figures in the Sources table are excerpt-only readings and are
  superseded for those four. The other values are copied or worked out from the regular 148 high
  roof profile, which is itself mostly estimates.
- **How the sources were read.** I tried to open three pages. The Ford table PDF at
  `jimriehlcommercial.com` came back as binary, so I could not read it. thevansmith.com and
  emerycustombuilds.com returned page text that was cut off before the tables (scripts and menus
  filled the size limit). So **every figure below is an excerpt-only reading**: it comes from the
  text a search returned, not from a page I opened and read to the end. Excerpts can skip rows.
  Re-check each one when you can open the page.
- **Model years.** The pages I saw are 2025 and 2026 pages (Cornerstone Ford 2025, Bell Ford 2025,
  thevansmith 2026, Emery 2026). I found no source that ties a number to 2020 specifically, and none
  that shows a number changing between 2015 and 2026. So the claim is "2015 to 2026, not checked year
  by year", not "2020 and later". `docs/vans/transit-lineup.md` row C1 notes a 2020 Ford brochure
  column for the 130" T-150; I did not open that brochure here. Check the van's own year on the build.
- **The low roof is a different van to build in.** Published interior height is 56.9", against 81.5"
  on the high roof. Nobody stands up. The profile numbers that were guessed for a high roof
  (`widthTopBare`, `curveStartBare`) cannot be copied as they are: see their rows.
- **Cargo van only.** The passenger van has different published numbers (for example 52.8" cargo
  height on the 148 low roof, Cornerstone Ford). Do not use this profile for one.
- **Is a 130" low roof real?** Yes. Emery lists 130" with low and medium roofs only, and
  Eurocampers says the same. The 130" does not come as a high roof (see
  `docs/vans/transit-lineup.md`, rows C1 to C3 and C5, C6).

## Sources

| Short name | URL | Kind | Read how | Used for |
|---|---|---|---|---|
| Ford table | https://jimriehlcommercial.com/brochures/ford-transit.pdf | Ford spec table, dealer-hosted | fetch returned binary, not read | not used for any number here; the same figures appear on the dealer pages below |
| Cornerstone Ford | https://www.cornerstoneford.com/2025-ford-transit-interior/ | Ford dealer, 2025 cargo dimensions by body | search excerpt | Regular / Low Roof row: floor 126, wells 54.8, height 56.9; the profile `ref` |
| thevansmith | https://thevansmith.com/blogs/beginners-guide-to-the-vanlife/ford-transit-van-dimensions | upfitter blog, 2026 | fetch cut off, search excerpt | height 56.9, wells 54.8, build-up table |
| Emery | https://emerycustombuilds.com/transit-van-conversions/dimensions/ | van builder, updated 2026-11 | fetch cut off, search excerpt | 130" low roof row (about 57, 70, 55, 126); roofs offered by length |
| Eurocampers | https://www.eurocampers.com/ford-transit-roof-height-wheelbase-guide | camper dealer | search excerpt | low roof comes on 130" and 148"; 130" overall length 219.9 |
| Van Reviewer | https://vanreviewer.co.uk/ford/transit/dimensions/1801/ | UK dimension site | search excerpt | Regular / Low overall length 219.9, Long / Low 237.6 |
| Bell Ford | https://www.bellford.com/ford-transit-150-crew-specs/ | Ford dealer, 2025 | search excerpt | Long / Low: 237.6 long, 143.7 floor, 54.8 wells, 56.9 high, 28.7 curb load height |
| Upfit Supply 130 | https://upfitsupply.com/blogs/measurement-guides/ford-transit-130-wb-interior-cargo-measurements | upfit shop, own measurements | search excerpt | disagrees on several numbers; see rows |
| Jenkins & Wynne | https://jenkinsandwynnefordpro.com/p/transit-roof-height | Ford dealer page | search excerpt | height 56.9; side door opening (63.0 x 51.2, high roof); low roof rear door height 49.5 |
| Lineup matrix | `docs/vans/transit-lineup.md` | our own research | read in full | wheelbase 129.9 and 147.6; which series and roofs exist |

## The 17.7" shift

The 130" and the regular 148" are the same van except for the distance between the axles. Three
published pairs differ by the same amount:

- wheelbase 129.9" against 147.6" (lineup matrix): **17.7"**;
- overall length 219.9" against 237.6" (Eurocampers, Van Reviewer, Bell Ford): **17.7"**;
- cargo floor length 126.0" against 143.7" (Cornerstone Ford): **17.7"**.

So the 130" loses 17.7" between the wheels and nothing in front of or behind them. The rear overhang
is therefore taken to be the same, and so is everything measured **from the rear doors** that sits at
or behind the axle: `wellStart`. What sits ahead of the axle moves 17.7" closer to the rear doors:
`slideRear`, `buildLength`. This is an inference from the length pairs. I found no source that gives
any of these three numbers for the 130" directly, and none that says where the sliding door sits
relative to the front axle on either length (the plan asked to check; **I could not check it**). The
assumption is that the door sits at the same distance behind the cab on both. The pairs only show that
the front and rear overhangs add up to the same total on both lengths; that each is unchanged is the
inference.

Sanity check on `slideRear`: 72.3 + 51.2 = 123.5", inside the 126.0" floor length. The regular 148
profile gives 90 + 51.2 = 141.2" against 143.7". Both leave 2.5".

Pages also list 235.5" as the overall length of a 148" body, next to 237.6" for the low roof (and
217.8" appears next to 219.9" in the 2020 brochure excerpt in the lineup matrix). I did not work out
which body each belongs to. It does not change the 17.7" above, which uses the low roof pair.

## The 18 values

Confidence: **medium** = a published figure agreed by several dealer or builder pages, seen only
as search excerpts. **low** = worked out from an estimate. **guess** = copied from the regular 148
HR profile, no source at all. **high** = read in Ford's Body Builder Layout Book (`spec`).

| Param | Value (in) | Profile source | Confidence | Model years | Source and notes |
|---|---|---|---|---|---|
| `heightBare` | 56.9 | `spec` | high (Ford BBLB p. 19, H505) | 2015 to 2026, not checked year by year; seen on 2025 and 2026 pages | Cornerstone Ford (2025, Regular / Low Roof row), thevansmith (2026), Eurocampers, Van Reviewer, Jenkins & Wynne give 56.9" (max cargo height, low roof; the same on 130" and 148"); Emery says about 57. Excerpt only. **Disagree:** Upfit Supply 53" (its "inside roof height", own measurement). **Used: 56.9**, the published figure that many pages agree on. The figure is "max cargo height" and may not be measured from the floor-rib tops the way the profile defines it. Builders say 1.5 to 3" of floor and 1 to 2" of ceiling build-up (thevansmith: 51.9 to 54.4" usable; Emery: 53 to 54"), which is what the build modules take off. |
| `widthLowBare` | 71.5 | `estimate` | guess | n/a | Copied from the regular 148 HR profile. No source for pillar-face to pillar-face. Published interior width is 70.2" on every length and roof (thevansmith, Van Reviewer; about 70 on Emery). That is probably to the trim, not between bare pillar faces, so it is not used. It is odd that the guess is wider than the published figure; both are unverified. Measure. |
| `widthTopBare` | 64 | `estimate` | guess | n/a | Copied from the regular 148 HR profile, where it was guessed for a high roof. No source. A low roof's top may be shaped differently. Not changed, because the only alternative is another guess. Measure. |
| `curveStartBare` | 36 | `estimate` | guess | n/a | **Not copied.** The high roof guess is 51". With a 56.9" roof that leaves under 6" of curve, which is wrong for any roof. 36 is 51 scaled by 56.9 / 81.5 (35.6, rounded up). That is a made-up scaling, not a measurement, so it is a guess and the profile says so. The profile caps it at 45 (`max`): `derive.ts` divides by the roof height minus this value, so it must stay below `heightBare` less the ceiling build-up. Measure. |
| `slideRear` | 72.3 | `estimate` | low | n/a | Derived: 90 (regular 148 HR profile, estimate) minus 17.7 (the shift above). Assumes the sliding door sits at the same place behind the cab on both lengths; not checked. Measure: it decides where a bathroom can go. |
| `slideWidth` | 51.2 | `spec` | high (Ford BBLB p. 19, L508) | MY2020, MY2021 | Ford's Body Builder Layout Book, p. 19, L508 Side Cargo Door Opening Width, Sliding, 130" wheelbase, low roof. Earlier readings: Jenkins & Wynne lists a 63.0 x 51.2 side door opening on a high roof page without labelling width and height; 51.2 is read as the width. That is a reading, not a fact, and it is for the high roof. **Disagree:** Upfit Supply 36" on its 130 page (its own measurement, probably the narrowest point). Profile uses Ford's 51.2. |
| `wellsBare` | 54.8 | `spec` | high (Ford BBLB p. 19, W201) | 2015 to 2026, not checked year by year | Cornerstone Ford (2025) Regular / Low Roof row, thevansmith, Emery (about 55 on its 130" low roof row): 54.8" between the wheelhouses, single rear wheel. Ford's Body Builder Layout Book, p. 19, W201, gives the same 54.8. **Disagree:** Upfit Supply 53" (own measurement). **Used: 54.8.** The same number is listed for every length, so it is a shared figure, not measured on a 130". |
| `wellStart` | 27 | `estimate` | low | n/a | Derived: the 130" has the same overhang behind the wheels as the regular 148, so the wheel tubs are at the same distance from the rear doors: 27, the regular 148 HR profile's guess. Measure. |
| `wellLength` | 36 | `estimate` | guess | n/a | Copied from the regular 148 HR profile. **Disagree:** Upfit Supply 35 (its 130 page). Profile keeps 36: neither origin is known and the difference is 1". Measure. |
| `wellTub` | 12.625 | `estimate` | guess | n/a | Copied from the regular 148 HR profile. **Disagree:** Upfit Supply 11" high. Profile keeps the taller value so a part drawn to clear it is not too tight. Measure. |
| `doorOpening` | 61.7 | `spec` | high (Ford BBLB p. 19, W203) | MY2020, MY2021 | Ford's Body Builder Layout Book, p. 19, W203 Rear Cargo Door Opening Width, 130" wheelbase, low roof. Replaces the 61 copied from the regular 148 HR profile. **Disagree:** Upfit Supply 53" on its 130 page (own measurement, probably the narrowest point). The regular 148 HR profile's notes also list 59.8 and 61.5 from other pages. Profile uses Ford's 61.7. |
| `slideHeight` | 49.6 | `spec` | high (Ford BBLB p. 19, H508) | MY2020, MY2021 | Ford's Body Builder Layout Book, p. 19, H508 Side Cargo Door Opening Height, Medium wheelbase, low roof column, from the steel floor. The overhead cabinets take their door top from this, less the new floor. |
| `floorAboveGround` | 27.875 | `estimate` | guess | n/a | Copied from the regular 148 HR profile, "van loaded". No source. Bell Ford lists a 28.7" curb load height for the 148 low roof; it is an unloaded height and for the 148 body, so it is not comparable and not used. Measure. |
| `floorRib` | 0.375 | `estimate` | guess | n/a | Copied from the regular 148 HR profile. No source. Measure with a straightedge. |
| `buildLength` | 93.3 | `estimate` | low | n/a | **What it measures: rear doors to the back of the 2nd-row bench**, the same definition as the regular 148 HR profile (111"). It is not the 126.0" cargo floor length. Derived: 111 minus 17.7. This assumes the bench sits at the same place relative to the front seats on both lengths, which I have not checked. Measure. |
| `wallCavity` | 2.5 | `estimate` | guess | n/a | Copied from the regular 148 HR profile. No source. Measure. |
| `pillarFirst` | 22 | `estimate` | guess | n/a | Copied from the regular 148 HR profile. The first pillar is counted from the rear door frame, which does not move, so the number may hold. Not checked. Measure. |
| `pillarSpacing` | 24 | `estimate` | guess | n/a | Copied from the regular 148 HR profile. Transit pillars are not evenly spaced. No source. Measure each pillar. |

The profile has `min: 50` on `heightBare`, as the other Transit profiles do. 56.9 is above it. If the
owner types 50 in Setup, the wall curve in `derive.ts` still has room: `curveStartBare` is capped at 45
and the roof height is 50 less the ceiling build-up (about 1").

## Not used

- Cargo volume (246.7 cu ft behind the first row, thevansmith and Jenkins & Wynne). Not a profile parameter.
- Exterior numbers (219.9" long, 82.2" tall). Other pages say 83.2", 83.6" or 83.9" for the low
  roof height; none is a profile parameter.
- Rear door opening height on a low roof (49.5", Jenkins & Wynne). No profile parameter holds it. The
  cabinets module does not need it: with its `doorTop` option at 0 it takes the sliding door
  height from the van's `slideHeight` (49.6", Ford H508), less the new floor.
- Vanometry (`vanometry.com`). Its 130" row is the medium roof (72" tall), not the low roof.
- The passenger van figures (52.8" cargo height on the 148 low roof, Cornerstone Ford).

## What would raise confidence

1. Read the dimension drawings (cargo area plan and sections) in Ford's Body Builder Layout Book for
   the roof top width, the height where the walls start curving, the wheel tub start, the sliding
   door's rear edge and the rear doors to the 2nd-row bench. Searched 2026-12-13: Ford's upfit page
   returned 403 and its Wayback copy has no PDF links; a 2020 copy of the book on a Ford-linked
   document host was too large for the fetch tool, so only search excerpts were seen (dimension
   labels, no values or drawings). Nothing was read, so `widthTopBare`, `curveStartBare`, `wellStart`,
   `slideRear` and `buildLength` keep their values.
2. Check where the sliding door and the rear axle sit on the 130" against the 148" (same book).
3. The owner measures the real van. That is the only way to get `measured`.

## Ford's layout book (read 2026-12-02)

The owner downloaded Ford's Transit Body Builder Layout Book (MY2020, rev. 2020-12-28; MY2021 has the
same figures) from https://www.fordpro.com/en-us/upfit/publications/, and it was read in full. Its
"Transit Van, Medium, Low roof" column on p. 19 supersedes the excerpts above for these four values, now `spec`
in the profile:

| key | Ford | Ford's label |
|---|---|---|
| `heightBare` | 56.9" | H505 Cargo Height Maximum (the profile measures to the roof bows, which can be a little lower: measure) |
| `wellsBare` | 54.8" | W201 Cargo Width Between Wheelhouse |
| `doorOpening` | 61.7" (was 61") | W203 Rear Cargo Door Opening Width |
| `slideWidth` | 51.2" | L508 Side Cargo Door Opening Width, Sliding |

Also from p. 19 (`slideHeight`, 49.6", is the side door opening height, H508): rear door opening
height 49.5" is not a profile value, nor is the cargo length at the floor 126.0". Drill zones, mounting points and upfitter power (CCP1/CCP2), which
apply to every Transit body: `docs/vans/transit-ford-manuals.md`. Every other value in the profile
is still an estimate.
