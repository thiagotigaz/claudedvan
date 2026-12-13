# Ram ProMaster 136" wheelbase, high roof, cargo van

Profile: `src/vans/promaster-136-hr.ts` (id `promaster-136-hr`). Research for ADR-0010: every
value below has its source, confidence and model years. Written 2026-12-01.

## Read this first

- **No page was read in full.** Everything below comes from search-result excerpts. On
  2026-12-01 I tried to open six pages: Jack Powell and Scott Evans returned 403; Upfit Supply and
  Parked in Paradise returned 200, but the fetch tool cut the response off inside the page header,
  before any table; the Ranger Design PDF came back as binary I could not read. The Ram Body Builder
  chart was not fetched (it is an image URL); I only saw the search excerpt. Re-check all of them
  when you can open the pages.
- **Which Ram column is the 136 high roof.** The Ram Body Builder excerpt (the manufacturer source)
  lists five wheelbase columns in this order: 118", 136" low roof, 136" high roof, 159" high roof,
  159" high roof extended. The wheelbase row reads 118.1, 136.0, 136.0, 159.0, 159.0, and the
  excerpt's caption names the same five. So the **third column is the 136 high roof**: cargo height
  77.1 (the low roof column is 66.3), cargo body overall length 122.8, cargo width at floor 75.6,
  cargo length at floor behind the front row 120.6. This is a reading of a text excerpt, not of the
  chart itself. The excerpt also has chassis-cab columns, which are not used.
- **Not seen in the Ram excerpt:** rear opening height 70.5", side door opening height 69.1" and
  width 49.2", and width between wheel wells 56.0". These were leads from an earlier search. I did
  not see them in the Ram chart. The Parked in Paradise table has 70.5, 69.1, 49 and 56.0 in
  columns with no labels, so they are not confirmed either. They are not used as `spec`.
- **Model years.** The seed goal said "2014 and later". What the sources show is not uniform:
  - Jack Powell (2021 and 2023 pages): cargo height 76.0, cargo length 122.8.
  - Parked in Paradise: 2017 and 2018 rows show 76.0 height, 122.8 length and 55.8 between the
    wells. The 2022 row shows 77.1, 120.6 and 56.0. Its columns have no labels, and some figures
    (73.4 and 82.7) differ again, so which column is which is a guess. The 2014 rows were not seen
    by me.
  - Jack Powell **2026** 1500/2500 high roof 136: cargo height 77.6, cargo length 124.1, against 76.0
    and 122.8 for 2023.
  - The Ram chart's edition year is not shown. Its height (77.1) and floor length (120.6) match
    the Parked in Paradise **2022** row, so it may be a 2022-era chart. Not confirmed.
  - What the sources support: "about 76.0 to 77.1 high on 2017 to 2023, taller (77.6) on 2026".
    I found no source for 2014 to 2016. Do not claim 2014 to 2026 is one set of numbers. Check the
    van's own year.
- **Cargo van only.** 1500, 2500 and 3500 cargo vans share the 136 HR body in these sources (same
  height and length on Jack Powell and Parked in Paradise). The passenger/window van and the
  chassis cab are different bodies; do not use this profile for them.
- **No value is `spec`.** `heightBare` is the only value with a manufacturer figure behind it (the
  Ram chart), but that chart was seen as a search excerpt only and never opened, and
  `docs/vans/README.md` section 4 and ADR-0010 reserve `spec` for a manufacturer page someone
  opened and read. So `heightBare` is `estimate` with the Ram chart in `ref`. It was `spec` in an
  earlier version of this doc and profile. Promote it once the chart is opened and the third column
  is confirmed. Everything else is `estimate`, nothing is `measured`.

## Sources

