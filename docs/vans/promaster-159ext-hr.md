# Ram ProMaster 159" wheelbase, extended body (159 EXT), high roof, cargo van

Profile: `src/vans/promaster-159ext-hr.ts` (id `promaster-159ext-hr`). Research for ADR-0010: every
value below has its source, confidence and model years. Written 2026-12-01.

## Read this first

- **No value is `spec`.** Two values have a Ram-published source, but I did not read that source.
  Both (`wellsBare`, `slideWidth`) come from Ram's Body Builder "Views & Charts" table, which I only saw
  as a search excerpt (the file is a PDF that came back as binary). `docs/vans/README.md` section 4 and
  ADR-0010 reserve `spec` for a manufacturer page someone opened and read, so both are `estimate` with
  the Ram chart in `ref`. They were `spec` in an earlier version of this doc and profile. Promote them
  once the chart is opened. The rest are copied from the regular-length 159 HR profile (which is itself
  all estimates), shifted by the extension, or taken from a dealer or builder page. They are marked
  `estimate` in the profile and `guess`, `low` or `medium` here. Derived values (`wellStart`,
  `slideRear`, `buildLength`) carry no `ref`: the Ram chart is only the source of the 14.4" shift.
  Nothing is `measured`.
- **Model years.** The seed goal said "2014 and later". The sources do not support that for this body.
  What I saw: 159 EXT cargo van rows for 2020, 2021 and 2022 (Parked in Paradise), a 2026 listing (Jack
  Powell) and a Ram chart whose edition year is not shown. A 2016 brochure shows the 250" extended body
  only as a windowed van, and I did not check whether the cargo version existed that year. I found no
  source for a 159 EXT cargo van before 2020, and I did not check year by year. The supported claim is
  "2020 to 2026 published numbers, mostly 2020 to 2022 and 2026, not checked year by year". Check the
  van's own year on the build.
- **One number moves between years, or between 2500 and 3500.** Cargo height reads 76.0" in 2016 to 2018
  and 2023 (2500) rows and 77.1" to 77.6" in 2020 to 2022 and 2026 (3500 EXT) rows. I cannot tell whether
  that is a model-year change or a 2500 against 3500 difference. See `heightBare`.
- **Cargo van only.** The 159 EXT also exists as a cutaway chassis (iSeeCars lists a 3500 159 WB Extended
  Cutaway Chassis) and as a passenger / windowed van. This doc and profile are for the cargo van. The
  cutaway has no cargo box, so none of these numbers apply to it.
- **High roof only.** The super high roof (86" inside) is a different profile and is not covered.
- **How the sources were read.** Pages were found by search and the numbers below come from the excerpts
  the search returned. Fetches did not give readable text:
  - Ram Body Builder chart: returned a PDF, binary.
  - Jack Powell: 403.
  - vandraft (159 EXT page): 403 (Cloudflare).
  - Upfit Supply and Parked in Paradise: the page came back, but the fetch limit was used up by scripts
    and page header before any table, so the table numbers are from the search excerpt.

  So every number here is confirmed from search excerpts only. Re-check them when you can open the pages.
  I did not find the scottevanschryslerdodgejeep.com page from the plan's leads, and did not open it.
- **Ram's chart is a Ram document hosted on ramtrucks.com.** It is the Body Builder "Views & Charts" file
  (`Ram_PM_Views and Charts_All_R1.pdf`). It has Ram's own codes (L103 vehicle length, L507 cargo body
  length, L508 side door width, W201 width between wheel wells). The edition year is not shown, and
  the search listing is old (about 2020). I could not find the Body Builder guide with pillar or
  wheelhouse positions.

## Sources

