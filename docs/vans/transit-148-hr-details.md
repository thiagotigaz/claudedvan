# Ford Transit 250, high roof, 148" (regular length): floor tie-downs, wall pillars, wiring pass-throughs, roof bows

Profile: `src/vans/transit-148-hr.ts` (`transit-148-hr`). Rules: ADR-0010, `docs/MISSION.md`.
Parent research doc: `docs/vans/transit-148-hr.md` (source IDs F1 to F3 and B1 to B4 are carried over from it).
Written 2026-12-01.

**Status: unfinished research. No number below was read from a page that opened.** Every figure
is from a search-result excerpt, and every fetch of the pages behind them failed or returned
only a page header. Under ADR-0010 and the rule that a `ref` is written only after someone has read the number on
that page, this means:

- Nothing here is `spec`. No Ford document was read.
- No `ref` was added to the profile, and **no profile value was changed**. `pillarFirst` and
  `pillarSpacing` keep 22 and 24 (`estimate`); only their notes were rewritten.
- Only the owner can set `measured`.

**Tests were not run.** See "Checks".

## Scope and naming

- Van: Ford Transit (US), T-250, high roof, 148" wheelbase, **the non-extended body**. Ford calls
  this "Long, 148''" (`docs/vans/transit-250-hr-options.md`). The extended body ("Long-EL", about
  28" longer behind the rear wheels) is a different body. Its figures are **not used** here.
- Several excerpts below come from posts about the extended body, the mid roof or the passenger
  wagon. Each row says so, and none of those is used for a profile value.
- Model years are "not confirmed" for every row unless a row gives one. A forum post's date is
  the date of the post, not the model year of the van, and the row says which.
- "D pillar" is the forum's name for the pillar at the rear door opening. Which pillar `pillarFirst`
  ("first wall pillar ahead of the rear door frame") is in Ford's naming is **not confirmed**.

## Sources

"Opened" means someone fetched the page and read the text. "Excerpt" means the number was seen
only in a search-result snippet. Labels: **Ford** = Ford publication; **dealer**; **builder** =
builder or owner measurement (forum posts are owner measurements, labeled as such).

| id | label | what | URL | opened? |
|---|---|---|---|---|
| F1 | Ford | 2020 Transit brochure (dealer-hosted copy) | https://cdn.dealereprocess.org/cdn/brochures/ford/2020-transit.pdf | **No** (see parent doc). |
| F2 | Ford | 2020 Body Application Guide (third-party copy) | https://xr793.com/wp-content/uploads/2020/03/2020-Ford-Body-Application-Guide.pdf | **No** (see parent doc). |
| F3 | Ford | Body Builder Layout Book / Body and Equipment Mounting Manual (BEMM), publications page | https://www.fordpro.com/en-us/upfit/publications/ | **Yes**, 2026-12-02: the owner downloaded the PDFs in a browser and they were read. The BEMM gives no pillar or roof bow positions and no tie-down coordinates (only drawings, p. 164); its drill zones, mounting points and CCPs are in `docs/vans/transit-ford-manuals.md`. `fordbbas.com` is **not used** (hijacked). |
| F4 | Ford | 2015 Transit BEMM v1.0 PDF. A forum post says the no-drill zones start on its p. 55. | https://www.fleet.ford.com/truckbbas/topics/2015/2015_Transit_BEMM_v1-0.pdf | **No.** Fetched 2026-12-01: 403. Address is from a forum post. |
| F5 | Ford (copy on Scribd) | 2022 Transit Body Layout Book | https://www.scribd.com/document/789204165/2022-Transit-Body-layout-book | **No.** Fetched 2026-12-01: 406. The search excerpt covers only E-Transit floor-drilling cautions. |
| F6 | Ford (New Zealand) | Transit and E-Transit BEMM, Nov 2023 | https://www.ford.co.nz/content/dam/Ford/website-assets/ap/nz/owner/body-equipment-manuals/Transit_E-Transit_English_112023.pdf | **No.** Excerpt only. This is the European-market Transit, not the US body. **Not used.** |
| B1 to B4 | dealer, builder, forum | As in `docs/vans/transit-148-hr.md` | see parent doc | **No.** Nothing from them is used here. |
| B5 | builder (forum owner measurement) | "Exact distances/dimensions of all roof mounting points on 148WB HR 2020+ models". It also quotes what the 2020 BEMM p. 219, section 5.12.2 says. | https://www.fordtransitusaforum.com/threads/exact-distances-dimensions-of-all-roof-mounting-points-on-148wb-hr-2020-models.88588/ | **No.** Fetched: 409. Excerpt only. Post date about 2021 (the thread is about 1,780 days old on 2026-12-01). |
| B6 | builder (forum owner measurement) | "Roof rack rail width/dimensions" | https://www.fordtransitusaforum.com/threads/roof-rack-rail-width-dimensions.79622/ | **No.** Excerpt only (search result; not fetched). Its gaps are for a 2020 **mid roof** with the factory 4-bar kit. Its 54.22" is a **high-roof extended** van. |
| B7 | builder (wiki) | Nomad Life Wiki, Ford Transit | https://nomadlife.wiki/Ford_Transit | **Partly.** Fetched (200), but the response was cut off inside the page header. The title and the list of configurations were read. The "grooves every 15 inches" line is from the search excerpt. No year, no roof height, no source for it. |
| B8 | builder (forum) | UK Ford Transit Forum, roof ribs on a medium-roof SWB (a Mk6 or Mk7 UK Transit) | https://fordtransit.org/forum/viewtopic.php?t=177106 | **No.** Excerpt only. UK van, **not the US T-250. Not used.** |
| B9 | builder (forum owner posts) | Factory D-ring and threaded-hole sizes: (a) https://www.fordtransitusaforum.com/threads/source-for-stock-cargo-d-rings-tie-downs-etc.9905/ (post about 2015); (b) https://www.fordtransitusaforum.com/threads/whats-the-size-bolt-metric-or-standard-of-pre-drilled-threaded-holes-in-cargo-area.67866/ (about 2018, a 2015 cargo van); (c) https://www.fordtransitusaforum.com/threads/where-are-the-factory-tie-down-points-located-on-a-passenger-wagon.81976/ (about 2020, a **passenger** van); (d) https://www.fordtransitusaforum.com/threads/putting-tie-downs-in-a-passenger-transit.80923/ | **No.** (c) was fetched: 409. The others were not fetched. Excerpts only. |
| B10 | builder (forum owner posts) | Factory pass-through plugs and holes: https://www.fordtransitusaforum.com/threads/pass-thru-weather-proof-hole-access-to-outside-for-cords-etc.90442/ (about 2022); https://www.fordtransitusaforum.com/threads/factory-pass-thru-holes-in-floor.106523/ (about 2026); https://www.fordtransitusaforum.com/threads/looking-for-advice-regarding-floor-passthrough-for-hoses.88403/ (about 2022); https://www.fordtransitusaforum.com/threads/run-cable-from-roof-inside-d-pillar-down-to-floor-of-van.93457/ (about 2022 and 2023); https://www.fordtransitusaforum.com/threads/wiring-hole-in-roof.24193/ (about 2016); https://www.fordtransitusaforum.com/threads/plastic-plugs-and-holes-into-out-of-van.46714/ (about 2017); https://www.fordtransitusaforum.com/threads/frame-passthru-seal.75590/ (about 2019) | **No.** None was fetched. Excerpts only. |
| B11 | builder (installer instruction) | Tommy Gate, Ford Transit battery wiring instructions (liftgate) | https://www.tommygate.com/media/584604/095170-4.pdf | **No.** Excerpt only. Its 1-1/4" floor hole is one the installer drills, not a factory hole. |
| B12 | dealer (aftermarket) | AVC RIG, Transit floor L-track | https://avcrig.com/products/stayrede-l-track | **No.** Excerpt only. Its 45" spacing is the installer's choice, not factory. |
| B13 | dealer (upfit) | Work Truck Solutions, Ford Transit upfit guide | https://images.worktrucksolutions.com/img/pdf/vehicledocuments/a616c4fc-f237-4c9b-9315-8222dce6f086.pdf | **No.** Fetch returned binary PDF data that could not be read. The excerpt is a jumble of diagram labels. **Not used.** |

Not found at all: a Ford diagram or table of tie-down, pillar, pass-through or bow positions that
anyone read. Ford's own pages (F3, F4) are blocked for the tool. The owner can open F3 in a
browser; the BEMM is under the "Body Builder Layout Book" heading, as the parent doc says.

## 1. Factory floor tie-downs (cargo hooks)

**Positions: no source found.** Nothing found gives the distance of a floor tie-down from the rear
door face or from the side wall. Forum posts say the Ford Body Builder Layout Book / BEMM and the
cargo-van owner's manual show them in a diagram (B9c, excerpt). Neither was read.

What the excerpts say about hole **sizes**, which disagree:

| what | value | source | label | years | note |
|---|---|---|---|---|---|
| Factory D-ring anchors, "pretty much on the floor" | M12 x 1.25 (one post) | B9a | builder, excerpt | about 2015 (post date) | The same post says "all the factory D ring" are M12. |
| Unthreaded inserts a few inches up from the floor on the rear door surrounds | tap to M12 x 1.75 | B9b | builder, excerpt | 2015 cargo (post about 2018) | The same post says the larger threaded holes by the back doors on that 2015 cargo van are 8 x 1.25 mm. |
| Holes above the wheel wells | 7/16-20 | B9c, B9d | builder, excerpt | passenger van (post about 2020) | Passenger van, not a cargo van. |
| Holes in the "D pillar" next to the rear door, about halfway up | M10 x 1.25 | B9c, B9d | builder, excerpt | passenger van (post about 2020) | B9a says two about halfway up the rear door frame are M10. |
| Holes in pillars and walls, about two feet up, and about a foot below the roof | M8 | B9a | builder, excerpt | about 2015 | Not floor tie-downs. Listed because they are the wall anchor points. |
| Two holes at the front of the slider frame | M6 | B9a | builder, excerpt | about 2015 | Not floor. |

- **Disagreement:** the rear door surround holes are M8 (B9b), M10 (B9a, B9b, B9c) and M12 (B9b).
  The posts may be describing different holes. Floor D-rings are M12 (B9a). A passenger van is
  prepped differently from a cargo van (one forum post says the body is prepped for the final vehicle).
- The factory hook part number a post gives is BK2Z-15550-A74-A (B9a, excerpt). Not checked.
- The model has **no key** for tie-downs. Confidence: **low**.

## 2. Wall pillar positions from the rear door frame

**No source found.** No post or document found gives the distance from the rear door frame (or
the rear door face) to the first wall pillar, or between wall pillars. The BEMM (12/2020) gives no
pillar positions, and the layout book p. 19 table has none (FB-04, `docs/vans/transit-148-hr.md`).

- **Origin the repo uses:** `src/engine/types.ts` says depth `d` runs forward from the **inside
  face of the closed rear doors**. In `src/model/derive.ts`, `pillars` starts with one pillar at
  d = 1.5 (the rear door frame pillar), then adds one at `pillarFirst`, then one every
  `pillarSpacing`. Each pillar is 3" wide and `d` is its centre.
  So `pillarFirst` is **centre of the first wall pillar, measured from the inside face of the
  closed rear doors**.
- Figures seen that look similar and are **not** pillar positions, so nothing is converted:
  - B5 and B6 give gaps between **roof mounting points**, from the rearmost point on the roof, not from the door face (section 4).
  - A passenger-van post says "24 1/2" to D pillar" and "24 inches to B pillar" (https://www.fordtransitusaforum.com/threads/passenger-van-interior-dimensions.84294/, excerpt, not fetched, post about 2020). It does not say what they are measured from. Not used.
- The parent doc's existing note: Transit pillars are **not evenly spaced**. No source gives the
  uneven positions, so no representative average can be worked out. **Profile values are unchanged.**
- Confidence in the current 22 and 24: **low** (guesses). Only a tape measure on the real van, or the BEMM, can settle this.

## 3. Factory wiring pass-throughs

All from owner posts (excerpts, B10). Hole sizes are **not given for any factory hole**.

| where | what | grommeted? | years | source |
|---|---|---|---|---|
| Bottom of each rear (D) pillar, near the floor, at the back of the van | An opening in the wall cavity near the floor. Under the van, behind the bumper, there is a black **rectangular** rubber cover on each side, which can be removed. Owners route cables or an extension cord down through it. | **No, rubber plugs.** Owners swap in a grommet themselves (B10 posts). Another post says a grommet does not give a watertight seal. | post about 2019 to 2022; van model year not stated | B10 |
| Floor, rear of the van | "The two big rectangular plugs at the back of the van" are the only factory floor pass-throughs one owner knows of (post about 2026). | No, plugs. | not stated | B10 |
| Floor, behind the front seats | A row of "tape dots" (a post says they are hard to reach from below). Not confirmed as holes. | not stated | not stated | B10 |
| Driver's side, forward of the C pillar, under the van | A post says there are already pass-throughs in the "skirt". | not stated | about 2022 | B10 |
| Roof, rear, above each D pillar | Plastic plugs that cover ports into the D pillar box section. Posts say the rear ones have no threaded inserts. Round holes take M20 x 1.5 cable glands; the oval ones need a halved grommet. One owner put four grommets in "all 4 access holes in the rear". | **No, plugs.** Grommets were added by owners. | about 2016 to 2023 (post dates) | B10 |
| Roof, other places | One post says there are "8 extra holes" in the roof, and that the roof and the underside of the van have plastic or rubber plugs. It does not say whether the eight are the rack mount points, or which roof or body. | No, plugs. | post about 2017 | B10 |

- Holes owners drilled themselves are **not** factory pass-throughs and are not listed as such: 1" in
  a D pillar, 1.5" in the floor, 2" or 2.5" in the floor and the steel. The Tommy Gate instruction's 1-1/4" hole next to the driver
  seat (B11) is the same kind.
- **Factory hole sizes: no source found.**
- The model has **no key** for pass-throughs. Confidence: **low**.

## 4. Roof bows, and factory roof points (rack mounts)

Kept separate because they are different things and the model treats pillars as bows (see
"Model limitation").

**Factory roof points (rack mount holes).** Builder measurements, excerpts only.

| what | value (in) | source | label | years | note |
|---|---|---|---|---|---|
| Gaps between the outer-row roof points on a 148 HR, from the rearmost outermost driver-side point forward | about 20.5, then about 39, then about 29 | B5 | builder, excerpt | 2020 and later (thread title) | My arithmetic from the gaps: points at 0, 20.5, 59.5 and 88.5 from the rearmost one. This is **not** measured from the door face. |
| Same, front to back, on a **mid roof** with the factory 4-bar kit | 29, then 39, then 20.5; 88 from the first bar to the fourth | B6 | builder, excerpt | 2020 (mid roof) | Matches B5 reversed. Two independent posts agree, but B6 is not a high roof. |
| Side to side, outer row only | about 54.5 | B5 | builder, excerpt | 2020 and later | |
| Side to side | exactly 54.22 | B6 | builder, excerpt | high roof **extended** | Disagrees slightly with B5 (0.3"). Different body. |
| Extra points close together | three at the very front on each side, three at the rear | B5 | builder, excerpt | 2020 and later | |
| Plugs between points 4 and 5 | 16" apart | B6 | builder, excerpt | 350 HD **extended** | Different body. Not used. |

B5 says the 2020 BEMM (p. 219, section 5.12.2) does not give the layout of the points (excerpt, second-hand). Nothing here has a `ref`.

**Roof bows.**

| what | value (in) | source | label | years | note |
|---|---|---|---|---|---|
| "Stiffening grooves" in the roof panel | every 15 | B7 | builder (wiki), excerpt | not stated | Not stated whether it is a bow spacing, which roof height, or measured. Low confidence. |
| UK Transit (older generation) roof ribs from the door face | 3, 35, 40, 57, 63, 93 | B8 | builder, excerpt | UK Mk6/Mk7, medium roof | **Not the US T-250. Not used.** Listed only so nobody re-finds it and uses it. |

- **Roof bow positions measured from the rear doors: no source found.** The two figures above do
  not give them.
- The model has **no key** for bows. Confidence: **low**.

### Model limitation (record only; no code changed)

`roofGap` in `src/modules/climate.ts` treats `g.shell.pillars` (derived from `pillarFirst` and
`pillarSpacing`) as the roof bow positions. It is used by the air conditioner, the fan and a
solar step. If the real bow spacing differs from the wall pillar spacing, as it may (the 15" excerpt and the
24" estimate disagree, and the roof-point gaps of 20.5, 39 and 29 are neither), the AC and fan gaps the app finds will not match the van.
Fixing it needs a separate bow list in the model (`src/engine/types.ts`, `src/model/derive.ts`, `src/modules/climate.ts`).
That is outside this task. Related backlog item: "Factory roof points drawn evenly spaced; use Ford's real positions".

## Profile mapping (`src/vans/transit-148-hr.ts`)

| key | changed? | value | `source` | `ref` | what changed |
|---|---|---|---|---|---|
| `pillarFirst` | Note only | 22 (unchanged) | estimate | none | The note now says it is the centre of the first wall pillar from the inside face of the closed rear doors, and that no source was found. |
| `pillarSpacing` | Note only | 24 (unchanged) | estimate | none | The note now says pillars are not evenly spaced, that no source was found, and that roof bows and factory roof points are separate. Still 12 or more (`min: 12`, `Math.max(6, …)` in `derive.ts`). |
| the other 15 rows | No | | | | |

Floor tie-downs, wiring pass-throughs and roof bows have **no profile key**, so none of them is in the profile. The header comment ("Every value here is an estimate…") is still true and is unchanged.

## Open gaps

Need a tape measure on the real van (only the owner sets `measured`):

1. `pillarFirst`: from the inside face of the closed rear doors to the centre of the first wall pillar, both sides.
2. `pillarSpacing`: the position of every wall pillar, so a real average (or the uneven list) can be written down.
3. Roof bow positions from the rear doors, and the roof rack mount holes, from the same origin.
4. The size and position of every floor tie-down (from the rear door face and from the side wall) and of the pass-through plugs, with the van's body and model year.

Need a Ford document the owner can open in a browser (F3 above, the BEMM and the Body Builder Layout
Book for 2020 and later), then record the URL that opens, the page and the model years: the tie-down diagram, the
roof racks section (5.12.2, p. 219 per B5), and any pass-through sizes.

Other open points:

- Confirm the "Long 148''" body covers the non-extended 148 HR (parent doc, open gap 2).
- Confirm that B5 and B6 agree with the real van, by opening them in a browser.
- The parent doc's open gap 5 (add `ref` to `NumDef`) is stale: `ref` is already in `src/engine/types.ts`. Not acted on here.

## Checks

- The shell was not used in this session, so `npm run typecheck` and `npm test` were **not run**.
  Nothing here claims they pass. Run both before merging. The profile change is
  two `note` strings, so no value, no `source` and no `ref` moved. `vanSources.test.ts` and `compose.test.ts` should not be affected.
- Follow-ups for the PR description (not done here): the other profiles that copy `pillarFirst: 22`
  (Transit 148 LR, 148 MR, 148 EL, 130, Sprinter, ProMaster) are unchanged; the roof bow list in the model.

## How this was researched

On 2026-12-01 these were fetched: F3 (403), F4 (403), F5 (406), B5 (409), B9c (409), B7 (200, header only) and B13 (200, binary
PDF). All other pages were seen as search-result excerpts only. Searches covered the Ford layout book,
wall pillar spacing, roof bow spacing, floor tie-down positions and wiring pass-throughs.