| Short name | URL | Kind | What I actually saw |
|---|---|---|---|
| Ram chart | https://www.ramtrucks.com/BodyBuilder/service/Image?imageId=MtQrP%2FFqLY5r%2Fest8MtGjGgHzAHGUTU0WB3rWuqSY7YmQ2vEhuBWBOxF6R12bStT%0A | Ram (FCA) Body Builder, "ProMaster Views & Charts" | search excerpt only; columns identified by wheelbase row (see above) |
| Jack Powell | https://www.jackpowell.com/manufacturer-information/ram-promaster-dimensions/ | dealer spec page, years 2020 to 2026 | search excerpt only; fetch 403 |
| Scott Evans | https://www.scottevanschryslerdodgejeep.com/2026-ram-promaster-dimensions/ | dealer spec page, 2026 | not seen by me; fetch 403. Figures (76", 122.8", 55.8", 75.6") are from the planner's search, not re-checked |
| Upfit Supply | https://upfitsupply.com/blogs/measurement-guides/ram-promaster-136-wb-interior-cargo-measurements (search also returned https://upfitsupply.com/measurements/ram-promaster-136-wb-interior-cargo-measurements/) | upfit shop, own measurements | search excerpt: inside roof height 77" (high), shelving wall space 62.5" passenger side, wheel well 35" W x 17" H x 9" D. Rear door 61", side door 43" and wells 56" apart are from the planner's search, not re-seen |
| Parked in Paradise | https://www.parkedinparadise.com/ram-promaster-dimensions-interior-and-exterior/ | third-party table by year and trim | search excerpt only; table columns unlabelled; fetch returned only the page header |
| Ranger Design guide | https://sterlingfleetoutfitters.com/wp-content/uploads/2020/03/Ranger-Design-ProMaster-Upfit-Guide.pdf | upfit guide, dealer-hosted PDF | not read; fetch returned binary. The 17" and 9" wheel-well figures and 77" high roof are from the planner's search, not re-checked |
| Ram 2019 / 2021 spec sheets | https://s3.amazonaws.com/chryslermedia.iconicweb.com/mediasite/specs/2021_RAM_Commercial_ProMaster_SPp8c7bh6tk02sincsqsoto8669v.pdf | Ram spec sheets | search excerpts only, columns unlabelled. Used only to see that the 136 high roof is 213.2 to 213.7 long and has a 56.0 figure in the 2021 row |
| iSeeCars | https://www.iseecars.com/car/ram-promaster-dimensions | aggregator, 2027 page | 136 high roof exterior 213.2 long, 80.3 wide, 103.6 high; 159 high roof 236.2 long. Used for the wheelbase arithmetic only |
| Everywhere with Claire | https://everywherewithclaire.com/ram-promaster-dimensions/ | blog | 136" interior cargo length 122.8; high roof interior height 76.0. Cross-check only |

## The 159" to 136" shift

The profile for the 159 HR (`src/vans/promaster-159-hr.ts`) is itself all estimates, so anything
carried over from it is a guess.

- Overall length: 213.2" (136) against 236.2" (159), a difference of 23.0". Wheelbase differs by
  23". So front plus rear overhang is the same 77.2" on both. This is arithmetic on published
  lengths. It suggests the rear axle is the same distance from the rear doors, but I did not find
  that stated anywhere.
- Cargo body overall length (Ram chart, L507): 122.8" against 146.0", a difference of **23.2"**.
  Parts of the profile measured from the rear doors that sit at the front or over the axle move
  by about that much: `slideRear`, `buildLength`. Parts tied to the rear axle (`wellStart`,
  `wellLength`) do not move if the overhang really is the same.
- Sanity check: `slideRear` 68.8 + `slideWidth` 49 = 117.8", inside the 122.8" body and the
  120.6" floor behind the front row. The 159 profile gives 92 + 49 = 141" against 146".

## The 18 values

Confidence: **high** = manufacturer's own table, opened and read (none yet). **medium** = a labelled
figure from a dealer or builder page, or the manufacturer's table seen only as a search excerpt.
**low** = derived or copied from an estimate. **guess** = no source.

