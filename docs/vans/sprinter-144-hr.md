# Mercedes-Benz Sprinter 144" wheelbase, high roof, cargo van (VS30): van data

Profile: `src/vans/sprinter-144-hr.ts` (`sprinter-144-hr`). Rules: ADR-0010, `docs/MISSION.md`.
Written 2026-12-01. Same layout as `docs/vans/promaster-159-hr.md` and `docs/vans/transit-148-lr.md`.

**Status: unfinished research.** No Mercedes-Benz document could be read, so no value is `spec`.
All 18 values are `estimate`. Five of them carry a `ref` to a page that was opened and read
(`heightBare`, `widthLowBare`, `wellsBare`, `slideWidth`, `slideHeight`); see "Read this first". Nothing is
`measured`.

## Scope

**144" wheelbase, high roof, cargo van, VS30 (2019 and later).** Excluded: the 170", the 170"
extended, the standard roof, the crew van and the passenger van. The Sprinter cargo van is sold
as 2500, 3500, 3500XD and 4500 on the same 144" body; the interior numbers below are not split by
weight class. Naming: Mercedes sales code D03 is the high roof and the wheelbase code is 3665 mm
(144"), per the VS30 nomenclature bulletin (M3, excerpt only).

## Read this first

- **No Mercedes document was read.** The Body and Equipment Guideline (BEG) for the Sprinter
  (2019 to present, internal code C907 / BM907) exists on the Mercedes-Benz Vans Upfitter Portal.
  Its index page opened (M2), but the PDF answered **403 Access Denied** at both `mbvans.com` and
  `www.mbvans.com` (M1). The VS30 nomenclature bulletin (M3) answered 403 too. The Mercedes US
  Sprinter cargo van page (M5) opened, but the fetch returned only the page head and navigation,
  not the specification tables. So **nothing here is `spec`** (ADR-0010).
- **What was read.** One page was opened and read for numbers: vanometry.com (V1). It is a
  third-party planner site. It says its figures come from Mercedes-Benz for the 2026 model year
  and rounds them to whole inches. That is the page's own claim, which I could not check against
  Mercedes. Under ADR-0010 it supports an `estimate` with a `ref`, not `spec`.
- **Everything marked "excerpt" below was seen only in a search-result snippet**, not by opening
  the page (or the page opened but the fetch was cut off before the numbers). Do not promote
  anything to `spec` from an excerpt.
- **Model years.** Mission scope is 2019 and later. V1 says the dimensions have not changed since
  2022 (its claim). The detailed figures (36 x 12 x 9 wheel wells, 53.1 between them) also appear
  in an Upfit Supply copy that says it applies to 2006 to 2022 vans (U2, excerpt), which includes
  the older Sprinter generation. So a figure that matches in both places does not prove the 2019
  van has it. Nothing found shows a year-to-year change between 2019 and 2026, and nothing shows
  that there was none. Mercedes' 2D drawing list has MY19 and MY16 cargo 144 HR drawings (M4,
  excerpt): the 2019 drawing is the one to read first. Check the real van's year.
- **Plan leads I did not see.** The plan lists 49.6" for the side door (raycatenaedison,
  vanometry), 137.4" for interior cargo length (flatlinevanco.com) and transportli.com as sources.
  I did not see 49.6" or 137.4" in any page or snippet I read, and I did not see flatlinevanco.com
  or transportli.com at all. V1, which I did open, says 50" for the side door. These are not used
  as evidence (L1 in the table).
- **`buildLength` is a design choice**, not a Mercedes figure (see the row).

## Sources

"Opened" means I fetched the page in this session. "Read" means the numbers I used were in the text
the fetch returned. Anything else is labeled.

