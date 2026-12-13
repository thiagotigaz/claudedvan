# Ford Transit 148" extended length (Long-EL), high roof, cargo van

Profile: `src/vans/transit-148el-hr.ts` (id `transit-148el-hr`). Research for ADR-0010: every
value below has its source, confidence and model years. Written 2026-12-01.

## Read this first

- **No value is `spec`.** `heightBare` and `wellsBare` have a published Ford figure behind them (the
  Ford table), but that table is a dealer-hosted PDF that came back as binary and was never read; the
  figures are search excerpts. `docs/vans/README.md` section 4 and ADR-0010 reserve `spec` for a
  manufacturer page someone opened and read, so both are `estimate` with the Ford table in `ref`. They
  were `spec` in an earlier version of this doc and profile. Promote them once the table is opened.
  The rest are copied from the regular-length 148 HR profile (which is itself mostly estimates) or
  worked out from it. They are marked `estimate` in the profile and `guess` or `low` here. Derived
  values (`wellStart`, `slideRear`, `buildLength`) carry no `ref`: the Ford table is only the source of
  the 28.5" shift. Nothing is `measured`.
- **Model years.** The Long-EL body is high roof only (Emery Custom Builds, Eurocampers). One page
  (fordmasterx.com, "Ford Transit Cargo Dimensions Chart 2015 To 2026") covers 2015 to 2026. The
  figures I could check are from current-era (2026) sources. I did not find a source that ties a
  number to 2020 specifically, or one that shows any of these numbers changing between 2015 and
  2026. The seed goal said "2020 and later". What the sources support is "2015 to 2026, same
  published numbers, not checked year by year". Check the van's own year on the build.
- **Cargo van only.** The passenger van EL has different published numbers (cargo floor 170.2",
  between wheelhouses 53.7", cargo height 77.0") in the same Ford table. Do not use this profile for
  a passenger van without changing those.
- **How the sources were read.** Pages were found by search and the text below comes from the
  excerpts the search returned. Two fetches did not give readable text: the Ford spec table is a
  PDF that came back as binary, and jenkinsandwynnefordpro.com returned 403. So the Ford table and
  the Jenkins & Wynne figures are confirmed from search excerpts only, not by reading the whole page.
  Re-check them when you can open the pages.
- **Ford's table is hosted by a dealer.** The Ford spec table is at
  `jimriehlcommercial.com/brochures/ford-transit.pdf`. It looks like Ford's own interior
  dimensions table (the excerpt points to media.ford.com for updates), but the edition year is not
  shown. I could not find the Ford Body Builders Layout Book in this session.

## Sources

| Short name | URL | Kind | Used for |
|---|---|---|---|
| Ford table | https://jimriehlcommercial.com/brochures/ford-transit.pdf | Ford spec table, dealer-hosted | height, between wheelhouses, cargo floor length |
| Jenkins & Wynne | https://jenkinsandwynnefordpro.com/p/transit-roof-height | Ford dealer page | side door opening (63.0 x 51.2) |
| fordmasterx | https://fordmasterx.com/ford-transit-cargo-dimensions-chart/ | third-party chart, 2015 to 2026 | model-year range, cross-check |
| thevansmith | https://thevansmith.com/blogs/beginners-guide-to-the-vanlife/ford-transit-van-dimensions | upfitter blog | Long-EL row: 81.5 high, 70.2 wide, 54.8 wells, 172.2 floor |
| Emery | https://emerycustombuilds.com/transit-van-conversions/dimensions/ | van builder | EL is high roof only; +28" behind the rear axle |
| Eurocampers | https://www.eurocampers.com/ford-transit-roof-height-wheelbase-guide | camper dealer | EL adds about 28" behind the rear wheels |
| Upfit Supply | https://upfitsupply.com/blogs/measurement-guides/ford-transit-148-extended-wb-interior-cargo-measurements | upfit shop, own measurements | disagrees on several numbers; see below |
| vandraft | https://vandraft.com/vans/ford-transit-l4h3 | layout planner | rough box only (166 x 70 x 83) |

## The 28.5" shift

