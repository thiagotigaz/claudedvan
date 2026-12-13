# Mercedes-Benz Sprinter 144" wheelbase, high roof, cargo van, 4x4 / AWD (VS30): van data

Profile: `src/vans/sprinter-144-hr-4x4.ts` (`sprinter-144-hr-4x4`). Rules: ADR-0010, `docs/MISSION.md`.
Written 2026-12-01. Same layout as `docs/vans/sprinter-144-hr.md` (the 2WD sibling, which this doc does not change).

**Status: unfinished research.** No Mercedes-Benz document could be read, so no value is `spec`.
All 18 values are `estimate`. Seventeen are copied unchanged from the 2WD profile. The eighteenth,
`floorAboveGround`, is the one value that should differ for a 4x4 or AWD van, and **no figure for
it was found**: it keeps the 2WD value (27.4"). Nothing is `measured`.

## Scope

**144" wheelbase, high roof, cargo van, VS30, with four-wheel drive.** Excluded: the 170", the 170"
extended, the standard roof (`sprinter-144-sr`), the crew van, the passenger van and the rear-wheel-drive
van (`sprinter-144-hr`).

**What "4x4 / AWD" means for 2019 and later.** The driveline name and hardware changed inside the VS30
years. All of this is from search excerpts, none from a Mercedes document (see "Read this first").

| model years | name | what it is | engine | source |
|---|---|---|---|---|
| 2019 to 2022 | 4x4 | Part-time, driver-selectable 2WD / 4Hi / 4Lo, true low range | 3.0 L V6 diesel only | F1, CS1, AT1 (excerpts) |
| 2023 and later | AWD | Full-time, automatic, up to 50% of torque to each axle, no low range | 2.0 L four-cylinder diesel, high output (HO) | F1, AT1, CS1 (excerpts) |

- **Weight classes.** The dealer payload lists seen (C1, L1, A1 excerpts) give AWD only on the **2500**
  for the 144" high roof, with the high-output engine; the 3500 appears there with the standard-output
  engine only (C1 excerpt). One Des Moines list (D2 excerpt) prints a second, larger AWD figure
  (5,353 lb) next to 3,781 lb for the 144" high roof, and I could not tell which model it is. So whether
  a 3500 or 3500XD 144" high roof can be had with AWD, and when, is **not confirmed**.
  For 2019 to 2022 the 4x4 weight classes were not found at all.
- **Single or dual rear wheel.** This profile is single rear wheel, like the 2WD one. Dual rear wheel
  vans (3500 and up) have different wheel wells and were not looked at.
- **Ground clearance.** A 2022 news excerpt (K1) says Mercedes states that the new AWD keeps the same
  ground clearance and approach and departure angles as the 4x4. Excerpt only, and it is a marketing
  statement about clearance, not a load floor height.
- **Why one profile.** The body is the same VS30 body. The tool only needs the interior numbers and
  the floor height, so one profile stands for both driveline generations. If a source shows the 2023
  AWD floor differs from the 2019 to 2022 4x4 floor, split it (open gap 3).

## Read this first

- **No Mercedes document was read.** This session fetched the Body and Equipment Guideline index (M2) and
  the 2D drawings page (M4): both returned 200 but only the page head and menu, not the document lists.
  The 2021 brochure (B1) answered **403 Access Denied**. The BEG PDF (M1) was not retried; it answered 403
  in the 2WD session. So **nothing here is `spec`** (ADR-0010).
- **No page was read for a number in this session.** Everything marked "excerpt" below was seen only in a
  search-result snippet. Four pages that would have been useful were fetched and gave nothing: the Van Smith
  page (T1, 200 but only scripts), the Easton dealer page (E1, 403), the Newton dealer page (N1, 403) and the
  brochure (B1, 403).
- **What the 2WD doc read is not re-read.** Four values (`heightBare`, `widthLowBare`, `wellsBare`,
  `slideWidth`) carry a `ref` to vanometry.com (V1). That page was opened and read in the 2WD session
  (`docs/vans/sprinter-144-hr.md`, V1) and was **not opened again here**. It is a third-party planner site
  that says its figures are Mercedes' for 2026; under ADR-0010 it supports an `estimate` with a `ref`, not
  `spec`.
- **The 4x4 floor height is not found.** No page gave a ground-to-cargo-floor figure that says it is for a
  4x4 or AWD van. See "4x4/AWD vs 2WD 144 HR" for the near misses and why none is used.
- **Payload is not a profile value.** The 17 `VanKey`s in `src/engine/types.ts` do not include it. It is in
  the comparison section below and in the `blurb` only.
- **Model years.** The payload figures are for 2023 and later AWD vans, from dealer pages dated 2024, 2025 and
  2026 (see the comparison). Nothing for a 2019 to 2022 4x4 was found.
- **Roof label.** `roof` is `'High roof 4x4/AWD'`, not `'High roof'`: `src/vans/index.test.ts` fails if two
  vans share make, wheelbase and roof, and the 2WD van already has Mercedes-Benz, 144, `'High roof'`. A
  label outside `ROOF_ORDER` sorts last in its wheelbase group, so the van is listed after the 2WD one.
  `src/vans/index.ts` is not edited.

## Sources

"Opened" means I fetched the page in this session. "Read" means the numbers I used were in the text the fetch
returned. Anything else is labeled **excerpt only** (seen in a search-result snippet), **403** (blocked) or
**head only** (opened, but the fetch was cut off before the content).

| id | what | URL | opened? |
|---|---|---|---|
| M1 | Mercedes-Benz, Body and Equipment Guideline Sprinter BM907 (PDF) | https://mbvans.com/content/dam/mb-vans/us/upfitter/06062025_BEG_Sprinter_907.pdf | **No.** Not retried here. 403 Access Denied in the 2WD session. |
| M2 | Mercedes-Benz Vans Upfitter Portal, "Body and Equipment Guidelines (BEG)" index | https://www.mbvans.com/en/upfitter/tech-info/beg | **Opened (200), head only.** Page head and menu; the fetch was cut off before the document links. No number read. |
| M4 | Mercedes-Benz Vans Upfitter Portal, 2D drawings | https://www.mbvans.com/en/upfitter/tech-info/drawings/2d | **Opened (200), head only.** Page head and menu; no drawing list seen in the fetch. No drawing opened. |
| M5 | Mercedes-Benz Vans US, Sprinter Cargo Van page | https://www.mbvans.com/en/sprinter/cargo-van | **Excerpt only** (not fetched here; head only in the 2WD session). The excerpt lists 2500 payloads of 4,134 lb (diesel high output), 3,781 lb (diesel high output AWD) and others, without roof or wheelbase labels, and with no model year. Not used as the source of the comparison. |
| B1 | Mercedes-Benz, 2021 Sprinter Vans brochure (PDF) | https://www.mbvans.com/content/dam/mb-vans/us/brochures/2021-Mercedes-Benz-Sprinter-Vans-Brochure.pdf | **No.** 403 Access Denied. |
| V1 | Vanometry, Mercedes Sprinter cargo van interior dimensions | https://vanometry.com/dimensions/sprinter-van-dimensions | **Read in the 2WD session** (`docs/vans/sprinter-144-hr.md`, V1); **not opened again here.** 2WD and 4x4 are not distinguished on the page. |
| R1 | Ray Catena Edison (Mercedes dealer), Sprinter Van Dimensions | https://www.raycatenaedison.com/sprinter-van-dimensions/ | **Excerpt only.** 403 in the 2WD session; not fetched here. 144" HR: standing height 79.1", max width at floor 70.4", load height unloaded 27.4". The page does not say 2WD or 4x4 and shows no model year. |
| T1 | The Van Smith, Sprinter van dimensions | https://thevansmith.com/blogs/beginners-guide-to-the-vanlife/mercedes-benz-sprinter-van-dimensions | **Opened (200), head only.** The fetch returned page scripts, no text. **Excerpt only:** 4x4/AWD models typically sit about 3 to 4" higher than RWD (listed with overall van height, not load floor); load height 27 to 31" ground to cargo floor across all Sprinters. |
| E1 | Mercedes-Benz of Easton (dealer), Sprinter dimensions, cargo and payload guide | https://www.mbvanseaston.com/sprinter-dimensions-cargo-payload-guide/ | **No.** 403. **Excerpt only:** 2500 144" HR payload 4,134 lb (RWD, standard and high output) and 3,781 lb (AWD, high output). No model year seen. |
| N1 | Mercedes-Benz of Newton (dealer), 2025 Sprinter interior | https://www.mbofnewton.com/manufacturer-information/2025-sprinter-interior/ | **No.** 403. **Excerpt only:** lists load heights of 28, 29 and 31" for several 144" vans, including "29 inches / 31 inches" for the 144" high roof; the excerpt does not say which is RWD or AWD. |
| A1 | Mercedes-Benz of Akron (dealer), 2026 Sprinter payload capacity | https://www.mercedesbenzofakron.com/sprinter-van-payload-capacity/ | **Excerpt only.** 2026, 2500 144" HR: 4,134 lb (RWD, standard or high output), 3,781 lb (AWD, high output). |
| C1 | Mercedes-Benz of Caldwell (dealer), Sprinter cargo van engine options | https://mbofcaldwell.com/blog/sprinter-cargo-van-engine-options | **Excerpt only.** Same 144" HR figures: 2500 4,134 lb (standard and high output) and 3,781 lb (high output AWD); 3500 4,622 lb with the standard-output engine. No model year seen. |
| L1 | Laguna Sprinter Vans (dealer), 2024 Sprinter cargo van features | https://www.lagunasprintervans.com/sprinter-research/mercedes-benz-sprinter-cargo-van-features/ | **Excerpt only.** 2024, 144" HR: 2500 standard and high output 4,134 lb, high output AWD 3,781 lb. |
| D2 | Mercedes-Benz of Des Moines (dealer), Sprinter van specs | https://www.mercedesbenzdesmoines.com/manufacturer-information/mercedes-benz-sprinter-van-specs/ | **Excerpt only.** Headed 2025. Lists 3,781 lb with a second figure, 5,353 lb, for the 144" HR high-output line, and 4,134 / 4,622 lb for another line. Which model each belongs to is unclear. Not used for a number. |
| F1 | Flatline Van Co, Sprinter vs Transit | https://flatlinevanco.com/blogs/news/transit-vs-sprinter-which-van-should-you-build | **Excerpt only.** 2019 to 2022: part-time 4x4 with low range, V6 diesel only. 2023 and later: full-time AWD, 2.0 L four-cylinder diesel only. |
| AT1 | AutoTrader.ca, Sprinter AWD guide | https://www.autotrader.ca/editorial/owner-tips/mercedes-benz-sprinter-awd-guide-winter-performance-fuel-economy-and-ownership-costs/ | **Excerpt only.** AWD since the 2023 model year with the high-output 2.0 L diesel; up to 50% of torque per axle; no low range. Canadian site. |
| CS1 | CarScout, used Sprinter VS30 buying guide | https://usecarscout.com/blog/used-mercedes-benz-sprinter-vs30-buying-guide | **Excerpt only.** 4x4 was a factory option on 2019 to 2022 diesels; permanent AWD replaced it for 2023 and later. |
| K1 | The Fast Lane Truck, 2023 Sprinter news (2022) | https://tfltruck.com/2022/03/vanlife-news-the-2023-mercedes-benz-sprinter-gets-more-power-torque-efficiency-and-awd/ | **Excerpt only.** The 4x4 gives way to an automatic AWD; says Mercedes states the AWD keeps the 4x4's ground clearance and approach and departure angles. |
| W1 | Mercedes-Benz of Centerville (dealer), 2024 Sprinter dimensions | https://www.mbofcenterville.com/2024-mercedes-benz-sprinter-dimensions/ | **Excerpt only.** 2024, 144" HR: standing height 79", cargo bed 133", load height unloaded 28" (rounded). No drivetrain stated. |
| W2 | Mercedes-Benz Van Center Westchester (dealer blog), how much weight a 2025 Sprinter holds | https://mbvancenterwestchester.com/blog/how-much-weight-can-a-2025-sprinter-van-hold | **Excerpt only.** 2025: 2500 RWD up to 4,211 lb, 2500 AWD up to 3,858 lb (those are the standard-roof figures); says AWD payloads are lower because of extra weight. General text, not the 144" HR. |
| H1 | VehQ, how much weight a Sprinter van holds | https://vehq.com/weight-sprinter-van-holds/ | **Excerpt only.** Payload lists by roof and engine, with no drivetrain or model year; 144" HR six-cylinder diesel 4,057 and 3,737 lb. Not used. |
| J1 | J.D. Power, 2026 Sprinter Cargo 2500 **standard roof** I4 diesel HO 144" AWD | https://www.jdpower.com/cars/2026/mercedes-benz/sprinter-cargo/2500-standard-roof-i4-diesel-ho-144-awd/specs | **Excerpt only.** Standard roof, not this van: curb weight 5,269 lb, GVWR 9,050 lb, max payload 3,781 lb. Not used. It shows the same 3,781 lb as the HR lines on the dealer pages, which is odd, so a dealer HR figure could be a standard-roof one (open gap 4). |

A URL goes in `ref` only after someone has read a number there. The only `ref` in the profile is V1, on the
four values the 2WD doc read there.

## 4x4/AWD vs 2WD 144 HR

Two comparisons were asked for. The inches and pounds come with their URLs, and each says whether it is a
2WD or a 4x4/AWD figure and which model year it covers.

### Floor above the ground (inches)

| | figure | drivetrain | model year | source |
|---|---|---|---|---|
| 2WD 144" HR | **27.4"**, load height unloaded, ground to cargo floor | 2WD (the page does not say; the page is a general dimension page) | not stated | R1, https://www.raycatenaedison.com/sprinter-van-dimensions/ (excerpt only) |
| 2WD 144" HR | 28" (rounded) | not stated | 2024 | W1, https://www.mbofcenterville.com/2024-mercedes-benz-sprinter-dimensions/ (excerpt only) |
| 4x4/AWD 144" HR | **no figure found** | | | |

**Difference: not established.** Nothing found gives a 4x4 or AWD ground-to-cargo-floor figure for the 144" high
roof, so no lift was added to 27.4". What was seen, and why none is used:

- **T1** (https://thevansmith.com/blogs/beginners-guide-to-the-vanlife/mercedes-benz-sprinter-van-dimensions,
  excerpt only): 4x4/AWD models "typically" sit about 3 to 4" higher than RWD. It is listed with overall van
  height, it does not name a wheelbase or roof, it gives no model year and does not say it applies to the load
  floor. It is a flagged `estimate` lead at best. Not used.
- **N1** (https://www.mbofnewton.com/manufacturer-information/2025-sprinter-interior/, 403, excerpt only): the
  2025 list shows 144" high roof load heights of 28, 29 and 31". If the 31" is the 4x4/AWD van it would be about
  3" above 28", which agrees with T1 in size, but the excerpt does not label the rows, so this is a guess. Not
  used.
- **T1** also gives 27 to 31" for all Sprinters, with no split by drivetrain. Not used.
- **K1** (https://tfltruck.com/2022/03/vanlife-news-the-2023-mercedes-benz-sprinter-gets-more-power-torque-efficiency-and-awd/,
  excerpt only, 2022): Mercedes says AWD keeps the 4x4's ground clearance. This hints that 2019 to 2022 4x4 and
  2023 and later AWD are alike in ride height, not that either differs from the 2WD floor.

So `floorAboveGround` stays 27.4 in the profile, with a note that it is the 2WD value. It sets the cooking
height of a rear slab, so a real 4x4 or AWD van is likely a few inches off this. Measure it, loaded.

### Payload (pounds)

| | figure | drivetrain | model year | source |
|---|---|---|---|---|
| 2WD 2500 144" HR, 4-cylinder diesel, standard output or high output | **4,134 lb** | RWD | 2024 (L1), 2026 (A1); no year on C1 and E1 | A1 https://www.mercedesbenzofakron.com/sprinter-van-payload-capacity/ ; L1 https://www.lagunasprintervans.com/sprinter-research/mercedes-benz-sprinter-cargo-van-features/ ; C1 https://mbofcaldwell.com/blog/sprinter-cargo-van-engine-options ; E1 https://www.mbvanseaston.com/sprinter-dimensions-cargo-payload-guide/ (all excerpts only) |
| 4x4/AWD 2500 144" HR, 4-cylinder diesel, high output | **3,781 lb** | AWD | 2024 (L1), 2026 (A1); no year on C1 and E1 | the same four pages (excerpts only) |
| 4x4 (2019 to 2022) 2500 144" HR | **no figure found** | 4x4 | | |

**Difference: 4,134 − 3,781 = 353 lb less for the AWD van**, 2500, 2023 and later engine (the high-output
four-cylinder diesel), on the dealer pages above. One dealer page says the lower figure is because the AWD
parts add weight (W2, https://mbvancenterwestchester.com/blog/how-much-weight-can-a-2025-sprinter-van-hold,
excerpt only, 2025, general text).

- All of these are **dealer pages seen only as search excerpts**. They agree with each other, but no Mercedes
  document was read to confirm them. M5 (the mbvans.com page)
  shows the same 4,134 and 3,781 lb in its excerpt without labels. Confidence: **medium** for the 2500 high-output
  AWD figure on 2023 and later vans; none for a 2019 to 2022 4x4.
- The 2WD doc (`docs/vans/sprinter-144-hr.md`) records no payload, so the 4,134 lb RWD baseline is first
  recorded here.
- Payload depends on the engine, weight class and options as well as driveline, so it is not one number per
  van. It is not a profile parameter and is not used by any module.
- Figures for the 3500 and 3500XD with AWD, and for 2019 to 2022 4x4 vans, were not found with clear labels.
  One list shows 4,057 and 3,737 lb for six-cylinder (V6) diesel 144" high roofs (H1, https://vehq.com/weight-sprinter-van-holds/,
  excerpt only) and D2 shows 3,737 and 3,384 lb lines marked "RWD driveshaft"; neither says RWD or 4x4 clearly or gives a
  year, so they are not used.

## The 18 values

Columns: key; profile value (inches); `source`; confidence in the profile value; model years; every figure
found, with its source; and which one the profile uses and why. Confidence: **medium** = a published figure
that several pages agree on, but no Mercedes document read. **low** = one weak source or a figure read for a
different thing. **guess** = no source. **n/a** = design number. **Every row except `floorAboveGround` is a
copy of the same row in `docs/vans/sprinter-144-hr.md`**, where the full figures and reasoning are; a short
version follows. Nothing found in this pass gives a 4x4 or AWD value for any of them.

| key | profile value | `source` | confidence | years | figures found, and choice |
|---|---|---|---|---|---|
| `heightBare` | 79.1 | estimate, `ref` V1 | medium | 2019 to 2026 not checked year by year; V1 says unchanged since 2022 | 79" (V1, read in the 2WD session, 201 cm = 79.1"); 79.1" (R1 and others, "standing height", excerpts). **Disagree:** 77.5" (upfit shop, "inside roof height", excerpt). **Used: 79.1.** Same body as the 2WD van; a published standing height, not floor-rib tops to roof bows. Measure it. |
| `widthLowBare` | 70.4 | estimate, `ref` V1 | medium | not year-checked | 70.4" "max width at floor" (R1 and others, excerpts); 70" (V1, rounded). **Used: 70.4.** The widest point of the box, not pillar face to pillar face. Measure it. |
| `widthTopBare` | 64 | estimate | guess | n/a | No source. The Transit 148 HR guess, copied through the 2WD profile. Measure it. |
| `curveStartBare` | 55 | estimate | guess | n/a | No source. About 70% of the roof height, from the 2WD profile. Measure it. |
| `wellsBare` | 53.1 | estimate, `ref` V1 | medium | not year-checked | 53.1" (R1 and others, excerpts); 53" (V1, rounded). **Used: 53.1.** Single rear wheel only. Dual rear wheel vans were not looked at. |
| `wellStart` | 27 | estimate | guess | n/a | No source. The Transit 148 HR guess, copied through the 2WD profile. Measure it. |
| `wellLength` | 36 | estimate | low | an older 2006 to 2022 copy of the text says 36 x 12 x 9 | 36" W (upfit shop, excerpt only), read as the length along the van. Measure it. |
| `wellTub` | 12 | estimate | low | as above | 12" H (upfit shop, excerpt only); the measuring point is not stated. Measure it. |
| `doorOpening` | 61.2 | estimate | medium | not stated | 61.2" (R1 excerpt); 61" (upfit shop excerpt). **Used: 61.2.** Measure it. |
| `slideRear` | 80 | estimate | guess | n/a | No source. A worked guess: the 133" floor less the 50" opening less about 3". Measure it: it decides where a bathroom can go. |
| `slideWidth` | 50 | estimate, `ref` V1 | low | not stated | 50" (V1, read in the 2WD session); 51.5" (upfit shop excerpt); 51" (R1 excerpt, another van row). **Used: 50.** Measure it. |
| `slideHeight` | 72 | estimate, `ref` V1 | low | not stated | 72" (V1, read in the 2WD session, the high roof side door). Copied from the 2WD profile. From the steel floor. Measure it. |
| `floorAboveGround` | 27.4 | estimate | low for a 2WD van; **unknown for a 4x4 or AWD van** | not stated (2WD figure); nothing found for 4x4 (2019 to 2022) or AWD (2023 and later) | 27.4" unloaded (R1 excerpt, **2WD or unstated**); 28" (rounded, 2024 dealer pages, excerpts). For 4x4/AWD: **no figure**. Leads, none used: about 3 to 4" higher than RWD, overall, no wheelbase or roof (T1 excerpt); 29" / 31" load heights, rows not labeled (N1, 403, excerpt); same ground clearance as the 4x4 (K1, excerpt). **Used: 27.4, the 2WD value, and no lift is added.** The note in the profile says so. A real 4x4 or AWD van is likely higher: measure it, loaded. |
| `floorRib` | 0.25 | estimate | guess | n/a | No source. Same as the ProMaster guess. Measure with a straightedge. |
| `buildLength` | 100 | estimate | n/a | n/a | **Design choice, not a Mercedes figure.** The 133" cargo floor (V1, read in the 2WD session; 132.9" R1 excerpt) less about 33", the margin the Transit 148 HR profile leaves. Does not depend on driveline. |
| `wallCavity` | 2.5 | estimate | guess | n/a | No source. Same as the other profiles. Measure it. |
| `pillarFirst` | 22 | estimate | guess | n/a | No source. The Transit 148 HR guess. Measure it. |
| `pillarSpacing` | 24 | estimate | guess | n/a | No source. Same as the other profiles. Sprinter pillars are probably not evenly spaced. Measure each one. |