| id | what | URL | opened? |
|---|---|---|---|
| M1 | Mercedes-Benz, Body and Equipment Guideline Sprinter BM907, Edition 2025-6 (PDF; the file name is `06062025_BEG_Sprinter_907.pdf`) | https://mbvans.com/content/dam/mb-vans/us/upfitter/06062025_BEG_Sprinter_907.pdf | **No.** 403 Access Denied (also at `www.mbvans.com`). Excerpt only: it lists the 144" cargo body codes (M2CA4 and similar). No dimension was seen. |
| M2 | Mercedes-Benz Vans Upfitter Portal, "Body and Equipment Guidelines (BEG)" index | https://www.mbvans.com/en/upfitter/tech-info/beg | **Opened (200), not a source of numbers.** The fetch was cut off in the page header, before the document links. A search excerpt of the page lists the Sprinter (2019 to present) C907 editions: 2026-9, 06062025, 9112024 and 2022-5. I did not see the links to them, and I did not open the 2026-9 edition. |
| M3 | Mercedes-Benz, "Sprinter VS30 internal codes and nomenclature" technical bulletin (PDF) | https://www.mbvans.com/content/dam/mb-vans/us/upfitter/bulletins/sprinter-vs30-internal-codes-and-nomenclature.pdf | **No.** 403. Excerpt only: D03 is the high roof, wheelbase code 3665 mm (144"). |
| M4 | Mercedes-Benz Vans Upfitter Portal, 2D drawings | https://www.mbvans.com/en/upfitter/tech-info/drawings/2d | **Opened (200), head only.** The drawing list is from a search excerpt: MY19 Sprinter Cargo 2500 144 HR, 3500XD 144 HR (SuperSingle and DRW), and MY16 144 HR drawings, as PDF and DXF. I did not open any drawing. Interior dimensions and pillar positions might be in them. |
| M5 | Mercedes-Benz Vans US, 2026 Sprinter Cargo Van page | https://www.mbvans.com/en/sprinter/cargo-van | **Opened (200), head only.** The fetch returned the page head and navigation, not the specification tables. No number read. |
| V1 | Vanometry, "Mercedes Sprinter cargo van interior dimensions (144" and 170")", updated 2026-11-15. Third-party planner site; cites M5 and says the figures are Mercedes' for 2026. | https://vanometry.com/dimensions/sprinter-van-dimensions | **Yes, read.** The 144" High section: 133" long, 70" wide, 79" (201 cm) tall, about 53" between the rear wheel wells, side door opening 50" wide by 72" tall; each rear wheel well takes about 8.5". Whole inches. |
| R1 | Ray Catena Edison (Mercedes dealer), "Sprinter Van Dimensions" | https://www.raycatenaedison.com/sprinter-van-dimensions/ | **No.** 403. Excerpt only. 144" HR: standing height 79.1", max width at floor 70.4", rear door width 61.2", cargo bed length 132.9", width at wheelhouse 53.1", unloaded load height 27.4". 144" standard roof: standing height 67.7", load height 27.5", dual door width side 51". |
| U1 | Upfit Supply, Sprinter 144 WB interior cargo measurements (upfit shop) | https://upfitsupply.com/blogs/measurement-guides/mercedes-benz-sprinter-144wb-interior-cargo-measurements | **No.** Fetch returned 200 but only page scripts and styles, no table. Excerpt only: inside roof height 66.5" (standard) and 77.5" (high), side door opening 51.5", rear 61", wheel wells 36" W x 12" H x 9" D, 53.1" between them, wall space 116" (driver) and 71" (passenger). |
| U2 | Copy of the Upfit Supply text hosted as a PDF | https://cdn.prod.website-files.com/6754caa9e5c867c4165c917a/67adcdd0783352518a6e7b47_54436217244.pdf | **No.** Excerpt only: 1350 mm = 53.1" between the wheel arches, wheel well 36 x 12 x 9 (SRW only), "applies to" model years 2006 to 2022. |
| T1 | The Van Smith, Sprinter van dimensions | https://thevansmith.com/blogs/beginners-guide-to-the-vanlife/mercedes-benz-sprinter-van-dimensions | **No.** Excerpt only: high roof 79.1" standing height, 53" at the wheelhouse, 70" at the floor, cargo length 133", load height 27 to 31", 144 HR overall 233.5" long. |
| D1 | Darien, "Mercedes Sprinter Van High Roof Dimensions" | https://darien.co/vanlife/vans/mercedes-sprinter-van-dimensions/ | **No.** Excerpt only: 144" HR 79.1" high, 132.9" long, 53.1" at the wheel well, 70.4" max width. |
| S1 | Mercedes-Benz of Silver Spring (dealer blog, 2021) | https://www.mercedesbenzsilverspring.net/blog/2021/december/5/what-are-the-mercedes-benz-sprinter-van-interior-dimensions.htm | **No.** Excerpt only: same numbers as R1 (79.1, 132.9, 53.1, 70.4). |
| G1 | Laguna Sprinter Vans (dealer), 2026 cargo van dimensions | https://www.lagunasprintervans.com/mercedes-benz-sprinter-cargo-van-dimensions/ | **No.** Excerpt only: about 79" high-roof interior height, about 53" between the wheelhouses, about 70" max floor width. |
| G2 | Mercedes-Benz of Plano (dealer), Sprinter van guide | https://www.mbplano.com/sprinter-van-guide-plano-businesses/ | **No.** Excerpt only: 2026, 2500 144" standard roof 133" floor, 70" wide; 79.1" standing height listed for the 170" HR. Not used for a number. |
| B1 | Sprinter Body & Equipment Guidelines 2016/2017 (PDF) | https://www.sprinter-rv.com/wp-content/uploads/2010/09/Sprinter-Body-Equipment-Guidelines_2016.pdf | **No.** Excerpt only. An earlier generation (906 / NCV3), so out of scope for a 2019 and later profile. Not used. |
| L1 | Leads from the plan that I did not see: 49.6" side door, 137.4" interior cargo length, flatlinevanco.com, transportli.com | | **Not seen.** Not used as evidence. |

