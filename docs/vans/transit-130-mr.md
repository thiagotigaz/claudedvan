# Ford Transit 130" wheelbase, regular length, medium roof, cargo van

Profile: `src/vans/transit-130-mr.ts` (id `transit-130-mr`). Research for ADR-0010: every
value below has its source, confidence and model years. Written 2026-12-01. Same layout as
`docs/vans/transit-130-lr.md` and `docs/vans/transit-148el-hr.md`. The body is the 130" low roof
body; only the roof is different, so read this with `docs/vans/transit-130-lr.md`.

## Read this first

- **No value has a published source I actually read.** Every number in the profile is `estimate`.
  Nothing is `spec` and nothing is `measured`, and no value carries a `ref` (a `ref` is set only for
  a URL that was read). The published figures (roof height, wheel-tub gap) were seen only as
  search excerpts; the rest are the 130 low roof's values, which are copied or worked out from the
  regular 148 high roof profile, itself mostly estimates.
- **How the sources were read.** In this session I tried two pages. Cornerstone Ford
  (`cornerstoneford.com`) returned **403**. The Upfit Supply 130" page returned **200, but only the
  page head and scripts** came back before the size limit, with none of its measurements. The Ford
  table PDF returned binary in earlier research (`docs/vans/transit-130-lr.md`). So **every figure
  below is an excerpt-only reading**: it comes from text a search returned, not a page opened and
  read to the end. Excerpts can skip rows. Re-check each one when you can open the page.
- **Model years.** The pages seen are 2025 and 2026 pages (Cornerstone Ford 2025, thevansmith 2026,
  Emery, Eurocampers, Upfit Supply). I found no source that ties a 130" medium roof number to 2020
  specifically, and none that shows a number changing between years. So the claim is "seen on 2025
  and 2026 pages, not checked year by year", not "2020 and later". Check the van's own year on the build.
- **Does this combination exist? The sources disagree.**
  - `docs/vans/transit-lineup.md` row C5 says the 130" medium roof is **not offered in 2026**, based
    on Ford-derived dealer pages (dorianford.com, fordhuntley.com) where Regular length appears only
    as a low roof. Excerpts can skip rows, so that is not proof.
  - Cornerstone Ford (2025 page), thevansmith, Eurocampers, Emery and Upfit Supply are the pages
    the plan found that list a 130" medium roof (excerpts only; the lineup matrix itself cites
    Eurocampers as saying the 130" comes in low and medium).
  - The same lineup doc (source S23) notes an upfitter layout guide with "130\" Medium Roof"
    headings, year unknown, not usable for dimensions.
  - **This profile uses the builder and dealer pages**, because they give numbers and one is a 2025
    dealer page. That does not settle whether Ford sells it for 2026. Earlier years are `unverified`.
    If your van is a 2026 or later, check the door-jamb label and the build sheet before trusting
    this profile.
- **The medium roof is not the low roof.** Published interior height is 72.0", against 56.9" on the
  low roof and 81.5" on the 148 high roof. The three roof-dependent values (`heightBare`,
  `curveStartBare`, `widthTopBare`) have their own rows below.
- **Cargo van only.** The passenger van has different published numbers. Do not use this profile for one.

## Sources

| Short name | URL | Kind | Read how | Used for |
|---|---|---|---|---|
| Cornerstone Ford | https://www.cornerstoneford.com/2025-ford-transit-interior/ | Ford dealer, 2025 cargo dimensions by body | fetch returned 403; search excerpt only | Regular / Medium Roof: 72" max cargo height, 54.8" between the wheelhouses |
| thevansmith | https://thevansmith.com/blogs/beginners-guide-to-the-vanlife/ford-transit-van-dimensions | upfitter blog, 2026 | search excerpt only | height 72.0, wells 54.8 |
| Eurocampers | https://www.eurocampers.com/ford-transit-roof-height-wheelbase-guide | camper dealer | search excerpt only | 130" comes in low and medium roof; height 72 |
| Emery | https://emerycustombuilds.com/transit-van-conversions/dimensions/ | van builder, updated 2026-11 | search excerpt only (page cut off in earlier research) | 130" medium roof row; roofs offered by length |
| Upfit Supply 130 | https://upfitsupply.com/blogs/measurement-guides/ford-transit-130-wb-interior-cargo-measurements | upfit shop, own measurements | fetch returned only the page head and scripts; search excerpt only | disagrees on height (70) and wells (53); see rows |
| Lineup matrix | `docs/vans/transit-lineup.md` | our own research | read in full | wheelbase 129.9 and 147.6; row C5 (medium roof "not offered in 2026"); row C6; which series and roofs exist |
| 130 low roof doc | `docs/vans/transit-130-lr.md` | our own research | read in full | the shared body values, the 17.7" shift, the other sources' figures (Bell Ford, Van Reviewer, Jenkins & Wynne) |

## The 17.7" shift

The 130" and the regular 148" are the same van except for the distance between the axles. Three
published pairs differ by the same amount (figures from `docs/vans/transit-130-lr.md`, low roof
pages; the medium roof pages seen did not repeat them):

