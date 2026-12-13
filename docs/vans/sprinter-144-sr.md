# Mercedes-Benz Sprinter 144" wheelbase, standard roof, cargo van (VS30): van data

Profile: `src/vans/sprinter-144-sr.ts` (`sprinter-144-sr`). Rules: ADR-0010, `docs/MISSION.md`.
Written 2026-12-01. Same layout as `docs/vans/sprinter-144-hr.md`, which is the closest sibling: same body and
floor, a roof about 11" lower.

**Status: unfinished research.** No Mercedes-Benz document could be read, so no value is `spec`.
All 18 values are `estimate`. Five carry a `ref` to a page that was opened and read (`heightBare`,
`widthLowBare`, `wellsBare`, `slideWidth`, `slideHeight`). Nothing is `measured`.

## Scope

**144" wheelbase, standard roof, cargo van, VS30 (2019 and later), single rear wheel.** Excluded: the 170",
the 170" extended, the high roof (`sprinter-144-hr`), the crew van and the passenger van. The cargo van is sold as
2500, 3500, 3500XD and 4500 on the same 144" body; the interior numbers are not split by weight class.

## Read this first

- **No Mercedes document was read.** The Body and Equipment Guideline PDF (M1) was fetched again and answered
  **403 Access Denied** again. Nothing here is `spec` (ADR-0010).
- **What was read.** One page was opened and read for numbers: Vanometry (V1), a third-party planner site that
  says its figures are Mercedes' and rounds them to whole inches. It has a standard-roof section, which the high-roof
  doc could only use for the high roof. Under ADR-0010 that supports an `estimate` with a `ref`.
- **Everything marked "excerpt" was seen only in a search-result snippet**, in the planning search or in the
  high-roof research (`docs/vans/sprinter-144-hr.md`), not by opening the page. Do not promote any of it to `spec`.
- **A fetch returned the wrong page.** The Darien URL (D1) returned an unrelated page (a gambling-spam
  page that had taken over the address). Nothing from it was used. Its figures reach this doc only as a search excerpt.
- **Model years.** Mission scope is 2019 and later. V1 says its figures have not changed since 2022 (its claim). The
  Upfit Supply text (U1, U2) covers **2006 to 2022** and includes the older Sprinter generation, so a figure that matches
  there does not prove the 2019 van has it. Nothing found shows a change between 2019 and 2026, and nothing shows none.
- **`buildLength` is a design choice**, not a Mercedes figure.

## Sources

"Opened" means I fetched the page in this session. "Read" means the numbers I used were in the text the fetch returned.