A URL goes in `ref` only after someone has read a number there. The `ref` on an `estimate` is the
page where the number was read, even when the page rounds it (the `note` says so).

## The 18 values

Columns: key; profile value (inches); `source`; confidence in the profile value; model years; every
figure found, with its source; and which one the profile uses and why. Confidence: **medium** = a
published figure that several pages agree on, but no Mercedes document read. **low** = one weak
source or a figure read for a different thing. **guess** = no source.

| key | profile value | `source` | confidence | years | figures found, and choice |
|---|---|---|---|---|---|
| `heightBare` | 79.1 | estimate, `ref` V1 | medium | 2019 to 2026 not checked year by year; V1 says unchanged since 2022 | 79" (V1, read, 201 cm = 79.1"); 79.1" (R1, T1, D1, S1 excerpts, "standing height"); about 79" (G1 excerpt). **Disagree:** 77.5" (U1 excerpt, "inside roof height", high roof; the shop's own measurement or a different measuring point). **Used: 79.1**, because the 201 cm on V1 is 79.1" and four other pages say 79.1. All of these are a published standing height, not the profile's floor-rib tops to roof bows, so it can be a little high. Measure it. |
| `widthLowBare` | 70.4 | estimate, `ref` V1 | medium | 2019 to 2026 not year-checked | 70.4" "max width at floor" (R1, D1, S1 excerpts); 70" (V1, read; also T1, G1 excerpts, 178 cm = 70.1"); 70.1" (U2 excerpt, "interior width"). **Used: 70.4**, the more precise figure that three pages agree on; V1 rounds to 70. This is the widest point of the box, not pillar face to pillar face, so it stays `estimate`. Measure it. |
| `widthTopBare` | 64 | estimate | guess | n/a | No source. No page gives a width at the roof. V1's cross-section drawing shows the roof narrower than the floor, but that is a drawing in a planner template, not a measurement. 64 is the Transit 148 HR guess (the Sprinter walls also lean in at the roof). Measure it. |
| `curveStartBare` | 55 | estimate | guess | n/a | No source. Chosen as about 70% of the roof height, between the Transit HR guess (51 of 81.5, about 63%) and the ProMaster (62 of 76.1, about 81%), and below `heightBare`. From the steel floor. Measure it. |
| `wellsBare` | 53.1 | estimate, `ref` V1 | medium | 2019 to 2026 not year-checked | 53.1" (R1, D1, S1, U1 excerpts; U2 excerpt, "1350 mm", SRW only); 53" (V1, read, "about 53"; T1, G1 excerpts). Everyone agrees. **Used: 53.1.** Single rear wheel; dual rear wheel vans (3500 and up) have different wheel wells and were not looked at. V1 also says each well takes about 8.5", which fits (70.4 − 53.1) / 2 = 8.65". |
| `wellStart` | 27 | estimate | guess | n/a | No source. No page gives where the wheel well starts from the rear doors. 27 is the Transit 148 HR guess; the 144 HR cargo van is 233.5" long overall (T1 excerpt) against 235.5" for the Transit 148, and the wheelbase is 3.6" shorter, so it is not unreasonable, but it is not checked. Measure it. |
| `wellLength` | 36 | estimate | low | U2 says 2006 to 2022 | 36" W (U1 and U2 excerpts, "36" W x 12" H x 9" D"). W is read as the length along the van; that is an inference. Excerpt only, so no `ref`. Also matches the Transit 148 HR guess. Measure it. |
| `wellTub` | 12 | estimate | low | U2 says 2006 to 2022 | 12" H (U1 and U2 excerpts, same row as 36 W and 9 D). It does not say where the height is measured from; if it is above the steel floor this is right, if from the top of the arch it is not. Excerpt only. Measure it. |
| `doorOpening` | 61.2 | estimate | medium | not stated | 61.2" "door width, rear" (R1 excerpt); 61" (U1 excerpt, "door opening width, rear"). Close. **Used: 61.2.** Probably the width at the widest point of the opening. Excerpts only, so no `ref`. Measure it. |
| `slideRear` | 80 | estimate | guess | n/a | No source gives where the sliding door opening starts from the rear doors. Worked out: the 133" cargo floor minus the 50" opening minus about 3" at the front, which assumes the opening runs to near the front of the floor, as on the Transit profile (143.7 − 51.2 − 2.5 = 90). That is a made-up scaling, not a measurement. U1 excerpt lists wall space (driver 116", passenger 71") which hints at the passenger wall before the door, but is a wall length, not the door position. Not used. Measure it: it decides where a bathroom can go. |
| `slideWidth` | 50 | estimate, `ref` V1 | low | not stated | 50" (V1, read, "side door opening is 50 in wide and 72 in tall", the high roof section). **Disagree:** 51.5" (U1 excerpt, "door opening width, side"); 51" (R1 excerpt, the standard roof and crew van rows, "dual door width-side"). The 49.6" in the plan was not seen (L1). **Used: 50**, the one figure I read on a page. Measure it. |
| `slideHeight` | 72 | estimate, `ref` V1 | low | not stated | 72" (V1, read, "side door opening is 50 in wide and 72 in tall", the high roof section). One page, so `estimate`. From the steel floor. Measure it. |
| `floorAboveGround` | 27.4 | estimate | low | not stated | 27.4" "load height, unloaded, ground to cargo floor" (R1 excerpt, 144" HR); 27.5" (R1, standard roof); 27 to 31" across all Sprinters (T1 excerpt). Unloaded, so a loaded van is lower. Excerpt only, so no `ref`. It sets the cooking height of a rear slab. Measure it, loaded. |
| `floorRib` | 0.25 | estimate | guess | n/a | No source. Same as the ProMaster guess. Measure with a straightedge. |
| `buildLength` | 100 | estimate | n/a | n/a | **Design choice, not a Mercedes figure.** Not the cargo floor length: 133" (V1, read; also T1 excerpt, G2 excerpt for the standard roof), 132.9" (R1, D1, S1 excerpts). The plan's 137.4" "interior cargo length" was not seen (L1). 100 is the floor length less 33", the margin the Transit 148 HR profile leaves (143.7 − 111 = 32.7) for the seats you keep or a bulkhead. V1 says its length is "the cargo floor behind the front seats". |
| `wallCavity` | 2.5 | estimate | guess | n/a | No source. Same as the other profiles. Measure it. |
| `pillarFirst` | 22 | estimate | guess | n/a | No source. Same as the Transit 148 HR guess. Measure it. |
| `pillarSpacing` | 24 | estimate | guess | n/a | No source. Same as the other profiles. Sprinter pillars are probably not evenly spaced. Measure each one. |