The EL is the same van as the regular 148 up to the rear axle, plus about 28" of body behind it.
The Ford table gives cargo floor length 172.2" (EL) against 143.7" (regular long), a difference of
**28.5"**. Overall length differs by 28.4" (263.9" against 235.5"). The front seats, wheelbase,
wheels and sliding door do not move. The rear doors do. Everything in the profile measured **from
the rear doors** therefore moves 28.5" for anything that sits at the front or over the axle:
`slideRear`, `wellStart`, `buildLength`. This is an inference from the "extra body is behind the
rear wheels" statements (Emery, Eurocampers, Upfit Supply). I found no source that gives these
three numbers for the EL directly.

Sanity check on `slideRear`: 118.5 + 51.2 = 169.7", inside the 172.2" floor length. The regular 148
profile gives 90 + 51.2 = 141.2" against 143.7". Both leave about 2.5".

## The 18 values

Confidence: **high** = Ford's own table, opened and read (none yet). **medium** = a dealer or builder
page, or Ford's table seen only as a search excerpt. **low** = worked
out from an estimate. **guess** = copied from the regular 148 HR profile, no source at all.

| Param | Value (in) | Profile source | Confidence | Model years | Source and notes |
|---|---|---|---|---|---|
| `heightBare` | 81.5 | `estimate` (was `spec`; excerpt only) | medium | 2015 to 2026 per fordmasterx; seen in 2026 sources | Ford table: cargo height (max), Long-EL high roof, 81.5. Same in Jenkins & Wynne, thevansmith, Eurocampers, fordmasterx, Emery. Disagree: Upfit Supply 79 ("HR", its own measurement), vandraft 83 (rounded box). Profile uses Ford (as an excerpt; the table was not read, so not `spec`): it is the published figure and several pages agree. Ford's figure is "max cargo height", which may not be measured from the floor-rib tops the way the profile defines it. Treat as the best published number, not a bare-steel measurement. The same number applies to the regular 148 HR, so it is not EL-specific. |
| `widthLowBare` | 71.5 | `estimate` | guess | n/a | Copied from the regular 148 HR profile. No source for pillar-face to pillar-face. Published "interior width" is 70.2 (thevansmith, Long-EL row), about 70 (Emery, vandraft). That is probably measured to the factory trim or the widest point, not between bare pillar faces, so it is not used. Measure. |
| `widthTopBare` | 64 | `estimate` | guess | n/a | Copied from the regular 148 HR profile. No source. Measure. |
| `curveStartBare` | 51 | `estimate` | guess | n/a | Copied from the regular 148 HR profile. No source. Measure. |
| `slideRear` | 118.5 | `estimate` | low | n/a | Derived: 90 (regular 148 HR profile, itself an estimate) + 28.5 (the shift above). The sliding door does not move relative to the front of the van. The 28.5 comes from the Ford table. Measure: it decides where a bathroom can go. |
| `slideWidth` | 51.2 | `estimate` | medium | not stated | Jenkins & Wynne lists the high roof side door opening as "63.0 x 51.2 in". The excerpt does not label which number is width, and I could not open the page. 51.2 is taken as the width because the regular 148 HR profile already uses 51.2 as the width and 63.0 fits a door height. That is a reading, not a confirmed fact, so the profile keeps `estimate`. Promote to `spec` once a page that labels width and height is read. The sliding door is the same on the regular and EL lengths. |
| `wellsBare` | 54.8 | `estimate` (was `spec`; excerpt only) | medium | 2015 to 2026 per fordmasterx; seen in 2026 sources | Ford table: cargo length between wheelhouses, 54.8 for the single rear wheel cargo van, Long and Extended. The dual-rear-wheel figure for the EL in the same table is 45.4. Also in thevansmith, fordmasterx, Emery (about 55), engineneeds. Disagree: Upfit Supply 52 (own measurement). Profile uses Ford (as an excerpt; not `spec`). Single rear wheel only. The same number is listed for the regular 148, so it is a shared figure, not measured on an EL. |
| `wellStart` | 55.5 | `estimate` | low | n/a | Derived: 27 (regular 148 HR profile, estimate) + 28.5. The wheels sit at the same place relative to the front axle, so the wells are 28.5" further from the rear doors on the EL. Measure. |
| `wellLength` | 36 | `estimate` | guess | n/a | Copied from the regular 148 HR profile. The wheel and tub are the same part on both lengths. Disagree: Upfit Supply says 35" (SRW, own measurement, rounded to the inch). Profile keeps 36: the origin of 36 is unknown, but so is how Upfit Supply measured, and the difference is 1". Measure. |
| `wellTub` | 12.625 | `estimate` | guess | n/a | Copied from the regular 148 HR profile. Disagree: Upfit Supply says 11" high (probably above the floor ribs or trim). Profile keeps 12.625, the taller value, so a part drawn to clear it will not be too tight. Measure. |
| `doorOpening` | 61 | `estimate` | guess | n/a | Copied from the regular 148 HR profile, which marks it `spec` with no URL. No source found, so it is `estimate` here. Disagree: Upfit Supply says 53" for the rear door width (own measurement, definition unknown, probably the narrowest point). Profile keeps 61. Measure. |
| `slideHeight` | 63.0 | **spec** (Ford layout book) | high | same table as `slideWidth` | **Ford: 63.0"**, H508 Side Cargo Door Opening Height, Jumbo wheelbase high roof column, layout book p. 19, from the steel floor. The overhead cabinets take their door top from this, less the new floor. |
| `floorAboveGround` | 27.875 | `estimate` | guess | n/a | Copied from the regular 148 HR profile, "van loaded". No source. The longer rear overhang may sit slightly differently under load. Measure. |
| `floorRib` | 0.375 | `estimate` | guess | n/a | Copied from the regular 148 HR profile. No source. Measure with a straightedge. |
| `buildLength` | 139.5 | `estimate` | low | n/a | **What it measures: rear doors to the back of the 2nd-row bench**, the same definition as the regular 148 HR profile (111"). It is not the cargo floor length. The Ford cargo floor length is 172.2" (from the rear doors forward to the back of the front seats, per engineneeds.com); do not use it here. Derived: 111 + 28.5. This assumes the bench sits at the same place relative to the front seats on both lengths, which I have not checked. Measure. |
| `wallCavity` | 2.5 | `estimate` | guess | n/a | Copied from the regular 148 HR profile. No source. Measure. |
| `pillarFirst` | 22 | `estimate` | guess | n/a | Copied from the regular 148 HR profile. The first pillar is counted from the rear door frame, which is at the new end of the body, so the number may hold. Not checked. Measure. |
| `pillarSpacing` | 24 | `estimate` | guess | n/a | Copied from the regular 148 HR profile. Transit pillars are not evenly spaced, and the extra 28" of body may have its own spacing. No source. Measure each pillar. |

## Not used

- Cargo volume figures (487.3 cu ft behind the first row, 536.4 cu ft with seats deleted). Not a
  profile parameter. Source: Ford table, Brewster Ford.
- Exterior numbers (263.9" long, 110.4" tall, 148" wheelbase). Not profile parameters.
  Jenkins & Wynne says 110.1" tall for the high roof; other pages say 110.4". Not needed.
- Rear door opening height (74.3", Jenkins & Wynne). No profile parameter holds it.

## What would raise confidence

1. Read Ford's Body Builders Layout Book for the Long-EL high roof: it should give the pillar
   positions, wheelhouse position and size, side door position and width.
2. Open the Jenkins & Wynne page and the Ford table PDF and confirm the excerpt numbers above.
3. The owner measures the real van. That is the only way to get `measured`.

## Ford's layout book (read 2026-12-02)

The owner downloaded Ford's Transit Body Builder Layout Book (MY2020, rev. 2020-12-28; MY2021 has the
same figures) from https://www.fordpro.com/en-us/upfit/publications/, and it was read in full. Its
"Transit Van, Jumbo, High roof" column on p. 19 supersedes the excerpts above for these four values, now `spec`
in the profile:

| key | Ford | Ford's label |
|---|---|---|
| `heightBare` | 81.5" | H505 Cargo Height Maximum (the profile measures to the roof bows, which can be a little lower: measure) |
| `wellsBare` | 54.8" (1392 mm; the inch row leaves the cell blank) | W201 Cargo Width Between Wheelhouse |
| `doorOpening` | 61.7" (was 61") | W203 Rear Cargo Door Opening Width |
| `slideWidth` | 51.2" | L508 Side Cargo Door Opening Width, Sliding |

Also from p. 19, not profile values: rear door opening height 74.3", side door opening height 63.0",
cargo length at the floor 172.2". Drill zones, mounting points and upfitter power (CCP1/CCP2), which
apply to every Transit body: `docs/vans/transit-ford-manuals.md`. Every other value in the profile
is still an estimate.