| Short name | URL | Kind | Used for |
|---|---|---|---|
| Ram chart | https://www.ramtrucks.com/BodyBuilder/service/Image?imageId=MtQrP%2FFqLY5r%2Fest8MtGjGgHzAHGUTU0WB3rWuqSY7YmQ2vEhuBWBOxF6R12bStT%0A | Ram / FCA body builder chart (PDF, search excerpt only) | between wheel wells 56.0, side door width 49.2, the shift (lengths) |
| Parked in Paradise | https://www.parkedinparadise.com/ram-promaster-dimensions-interior-and-exterior/ | third-party table by year, 2016 to 2022 rows | height 77.1, width 75.6, floor 21.0, rear door 63.4, model years |
| Jack Powell | https://www.jackpowell.com/manufacturer-information/ram-promaster-dimensions/ | dealer page, 2026 and earlier years | height 77.6, cargo length 161.5 against 147.1, width 75.6 |
| Upfit Supply | https://upfitsupply.com/blogs/measurement-guides/ram-promaster-159-ext-wb-interior-cargo-measurements | upfit shop, own measurements | wheel well 35 x 17 x 9, rear door 61, side door 48.5, wells 56, height 77 |
| Everywhere with Claire | https://everywherewithclaire.com/ram-promaster-dimensions/ | blog | cargo length 160.3 against 145.9, exterior 250.6 against 236.2 |
| 2016 brochure | https://static.foxdealer.com/186/2017/03/2016-promaster-brochure.pdf | Ram brochure, dealer-hosted | "extended 14 inches", side door 49.2 |
| Weekly Driver | https://theweeklydriver.com/2025/12/how-to-set-up-your-2025-ram-promaster-2500-for-work/ | upfit blog, 2025 | cross-check: wells 56, floor 21, rear door 60, side door 49 |
| vandraft | https://vandraft.com/vans/ram-promaster-cargo-2500-hr-159-wb | layout planner | rough box only (160 x 74 x 76 for the EXT high roof) |

## The shift