### Why some values have no source

`widthTopBare`, `curveStartBare`, `wellStart`, `slideRear`, `floorRib`, `wallCavity`, `pillarFirst`
and `pillarSpacing` are structural details inside the body. The figures found are about the cargo
box (length, width, height, wheel wells, door openings). None says where the walls start to lean,
where the wheel well or sliding door sit from the rear doors, how deep the ribs are or where the
pillars stand. Builders measure these on a real van, or they might be in Mercedes' 2D drawings (M4)
or the BEG (M1, M2). `buildLength` is a design number. `wellLength` and `wellTub` have an excerpt
figure but no way to tell where it is measured from.

## Other figures seen and not used

- Cargo volume: about 319 cu ft on the 144" standard roof (G2 excerpt). Not a profile parameter.
- Overall length 233.5" and overall height 107.5" (T1, D1 excerpts), 96.3" for the standard roof
  (R1 excerpt). Not profile parameters.
- Standard roof standing height 67.7" or 68" (R1, V1, G1). Another van.
- The 170" and 170" extended: 173 to 174" and 189" floors (V1, R1, D1, S1, T1). Same width, height
  and wheel well gap on every length.
- V1 says 1" of insulation and paneling on each surface leaves about 132 x 68 x 77" inside the 144"
  HR. That is a builder's rule of thumb, not a profile value.

