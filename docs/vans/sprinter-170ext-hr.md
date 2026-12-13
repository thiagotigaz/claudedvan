# Mercedes-Benz Sprinter 170" wheelbase, extended body (170 EXT), high roof, cargo van: van data

Profile: `src/vans/sprinter-170ext-hr.ts` (id `sprinter-170ext-hr`). Rules: ADR-0010, `docs/MISSION.md`.
Scope: 170" EXT regular-length-wheelbase cargo van, high roof, VS30 (2019 and later). Written 2026-12-01.
Sister doc: `docs/vans/sprinter-170-hr.md` (the 170" regular body). This doc does not change it.

**Status: unfinished research.** No Mercedes-Benz document was opened, so no value is `spec`. All 17
values are `estimate`. Seven of them carry a `ref` to a page where the number was read or seen in a
search excerpt; see "Read this first".

**Tests were not run.** This session had no shell, so `npm test` and `npm run typecheck` have not been
run on the new profile. Nothing here claims they pass. Run both before merging.

## Read this first

- **No Mercedes document was read.** Vanometry (V1) says its figures are from Mercedes-Benz
  (`mbvans.com`) for the 2026 model year and unchanged since 2022. I fetched that page and read it, but
  I could not open the Mercedes page it cites: that fetch (200) came back cut off inside the page header,
  with no specification figures. Under ADR-0010 V1 is a third-party site, so it supports an `estimate`
  with a `ref`, not `spec`, until someone reads the Mercedes figure itself.
- **A Mercedes body builder guide exists but did not open.** A search returned
  `https://mbvans.com/content/dam/mb-vans/us/upfitter/06062025_BEG_Sprinter_907.pdf`, "Body and Equipment
  Guideline Sprinter - BM907, Edition 2025-6". It lists a 170" EXT high roof. Fetching it gave
  **403 Access Denied**. I read only the search excerpt, which has model codes and no interior
  dimensions. It is the document that would settle most rows. Nothing was promoted to `spec` from it.
- **Upfit Supply (U1).** I fetched the dedicated 170 WB EXT page (200), but the response was cut off in the
  page header: only the title and description were read, which confirm the page is for the "Extended" body.
  The table figures come from a search excerpt of the same URL and are labelled "excerpt". The excerpt says
  the wheel well and between-the-wells figures are "SRW only" (single rear wheel).
- **Scope.** 170" wheelbase, **extended** body, high roof, cargo van, VS30. Keep out: the 170" regular body
  (`sprinter-170-hr`), the 144", the standard roof, passenger and crew vans, dual rear wheel vans.
- **Naming.** Vanometry calls it "170″ EXT High". Upfit Supply calls it "170 WB EXT" and also "Extended
  Wheelbase", which is misleading: the wheelbase is the same 170", only the body behind the rear axle is
  longer. Mercedes uses "170 EXT" (body style code `E` in the BEG excerpt).
- **Model years.** Scope is 2019 and later. V1 says the figures are 2026 and unchanged since 2022 (its
  claim about its own source, not checked). Nothing opened covers 2019 to 2021. Check the van's own year.
- **`buildLength` is a design choice**, not a published figure. The cargo floor is 189" (V1); the build
  stops short of that.
- **Floor length disagrees.** 189" (V1 read; Rusnak, Emery and two others, as excerpts) against about 200"
  (DVA, excerpt). The profile uses 189" and treats 200" as an outlier. No profile value depends on the
  floor length directly, but the shift and the geometry check do.
- **Height disagrees.** 79" (V1 read; Rusnak excerpt) against about 78" (DVA, excerpt) against 72" (Upfit
  excerpt, "inside roof height"). 72" matches no other source and is not used.
- **Nine values have no source** and are guesses or inherited guesses: `widthTopBare`, `curveStartBare`,
  `floorRib`, `wallCavity`, `pillarFirst`, `pillarSpacing`, `floorAboveGround` (see below), and the two
  worked out from the 170 profile's guesses, `wellStart` and `slideRear`. `buildLength` is a design choice.

## Sources

"Opened" means I fetched the page in this session and read the text. Anything else is labelled.