| Param | Value (in) | Profile source | Confidence | Model years | Source URL | Notes, disagreements, and which the profile uses |
|---|---|---|---|---|---|---|
| `heightBare` | 77.1 | `estimate` (was `spec`; excerpt only) | medium | not stated by Ram; the same figure in the Parked in Paradise 2022 row | Ram chart | Ram chart, 136 high roof column, "Cargo Height" and "Maximum Cargo Height" both 77.1. **Disagree:** 76.0 (Jack Powell 2021 and 2023, Parked in Paradise 2017 and 2018, Everywhere with Claire); 77.6 (Jack Powell 2026); 77 (Upfit Supply, Ranger Design guide, inside roof height); 77.1 (Parked in Paradise 2022 and its FAQ). Profile uses the manufacturer chart (as an excerpt; promote to `spec` once it is opened and read). It is 1.1" taller than the 76.0 that older years show, so on a 2017 to 2018 van the real headroom may be about 1" lower. The published figure is a cargo height, which may not be measured from floor-rib tops the way the profile defines it. Measure. |
| `widthLowBare` | 75.6 | `estimate` | low | 2017 to 2023 (all sources show 75.6) | Ram chart | Ram's "Cargo Width at Floor" is 75.6 (all five columns), and Jack Powell lists 75.6 as maximum cargo width. The 159 profile also uses 75.6. It is probably the widest point, not pillar face to pillar face under the curve, so it stays `estimate`. Measure. |
| `widthTopBare` | 73 | `estimate` | guess | n/a | none | Copied from the 159 HR profile. No source. Parked in Paradise has a 73.4 in an unlabelled column; not used. Drives the upper bunk length. Measure. |
| `curveStartBare` | 62 | `estimate` | guess | n/a | none | Copied from the 159 HR profile. No source. Measure. |
| `slideRear` | 68.8 | `estimate` | low | n/a | Ram chart (for the 23.2 difference) | **Derived:** 92 (159 HR profile, estimate) minus 23.2 (cargo body 146.0 against 122.8). The cab and sliding door do not move, the rear doors do. About 69. It decides where a bathroom can go. Measure. |
| `slideWidth` | 49 | `estimate` | low | not stated | https://www.parkedinparadise.com/ram-promaster-dimensions-interior-and-exterior/ | Parked in Paradise has 49 in an unlabelled column (2017, 2018, 2022 rows). The earlier lead said 49.2 from the Ram chart; I did not see that. The 159 profile also uses 49. Upfit Supply's 43" side door (planner's search) disagrees. Profile keeps 49. Promote to `spec` once a labelled Ram figure is read. |
| `wellsBare` | 55.8 | `estimate` | medium | 2018 to 2026 (Jack Powell 2023 and 2026; Parked in Paradise 2017 and 2018) | https://www.jackpowell.com/manufacturer-information/ram-promaster-dimensions/ | Jack Powell labels it "minimum cargo width", 55.8, for the 136 high roof. I assume that means between the wheel wells; it does not say so. **Disagree:** 56.0 (Parked in Paradise 2022, Ram 2021 spec sheet and Upfit Supply, none labelled in the excerpt); 49.6 (159 profile, guess). Profile uses 55.8: it is labelled and covers the most years, and the smaller number is the safer one for fit. Left `estimate` because the label is not "between wheelhouses" and I could not open the page. Promote to `spec` once the Ram chart row for it is read. |
| `wellStart` | 30 | `estimate` | guess | n/a | none | Copied from the 159 HR profile (also a guess). Reasoning: the overhang behind the axle is likely the same (see the shift above). Measure. |
| `wellLength` | 34 | `estimate` | guess | n/a | none | Copied from the 159 HR profile. **Disagree:** Upfit Supply says 35" (own measurement). Profile keeps 34; the difference is 1". Measure. |
| `wellTub` | 17 | `estimate` | low | n/a | https://upfitsupply.com/blogs/measurement-guides/ram-promaster-136-wb-interior-cargo-measurements | Upfit Supply lists the wheel well as 35" W x 17" H x 9" D, and the planner reports the Ranger Design guide has 17" and 9" as well (not re-checked). The 159 profile uses 11", which has no source. **Profile uses 17** (the builder figure; two sources agree), so a part drawn to clear the well is not too tight. This is higher than the 159 profile; the 159 value may need review. Check 9" depth against the width numbers: (75.6 - 55.8) / 2 = 9.9. Measure. |
| `doorOpening` | 61.6 | `estimate` | guess | n/a | none | Copied from the 159 HR profile; the rear doors are the same on both lengths. **Disagree:** Parked in Paradise has 61.5 (2018) and 63.4 (2022) in an unlabelled column; Upfit Supply says 61" for the rear door (planner's search). Profile keeps 61.6. Measure. |
| `slideHeight` | 69.1 | `estimate` | low | not stated | https://www.parkedinparadise.com/ram-promaster-dimensions-interior-and-exterior/ | Parked in Paradise lists 69.1 in an unlabelled column of a third-party table. The Ram Body Builder chart excerpt also reads 69.1 in its H508 row (side sliding doors opening height) for the high roof columns, seen only as a search excerpt. Same door as the 159. From the steel floor. Profile stays `estimate`. Measure it. |
| `floorAboveGround` | 21 | `estimate` | guess | n/a | none | Copied from the 159 HR profile. Parked in Paradise has 21.0 in an unlabelled column (2017, 2018, 2022), which agrees but is not labelled. Depends on load. Measure. |
| `floorRib` | 0.25 | `estimate` | guess | n/a | none | Copied from the 159 HR profile. No source. Measure with a straightedge. |
| `buildLength` | 90 | `estimate` | low | n/a | none | **What it measures: rear doors to the back of the seats you keep.** A design choice. It is not the cargo floor length (122.8" body; 120.6" floor behind the front row). Derived: 113 (159 HR profile) minus 23.2 = 89.8, about 90. Kept below 122.8. Measure. |
| `wallCavity` | 2.5 | `estimate` | guess | n/a | none | Copied from the 159 HR profile. No source. Measure. |
| `pillarFirst` | 20 | `estimate` | guess | n/a | none | Copied from the 159 HR profile. No source. Measure. |
| `pillarSpacing` | 24 | `estimate` | guess | n/a | none | Copied from the 159 HR profile. No source. ProMaster pillars may not be evenly spaced. Measure each one. |