| id | what | URL | opened? |
|---|---|---|---|
| M1 | Mercedes-Benz Body and Equipment Guideline Sprinter BM907, Edition 2025-6 (PDF) | https://mbvans.com/content/dam/mb-vans/us/upfitter/06062025_BEG_Sprinter_907.pdf | **No.** 403 Access Denied (retried 2026-12-01). |
| M2 | Mercedes-Benz Vans Upfitter Portal, BEG index | https://www.mbvans.com/en/upfitter/tech-info/beg | Not retried. The high-roof doc says it opened but was cut off before the document links. |
| M3 | Mercedes-Benz VS30 nomenclature bulletin (PDF) | https://www.mbvans.com/content/dam/mb-vans/us/upfitter/bulletins/sprinter-vs30-internal-codes-and-nomenclature.pdf | Not retried. 403 in the high-roof research. |
| M4 | Mercedes-Benz Upfitter Portal, 2D drawings | https://www.mbvans.com/en/upfitter/tech-info/drawings/2d | Not retried. Head only in the high-roof research. Interior dimensions and pillar positions might be in the 144 standard roof drawings. Not checked whether one is listed. |
| M5 | Mercedes-Benz Vans US, Sprinter Cargo Van page | https://www.mbvans.com/en/sprinter/cargo-van | Not retried. Head only in the high-roof research. |
| V1 | Vanometry, "Mercedes Sprinter cargo van interior dimensions (144" and 170")". Third-party planner site. | https://vanometry.com/dimensions/sprinter-van-dimensions | **Yes, read.** 144" Std: 133" (338 cm) long, 70" (178 cm) wide, 68" (173 cm) tall inside, about 53" between the rear wheel wells, side door opening 51" wide by 60" tall, about 132 x 68 x 66" once insulated and paneled (its rule of thumb). Whole inches. |
| S1 | Mercedes-Benz of Silver Spring (dealer blog, 2021) | https://www.mercedesbenzsilverspring.net/blog/2021/december/5/what-are-the-mercedes-benz-sprinter-van-interior-dimensions.htm | **Opened (200), nothing read.** The fetch returned only page scripts and styles. Excerpt only: 67.7" standing height, 132.9" long, 53.1" at the wheelhouse, 70.4" at the floor. |
| D1 | Darien, Sprinter van dimensions | https://darien.co/vanlife/vans/mercedes-sprinter-van-dimensions/ | **Opened (200), wrong page.** Returned an unrelated spam page. Not used. Excerpt only: 67.7", 132.9", 53.1", 70.4". |
| K1 | Mercedes-Benz of Kansas City South (dealer), Sprinter van dimensions | https://www.mbkcsouth.com/sprinter-van-dimensions/ | **No.** 403. Excerpt only: 68" standing height, 51" side door width, 61" rear door width, 28" load height. |
| P1 | Mercedes-Benz of Princeton (dealer), 2023 Sprinter dimensions | https://www.mbprinceton.com/2023-mercedes-benz-sprinter-dimensions/ | **No.** 403. Excerpt only: same four figures as K1. |
| T1 | The Van Smith, Sprinter van dimensions | https://thevansmith.com/blogs/beginners-guide-to-the-vanlife/mercedes-benz-sprinter-van-dimensions | **No.** Excerpt only: 68" standing height (standard roof). Load height 27 to 31" across Sprinters. |
| R1 | Ray Catena Edison (dealer), Sprinter Van Dimensions | https://www.raycatenaedison.com/sprinter-van-dimensions/ | **No.** 403 in the high-roof research. Excerpt only: standard roof standing height 67.7", load height 27.5", side door width 51"; 144" HR rear door width 61.2". |
| U1 | Upfit Supply, Sprinter 144 WB interior cargo measurements | https://upfitsupply.com/blogs/measurement-guides/mercedes-benz-sprinter-144wb-interior-cargo-measurements | **No.** Page scripts only in the high-roof research. Excerpt only: inside roof height 66.5" (standard), side door 51.5", rear door 61", wheel wells 36" W x 12" H x 9" D, 53.1" between them. Text covers 2006 to 2022. |
| U2 | Copy of the Upfit Supply text as a PDF | https://cdn.prod.website-files.com/6754caa9e5c867c4165c917a/67adcdd0783352518a6e7b47_54436217244.pdf | **No.** Excerpt only: 1350 mm = 53.1" between wheel arches, wheel well 36 x 12 x 9 (SRW only), model years 2006 to 2022. |

A URL goes in `ref` only after someone read a number there. The `ref` on an `estimate` is the page where the number
was read, even when the page rounds it (the `note` says so).

## The 18 values

Confidence: **medium** = a published figure several pages agree on, but no Mercedes document read. **low** = one weak
source, or a figure read for a different thing. **guess** = no source.

