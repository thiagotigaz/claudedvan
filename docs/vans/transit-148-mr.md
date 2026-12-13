# Ford Transit 148" wheelbase, regular length (Long), medium roof, cargo van

Profile: `src/vans/transit-148-mr.ts` (id `transit-148-mr`). Research for ADR-0010: every
value below has its source, confidence and model years. Written 2026-12-01. Same layout as
`docs/vans/transit-148-lr.md` and `docs/vans/transit-130-mr.md`. This is the regular-length Long
body, not the Long-EL: the extended body is high roof only (Emery), so there is no extended medium
roof. The body is the same as the 148 low roof and the 148 high roof; only the roof differs, so read
this with `docs/vans/transit-148-hr.md`.

## Read this first

- **No value is `spec` or `measured`.** Every number in the profile is `estimate`. Two values
  (`heightBare`, `wellsBare`) carry a `ref` to Emery, because that is the one published page I opened
  and read to the end. The other 15 are copied from the regular 148 high roof profile or guessed.
- **How the sources were read (2026-12-01).** I tried six pages.
  - **Read in full:** Emery's dimensions guide (`emerycustombuilds.com`). It has a 148" medium roof row.
  - **403, nothing read:** Cornerstone Ford, Ford's 2027 cargo van page on ford.com, and Ford's 2026
    spec PDF on `fromtheroad.ford.com`.
  - **Page head and scripts only, no measurements:** the Upfit Supply 148" page and thevansmith.
  - So the Cornerstone, thevansmith, Eurocampers, Upfit Supply and Ford figures below are
    **search-excerpt readings**: text a search returned, not a page I read to the end. Excerpts can
    skip rows. Re-check each one when you can open the page.
  - **The plan said to put the Cornerstone URL in `heightBare`'s `ref`.** Cornerstone returned 403, so I
    did not: a `ref` is set only for a page that was read. `heightBare` points at Emery instead.
    Cornerstone is named in the notes as an excerpt source.
- **Standing up is not settled by the numbers.** Factory max cargo height is 72.0" (2025 and 2026).
  Builders say 1.5 to 3" of floor and about 1" of ceiling build-up come off that. Emery gives 68 to
  69" usable and says people 5'9" and under stand comfortably, and 5'10" to 6'0" with a slight duck.
  thevansmith gives roughly 67 to 69.5" usable. A dealer page says you can stand if you are under about
  6 feet. Those are different cut-offs for different build-ups, so the doc and profile give the numbers
  and say it depends on the person and the build. The model's own build-up (floor 1 1/8", ceiling 1")
  leaves **69 7/8"** finished height (see "What fits").