## How this was researched

On 2026-12-01 these were fetched: M2 (200, head only), M4 (200, head only), T1 (200, scripts only), E1 (403),
N1 (403) and B1 (403). M1, R1 and V1 were not fetched; they are from the 2WD doc. Search excerpts supplied
everything marked excerpt. No Mercedes document was read to its numbers.
No shell was available in the session, so `npm test`, `npm run typecheck` and `npm run build` were **not run**.
The following were checked by reading the code instead: the file name matches `id`; `roof` `'High roof 4x4/AWD'`
is not used by any other van, so `src/vans/index.test.ts` can pass; the export has a string `id` and a `params`
object, so the `import.meta.glob` in `src/vans/index.ts` finds it; and `vanById('sprinter-144-hr')` still
returns the 2WD van. The profile's values equal the 2WD profile's except for the `note` text and the roof label,
so `src/engine/compose.test.ts` should behave as it does for the 2WD van. The session was not allowed to edit
`docs/BACKLOG.md`, so follow-ups are in "Open gaps" and the PR description.

## Open gaps

1. Open the Mercedes-Benz Sprinter BEG (M1, M2: the newest edition for 2019 and later) and the 2D drawings (M4)
   in a browser. Record the URL that opens, the page and the model years. The BEG should state the ground
   clearance or frame height for the 4x4 and AWD chassis, and the drawings may show the load floor height. Then
   set `source: 'spec'` with `ref` for what is read, and **replace the 27.4 in `floorAboveGround`**.
