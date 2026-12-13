# Ram ProMaster 136" wheelbase, standard (low) roof, cargo van

Profile: `src/vans/promaster-136-lr.ts` (id `promaster-136-lr`). Research for ADR-0010: every
value below has its source, confidence and model years. Written 2026-12-01. Same layout as
`docs/vans/promaster-136-hr.md` (the same body under a taller roof) and
`docs/vans/transit-148-lr.md` (the low roof precedent).

## Read this first

- **No page was read in full, by anyone, for this file.** Every figure here is either (a) a
  search-result excerpt seen by the planner, or (b) a figure already recorded in
  `docs/vans/promaster-136-hr.md`, which also came from excerpts. I (the coder) had no shell and
  no web fetch for this change, and I did not open any source page. Where the table says
  "excerpt only" it means exactly that: a snippet a search returned, which can skip rows or mix
  up columns. Re-check every one when you can open the pages.
- **Nothing is `spec` and nothing is `measured`.** Every value in the profile is `estimate`.
  `heightBare` is the only value with a manufacturer figure behind it (the Ram Body Builder
  chart), but I could only point at it through the HR doc's excerpt reading of the chart's
  columns, so it stays `estimate` with the chart in `ref`. The HR profile marks its own height
  `spec` on the same kind of reading. Promote this one the same way once the chart column is
  re-confirmed.
- **Which Ram column is the 136 low roof.** The HR doc records that the Ram Body Builder excerpt
  lists five wheelbase columns in this order: 118", 136" low roof, 136" high roof, 159" high
  roof, 159" high roof extended. So the **second column is the 136 low roof**, and its cargo
  height reads 66.3 (the high roof column is 77.1). This is a reading of a text excerpt, not of
  the chart itself. I did not see the low roof column's other rows (length, width, opening)
  myself; the HR doc only quotes them for the high roof column.
- **The height is disputed.** Five different figures are published for the 136 standard roof
  (see the `heightBare` row): 65.4, 66.3, 66.9, about 66, and 68. The profile uses 66.3, the
  manufacturer chart reading. This matters: it is the number every headroom check uses.
- **The low roof is a different van to build in.** About 66" inside means nobody stands up, and
  the sample build's bunk, overhead cabinets and roof gear (AC, TV, fan, solar) will not fit.
  The checks are meant to say so. All values are estimates.
- **Shared with the 136 HR.** The 136 HR and LR are the same body under different roofs, so most
  values carry over from `src/vans/promaster-136-hr.ts` (which carries a lot from the 159 HR
  profile, itself all estimates). That the roof does not move the floor, wheel tubs or sliding
  door is an **inference**; no source says it. Two values are roof-dependent and were not
  copied: `heightBare` and `curveStartBare`.
- **Model years.** The sources are not uniform; do not read this as "2014 and later is one set
  of numbers".
  - 2017 to 2023 pages (Jack Powell 2020 to 2023, vandimensions.com, Everywhere with Claire,
    Scott Evans 2026 page): 65.4 high.
  - Parked in Paradise 2021 and 2022 rows, and Jack Powell **2026**: 66.9 high.
  - The Ram chart's edition year is not shown (66.3).
  - I found no source for 2014 to 2016. Check the van's own year.
- **Cargo van only.** 1500, 2500 and 3500 cargo vans share the body. The passenger/window van and
  the chassis cab are different bodies; do not use this profile for them.

## Sources

| Short name | URL | Kind | What was seen |
|---|---|---|---|
| Ram chart | https://www.ramtrucks.com/BodyBuilder/service/Image?imageId=MtQrP%2FFqLY5r%2Fest8MtGjGgHzAHGUTU0WB3rWuqSY7YmQ2vEhuBWBOxF6R12bStT%0A | Ram (FCA) Body Builder, "ProMaster Views & Charts" | search excerpt only (planner; column order per the HR doc); an image URL, never fetched |
| Ram design page | https://www.ramtrucks.com/ram-promaster/design.html | Ram consumer site | search excerpt only: about 66" for the standard roof height |
| Jack Powell | https://www.jackpowell.com/manufacturer-information/ram-promaster-dimensions/ | dealer spec page, 2020 to 2026 | search excerpt only; the HR doc records that the fetch returned 403. 65.4 on 2020 to 2023 pages, 66.9 on the 2026 page; 55.8 minimum cargo width (HR) |
| Scott Evans | https://www.scottevanschryslerdodgejeep.com/2026-ram-promaster-dimensions/ | dealer spec page, 2026 | search excerpt only (planner): 65.4. Fetch was 403 in the HR research |
| vandimensions.com | not recorded | dimension site | planner's search excerpt: 65.4. No URL was passed to me, so none is cited as a `ref` |
| Everywhere with Claire | https://everywherewithclaire.com/ram-promaster-dimensions/ | blog | planner's search excerpt: 65.4 for the standard roof. Cross-check only |
| Parked in Paradise | https://www.parkedinparadise.com/ram-promaster-dimensions-interior-and-exterior/ | third-party table by year and trim | search excerpt only; columns unlabelled in the HR research. 66.9 for 2021 and 2022; 49 for the side door width |
| Upfit Supply | https://upfitsupply.com/blogs/measurement-guides/ram-promaster-136-wb-interior-cargo-measurements | upfit shop, own measurements | search excerpt only: "inside roof height (Std)" 68; wheel well 35" W x 17" H x 9" D (from the HR doc); rear door 61" and side door 43" (HR doc, planner's search) |