- **The 2027 height is lower.** See "Model years". The profile keeps 72.0".
- **Cargo van only.** The passenger van has different published numbers (Cornerstone Ford, excerpt: 67.6"
  height, 53.7" between the wheelhouses on the Long medium roof). Do not use this profile for one.
- **Extended length is out of scope** (see `docs/vans/transit-148el-hr.md`).

## Does this combination exist?

Yes, and better supported than the 130" medium roof (`docs/vans/transit-130-mr.md`).

- `docs/vans/transit-lineup.md` row C8 lists the **148" Long medium roof as offered in 2025 and 2026**
  (T-250 RWD and AWD seen; T-350 and T-350 HD `unverified`), from Ford's 2025 technical specifications,
  Ford's 2026 specs and dorianford.com. That row was read in this session; I did not open the Ford
  documents behind it (the 2026 PDF returns 403 here).
- Emery (read): "148-inch wheelbase comes in low, medium, or high roof". Its configuration table has a
  148" WB / Medium Roof row (about 72" height, 70" width, 55" between the wells, 144" cargo length).
- thevansmith (excerpt): a Long / Medium Roof row with 235.5" overall length, 101.3" exterior height,
  72.0" interior height, 70.2" width, 54.8" between the wheel wells, 143.7" cargo length.
- A dealer page (tomsford.com, 2027, excerpt) has a "Medium Long" column and says Regular comes only
  with the low roof. That agrees with the lineup matrix on the 130" medium roof being doubtful, and
  does not touch this van.

## Model years: "2020 and later"

The claim for this profile is **2025 and 2026: 72.0"; 2027: 70.3"; 2020 to 2024: not checked.**

| Year | Max cargo height, medium roof | Source | How read |
|---|---|---|---|
| 2025 | 72.0" | Cornerstone Ford 2025 page; thedailyautomotive (says Ford's 2025 and 2026 spec sheets) | search excerpt |
| 2026 | 72.0" | thevansmith (2026 page); thedailyautomotive | search excerpt |
| 2027 | **70.3"** (1,786 mm on ford.ca) | Ford's own 2027 cargo van pages (ford.com and ford.ca) | search excerpt; ford.com returned 403 |
| 2020 to 2024 | not checked | Emery says the numbers "have remained consistent across the 2015-present Transit generations" | read, but it is a builder's claim with no year-by-year table |

- **The 2027 figure disagrees with 2025 and 2026 by 1.7".** The same 2027 Ford pages list the low roof as
  53.8" to 55.8" and the high roof as 79.7", so the drop is not only the medium roof. thedailyautomotive
  reports the same change against 72.0" for 2025 and 2026. The profile keeps 72.0" because most sources and
  the two model years I can tie to a source say so; **a 2027 van is about 1.7" shorter inside.** If your van
  is a 2027, type 70.3 into Setup.
- **Why Ford may have changed it is not known.** It could be a re-measure or a change to the body. I did
  not find a Ford page that says. Not worked out.
- **2020 to 2024 are unchecked.** No source I saw ties a medium roof figure to one of those years. The
  2020 Ford brochure column listed in `transit-lineup.md` is for the 130" body. Check the van's own year.

## Sources

| Short name | URL | Kind | Read how | Used for |
|---|---|---|---|---|
| Emery | https://emerycustombuilds.com/transit-van-conversions/dimensions/ | van builder, updated 2026-11-16 | **opened, read in full** | 148" medium roof row (about 72 / 70 / 55 / 144); 54.8" in its FAQ; build-up and stand-up text; roofs offered by length; the profile `ref` |
| Cornerstone Ford | https://www.cornerstoneford.com/2025-ford-transit-interior/ | Ford dealer, 2025 cargo dimensions by body | fetch returned 403; search excerpt only | Long Wheelbase / Medium Roof: 72" max cargo height, 54.8" between the wheelhouses; passenger van 67.6" and 53.7" |
| thevansmith | https://thevansmith.com/blogs/beginners-guide-to-the-vanlife/ford-transit-van-dimensions | upfitter blog, 2026 | fetch returned page head and scripts only; search excerpt | Long / Medium row: 235.5, 101.3, 72.0, 70.2, 54.8, 143.7; usable height 67 to 69.5" |
| Eurocampers | https://www.eurocampers.com/ford-transit-roof-height-wheelbase-guide | camper dealer | search excerpt (earlier research, `transit-lineup.md`) | 148" comes in low, medium and high; height 72 |
| Upfit Supply 148 | https://upfitsupply.com/blogs/measurement-guides/ford-transit-148-wb-interior-cargo-measurements | upfit shop, own measurements | fetch returned page head and scripts only; figures are the plan's excerpt readings | disagrees on several numbers; see "Disagreements" |
| Ford 2027 cargo van | https://www.ford.com/trucks/transit-passenger-van-wagon/models/cargo-van/ and https://www.ford.ca/trucks/transit-passenger-van-wagon/models/cargo-van/ | Ford, 2027 | ford.com fetch returned 403; search excerpt of both | 2027 medium roof max cargo height 70.3" (1,786 mm) |
| Ford 2026 specs | https://www.fromtheroad.ford.com/content/dam/fordmediasite/us/en/library/2026/specs/2026_Ford_Transit_Specs.pdf | Ford spec PDF | fetch returned 403; not read | named in `transit-lineup.md` row C8; not used for any number here |
| Ford 2025 specs | https://www.fromtheroad.ford.com/content/dam/fordmediasite/us/en/library/2025/specs/2025%20Ford%20Transit%20Technical%20Specifications.pdf | Ford spec PDF | not opened this session | named in `transit-lineup.md` row C8; not used for any number here |
| thedailyautomotive | https://thedailyautomotive.com/ford-transit-roof-height/ | trade site, quotes Ford's spec sheets | search excerpt | 72.0" for 2025 and 2026 against 70.3" for 2027; "under about 6 feet" stand-up claim |
| tomsford | https://tomsford.com/2027-ford-transit | Ford dealer, 2027 | search excerpt | Medium Long exists; medium roof 72" inside |
| Lineup matrix | `docs/vans/transit-lineup.md` | our own research | row C8 read | existence of the 148" Long medium roof in 2025 and 2026 |
| 148 low roof doc | `docs/vans/transit-148-lr.md` | our own research | read in full | shared body values, Upfit Supply's other figures, the cabinets `doorTop` note |
| 130 medium roof doc | `docs/vans/transit-130-mr.md` | our own research | read in full | the medium roof roof-dependent values and their reasoning |

## What is copied and why

The regular 148 HR, 148 LR and 148 MR are the same body: same wheelbase, same rear overhang, same
floor (143.7" long on all of them; Emery lists about 144" for the low, medium and high roof Long rows).
Only the roof differs. So `wellsBare`, `wellStart`, `wellLength`, `wellTub`, `doorOpening`, `slideRear`,
`slideWidth`, `floorAboveGround`, `floorRib`, `buildLength`, `wallCavity`, `pillarFirst`, `pillarSpacing`
and `widthLowBare` are copied from `src/vans/transit-148-hr.ts` (the same values as `transit-148-lr`). They
are as good, and as unsourced, as those. That a roof does not move the floor, the pillars or the sliding
door is an inference, not something a source says. A medium roof has a taller rear door; the door
height is not a profile value.

## The 18 values

Confidence: **medium** = a published figure agreed by a page I read and several excerpts, but no Ford
table read. **low** = reasoned from a reading that is itself unclear. **guess** = copied from the regular
148 HR profile or made up, no source for this body. There is no **high** here, because no Ford table was read.

| Param | Value (in) | Profile source | Confidence | Model years | Source and notes |
|---|---|---|---|---|---|
| `heightBare` | 72 | `estimate`, `ref` Emery | medium | 2025 and 2026 (72.0); 2027 is 70.3; 2020 to 2024 not checked | Emery (read) about 72". Cornerstone Ford (2025), thevansmith (2026), Eurocampers, thedailyautomotive (excerpts) give 72.0" max cargo height. **Disagree:** Ford 2027 70.3" (model year, see above); Upfit Supply 70" (its "inside roof height", own measurement). **Used: 72**, the figure the 2025 and 2026 sources agree on. "Max cargo height" may not be measured from the floor-rib tops the way the profile defines it, so the real figure from the rib tops could be nearer 70. Builders say 1.5 to 3" of floor and about 1" of ceiling build-up (Emery 68 to 69" usable; thevansmith 67 to 69.5"), which the build modules take off. Measure. |
| `widthLowBare` | 71.5 | `estimate` | guess | n/a | Copied from the regular 148 HR profile. No source for pillar-face to pillar-face. Published interior width is 70.2" on every length and roof (thevansmith; about 70 on Emery), probably to the trim, so it is not used. Measure. |
| `widthTopBare` | 64 | `estimate` | guess | n/a | **Roof-dependent.** Copied from the regular 148 HR profile, where it was guessed for a high roof. No source. A medium roof's top may be shaped differently. Not changed, because the only alternative is another guess. Measure. |
| `curveStartBare` | 45 | `estimate` | guess | n/a | **Roof-dependent. Not copied.** The high roof guess is 51". The same scaling the 130 medium roof used, 51 x 72.0 / 81.5 = 45.05, rounds to 45. That is a made-up scaling, not a measurement. The profile caps it at 45 (`max`), so 45 is at the cap. In `compose.ts` it becomes 45 less the floor build-up, and the roof becomes the height less floor and ceiling build-up; `derive.ts` divides by their difference, so the roof must stay above it. At 72" there is room; at the smallest height Setup allows (50) the margin is 5" less the ceiling build-up, the same as the other low and medium roof profiles. Measure. |
| `slideRear` | 90 | `estimate` | guess | n/a | Copied from the regular 148 HR profile: same body, so the sliding door is at the same place. Passenger side. Measure: it decides where a bathroom can go. |
| `slideWidth` | 51.2 | `estimate` | low | not stated | Copied from the regular 148 HR profile. A dealer (Jenkins & Wynne, in `transit-148-lr.md`) lists a 63.0 x 51.2 side door opening on a high roof page without labelling width and height; 51.2 is read as the width. That is a reading, and for the high roof. **Disagree:** Upfit Supply 48" on its 148 page (own measurement, probably the narrowest point). **Used: 51.2**, to match the other 148 profiles; the 3" difference is not settled. Measure. |
| `wellsBare` | 54.8 | `estimate`, `ref` Emery | medium | 2025 and 2026; not checked for other years | Emery (read) about 55" in its table and 54.8" in its FAQ. Cornerstone Ford (2025, Long / Medium Roof row, excerpt) and thevansmith (excerpt) 54.8", single rear wheel. Ford's table not read, so not `spec`. **Disagree:** Upfit Supply 54" (own measurement, rounded). **Used: 54.8.** The same number is listed for every length and roof, so it is a shared figure, not measured on this van. |
| `wellStart` | 27 | `estimate` | guess | n/a | Copied from the regular 148 HR profile: same body, same wheels. Measure. |
| `wellLength` | 36 | `estimate` | guess | n/a | Copied from the regular 148 HR profile. **Disagree:** Upfit Supply 35 (SRW). **Used: 36**: neither origin is known and the difference is 1". Measure. |
| `wellTub` | 12.625 | `estimate` | guess | n/a | Copied from the regular 148 HR profile. **Disagree:** Upfit Supply 11" high. **Used: 12.625**, the taller value, so a part drawn to clear it is not too tight. Measure. |
| `doorOpening` | 61 | `estimate` | guess | n/a | Copied from the regular 148 HR profile. **Disagree:** Upfit Supply 61.5" on its 148 page (close). The 148 HR profile's notes also list 59.8" from a 2020 brochure excerpt. **Used: 61.** Measure. |
| `slideHeight` | 63.0 | **spec** (Ford layout book) | high | same table as `slideWidth` | **Ford: 63.0"**, H508 Side Cargo Door Opening Height, Long wheelbase medium roof column, layout book p. 19, from the steel floor. The overhead cabinets take their door top from this, less the new floor. |
| `floorAboveGround` | 27.875 | `estimate` | guess | n/a | Copied from the regular 148 HR profile, "van loaded". No source. Measure. |
| `floorRib` | 0.375 | `estimate` | guess | n/a | Copied from the regular 148 HR profile. No source. Measure with a straightedge. |
| `buildLength` | 111 | `estimate` | guess | n/a | **What it measures: rear doors to the back of the 2nd-row bench**, the same definition and value as the regular 148 HR profile. It is a design choice, not a Ford figure, and not the 143.7" cargo floor length. Measure. |
| `wallCavity` | 2.5 | `estimate` | guess | n/a | Copied from the regular 148 HR profile. No source. Measure. |
| `pillarFirst` | 22 | `estimate` | guess | n/a | Copied from the regular 148 HR profile. Not checked. Measure. |
| `pillarSpacing` | 24 | `estimate` | guess | n/a | Copied from the regular 148 HR profile. Transit pillars are not evenly spaced. No source. Measure each pillar. |

The profile has `min: 50` on `heightBare`, as the other Transit profiles do. 72 is well above it.

## Disagreements with Upfit Supply's 148" page

The Upfit Supply page lists its own measurements for the 148" van. **I could not read the page** (my
fetch returned the head and scripts only), so these five figures are the plan's excerpt readings.