The 159 EXT is the same van as the regular 159 up to the rear axle, plus about 14.4" of body behind it.
The front seats, wheelbase (159"), wheels and sliding door do not move. The rear doors do.

- Ram chart: overall body length **250.6"** (EXT) against **236.2"** (159), a difference of **14.4"**.
  Ram's cargo body overall length is **160.2"** against **146.0"**, a difference of 14.2".
- Jack Powell: cargo length 161.5" against 147.1", a difference of 14.4". Everywhere with Claire: 160.3"
  against 145.9", also 14.4".
- 2016 brochure: the extended version is described as 14 inches longer.

The profile uses **14.4"**, the overall length difference, which two other pages match. Ram's own cargo
length pair gives 14.2", so the real shift is somewhere between 14.2" and 14.4". The 0.2" is not worth
chasing before a measurement. Parked in Paradise lists the EXT cargo length as 157.9" (2020) and 161.3"
(2021, 2022) against 145.9", which gives 12.0" and 15.4". Those do not agree with each other, so I did
not use them.

Everything in the profile measured **from the rear doors** that sits at the front or over the axle moves
14.4": `slideRear`, `wellStart`, `buildLength`. This is an inference from "the extra body is behind the rear
axle". It is the same reasoning as the 28.5" shift in `docs/vans/transit-148el-hr.md`. I found no source
that gives these three numbers for the EXT directly.

Sanity check on `slideRear`: 106.4 + 49.2 = 155.6", inside the 160.2" cargo length. The regular 159
profile gives 92 + 49 = 141" against 146.0". Both leave about 5".

## The 18 values

Confidence: **high** = Ram's own table, opened and read (none yet). **medium** = a dealer or builder
page whose number means what the profile means, or Ram's own table seen only as a search excerpt. **low** = worked out from an estimate, or the number may be
defined differently from the profile. **guess** = copied from the regular 159 HR profile, no source at
all, or the source number is only a guess.

"Model years" is what the pages showed. "n/a" means no source.

| Param | Value (in) | Profile source | Confidence | Model years | Source and notes |
|---|---|---|---|---|---|
| `heightBare` | 77.1 | `estimate` | medium | 2020 to 2022 (Parked in Paradise EXT rows); 2026 shows 77.6 | Source URL: Parked in Paradise, https://www.parkedinparadise.com/ram-promaster-dimensions-interior-and-exterior/. Cargo height, high roof: 77.1 in the 2020, 2021 and 2022 EXT rows and in its high roof summary. Upfit Supply says 77 (rounded, its own measurement). Disagree: 77.6 (Jack Powell, 2026 listing); 76.0 (Everywhere with Claire, Weekly Driver "about 76", and the 2016, 2018 and 2023 2500 rows; vandraft 76 for the EXT high roof, a rounded box). No Ram figure was read for height, so I cannot call a winner by source rank. The profile uses 77.1: three EXT rows agree on it and Upfit's 77 is consistent. The 2020 and later 3500 EXT numbers are the closest match to this van. The 159 HR profile has 76.1; that is the older number. Published height is max cargo height, which may not be measured from the floor-rib tops the way the profile defines it. Measure. |
| `widthLowBare` | 75.6 | `estimate` | low | 2016 to 2022 rows, 2026 (same number) | Source URL: Parked in Paradise (same page). Published maximum cargo width is 75.6 (Parked in Paradise, Jack Powell, dupagechryslerdodgejeepram.com). That is the widest point, which is not guaranteed to be pillar face to pillar face below the curve. The 159 HR profile uses the same number. Kept as the best published figure. Vandraft rounds to 74. Measure. |
| `widthTopBare` | 73 | `estimate` | guess | n/a | Copied from the regular 159 HR profile. No source. Measure. |
| `curveStartBare` | 62 | `estimate` | guess | n/a | Copied from the regular 159 HR profile. No source. Measure. |
| `slideRear` | 106.4 | `estimate` | low | n/a | Derived: 92 (regular 159 HR profile, an estimate) + 14.4 (the shift above). The sliding door does not move relative to the front of the van. Measure: it decides where a bathroom can go. |
| `slideWidth` | 49.2 | `estimate` (was `spec`; excerpt only) | medium | Ram chart, edition not shown; the 2016 brochure has the same 49.2 | Source URL: Ram chart, https://www.ramtrucks.com/BodyBuilder/service/Image?imageId=MtQrP%2FFqLY5r%2Fest8MtGjGgHzAHGUTU0WB3rWuqSY7YmQ2vEhuBWBOxF6R12bStT%0A. Ram's "Side Sliding Doors Opening Width" (L508), 1250 mm = 49.2", in the 159 high roof extended column. Same in the 2016 brochure. Disagree: Upfit Supply 48.5 (own measurement); Weekly Driver, Bay Dodge and Parked in Paradise 49 (rounded; Parked lists a "42-49" range, and the 42.3 belongs to the 118" van); Bluebonnet says 49.8 for the 2026 van, source unknown. Profile uses Ram. Seen only as an excerpt of the PDF, so it stays `estimate` until the chart is opened. |
| `wellsBare` | 56 | `estimate` (was `spec`; excerpt only) | medium | Ram chart, edition not shown; 2016 to 2026 pages show 56 or 55.8 | Source URL: Ram chart (same file as above). Ram's "Width Between Wheel Wells" at floor (W201), 1422 mm = 56.0", the same in every wheelbase column. Also: Upfit Supply 56, Parked in Paradise 56.0 (2020 to 2022 EXT rows), Weekly Driver 56. Jack Powell lists "minimum cargo width" as 55.8, and the 2016 to 2018 Parked rows have 55.8 (probably the same measurement, rounded differently). **The 159 HR profile has 49.6, which has no source I found and disagrees with all of these.** I did not touch that profile, but it looks wrong. See "Found along the way". |
| `wellStart` | 44.4 | `estimate` | low | n/a | Derived: 30 (regular 159 HR profile, an estimate) + 14.4. The wheels sit at the same place relative to the front axle, so the wells are 14.4" further from the rear doors on the EXT. Measure. |
| `wellLength` | 35 | `estimate` | medium | n/a (Upfit Supply page, no year) | Source URL: Upfit Supply, https://upfitsupply.com/blogs/measurement-guides/ram-promaster-159-ext-wb-interior-cargo-measurements. Wheel well "35 W x 17 H x 9 D". I read W as the length along the van, because the 9" depth matches (75.6 - 56) / 2 = 9.8. That is a reading, not a labelled fact. The 159 HR profile has 34 (no source). Profile uses 35. Same page shows the same well for the regular 159. Measure. |
| `wellTub` | 17 | `estimate` | low | n/a (Upfit Supply page, no year) | Source URL: Upfit Supply (same page), the "17 H" of the wheel well, read as height above the floor. It is a builder's own measurement and may include the floor ribs or trim. The 159 HR profile has 11 (no source). The profile uses the taller number so a part drawn to clear it will not be too tight (the same choice the Transit EL doc made). Measure with a straightedge. |
| `doorOpening` | 61 | `estimate` | low | n/a (Upfit Supply page, no year) | Source URL: Upfit Supply (same page): rear door opening width 61. Disagree: 63.4 (Parked in Paradise, probably Ram's maximum figure); 60 (Weekly Driver, Bay Dodge, "opens to 60 inches"); 61.6 (the 159 HR profile, no source). Profile uses 61: the middle of the readings, and it matches Upfit's measurement for the 159 and EXT. Definition of "width" differs between pages. Measure at the narrowest point. |
| `slideHeight` | 69.1 | `estimate` (`ref` Parked in Paradise) | low | n/a | Parked in Paradise lists 69.1 in an unlabelled column of a third-party table. The Ram Body Builder chart excerpt also reads 69.1 in its H508 row (side sliding doors opening height) for the high roof columns, excerpt only. The sliding door is the same as on the regular 159. From the steel floor. Measure it. |
| `floorAboveGround` | 21 | `estimate` | medium | 2020 to 2022 rows, 2025 and 2026 pages | Source URL: Parked in Paradise (same page): 21.0 in the 2020 to 2022 EXT rows. Weekly Driver and Bluebonnet also say a 21" load floor. Published figure is the unloaded load floor height; the profile wants "van loaded", so it may sit a little lower. The 159 HR profile has the same 21. Measure. |
| `floorRib` | 0.25 | `estimate` | guess | n/a | Copied from the regular 159 HR profile. No source. Measure with a straightedge. |
| `buildLength` | 127.4 | `estimate` | low | n/a | **What it measures: rear doors to the back of the seats you keep**, the same definition as the regular 159 HR profile (113"). It is not the cargo floor length (160.2" per Ram). Derived: 113 + 14.4. This assumes the seats sit at the same place relative to the front of the van on both lengths, which I have not checked. Measure. |
| `wallCavity` | 2.5 | `estimate` | guess | n/a | Copied from the regular 159 HR profile. No source. Measure. |
| `pillarFirst` | 20 | `estimate` | guess | n/a | Copied from the regular 159 HR profile. The first pillar is counted from the rear door frame, which is at the new end of the body, so the number may hold. Not checked. Measure. |
| `pillarSpacing` | 24 | `estimate` | guess | n/a | Copied from the regular 159 HR profile. The extra 14.4" of body may have its own pillar spacing. No source. Measure each pillar. |

## Not used

- Cargo volume figures (462.9 to 468.9 cu ft). Not a profile parameter.
- Exterior numbers (250.6" long, 80.3" wide, 159" wheelbase, about 102.5" tall). Not profile parameters.
- Rear door opening height (70.5" for the high roof, from the Ram chart) and side door opening height
  (69.1"). No profile parameter holds them. `slideHeight` is on the backlog.
- Parked in Paradise cargo lengths for the 2020 to 2022 EXT rows (157.9", 161.3"). They do not agree
  with each other.
- Super high roof numbers (86" inside).
- Cutaway chassis numbers.

## Found along the way

- The regular 159 HR profile (`src/vans/promaster-159-hr.ts`) has `wellsBare` 49.6, which disagrees with
  Ram (56.0) and every page that I read. It also has `wellTub` 11, `wellLength` 34 and `slideWidth` 49
  with no source. I was told not to edit that file. It needs its own research pass.

## What would raise confidence

1. Open the Ram chart PDF in a browser and confirm 56.0, 49.2, 146.0, 160.2, 236.2 and 250.6 in the
   159 high roof extended column, and find the chart's edition year.
2. Find Ram's Body Builder guide for the 159 EXT: it should give the pillar positions, wheelhouse position
   and size, and the sliding door position.
3. Open the Parked in Paradise, Jack Powell and Upfit Supply pages and confirm the excerpt numbers above.
4. The owner measures the real van. That is the only way to get `measured`.
