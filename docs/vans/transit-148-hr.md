# Ford Transit 250, high roof, 148" (regular length): van data

Profile: `src/vans/transit-148-hr.ts` (`transit-148-hr`). Rules: ADR-0010, `docs/MISSION.md`.
Tie-downs, wall pillars, wiring pass-throughs and roof bows: `docs/vans/transit-148-hr-details.md`.
Ford's drill zones, mounting points and upfitter power (CCP1/CCP2): `docs/vans/transit-ford-manuals.md`.

**Status: four values are Ford's.** On 2026-12-02 the owner downloaded Ford's Body Builder Layout
Book (MY2020 and MY2021) and the BEMM (12/2020), and they were read in full. `heightBare`,
`wellsBare`, `doorOpening` and `slideWidth` are now `spec` from the layout book, p. 19.
`doorOpening` changed from 61" to Ford's 61.7". No other value of the 13 has been read in a Ford
document, so they stay `estimate` until the owner measures them. FB-04 (below) looked for six of them
again in Ford's cargo table and the BEMM and found none. See "Open gaps" at the bottom.

## Scope and naming

- Van: Ford Transit (US), T-250, high roof, 148" wheelbase, the non-extended body. Cargo van
  first. A passenger van shares the shell.
- Model years the owner cares about: 2020 and later. The profile `blurb` says "2015 and later".
  Nothing found shows the numbers apply to 2020 and later only, so the `blurb` is unchanged.
  Every row below says "not confirmed" for years, because no source was read in full.