| What | Upfit Supply | Profile uses | Why |
|---|---|---|---|
| Inside height, medium roof | 70" | 72" | Three or more pages and the Emery page I read say 72"; Upfit Supply is one measurement and does not say where it measured. Gives the model 2" more than Upfit Supply would. Measure. |
| Between the wheel wells | 54" | 54.8" | The published figure is 54.8" on every page that lists it, including Emery (read). Upfit Supply's is probably rounded. |
| Side door | 48" | 51.2" | 51.2 is the 148 HR profile's value, from a dealer's unlabelled "63.0 x 51.2". Upfit Supply's is probably the narrowest point. Not settled. |
| Rear door | 61.5" | 61" | Close, and 61 is the other 148 profiles' value. Not settled. |
| Wheel well length and height | 35" and 11" | 36" and 12.625" | See rows above. The taller, longer values leave more clearance. |

## What fits

**These values are worked out by hand from the formulas in `src/model/derive.ts`, not from a test run.**
No shell was available in this session, so `npm test`, `npm run typecheck` and `npm run build` were not run
(see the PR note). Re-run them and replace this section with the real output.

Family recipe (`RECIPES[0]`, bunk over bed, foam and ply floor, plywood walls) on `transit-148-mr`. The floor
build-up is 1 1/8" and the ceiling build-up is 1", so the finished interior height is 72 less 2 1/8" =
**69 7/8"**. The default bunk values are unchanged (`postTop` 76, bunk sleep deck 59 1/2", raised deck 73").