| id | what | URL | opened? |
|---|---|---|---|
| V1 | Vanometry, "Mercedes Sprinter cargo van interior dimensions (144″ and 170″)". Third-party site. Cites mbvans.com as its source. | https://vanometry.com/dimensions/sprinter-van-dimensions | **Yes.** Fetched (200); table, per-size text, FAQ and sources note read. 170″ EXT High: floor 189″, width 70″, height 79″, between the wheel wells about 53″, side door 50″ x 72″, payload about 3,704 lb. FAQ: the extended body adds 16″ behind the rear axle, which gives 15″ more cargo floor; wheelbase, width and height are the same. The 170″ High row (174″ floor) is in the sister doc. |
| U1 | Upfit Supply, Mercedes-Benz Sprinter (170 WB EXT) interior cargo measurements (upfit shop). | https://upfitsupply.com/blogs/measurement-guides/mercedes-benz-sprinter-170-wb-ext-interior-cargo-measurements | **Partly.** Fetched (200), cut off in the page header; title and description read. Table from a search excerpt: side door 51.5″, rear door 61″, wheel well 36″ W x 12″ H x 9″ D (SRW only), 53.1″ between the wells (SRW only), inside roof height 72″, partition depth 9″, wall space for shelving 170.5″ driver side and 124.5″ passenger side. This URL is the EXT page; the sister doc cites the regular 170 page. |
| R1 | Rusnak Arcadia, 2024 Mercedes-Benz Sprinter dimensions (dealer). | https://www.rusnakarcadia.com/mercedes-benz-information/2024-mercedes-benz-sprinter-dimensions/ | **No.** 403 in earlier notes; not fetched again. Excerpt only: cargo bed 189″, wheelhouse width 53″, floor width 70″, interior height 79″, side door 51″, rear door 61″. Its 27″ load height is for the regular 170 (see `floorAboveGround`). |
| D1 | DVA Mechanics, 2022 Sprinter 170 high roof (roof rack maker). | https://dvamechanics.com/blogs/sprinter/2022-mercedes-sprinter-170-high-roof-dva | **No** (for this van). Excerpt only: about 78″ headroom, about 200″ cargo length for the EXT. |
| E1 | Emery Custom Builds, Sprinter van dimensions (builder). | https://emerycustombuilds.com/sprinter-van-conversions/dimensions/ | **No.** Excerpt only: 51 to 53″ between the wheel wells, about 70″ wide at shoulder height. |
| T1 | Titan Vans, Sprinter specs for camper van conversions (builder). | https://www.titanvans.com/blog-articles/sprinter-specs-camper-van | **No.** Excerpt only (from the sister doc): about 56″ between the wheel wells. |
| M1 | Mercedes-Benz Vans, Body and Equipment Guideline Sprinter BM907, Edition 2025-6. | https://mbvans.com/content/dam/mb-vans/us/upfitter/06062025_BEG_Sprinter_907.pdf | **No.** 403 on fetch. Search excerpt only (model codes, 170 and 170 EXT high roof rows). |
| M2 | Mercedes-Benz Vans, Sprinter cargo van page (the page V1 cites). | https://www.mbvans.com/en/sprinter/cargo-van | **No** (figures). Fetched (200); cut off in the page header before any specification. |

A URL goes in `ref` only where the number was read on that page (V1) or seen in that page's search
excerpt (U1), and the profile note says which. A `ref` on an `estimate` is not a Mercedes document.

## The shift