2. Open R1, E1, N1 and T1 in a browser and confirm the excerpts: the 27.4" 2WD floor, the 4,134 and 3,781 lb
   payloads, the 29" / 31" rows (which row is AWD?) and the 3 to 4" claim (what does it measure?).
3. Find out whether the 2019 to 2022 4x4 and the 2023 and later AWD have the same load floor height and the same
   weight class and payload. If not, split this profile in two (a `roof` label per driveline, and a new id).
4. Find the 2019 to 2022 4x4 payload for the 144" HR 2500, and whether a 3500 or 3500XD 144" HR can be had with
   AWD and when. Check that the dealer 3,781 lb figure is for the **high roof**: J.D. Power prints the same
   figure for the standard roof.
5. Decide what the dual rear wheel vans (3500 and 4500) need. Their wheel wells differ, and this profile is single
   rear wheel.
6. The owner measures the real van and sets `measured`: `floorAboveGround` first, then `widthLowBare`,
   `widthTopBare`, `curveStartBare`, `wellsBare`, `wellStart`, `wellLength`, `wellTub`, `slideRear`,
   `slideWidth`, `floorRib`, `wallCavity`, `pillarFirst`, `pillarSpacing`.
7. Run `npm test`, `npm run typecheck` and `npm run build`. Compose the family recipe (`RECIPES[0]`) with
   `van: 'sprinter-144-hr-4x4'` and list every `check` that is not `ok`; the result should match the 2WD van
   until `floorAboveGround` changes.
8. Add a `docs/BACKLOG.md` entry for this van (the session could not edit that file). Optionally add a
   `sprinter-144-hr-4x4` section to `docs/vans/open-questions.md`, as a copy of the confidence column above.
