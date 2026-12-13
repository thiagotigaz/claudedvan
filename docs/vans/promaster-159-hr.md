# Ram ProMaster 159" wheelbase, standard body, high roof, cargo van: van data

Profile: `src/vans/promaster-159-hr.ts` (`promaster-159-hr`). Rules: ADR-0010, `docs/MISSION.md`.
Written 2026-12-01.

**Status: unfinished research.** No Ram document could be opened, so no value is `spec`. All 17
values stay `estimate`. Three of them now carry a `ref` to a page that was opened and read
(`heightBare`, `widthLowBare`, `wellsBare`); see "Read this first". No numeric value was changed
in this pass.

## Read this first

- **No Ram document was read.** Every Ram, dealer and upfit page I tried was blocked, missing or
  unreadable (table in "Sources"). The only page whose numbers I read myself is vandimensions.com,
  a third-party database that does not cite where its numbers come from. That is not a
  manufacturer spec, so under ADR-0010 it supports an `estimate` with a `ref`, not `spec`.
- **Everything marked "excerpt" below was seen only in a search-result snippet**, not by opening
  the page. Do not promote anything to `spec` from an excerpt.
- **`wellsBare` is probably wrong.** The profile says 49.6". Every source that gives the gap
  between the wheel wells says 55.8" or 56" (list below); none says anything near 49.6". The
  value was **not** changed in this pass: the test suite could not be run in this session, and
  `betweenWells` in `src/engine/compose.ts` is computed from it, so the change belongs in its own
  change with `npm test` and a look at the `family-four-promaster` recipe. Logged in `docs/BACKLOG.md`.
- **Model years.** Mission scope is 2014 and later. vandimensions.com is titled "2013-on" and
  gives one set of numbers with no year split. Retail pages split the high-roof cargo height into
  76.0" (2020 to 2023 rows) and 77.6" (2026 rows), and Ram's own sheets (excerpts) give 77.1" in
  both 2019 and 2024. Nothing I could open shows which is right for a given year, or whether the
  van changed at all. Check the real van's year.
- **Scope.** This profile is the **159" standard body, high roof, cargo van**. Do not mix in the
  159" extended body (about 14" longer) or the Super High Roof (86.4" cargo height; see the 2023
  section). Cargo van only: window vans and cutaways have a different interior.