## How this was researched

On 2026-12-01 these were fetched: M1 (403, at two hostnames), M3 (403), M2 (200, header only), M4
(200, header only), M5 (200, header only), V1 (200, read), R1 (403) and U1 (200, scripts only).
Search excerpts supplied everything marked excerpt. No Mercedes document was read to its numbers.
No shell was available in the session, so `npm test`, `npm run typecheck` and `npm run shots` were
**not run** on the profile (`npm run shots` is not needed: no view or page changed). The family
recipe's checks on this van were **not listed**. The session was not allowed to edit
`docs/BACKLOG.md`, so this status is recorded here and in the commit message, and the backlog still
needs an entry (see "Open gaps", item 6).

## Open gaps

1. Open the Mercedes-Benz Sprinter BEG (M1, M2: edition 2026-9 or the newest for 2019 and later)
   and the MY19 Cargo 144 HR 2D drawing (M4) in a browser. Record the URL that opens, the page
   and the model years. Then set `source: 'spec'` with `ref` for whatever it states: the interior
   width, height, wheel well position and size, door openings, and pillar positions if drawn.
2. Open R1, U1 and D1 in a browser and confirm the excerpt numbers (79.1, 70.4, 53.1, 61.2, 27.4,
   36 x 12 x 9).
3. Find whether any dimension changed between 2019 and 2026 (V1 says nothing has since 2022), and
   fix the `blurb` model years.
4. Decide what the dual rear wheel vans (3500 and 4500) need: their wheel wells differ (U1 and U2
   excerpts say "SRW only"). This profile is single rear wheel.
5. The owner measures the real van and sets `measured`: `widthLowBare`, `widthTopBare`,
   `curveStartBare`, `wellsBare`, `wellStart`, `wellLength`, `wellTub`, `slideRear`, `slideWidth`,
   `floorAboveGround`, `floorRib`, `wallCavity`, `pillarFirst`, `pillarSpacing`.
6. Run `npm run typecheck` and `npm test`. Then compose the family recipe (`RECIPES[0]`) with
   `van: 'sprinter-144-hr'` and list every `check` that is not `ok` (bunk, bay, water tanks,
   overhead cabinets, sliding door). `npm test` only asserts `problems == []`, which comes from
   recipe structure and not from geometry, so it will not show a module that overflows a 133"
   floor or a 53" gap. Add a check and a test only where nothing reports the misfit.
7. Add a `docs/BACKLOG.md` entry for this van (the session could not edit that file) and update the
   "Van profiles" items that still say the Sprinter has no profile.