## What is copied, what is scaled

- **Copied from the 136 HR profile** (same body, inference): `widthLowBare`, `wellsBare`,
  `wellStart`, `wellLength`, `wellTub`, `doorOpening`, `slideRear`, `slideWidth`,
  `floorAboveGround`, `floorRib`, `buildLength`, `wallCavity`, `pillarFirst`, `pillarSpacing`,
  `widthTopBare`. They are as good, and as unsourced, as those.
- **Not copied: `heightBare`.** The roof is the whole difference; see the row.
- **Not copied: `curveStartBare`.** The HR guess is 62". Under a roof of about 66" that leaves
  about 4" of curve. `src/model/derive.ts` (`halfAt`) divides by the roof height minus the curve
  start, so a value near the roof height is unsafe. The profile uses 53, which is 62 scaled by
  66.3 / 77.1 (53.3, rounded down), and caps it at 58 (`max`), as `transit-148-lr.ts` caps its
  value at 45. That scaling is invented by the planner and follows the Transit low roof
  precedent. It is a guess, not a measurement.
- **Sanity check, with a caveat.** `slideRear` 68.8 + `slideWidth` 49 = 117.8". The HR doc
  checks this against the 122.8" body and 120.6" floor length of the high roof. I did not see the
  low roof column's body length. A shared body implies the same length; that is an inference.

## The 18 values

Confidence: **medium** = a labelled figure from a dealer or builder page, seen only as an excerpt.
**low** = derived, copied from an estimate, or an unlabelled table cell. **guess** = no source.
There is no **high** here, because no manufacturer table was read.