- **Naming.** Ford's layout book (MY2020, p. 19) names the wheelbases Medium (130"), Long (148")
  and Jumbo (148" extended). This profile is the **Long, High roof, Transit Van** column. Do not
  apply Jumbo numbers to it. The 77.0" seen in a brochure excerpt is the high roof passenger wagon,
  not the van (the same table, wagon columns).

## Sources

| id | what | URL | opened? |
|---|---|---|---|
| F1 | Ford, 2020 Transit brochure (copy hosted by a dealer-software site) | https://cdn.dealereprocess.org/cdn/brochures/ford/2020-transit.pdf | **No.** Fetch failed (file too large). Only a search-result excerpt was read: columns are unlabeled, so the 148 HR column is a guess. |
| F2 | Ford, 2020 Body Application Guide (copy hosted by a third party) | https://xr793.com/wp-content/uploads/2020/03/2020-Ford-Body-Application-Guide.pdf | **No.** Fetch returned binary PDF data that could not be read. |
| F3 | Ford Body Builder Layout Book (MY2020 rev. 2020-12-28, and MY2021) and Body and Equipment Mounting Manual (BEMM, 12/2020) | https://www.fordpro.com/en-us/upfit/publications/ | **Yes**, 2026-12-02. The page opens in a browser (automated fetches get 403); the owner downloaded the PDFs and they were read in full. Local copies in `docs/vans/manuals/` (gitignored: Ford's copyright). `fordbbas.com`, printed in the PDFs, is hijacked: do not use it. Numbers and pages: `docs/vans/transit-ford-manuals.md`. |
| B1 | upfitsupply.com, 148 WB interior cargo measurements (builder/dealer) | https://upfitsupply.com/measurements/ford-transit-148-wb-interior-cargo-measurements/ | **No.** Fetch returned 403. Numbers below are as the planner reported them from search results. |
| B2 | eurocampers.com, roof height and wheelbase guide (retailer) | https://www.eurocampers.com/ford-transit-roof-height-wheelbase-guide | Page loaded, but the response was cut off before the dimensions. The 81.5" figure is as reported in search results. |
| B3 | everywherewithclaire.com, Transit dimensions (blog) | https://everywherewithclaire.com/ford-transit-dimensions/ | **Not fetched.** Figure is as reported in search results. |
| B4 | Ford Transit USA Forum thread quoting Ford's data for the 148 HR | https://www.fordtransitusaforum.com/threads/new-build-layout-planning-resources-dimensions-photos-specs.78163/ | **No.** Fetch returned 409. Figures are as seen in a search excerpt. |

F3 is the only source that was read. Its four values are `spec` with `ref` set to Ford's
publications page; the note on each names the book, edition, page and table row. F1, F2 and B1 to
B4 were never opened, and their figures are kept below only for comparison.

## The 18 values

Columns: value in the profile (inches); the profile's `source`; confidence; model years; what
the sources say, and which one the profile uses.

| key | profile value | profile `source` | confidence | years | sources and choice |
|---|---|---|---|---|---|
| `heightBare` | 81.5 | **spec** (F3) | high | MY2020, MY2021 | **Ford: 81.5"**, H505 Cargo Height Maximum, layout book p. 19. Matches the earlier figure. Ford gives the maximum height; the profile's "floor rib tops to roof bows" can be a little less under a bow. The owner should measure under a bow. B1's 79" is a builder figure. |
| `widthLowBare` | 71.5 | estimate | low | not confirmed | Guess. No pillar-face-to-pillar-face width found from Ford. The F1 excerpt has 71.4" shoulder room next to "HR Extended Length", a different measurement. Not used. |
| `widthTopBare` | 64 | estimate | low | not confirmed | Guess. No source found. |
| `curveStartBare` | 51 | estimate | low | not confirmed | Guess. No source found. |
| `wellsBare` | 54.8 | **spec** (F3) | high | MY2020, MY2021 | **Ford: 54.8"**, W201 Cargo Width Between Wheelhouse, layout book p. 19. The 53.7" in the F1 excerpt is the passenger wagon column of the same table. |
| `wellStart` | 27 | estimate | low | not confirmed | Guess. Not in the layout book p. 19 table or the BEMM (FB-04). |
| `wellLength` | 36 | estimate | low | not confirmed | Guess. Not in the layout book p. 19 table or the BEMM (FB-04). |
| `wellTub` | 12.625 | estimate | low | not confirmed | Guess. Not in the layout book p. 19 table or the BEMM (FB-04). B1 lists wheel wells 35" W x 11" H x 7.5" D, so 11" and 12.625" disagree. Profile keeps 12.625" (the 11" is a dealer figure for the well, not necessarily measured from the steel floor). Measure it. |
| `doorOpening` | 61.7 | **spec** (F3) | high | MY2020, MY2021 | **Ford: 61.7"**, W203 Rear Cargo Door Opening Width, layout book p. 19 (was 61"). The 59.8" in the F1 excerpt is the passenger wagon. Ford also gives the opening height: 74.3" (H202). |
| `slideRear` | 90 | estimate | low | not confirmed | Guess. Ford gives the opening width (`slideWidth`) but no position from the rear doors: not in the layout book p. 19 table or the BEMM (FB-04). It needs a tape measure. |
| `slideWidth` | 51.2 | **spec** (F3) | high | MY2020, MY2021 | **Ford: 51.2"**, L508 Side Cargo Door Opening Width - Sliding, layout book p. 19. Height 63.0" (H508). B1's 48" is a builder figure. |
| `slideHeight` | 63.0 | **spec** (F3) | high | MY2020, MY2021 | **Ford: 63.0"**, H508 Side Cargo Door Opening Height, layout book p. 19, from the steel floor. The overhead cabinets take their door top from this, less the new floor. |
| `floorAboveGround` | 27.875 | estimate | low | not confirmed | Guess. Depends on load; no source. |
| `floorRib` | 0.375 | estimate | low | not confirmed | Guess. No source found; measure with a straightedge. |
| `buildLength` | 111 | estimate | n/a | not confirmed | Design choice, not a Ford figure. The F1 excerpt has cargo length at floor 143.7" (column unconfirmed) and B4 quotes 143.7" at floor and 133.6" at belt for the 148 HR; neither is the same as this build's length. |
| `wallCavity` | 2.5 | estimate | low | not confirmed | Guess. No source found. |
| `pillarFirst` | 22 | estimate | low | not confirmed | Guess. The BEMM gives no pillar positions and the layout book p. 19 table has none (FB-04). The backlog already says Ford's real roof point positions should replace the even spacing. |
| `pillarSpacing` | 24 | estimate | low | not confirmed | Guess. Transit pillars are not evenly spaced. The BEMM gives no pillar positions and the layout book p. 19 table has none (FB-04). |

Other Ford figures for this body, not profile values (layout book p. 19): rear door opening height
74.3", side door opening height 63.0", cargo length 143.7" at the floor and 133.6" at the belt line.
The 62.8" rear door height in the F1 excerpt is the medium roof wagon.

## Why `buildLength`, `pillarFirst`, `pillarSpacing`, `wallCavity` and `floorRib` have no source

- `buildLength` is where this build stops (the bench), so it is a design number.
- `pillarFirst`, `pillarSpacing`, `wallCavity` and `floorRib` are structural details inside the
  body. The figures found were about the cargo box (length, width, height), not wall pillars or
  floor ribs. Builders measure these on a real van.

## How this was researched

2026-12-02: the owner downloaded Ford's layout books and BEMM from the publications page in a
browser, and every page was read (F3). The 2026-12-01 notes below are kept for the record.

On 2026-12-01 these URLs were fetched: F1, F2, F3 (both addresses), B1, B2, B4. Ford's own
publications site could not be reached (403 or 404), a hijacked domain was found where the Body
Builder Advisory Service address used to be, and the two PDF copies were too large or unreadable
for the fetch tool. What is written above as "excerpt" came from search-result snippets, not
from reading the documents. The profile was not changed to match any excerpt.

## FB-04: values looked for in Ford's documents (2026-12)

Question: which of the cargo-area values Ford's drawings give, so an `estimate` can become `spec`.
Result: **no new `spec` value, and no number changed.** The Ford documents are the layout book (BBLB,
MY2020 and MY2021) and the BEMM (12/2020), read on 2026-12-02 (F3). The layout book p. 19 cargo table
gives only `heightBare`, `wellsBare`, `doorOpening` and `slideWidth` (plus the other figures listed
above). The BEMM has no pillar positions and no tie-down coordinates.

This FB-04 pass was done without the PDFs at hand (`docs/vans/manuals/` is gitignored and Ford's site
returns 403 to automated fetches), so it relied on the 2026-12-02 reading of F3 and re-read no page.
Each "not found" below is therefore "not in the p. 19 table or the BEMM". The layout book's drawing
pages are the one place a wheel tub length or position could still turn up. Nobody has confirmed
they were searched for it; that needs someone with the PDF.

| item | profile key | result | where looked | profile |
|---|---|---|---|---|
| Sliding door opening, rear edge | `slideRear` | Not found. Ford gives the width (51.2", L508) but not the position. | Layout book p. 19 table, BEMM | stays `estimate` (90) |
| Wheel tub start from the rear doors | `wellStart` | Not found. | Layout book p. 19 table, BEMM. Drawing pages not checked. | stays `estimate` (27) |
| Wheel tub length | `wellLength` | Not found. | Same | stays `estimate` (36) |
| Wheel tub height above the floor | `wellTub` | Not found. | Same | stays `estimate` (12.625) |
| Wheel tub standout from the pillar face | none | Not found. No profile key; none added. | Same | no change |
| Distance between the tubs | `wellsBare` | **Found, already `spec`**: W201, 54.8", layout book p. 19. This task confirms it. | Layout book p. 19 | unchanged |
| First wall pillar, driver and passenger side | `pillarFirst` | Not found. The two sides use the same key. | BEMM (no pillar positions), layout book p. 19 table | stays `estimate` (22) |
| Wall pillar spacing, both sides | `pillarSpacing` | Not found. | Same | stays `estimate` (24) |
| Fuel tank outboard edge | none | **Found, in the manual zones, not a profile value.** BEMM p. 148, figure E185647C: the tank zone reaches 20" to the driver side of the B pillar centre line (`noDrill`, `x0: -20` in `src/vans/fordTransitManual.ts`; the filler strip is `fuel-filler`). Measured from the B pillar, not from the rear doors, so it cannot become a profile key as it stands. | BEMM p. 148 | no change |

Only a figure read on a named page of a Ford document becomes `spec`, with its `ref` and the page in
its note. The six estimates now have notes that say where Ford was looked for.
`src/vans/transit-148-hr.ts` was changed in notes and the header comment only.

## Open gaps

1. ~~Read Ford's layout book and BEMM.~~ Done 2026-12-02 (F3): four values are `spec`, and the drill
   zones, mounting points and CCPs are in `docs/vans/transit-ford-manuals.md`.
2. ~~Which column is the 148 HR.~~ Ford's "Long, High roof, Transit Van" column (p. 19).
3. Model years: the MY2020 and MY2021 books agree. 2015 to 2019 and 2022 and later were not read,
   so the `blurb` ("2015 and later") is unchanged.
4. The owner measures on the real van and sets `measured`: `widthLowBare`, `widthTopBare`,
   `curveStartBare`, `wellStart`, `wellLength`, `wellTub`, `slideRear`, `floorAboveGround`,
   `floorRib`, `wallCavity`, `pillarFirst`, `pillarSpacing`, and `heightBare` under a roof bow.
5. ~~Add `ref` to `NumDef`.~~ It exists (`src/engine/types.ts`).
6. FB-04 left `slideRear`, `wellStart`, `wellLength`, `wellTub`, `pillarFirst` and `pillarSpacing` as
   estimates. Someone with the layout book PDF should check its drawing pages for the wheel tub length
   and position; if a page shows them, set `spec` with that page. Otherwise the owner measures them (item 4).