## Not used

- Cargo volume (352.9 to 353 cu ft). Not a profile parameter.
- Exterior numbers (213.2" long, 80.3" wide, 103.6" high, 136" wheelbase; 2026 Jack Powell lists
  82.1" wide and 101.8" high). Not profile parameters.
- Rear opening height 70.5" and side door opening height 69.1": no profile parameter holds them,
  and they are unlabelled in the table I saw.
- Cargo length at floor behind the front row 120.6" and body length 122.8": used for sanity checks
  only.
- Track widths, ground clearance and weights.

## What would raise confidence

1. Open the Ram Body Builder "ProMaster Views & Charts" page itself and confirm the third column
   is the 136 high roof; read the labelled rows for rear opening, side door opening and width
   between wheelhousings. That would let `slideWidth` and `wellsBare` become `spec`, and may add
   a labelled `doorOpening`.
2. Find which model years the Ram chart covers, and whether 77.1 or 76.0 holds for the owner's
   year (2017 to 2018 pages say 76.0; 2022 and the chart say 77.1; 2026 says 77.6).
3. Open Jack Powell, Scott Evans, Upfit Supply and the Ranger Design PDF and confirm the
   excerpt numbers above, especially the 17" wheel-well height.
4. Find any ProMaster document with the wheel-well position (`wellStart`, `wellLength`), the
   sliding door position (`slideRear`) and the wall pillar positions.
5. The owner measures the real van. That is the only way to get `measured`.