The 170" EXT is the 170" regular body with more body behind the rear axle. The front seats, wheelbase
(170"), wheels and sliding door do not move. The rear doors do.

- V1: the extended body **adds 16" behind the rear axle, which gives 15" more cargo floor** (189" against
  174"). The 1" difference is the thickness of the rear structure and doors at the floor.
- **The profile uses 15"**, not 16". Every coordinate in the profile is measured on the inside, from the
  inside face of the closed rear doors, so the floor gain is the shift that matters. The 16" is outside.
  Check on the inside: 174 + 15 = 189, which matches V1's floor length for the EXT.

Numbers that **inherit** from `sprinter-170-hr` unchanged (same chassis, body and roof, or no source for
either): `heightBare` 79, `widthLowBare` 70, `widthTopBare` 62, `curveStartBare` 45, `wellsBare` 53,
`wellLength` 36, `wellTub` 12, `doorOpening` 61 (U1's figure for the EXT matches the 170's), `slideWidth` 50,
`floorAboveGround` 27, `floorRib` 0.25, `wallCavity` 2.5, `pillarFirst` 20, `pillarSpacing` 24.

Numbers that are **worked out** by adding 15" to the sister profile, because they are measured from the
rear doors and sit over or ahead of the axle:

| key | 170 profile | + 15" | check |
|---|---|---|---|
| `wellStart` | 40 | **55** | The wheels stay where they are relative to the front axle, so the wells are 15" further from the rear doors. Both numbers are guesses in the sister doc. |
| `slideRear` | 114 | **129** | The sliding door does not move. 189 - 10 (gap behind the seats, a guess) - 50 (door opening) = 129, the same working as the sister's 174 - 10 - 50. |
| `buildLength` | 141 | **156** | A design choice: the sister profile stops 33" short of its floor (174 - 33); 189 - 33 = 156. Not the 189" floor. |

**A lead against `slideRear`.** The U1 excerpt lists the passenger-side wall space for shelving as 124.5" and
the driver side as 170.5". The 46" difference is close to the side door opening. If the passenger figure is
the wall from the rear doors to the rear edge of the sliding door, `slideRear` would be about 124.5", 4.5"
less than the 129" used. The excerpt does not say what the 124.5" measures, so it is not used. If it is
right, 129" is the unsafe side for "nothing gets built across the opening". Measure it.

## The 18 values

Columns: key; profile value (inches); `source`; confidence; model years; every figure found, with its
source; and which one the profile uses and why. "n/a" means no source.

| key | profile value | `source` | confidence | years | figures found, and choice |
|---|---|---|---|---|---|
| `heightBare` | 79 | estimate, `ref` V1 | medium | 2026 per V1; unchecked before | 79″ (V1 read, bare interior; R1 excerpt); about 78″ (D1 excerpt, headroom); 72″ (U1 excerpt, "inside roof height", matches nothing else, probably a different measuring point, not used). **Uses 79″:** the only figure read in a table labelled bare, and the majority. It is a max cargo height, not floor rib tops to roof bows. Measure. |
| `widthLowBare` | 70 | estimate, `ref` V1 | medium | 2026 per V1 | 70″ (V1 read, widest point; R1, E1 excerpts say the same). Not necessarily pillar face to pillar face. Measure. |
| `widthTopBare` | 62 | estimate | low | n/a | **No source. Guess**, inherited from the 170 profile. Measure. |
| `curveStartBare` | 45 | estimate | low | n/a | **No source. Guess**, inherited from the 170 profile. Measure from the steel floor. |
| `wellsBare` | 53 | estimate, `ref` V1 | medium | 2026 per V1 | **Disagree.** 53″ (V1 read; V1 ties it to 70″ less about 8.5″ per well); 53.1″ (U1 excerpt, SRW only); 51 to 53″ (E1 excerpt); 53″ (R1 excerpt, wheelhouse width); about 56″ (T1 excerpt, from the sister doc). **Uses 53″:** most sources agree, one is read, and it is the safer figure for tank fit. Measure. |
| `wellStart` | 55 | estimate | low | n/a | **Worked out**, no direct source: 40 (sister guess) + 15 (the shift). See "The shift". Measure. |
| `wellLength` | 36 | estimate, `ref` U1 | low | n/a | U1 excerpt: wheel well "36 W x 12 H x 9 D (SRW only)"; reading W as the length along the van. The sister profile has the same 36. Not read on the page. Measure. |
| `wellTub` | 12 | estimate, `ref` U1 | low | n/a | U1 excerpt: 12″ high, not said where from. If measured from the steel floor, right; if from the ground, it says nothing. Measure. |
| `doorOpening` | 61 | estimate, `ref` U1 | medium | n/a | 61″ (U1 excerpt, rear door); 61″ (R1 excerpt). Everyone agrees. Measure at the narrowest point. |
| `slideRear` | 129 | estimate | low | n/a | **Worked out**, no direct source: 114 (sister, itself worked out) + 15. See "The shift", including the 124.5″ lead. Measure: it decides where a bathroom can go. |
| `slideWidth` | 50 | estimate, `ref` V1 | medium | 2026 per V1 | **Disagree slightly.** 50″ (V1 read, 170″ EXT High side door 50″ x 72″); 51.5″ (U1 excerpt); 51″ (R1 excerpt). **Uses 50″:** read, and the narrowest. Same door as the regular 170. Measure. |
| `slideHeight` | 72 | estimate, `ref` V1 | medium | 2026 per V1 | 72″ (V1 read, 170″ EXT High side door 50″ x 72″). Same door as the regular 170. One page, so `estimate`. From the steel floor. Measure it. |
| `floorAboveGround` | 27 | estimate | low | n/a | **No figure found for the EXT.** 27″ (R1 excerpt) is for the regular 170 high roof and is unloaded. The EXT has the same wheelbase and probably the same floor height, but nothing seen says so, so this is **a guess inherited from the 170**. Loaded will be lower. Measure, loaded. |
| `floorRib` | 0.25 | estimate | low | n/a | **No source. Guess**, inherited. Lay a straightedge across two ribs and measure down to the valley. |
| `buildLength` | 156 | estimate | n/a | n/a | **Design choice, not a published figure.** Cargo floor is 189″ (V1 read). 141 (sister) + 15. Do not use 189″ here. DVA's 200″ is an outlier and not used. |
| `wallCavity` | 2.5 | estimate | low | n/a | **No source. Guess**, inherited. Measure. |
| `pillarFirst` | 20 | estimate | low | n/a | **No source. Guess**, inherited. The first pillar is counted from the rear door frame, which is at the new end of the body, so the number may hold. Not checked. Measure. |
| `pillarSpacing` | 24 | estimate | low | n/a | **No source. Guess**, inherited. The extra 15″ of body may have its own spacing. Measure each pillar. |

### Geometry check (done by reading, not by running)

- `curveStartBare` 45 < `heightBare` 79.
- `widthTopBare` 62 < `widthLowBare` 70.
- `wellStart` 55 + `wellLength` 36 = 91 < `buildLength` 156.
- `slideRear` 129 + `slideWidth` 50 = 179 < the 189″ floor length (V1). It is more than `buildLength`;
  the Transit 148 EL and the sister Sprinter profile do the same.
- Every value sits inside the range of profiles already in the repo: width 70, height 79 and wells 53 are
  the sister's values; `buildLength` 156 is above the Transit EL's 139.5 and below its 172.2″ floor.

## Not used

- Payload about 3,704 lb for the 170″ EXT High (V1; a rating or estimate, not a dimension).
- Insulated and paneled interior of about 188 x 68 x 77″ (V1).
- Partition depth 9″ and shelving wall space 170.5″ and 124.5″ (U1 excerpt), except as the lead above.
- DVA's about 200″ cargo length (outlier against 189″).
- Door opening heights (72″ side, V1).
- Dual rear wheel wheel-well figures (U1's are single rear wheel only).

## How this was researched

On 2026-12-01 these were fetched: V1 (read), U1 and M2 (200, but cut off inside the page header), the BEG
PDF M1 (403). A search supplied the U1 table excerpt, the BEG excerpt, and the other excerpts. The
Rusnak, DVA, Emery and Titan figures are carried from the plan and the sister doc and were not re-fetched.
I did not run `npm test` or `npm run typecheck`, and I composed no recipe.

## Open gaps

1. Open the Mercedes BEG (M1, BM907 edition 2025-6) in a browser, and the `mbvans.com` cargo van
   specifications (M2). Record the page and model years. Then set `source: 'spec'` with `ref` for
   `widthLowBare`, `wellsBare`, `doorOpening`, `slideWidth`, the 189″ floor, and `heightBare` if the
   definition matches floor rib tops to roof bows.
2. Open U1, R1, D1, E1 and T1 in a browser and confirm the excerpt numbers: 51.5″ and 61″ doors, the
   36 x 12 x 9 wheel well, 53.1″ against 56″ between the wells, the 72″ inside roof, the 124.5″ passenger
   wall space, the 78″ against 79″ height and the 200″ against 189″ length.
3. Settle `slideRear` (129 worked out, or about 124.5 from U1) and `floorAboveGround` (27 is inherited from
   the regular 170).
4. Check whether anything changed in the cargo box between 2019 and 2026.
5. The owner measures the real van and sets `measured`: `widthLowBare`, `widthTopBare`, `curveStartBare`,
   `wellsBare`, `wellStart`, `wellLength`, `wellTub`, `slideRear`, `floorAboveGround`, `floorRib`,
   `wallCavity`, `pillarFirst`, `pillarSpacing`.
6. Run `npm test` and `npm run typecheck`; compose `RECIPES[0]` with `van: 'sprinter-170ext-hr'` and list
   the `checks` that are not `ok` (the wheel-well tank fit is the likeliest). Neither was run here.
7. Follow-up for the sister profile (not edited here): its doc cites the regular-170 Upfit URL; the EXT
   page is a separate URL. Its `slideRear` 114 may carry the same 4.5″ issue as above.