- **Naming.** Ram calls it "3500 High Roof 159 WB" (also 2500 on the same body; the 1500 is only
  sold on the 118" and 136" wheelbases per the sources seen). Ram's lengths are called L3 (159")
  and L4 (159" extended) by vandimensions, "12 ft cargo length" by Ram's buyer's guide.

## Sources

"Opened" means I fetched the page in this session and read the text. Anything else is labeled.

| id | what | URL | opened? |
|---|---|---|---|
| V1 | vandimensions.com, "Dimensions of RAM ProMaster (2013-on)". Third-party database, no primary source cited. | https://vandimensions.com/database/ram/promaster | **Yes.** Fetched (200) and the summary list read: cargo length 145.9" for L3 (159"), width 75.6", height 76" for H2 (high roof), width between wheel arches 55.8". The detailed tables were cut off. |
| P1 | Parked In Paradise, "RAM ProMaster Dimensions: Interior and Exterior" (blog, page updated 2025-11) | https://www.parkedinparadise.com/ram-promaster-dimensions-interior-and-exterior/ | **Partly.** Fetched (200) but the response was cut off before the table. Read from the page: FAQ text says high roof standing height 77.1" and interior width 75.6". The table rows (by year, with the 56.0, 77.1, 143.5, 21.0 columns) are from a search excerpt, column headings not visible. |
| U1 | Upfit Supply, ProMaster 159 WB interior cargo measurements (upfit shop) | https://upfitsupply.com/blogs/measurement-guides/ram-promaster-159-wb-interior-cargo-measurements | **No.** Fetch returned 200 but only page script, no measurements. Figures are from a search excerpt. The 159 EXT page (`.../ram-promaster-159-ext-wb-interior-cargo-measurements`) is also excerpt only and shows the same door and wheel well numbers. |
| J1 | Jack Powell, RAM ProMaster dimensions by model year (dealer) | https://www.jackpowell.com/manufacturer-information/ram-promaster-dimensions/ | **No.** 403. Excerpt only. |
| R1 | Ram Body Builders Guide, 2016 ProMaster (address from a forum post) | http://www.ramtrucks.com/en/bodybuildersguide/2016/rampromaster/ | **No.** The address answered 200 but served Ram's home page, not the guide. The guide itself was not found. |
| R2 | Stellantis Fleet, MY24 Ram ProMaster buyer's guide (Ram's own spec table) | https://www.stellantisfleet.com/content/dam/fca-fleet/na/fleet/en_us/shopping-tools/brochures-literature/docs/buyers-guide/2024/MY24_RAM_Promaster.pdf | **No.** 404 today. Excerpt only. |
| R3 | Ram Commercial 2021 ProMaster spec sheet (S3-hosted PDF) | https://s3.amazonaws.com/chryslermedia.iconicweb.com/mediasite/specs/2021_RAM_Commercial_ProMaster_SPp8c7bh6tk02sincsqsoto8669v.pdf | **No.** Fetch returned binary PDF data that could not be read. Excerpt only. |
| R4 | Ram 2019 ProMaster spec sheet (S3-hosted PDF) | https://s3.amazonaws.com/chryslermedia.iconicweb.com/mediasite/specs/2019_Ram_ProMaster_SPiedn8ttp0mglpleskh601hu2di.pdf | **No.** Binary, unreadable. Excerpt only. |
| D1 | Scott Evans Chrysler Dodge Jeep Ram, "2026 RAM ProMaster Dimensions" (dealer) | https://www.scottevanschryslerdodgejeep.com/2026-ram-promaster-dimensions/ | **No.** 403. Excerpt only. |
| D2 | DuPage Chrysler Dodge Jeep Ram, ProMaster cargo van dimensions (dealer) | https://www.dupagechryslerdodgejeepram.com/ram-promaster-cargo-van-dimensions/ | **No.** Excerpt only. |
| F1 | ProMaster Forum, "159 Internal Dimensions" (2016-era thread) | https://www.promasterforum.com/threads/159-internal-dimensions.60586/ | **No.** Excerpt only. |
| O1 | Other pages seen only as excerpts: darien.co (https://darien.co/vanlife/vans/ram-promaster-van-dimensions/), vandraft.com (https://vandraft.com/vans/ram-promaster-cargo-2500-hr-159-wb), plancamper.net (https://www.plancamper.net/en/van/ram-promaster) | | **No.** Excerpts only. |
| L1 | Leads from the plan that I did not see myself: carspecs.us (55.80 between wheelhouses), jackpowell.com wheel well figure (55.8), everywherewithclaire.com (cargo height 76.0, floor length 145.9) | | **Not seen.** Taken from the plan, unverified. Not used as evidence. |

A URL goes in `ref` only after someone has read the number there. The `ref` on an `estimate` is
the page where the number was read, even when the page disagrees with the profile (the `note` says so).

## The 18 values

Columns: key; profile value (inches, unchanged by this pass); `source` after this pass;
confidence in the profile value; model years; every figure found, with its source; and which
one the profile uses.

| key | profile value | `source` | confidence | years | figures found, and choice |
|---|---|---|---|---|---|
| `heightBare` | 76.1 | estimate, `ref` V1 | medium | not confirmed | **Disagree.** 76" (V1, read; also D1, D2, vandraft excerpts); 76.0" (J1 excerpt, 2020 to 2023 rows; L1 says the same); 77" (U1 excerpt, "inside roof height"); 77.1" (P1 FAQ, read, "standing height" with no insulation; P1 table and R2 excerpts: Ram's "cargo height max" for the high roof, 2019 and 2024); 77.6" (J1 excerpt, 2026 rows). Ram's buyer's guide labels the high roof as 6 ft 4 in (R2 excerpt; a 2023 trade-press quote says the same, see the 2023 section), which is 76". Profile keeps 76.1": no source gives 76.1 exactly; it is within 0.1" of 76.0" (1930 mm in V1). The gap to 77.1" is unexplained: it may be a different measuring point (Ram's "max" height against a retail "cargo height"). The profile asks for floor-rib tops to roof bows, which none of the published figures is stated to be. Needs a measurement. |
| `widthLowBare` | 75.6 | estimate, `ref` V1 | medium | 2014 to 2026 per sources, not year-checked | 75.6" in V1 (read), P1 (FAQ, read), and in J1, D1, D2, forconstructionpros.com (quoting Ram for the 2023 van) as excerpts. vandraft says 74 (a rounded box), plancamper 1920 mm = 75.6". Everyone agrees. It is Ram's "maximum cargo width", probably measured at the widest point of the interior, not necessarily pillar face to pillar face, so it stays `estimate`. The ProMaster walls are near vertical, so the pillar-to-pillar width is likely close. Measure to confirm. |
| `widthTopBare` | 73 | estimate | low | n/a | Guess. No source. No published figure for the width at the roof. Sources describe the sidewalls as nearly vertical (forconstructionpros.com excerpt), which fits a small narrowing but not necessarily the 2.6" in the profile. Measure. |
| `curveStartBare` | 62 | estimate | low | n/a | Guess. No source found. Measure from the steel floor. |
| `wellsBare` | 49.6 | estimate, `ref` V1 | low | 2014 to 2026 per sources | **Disagree, strongly.** 55.8" (V1 "width between the wheel arches", read; D1, D2 excerpts; L1 lists carspecs.us 55.80 and jackpowell 55.8, not seen); 56" (U1 excerpt; Ram buyer's guide R2 excerpt "between wheel wells"; R3, R4 and P1 table excerpts, column unlabeled but identical in every year seen; darien.co excerpt). Nothing supports 49.6". **Not changed here** (see "Read this first"). The label "between the steel wheel tubs" matches "between wheel wells". Recommended: change to 55.8" in a separate change, then run `npm test`, and re-check `family-four-promaster`. Wheel tub covers or trim could narrow the gap in a finished build; the bare steel figure is the published one. |
| `wellStart` | 30 | estimate | low | n/a | Guess. No source. F1 (2016 forum, excerpt) gives some distances (38" from the door to the front of the wheel hump) but with no clear definition. Not used. Measure. |
| `wellLength` | 34 | estimate | low | n/a | Guess. U1 excerpt gives wheel wells "35 W x 17 H x 9 D", where W is probably the length along the van. Unopened, so it stays a note. Profile keeps 34: no way to tell which is right. Measure. |
| `wellTub` | 11 | estimate | low | n/a | **Disagree.** U1 excerpt: wheel well 17" high x 9" deep (same row as the 35" width). Unopened, and it does not say where the height is measured from. If it is from the steel floor, the profile is 6" too low; if it is from the ground or the top of the arch, it says nothing about the tub above the floor. Profile keeps 11: no source. Measure. |
| `doorOpening` | 61.6 | estimate | low | n/a | **Disagree slightly.** 61" (U1 excerpt, "door opening width, rear"). No source for 61.6". Profile keeps 61.6": unopened source, 0.6" apart. Measure. |
| `slideRear` | 92 | estimate | low | n/a | Guess. No source. U1 excerpt lists "wall space" widths (driver side 135", passenger side 85.5" on the 159) which hint at the passenger-side wall before the door, but that is wall length, not the door position from the rear doors. Not used. Measure: it decides where a bathroom can go. |
| `slideWidth` | 49 | estimate | low | n/a | **Disagree slightly.** 48.5" (U1 excerpt, "door opening width, side"). No source for 49. Keeps 49: unopened source, 0.5" apart. Measure. |
| `slideHeight` | 69.1 | estimate, `ref` Parked in Paradise | low | n/a | Parked in Paradise lists 69.1 in an unlabelled column of a third-party table. The Ram Body Builder chart excerpt also reads 69.1 in its H508 row (side sliding doors opening height) for the high roof columns, excerpt only. Same door as the 136 high roof. From the steel floor. Measure it. |
| `floorAboveGround` | 21 | estimate | low | n/a | The P1 table excerpt has a 21.0" column in every row (2019 and 2021, 159 and 136 wheelbases); the plan reads it as the unloaded load height. Column heading not visible, page not read to that point. Profile keeps 21. Loaded height will be lower. Measure the real van, loaded. |
| `floorRib` | 0.25 | estimate | low | n/a | Guess. No source. Measure with a straightedge. |
| `buildLength` | 113 | estimate | n/a | n/a | Design choice, not a Ram figure. Not the cargo floor length: 145.9" (V1, read; D2, F1 excerpts; F1 says that is the "cargo body overall length", to the bumper), 143.5" (Ram load floor length, R2 and P1 table excerpts, 2019 and 2024), 147.1" (J1 excerpt, 2026 2500 HR 159). |
| `wallCavity` | 2.5 | estimate | low | n/a | Guess. No source. Measure. |
| `pillarFirst` | 20 | estimate | low | n/a | Guess. No source. Measure. |
| `pillarSpacing` | 24 | estimate | low | n/a | Guess. No source. Measure each pillar. |

### Why ten values have no source

`buildLength` is where this build stops, so it is a design number. `pillarFirst`, `pillarSpacing`,
`wallCavity`, `floorRib`, `widthTopBare`, `curveStartBare`, `wellStart`, `wellLength` and
`slideRear` are structural details inside the body. The figures found are about the cargo box
(length, width, height, door openings); none describes pillar positions, rib depth, where the
walls start to lean, or where the wheel tub and sliding door sit from the rear doors. Builders
measure these on a real van, or they are in Ram's body builder guide, which was not found.

Other figures seen and not used by the profile: cargo volume 420 cu ft for the 159" HR (D1, D2,
R3 excerpts), overall length 236.2" and overall height 102.1" (darien.co excerpt; R2 lists the same
length), body width 81.3" / 80.3" (R2, D1 excerpts), 6.9" ground clearance (R3, KBB excerpts).

## What changed in the 2023 refresh

All of this is from search excerpts (motor1.com, carscoops.com, overlandexpo.com, jdpower.com,
ccjdigital.com, forconstructionpros.com, kbb.com, carvana.com). No page was opened.
A follow-up pass, `docs/vans/promaster-2023-changes.md`, re-tested these leads (still excerpts only),
compared 2014-2022 with 2023-2026 for all four ProMaster profiles, and found no 2023 change to this body.

**Confirmed by several sources (as excerpts):**

- Exterior: a new front fascia and grille, and optional LED headlights. Black Appearance Package.
- Options: a roll-up rear door, a parallel and perpendicular park assist, a fleet telematics
  package. One source (forconstructionpros.com excerpt) says the roll-up door is only available
  with the new Super High Roof on the extended body, so it may not be available on this van.
- Roof: a new **Super High Roof**, 86.4" maximum cargo height (carvana.com excerpt; Ram's buyer's
  guide R2 excerpt lists 86.4 too), roughly 10" over the high roof. Introduced on the 159" extended body for 2023.
- Powertrain, interior and safety changes were in the **2022** model year; the 2023 refresh carried
  them over (carvana.com, jdpower.com excerpts). One source calls 2023 a mid-cycle refresh (kbb.com excerpt).
- Cargo width stayed at 75.6" (forconstructionpros.com, quoting Ram for 2023). The high roof's
  cargo height was quoted as 6 ft 4 in (76") in 2023 trade press (ccjdigital.com excerpt), which
  matches the 76.0" J1 gives for 2023.

**Not confirmed:**

- Whether the 159" **standard** body gets the Super High Roof, and when. U1's 159 page says
  "beginning in 2024" (one excerpt, unopened); this is separate from the 159" extended (2023).
  If you buy a 2024 or later van, check its roof. This profile is the high roof only.
- Whether the high roof's cargo height or length changed after 2023. J1's excerpt lists 76.0" and
  145.9" floor length under 2023 and 77.6" and 147.1" under 2026, for the same body. Ram's own
  sheets (R2, R3, P1 table, excerpts) give 77.1" and 143.5" in both 2019 and 2024. So the
  difference may be a different measuring method, not a change to the van. The year it appears,
  if it is real, is unknown. J1 could not be opened.
- Wheel well size, door openings, floor height: nothing says they changed in 2023.

**Effect on this profile:** no dimension of the 159" high roof cargo van is confirmed to have
changed in the 2023 refresh. No profile value is affected by it. The unresolved 76.0 / 77.1 / 77.6
spread in `heightBare` is a source disagreement that also needs a measurement, not a refresh effect.

## How this was researched

On 2026-12-01 these were fetched: U1 (script only), J1 (403, tried at two addresses), R1 (home
page, not the guide), R2 (404), R3 and R4 (binary), D1 (403), V1 (read), P1 (partly read). Search
excerpts supplied everything marked excerpt, including the whole 2023 section. No Ram body
builder guide was read, and I did not find a current address for one.

## Open gaps

1. Read Ram's ProMaster body builder / upfitter guide (the 2016 guide address in F1 now serves
   Ram's home page; look under Ram Commercial upfit or the Stellantis fleet site) or the Ram spec
   sheet in a browser. Record the URL that opens, the page and the model years. Then set
   `source: 'spec'` with `ref` for `widthLowBare`, `wellsBare`, `doorOpening`, `slideWidth`,
   and `heightBare` if the guide's definition matches floor-rib tops to roof bows.
2. Change `wellsBare` to about 55.8" in its own change, run `npm test`, and re-tune the
   `family-four-promaster` recipe (`src/recipes/index.ts`) if its bunk heights or bay checks move.
3. Open U1 and J1 in a browser and confirm the excerpt numbers (door openings 48.5" and 61",
   wheel well 35 x 17 x 9, cargo height by year).
4. Find out whether the 76.0 / 77.1 / 77.6 cargo-height spread is a measuring method or a
   model-year change, and fix the `blurb` model years.
5. The owner measures the real van and sets `measured`: `widthLowBare`, `widthTopBare`,
   `curveStartBare`, `wellsBare`, `wellStart`, `wellLength`, `wellTub`, `slideRear`,
   `floorAboveGround`, `floorRib`, `wallCavity`, `pillarFirst`, `pillarSpacing`.