| Check | Value | Status | Why |
|---|---|---|---|
| `postheight` (new) | -6 1/8" | **fail** | posts are 76" and the ceiling is at 69 7/8" |
| `topgap` | -8 5/8" | **fail** | the raised bunk's mattress is above the ceiling blocks |
| `kids` | 7 3/8" | **fail** | upper mattress to the ceiling in the sleep position; 10" is the lowest allowed |
| `rollover` | 26 1/2" | ok | lower bed to bunk frame, does not depend on the roof |
| `situp` | 40" | ok | lower bed to raised bunk frame |
| `railreach` | 3 1/2" | ok | posts reach past the raised frame; it only compares post and frame |
| `bunklen` | 58 1/2" | ok (58" is the lowest value that grades ok) | the wall leans in at the top of the posts, which at this roof height is the full narrow width |
| `lowerlen` | 73" | ok | same as the high roof |

- On the 148 high roof the same recipe has `postheight` 3 3/8", `kids` 16 7/8" and `topgap` 7/8", all ok.
- **The plan expected `situp` to fail. By this working it does not**, because the bunk deck heights are
  fixed inputs and `situp` does not look at the roof. The failing ones are the three that do.
- **Not worked out:** the checks from the other modules (overhead cabinets, roof AC, ceiling TV, vent fan,
  solar, bathroom, galley), the mattress checks, and whether any of those parts overflow the roof without a
  failing check. That needs the test run, or a compose in a browser. The existing 130" medium roof van is
  also 72" and composes without problems, which says no module throws; it does not say none overflow.