| Param | Value (in) | Profile source | Confidence | Model years | Source URL | Notes, disagreements, and which the profile uses |
|---|---|---|---|---|---|---|
| `heightBare` | 66.3 | `estimate` | low | not stated by Ram; see the disagreement list | https://www.ramtrucks.com/BodyBuilder/service/Image?imageId=MtQrP%2FFqLY5r%2Fest8MtGjGgHzAHGUTU0WB3rWuqSY7YmQ2vEhuBWBOxF6R12bStT%0A | Ram chart, second column (136 low roof) as recorded in the HR doc. Excerpt only; the column was not re-confirmed, so not `spec`. **Disagree:** 65.4 (Jack Powell 2020 to 2023, Scott Evans 2026, vandimensions.com, Everywhere with Claire); 66.9 (Jack Powell 2026, Parked in Paradise 2021 and 2022, https://www.parkedinparadise.com/ram-promaster-dimensions-interior-and-exterior/); about 66 (Ram's own site, https://www.ramtrucks.com/ram-promaster/design.html); 68 (Upfit Supply "inside roof height (Std)", https://upfitsupply.com/blogs/measurement-guides/ram-promaster-136-wb-interior-cargo-measurements). Profile uses 66.3: the manufacturer chart, and in the middle of the 65.4 to 66.9 spread. A cargo height is not necessarily measured from floor-rib tops to roof bows, which is how the profile defines it. A van of 2017 to 2023 may have 0.9" less; a 2026 van 0.6" more. `min: 50`. Measure. |
| `widthLowBare` | 75.6 | `estimate` | low | 2017 to 2023 on the high roof pages | https://www.ramtrucks.com/BodyBuilder/service/Image?imageId=MtQrP%2FFqLY5r%2Fest8MtGjGgHzAHGUTU0WB3rWuqSY7YmQ2vEhuBWBOxF6R12bStT%0A | Copied from the 136 HR profile; Ram's "Cargo Width at Floor" is 75.6 in all five columns per the HR doc. The walls are the same on both roofs (inference). Probably the widest point, not pillar face to pillar face, so `estimate`. Measure. |
| `widthTopBare` | 73 | `estimate` | guess | n/a | none | Copied from the 136 HR profile, which copied it from the 159 HR profile. No source. A low roof's top may be shaped differently. Not changed, because the only alternative is another invented number. Drives the upper bunk length. Measure. |
| `curveStartBare` | 53 | `estimate` | guess | n/a | none | **Not copied.** HR guess 62 scaled by 66.3 / 77.1 = 53.3, rounded to 53. The scaling is made up, not measured. `max: 58` keeps it under the roof height (`derive.ts` `halfAt` divides by roof height minus this value). From the steel floor. Measure. |
| `slideRear` | 68.8 | `estimate` | low | n/a | none | Copied from the 136 HR profile: 92 on the 159 minus the 23.2 shorter cargo body. The cab and sliding door do not move with the roof (inference). Passenger side. Nothing gets built across the opening. Measure: it decides where a bathroom can go. |
| `slideWidth` | 49 | `estimate` | low | not stated | https://www.parkedinparadise.com/ram-promaster-dimensions-interior-and-exterior/ | Parked in Paradise has 49 in an unlabelled column (per the HR doc). **Disagree:** Upfit Supply 43" (HR doc, planner's search). Profile keeps 49. Measure. |
| `wellsBare` | 55.8 | `estimate` | medium | 2018 to 2026 on the high roof pages | https://www.jackpowell.com/manufacturer-information/ram-promaster-dimensions/ | Jack Powell "minimum cargo width" 55.8, which I assume means between the wheel wells. Recorded for the high roof in the HR doc; the wheel wells are body, not roof, so the same value is used (inference). **Disagree:** 56.0 (Parked in Paradise 2022, Ram 2021 spec sheet and Upfit Supply, unlabelled in the excerpts). Profile uses 55.8, the smaller, safer one for fit. Excerpt only. |
| `wellStart` | 30 | `estimate` | guess | n/a | none | Copied from the 136 HR profile, which copied it from the 159 HR profile. Same overhang behind the axle on the same body (inference). Measure. |
| `wellLength` | 34 | `estimate` | guess | n/a | none | Copied from the 136 HR profile. **Disagree:** Upfit Supply 35. Profile keeps 34; the difference is 1". Measure. |
| `wellTub` | 17 | `estimate` | low | n/a | https://upfitsupply.com/blogs/measurement-guides/ram-promaster-136-wb-interior-cargo-measurements | Upfit Supply lists the wheel well 35" W x 17" H x 9" D (HR doc). The HR profile uses 17, and so does this one. Taller is the safer error for a part that has to clear the well. Check 9" depth against the widths: (75.6 - 55.8) / 2 = 9.9. Measure. |
| `doorOpening` | 61.6 | `estimate` | guess | n/a | none | Copied from the 136 HR profile; the rear doors do not depend on the roof, apart from their height, which no profile parameter holds. **Disagree:** 61 (Upfit Supply), 61.5 and 63.4 (Parked in Paradise, unlabelled). Profile keeps 61.6. Measure. |
| `slideHeight` | 58.5 | `estimate` | medium | Ram chart; 2015 and 2018 brochures | Ram Body Builder chart (see the Ram `ref` in the profile) | Ram's chart, row H508 (side sliding doors opening height), second column (136 standard roof): 58.5. Seen only as a search excerpt, not opened, so `estimate`. Ram's 2015 and 2018 brochures also give 58.5 (excerpts). From the steel floor. Measure it. |
| `floorAboveGround` | 21 | `estimate` | guess | n/a | none | Copied from the 136 HR profile. Parked in Paradise has 21.0 in an unlabelled column, which agrees but is unlabelled. Sets the cooking height of a rear slab. Measure. |
| `floorRib` | 0.25 | `estimate` | guess | n/a | none | Copied from the 136 HR profile. No source. Measure with a straightedge. |
| `buildLength` | 90 | `estimate` | low | n/a | none | Rear doors to the back of the seats you keep. A design choice, not the cargo body length. Copied from the 136 HR profile (113 on the 159 minus 23.2, about 90). Measure. |
| `wallCavity` | 2.5 | `estimate` | guess | n/a | none | Copied from the 136 HR profile. No source. Measure. |
| `pillarFirst` | 20 | `estimate` | guess | n/a | none | Copied from the 136 HR profile. No source. Measure. |
| `pillarSpacing` | 24 | `estimate` | guess | n/a | none | Copied from the 136 HR profile. No source. ProMaster pillars may not be evenly spaced. Measure each one and adjust. |

## Not used

- Cargo volume. Not a profile parameter.
- Exterior numbers (length, width, roof height, wheelbase). Not profile parameters.
- Rear and side door opening heights. No profile parameter holds them. They matter on a low roof,
  because modules that assume a high roof door height will be too tall; I did not check the
  modules for this.
- Cargo body length and floor length: sanity checks only.
- Track widths, ground clearance and weights.

## What would raise confidence

1. Open the Ram Body Builder "ProMaster Views & Charts" page itself and confirm the second
   column is the 136 low roof and its height is 66.3. With a labelled row read, `heightBare` can
   become `spec`, and the rows for opening and width between wheelhousings can promote
   `slideWidth` and `wellsBare`.
2. Settle the height disagreement (65.4 / 66.3 / 66.9 / about 66 / 68) by model year: find which
   years Ram's chart covers, and whether the 2026 van is really 66.9.
3. Open Jack Powell, Scott Evans, Upfit Supply and Parked in Paradise and confirm the excerpt
   numbers above.
4. Find any ProMaster document with the wheel-well position, the sliding door position and the
   wall pillar positions. They are shared with the 136 HR profile, so one read promotes both.
5. The owner measures the real van, and especially the roof curve (`curveStartBare`,
   `widthTopBare`). That is the only way to get `measured`.