- wheelbase 129.9" against 147.6" (lineup matrix): **17.7"**;
- overall length 219.9" against 237.6" (Eurocampers, Van Reviewer, Bell Ford): **17.7"**;
- cargo floor length 126.0" against 143.7" (Cornerstone Ford): **17.7"**.

So the 130" loses 17.7" between the wheels and nothing in front of or behind them. That is an
inference from the length pairs. Everything measured from the rear doors at or behind the axle
(`wellStart`) is taken as unchanged. What sits ahead of the axle moves 17.7" closer to the rear
doors: `slideRear` (90 - 17.7 = 72.3) and `buildLength` (111 - 17.7 = 93.3). No source gives where
the sliding door or the 2nd-row bench sits on either length, so **those three are not checked**.
The overall lengths for a medium roof may differ (the lineup matrix notes 217.8" and 235.5" next to
219.9" and 237.6"); that was not worked out and does not change the 17.7".

## Values shared with the 130 low roof

The body is identical, so these values are the same as in `src/vans/transit-130-lr.ts`, with the same
source, confidence and disagreements as in `docs/vans/transit-130-lr.md`: `wellsBare` 54.8, `wellStart`
27, `wellLength` 36, `wellTub` 12.625, `doorOpening` 61, `slideRear` 72.3, `slideWidth` 51.2,
`buildLength` 93.3, `floorAboveGround` 27.875, `floorRib` 0.375, `wallCavity` 2.5, `pillarFirst` 22,
`pillarSpacing` 24 and `widthLowBare` 71.5. "Identical body" is the assumption: it holds for the
published wheel-tub gap (54.8" on every roof), and it is not checked for anything else. A medium roof
adds a taller roof section and a different rear door; the pillars below the belt line are assumed
the same.

## The 18 values

Confidence: **medium** = a published figure agreed by several dealer or builder pages, seen only
as search excerpts. **low** = worked out from an estimate. **guess** = copied from another profile,
no source at all. There is no **high** here, because no Ford table was read.

| Param | Value (in) | Profile source | Confidence | Model years | Source and notes |
|---|---|---|---|---|---|
| `heightBare` | 72.0 | `estimate` | medium | seen on 2025 and 2026 pages, not checked year by year | Cornerstone Ford (2025, Regular / Medium Roof), thevansmith (2026) and Eurocampers give 72.0" (max cargo height). Excerpts only. **Disagree:** Upfit Supply 70" (its "inside roof height", own measurement, medium roof). **Used: 72.0**, the published figure that three pages agree on; Upfit Supply is one measurement and does not say where it measured. "Max cargo height" may not be measured from the floor-rib tops the way the profile defines it, so the real figure from the rib tops could be nearer 70. Builders say 1.5 to 3" of floor and 1 to 2" of ceiling build-up, which the build modules take off. Measure. |
| `widthLowBare` | 71.5 | `estimate` | guess | n/a | Shared with the 130 low roof. Copied from the regular 148 HR profile. No source for pillar-face to pillar-face. Published interior width is 70.2" on every length and roof, probably to the trim, so it is not used. Measure. |
| `widthTopBare` | 64 | `estimate` | guess | n/a | **Roof-dependent.** Copied from the 130 low roof and the 148 HR profile, where it was itself a guess. No source. A medium roof's top may be shaped differently from both. Not changed, because the only alternative is another guess. Measure. |
| `curveStartBare` | 45 | `estimate` | guess | n/a | **Roof-dependent.** Not copied. The 130 low roof's 36 was 51 (the 148 HR guess) scaled by 56.9 / 81.5. The same scaling for a 72.0" roof gives 51 x 72.0 / 81.5 = 45.05, rounded to 45. That is a made-up scaling, not a measurement, so it is a guess. Checks: the profile caps it at 45 (`max`), so 45 is at the cap, not over it. In `compose.ts` it becomes 45 less the floor build-up and the roof becomes 72.0 less the floor build-up and the ceiling build-up; `derive.ts` divides by their difference, so the roof must stay above it. At the default 72.0" that leaves 27" to the top before the ceiling build-up. At the smallest height Setup allows (50, the profile's `min`) the margin is 5" less the ceiling build-up, the same margin as the low roof profile. Measure. |
| `slideRear` | 72.3 | `estimate` | low | n/a | Shared with the 130 low roof. Derived: 90 (regular 148 HR profile, estimate) minus 17.7. Assumes the sliding door sits at the same place behind the cab on both lengths; not checked. Measure: it decides where a bathroom can go. |
| `slideWidth` | 51.2 | `estimate` | low | not stated | Shared. Copied from the regular 148 HR profile. A dealer lists a 63.0 x 51.2 side door opening on a high roof page without labelling width and height; 51.2 is read as the width. **Disagree:** Upfit Supply 36" on its 130 page (probably the narrowest point). Profile keeps 51.2. Measure. |
| `wellsBare` | 54.8 | `estimate` | medium | seen on 2025 and 2026 pages, not checked year by year | Shared. Cornerstone Ford (2025, Regular / Medium Roof row), thevansmith: 54.8" between the wheelhouses, single rear wheel. Excerpts only, so not `spec`. **Disagree:** Upfit Supply 53" (own measurement). **Used: 54.8.** The same number is listed for every length and roof, so it is a shared figure, not measured on a 130" medium roof. |
| `wellStart` | 27 | `estimate` | low | n/a | Shared. Derived: the 130" has the same overhang behind the wheels as the regular 148, so the tubs sit at the same distance from the rear doors: 27, the regular 148 HR profile's guess. Measure. |
| `wellLength` | 36 | `estimate` | guess | n/a | Shared. Copied from the regular 148 HR profile. **Disagree:** Upfit Supply 35 (its 130 page). Profile keeps 36: neither origin is known and the difference is 1". Measure. |
| `wellTub` | 12.625 | `estimate` | guess | n/a | Shared. Copied from the regular 148 HR profile. **Disagree:** Upfit Supply 11" high. Profile keeps the taller value so a part drawn to clear it is not too tight. Measure. |
| `doorOpening` | 61 | `estimate` | guess | n/a | Shared. Copied from the regular 148 HR profile. **Disagree:** Upfit Supply 53" on its 130 page (probably the narrowest point). Profile keeps 61. Measure. |
| `slideHeight` | 63.0 | **spec** (Ford layout book) | high | same table as `slideWidth` | **Ford: 63.0"**, H508 Side Cargo Door Opening Height, Medium wheelbase medium roof column, layout book p. 19, from the steel floor. The overhead cabinets take their door top from this, less the new floor. |
| `floorAboveGround` | 27.875 | `estimate` | guess | n/a | Shared. Copied from the regular 148 HR profile, "van loaded". No source. Measure. |
| `floorRib` | 0.375 | `estimate` | guess | n/a | Shared. Copied from the regular 148 HR profile. No source. Measure with a straightedge. |
| `buildLength` | 93.3 | `estimate` | low | n/a | Shared. **What it measures: rear doors to the back of the 2nd-row bench**, the same definition as the regular 148 HR profile (111"). It is not the 126.0" cargo floor length. Derived: 111 minus 17.7. Assumes the bench sits at the same place relative to the front seats on both lengths; not checked. Measure. |
| `wallCavity` | 2.5 | `estimate` | guess | n/a | Shared. Copied from the regular 148 HR profile. No source. Measure. |
| `pillarFirst` | 22 | `estimate` | guess | n/a | Shared. Copied from the regular 148 HR profile. Counted from the rear door frame, which does not move, so it may hold. Not checked. Measure. |
| `pillarSpacing` | 24 | `estimate` | guess | n/a | Shared. Copied from the regular 148 HR profile. Transit pillars are not evenly spaced. No source. Measure each pillar. |

The profile has `min: 50` on `heightBare`, as the other Transit profiles do. 72.0 is well above it.

## Not used

- The 126.0" cargo floor length. `buildLength` is measured to the back of the 2nd-row bench, not to the
  front of the cargo floor.
- Exterior heights (about 100.8" to 101.3" for the medium roof). Not a profile parameter.
- Interior width 70.2" (to the trim), and cargo volume. Not profile parameters.
- The 148" medium roof. A different van; no profile yet (`docs/BACKLOG.md`).
- Passenger van figures.

## What would raise confidence

1. Open Cornerstone Ford, Upfit Supply and Ford's table (or the Body Builders Layout Book) in a
   browser and read the Regular / Medium Roof rows for height and wheelhouse gap. With a URL
   actually read, `heightBare` and `wellsBare` can become `spec`.
2. Settle whether Ford offers a 130" medium roof (lineup matrix row C5 against the builder pages) for
   the model year of the van being built.
3. Find where the sliding door and the rear axle sit on the 130" (Body Builders Layout Book) to check
   `slideRear`, `wellStart` and `buildLength`.
4. The owner measures the real van, including `curveStartBare` and `widthTopBare` on a medium roof.
   That is the only way to get `measured`.

## Ford's layout book (read 2026-12-02)

The owner downloaded Ford's Transit Body Builder Layout Book (MY2020, rev. 2020-12-28; MY2021 has the
same figures) from https://www.fordpro.com/en-us/upfit/publications/, and it was read in full. Its
"Transit Van, Medium, Medium roof" column on p. 19 supersedes the excerpts above for these four values, now `spec`
in the profile:

| key | Ford | Ford's label |
|---|---|---|
| `heightBare` | 72.0" | H505 Cargo Height Maximum (the profile measures to the roof bows, which can be a little lower: measure) |
| `wellsBare` | 54.8" | W201 Cargo Width Between Wheelhouse |
| `doorOpening` | 61.7" (was 61") | W203 Rear Cargo Door Opening Width |
| `slideWidth` | 51.2" | L508 Side Cargo Door Opening Width, Sliding |

Also from p. 19, not profile values: rear door opening height 64.9", side door opening height 63.0",
cargo length at the floor 126.0". Drill zones, mounting points and upfitter power (CCP1/CCP2), which
apply to every Transit body: `docs/vans/transit-ford-manuals.md`. Every other value in the profile
is still an estimate.