- The bunk can be made to fit by lowering `postTop`, the deck heights and the bunk position in Setup, but the
  adults' and the kids' headroom then fall short of the check thresholds. That is the point of the checks.

## Not used

- The 143.7" cargo floor length. `buildLength` is measured to the back of the 2nd-row bench.
- Exterior numbers (101.3" tall, 235.5" long; Ford 2027 lists 99.8" to 101.3"). Not profile parameters.
- Interior width 70.2" (to the trim), and cargo volume (357.1 cu ft behind the first row, thevansmith).
- Rear door opening height on a medium roof (64.9", thedailyautomotive excerpt). No profile parameter holds
  it. The cabinets module does not need it: with its `doorTop` option at 0 it takes the sliding
  door height from the van's `slideHeight` (63.0", Ford H508), less the new floor.
- Passenger van figures, and the Long-EL (`docs/vans/transit-148el-hr.md`).

## What would raise confidence

1. Open Ford's 2025 or 2026 spec tables, or Ford's own 2027 page, in a browser and read the Long /
   Medium Roof rows for height and wheelhouse gap. With a URL actually read, `heightBare` and `wellsBare`
   can become `spec`, and the 2027 question can be settled for the profile.
2. Open Cornerstone Ford, Upfit Supply and thevansmith the same way.
3. Find the pillar, wheelhouse and sliding door positions on the 148" body (Body Builders Layout Book).
   They are shared with the 148 HR and 148 LR profiles, so one read promotes all three.
4. Settle `curveStartBare` and `widthTopBare` for a medium roof. Nothing published gives them.
5. The owner measures the real van. That is the only way to get `measured`.

## Ford's layout book (read 2026-12-02)

The owner downloaded Ford's Transit Body Builder Layout Book (MY2020, rev. 2020-12-28; MY2021 has the
same figures) from https://www.fordpro.com/en-us/upfit/publications/, and it was read in full. Its
"Transit Van, Long, Medium roof" column on p. 19 supersedes the excerpts above for these four values, now `spec`
in the profile:

| key | Ford | Ford's label |
|---|---|---|
| `heightBare` | 72.0" | H505 Cargo Height Maximum (the profile measures to the roof bows, which can be a little lower: measure) |
| `wellsBare` | 54.8" | W201 Cargo Width Between Wheelhouse |
| `doorOpening` | 61.7" (was 61") | W203 Rear Cargo Door Opening Width |
| `slideWidth` | 51.2" | L508 Side Cargo Door Opening Width, Sliding |

Also from p. 19, not profile values: rear door opening height 64.9", side door opening height 63.0",
cargo length at the floor 143.7". Drill zones, mounting points and upfitter power (CCP1/CCP2), which
apply to every Transit body: `docs/vans/transit-ford-manuals.md`. Every other value in the profile
is still an estimate.