| key | profile value | `source` | confidence | years | figures found, and choice |
|---|---|---|---|---|---|
| `heightBare` | 68 | estimate, `ref` V1 | medium | 2019 to 2026 not checked year by year | 68" (V1, read, 173 cm); 67.7" (S1, D1, R1 excerpts, "standing height"); 68" (K1, P1, T1 excerpts). **Disagree:** 66.5" (U1 excerpt, "inside roof height"; the shop's own measurement or a different measuring point). **Used: 68**, the one figure read on a page, and it is within 0.3" of the 67.7 dealer figure. All are a published inside height, not the profile's floor-rib tops to roof bows, so it can be a little high. Measure it. |
| `widthLowBare` | 70.4 | estimate, `ref` V1 | medium | not year-checked | 70" (V1, read, 178 cm); 70.4" "max width at floor" (S1, D1 excerpts). **Used: 70.4**, the same body as the high roof and the more precise figure. This is the widest point of the box, not pillar face to pillar face. Measure it. |
| `widthTopBare` | 64 | estimate | guess | n/a | No source gives a width at the roof. Copied from the high-roof guess, which is the Transit 148 HR guess. A lower roof may be wider at the top. Measure it. |
| `curveStartBare` | 47 | estimate, `max` 58 | guess | n/a | No source. The high-roof guess of 55 scaled by 68 / 79.1 (47.3, rounded to 47), the method `transit-148-lr.ts` uses. It stays under `heightBare` (68). Measure it. |
| `wellsBare` | 53.1 | estimate, `ref` V1 | medium | not year-checked | 53" (V1, read, standard roof row); 53.1" (S1, D1, U1 excerpts; U2, 1350 mm, SRW only). Everyone agrees. **Used: 53.1.** Single rear wheel; dual rear wheel vans were not looked at. |
| `wellStart` | 27 | estimate | guess | n/a | No source. Copied from the high-roof guess. Same wheelbase and rear overhang as the high roof. Measure it. |
| `wellLength` | 36 | estimate | low | U2 says 2006 to 2022 | 36" W (U1, U2 excerpts, "36" W x 12" H x 9" D"). W is read as the length along the van; that is an inference. Excerpt only, so no `ref`. Same body as the high roof. Measure it. |
| `wellTub` | 12 | estimate | low | U2 says 2006 to 2022 | 12" H (U1, U2 excerpts). Does not say where it is measured from. Excerpt only. Measure it. |
| `doorOpening` | 61 | estimate | medium | not stated | 61" (K1, P1, U1 excerpts); 61.2" (R1 excerpt, high-roof row). **Used: 61.** The standard-roof rear doors are the same width as the high roof's. Excerpts only, so no `ref`. Measure it. |
| `slideRear` | 80 | estimate | guess | n/a | No source gives where the sliding door opening starts. Copied from the high-roof guess (133" floor less the opening less about 3"). That is a made-up scaling. Measure it: it decides where a bathroom can go. |
| `slideWidth` | 51 | estimate, `ref` V1 | medium | not stated | 51" by 60" (V1, read, standard roof section); 51" (K1, P1, R1 excerpts); 51.5" (U1 excerpt). **Used: 51.** The high-roof profile uses V1's 50 for the high roof, so this one differs by 1". Measure it. |
| `slideHeight` | 60 | estimate, `ref` V1 | medium | not stated | 60" (V1, read, "51\" by 60\"" in the standard roof section). One page, so `estimate`. From the steel floor. Measure it. |
| `floorAboveGround` | 27.5 | estimate | low | not stated | 27.5" "load height" (R1 excerpt, standard roof); 28" (K1, P1 excerpts); 27 to 31" across all Sprinters (T1 excerpt). **Used: 27.5.** Unloaded, so a loaded van is lower. Excerpt only, so no `ref`. Measure it, loaded. |
| `floorRib` | 0.25 | estimate | guess | n/a | No source. Same as the high-roof guess. Measure with a straightedge. |
| `buildLength` | 100 | estimate | n/a | n/a | **Design choice, not a Mercedes figure.** The cargo floor is 133" (V1, read) or 132.9" (S1, D1, R1 excerpts). 100 is the floor less 33", the margin the high-roof profile uses. |
| `wallCavity` | 2.5 | estimate | guess | n/a | No source. Same as the other profiles. Measure it. |
| `pillarFirst` | 22 | estimate | guess | n/a | No source. Copied from the high-roof guess. Measure it. |
| `pillarSpacing` | 24 | estimate | guess | n/a | No source. Same as the other profiles. Sprinter pillars are probably not evenly spaced. Measure each one. |

## Other figures seen and not used

- Cargo volume and overall length/height (about 96.3" overall height for the standard roof, R1 excerpt). Not profile parameters.
- V1's 1" of insulation and paneling on each surface (about 132 x 68 x 66" inside). A builder's rule of thumb, not a profile value.
- The 170" and 170" extended floors (173 to 174" and 189"). Other vans.

## How this was researched

On 2026-12-01 these were fetched: V1 (200, read), M1 (403, retried), S1 (200, scripts only), D1 (200, wrong page),
K1 (403) and P1 (403). Everything marked excerpt came from search excerpts or from `docs/vans/sprinter-144-hr.md`.
The session had no shell, so **`npm test`, `npm run typecheck` and the family-recipe check listing were not run**.
`docs/BACKLOG.md` was not edited (`CLAUDE.md`); open gaps are listed below and in the commit message.

## Open gaps

1. Open the Mercedes BEG (M1, M2) and the 144 standard roof 2D drawing (M4) in a browser, and set `source: 'spec'`
   with `ref` for whatever it states: interior width and height, wheel wells, door openings, pillar positions.
2. Open S1, R1, K1, P1 and U1 in a browser and confirm the excerpt numbers (67.7, 61, 27.5, 36 x 12 x 9). Resolve
   U1's 66.5" inside height against the 67.7 / 68" standing height.
3. Find whether any dimension changed between 2019 and 2026 (V1 says nothing has since 2022).
4. Decide what the dual rear wheel vans need; this profile is single rear wheel.
5. The owner measures the real van and sets `measured` on every row that is a guess or a low-confidence figure.
6. Run `npm run typecheck` and `npm test`. Then compose the family recipe (`RECIPES[0]`) with
   `van: 'sprinter-144-sr'` and list every `check` that is not `ok`. Expect the bunk (`kids`, `topgap`, `rollover`,
   `situp`), overhead cabinets, roof AC, TV, fan, solar, bathroom curtain, tank fit and sliding door checks to report
   misfits. `compose.test.ts` only asserts `problems == []`, so it will not show a silent misfit. If something
   overflows a roof or floor and no check mentions it, add a check and a test for it.
7. Add a `docs/BACKLOG.md` entry for this van (agents cannot edit that file).
