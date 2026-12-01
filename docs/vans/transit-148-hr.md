# Ford Transit 250, high roof, 148" (regular length): van data

Profile: `src/vans/transit-148-hr.ts` (`transit-148-hr`). Rules: ADR-0010, `docs/MISSION.md`.
Tie-downs, wall pillars, wiring pass-throughs and roof bows: `docs/vans/transit-148-hr-details.md`.

**Status: unfinished research.** No value in the profile has been read from a Ford document.
All 17 values are `estimate`, and none has a `ref`. The three values that used to claim `spec`
with no URL (`wellsBare`, `slideWidth`, `doorOpening`) are demoted to `estimate`. See "How this
was researched" and "Open gaps" at the bottom.

## Scope and naming

- Van: Ford Transit (US), T-250, high roof, 148" wheelbase, the non-extended body. Cargo van
  first. A passenger van shares the shell.
- Model years the owner cares about: 2020 and later. The profile `blurb` says "2015 and later".
  Nothing found shows the numbers apply to 2020 and later only, so the `blurb` is unchanged.
  Every row below says "not confirmed" for years, because no source was read in full.
- **Naming.** Ford's 2020 body application guide is reported (search-result excerpt; the PDF
  itself could not be read) to name the 148" bodies "Long 148''" and "Extended 148''". In this
  project "regular length" means the non-extended 148" body, which should be Ford's "Long 148''"
  (to confirm). Do not apply Extended-length numbers to this profile. For example, a 2020 Ford
  brochure excerpt gives 77.0" cargo height next to "HR Extended Length" and 81.5" in another
  column. Which column is the 148 HR is not confirmed.

## Sources

| id | what | URL | opened? |
|---|---|---|---|
| F1 | Ford, 2020 Transit brochure (copy hosted by a dealer-software site) | https://cdn.dealereprocess.org/cdn/brochures/ford/2020-transit.pdf | **No.** Fetch failed (file too large). Only a search-result excerpt was read: columns are unlabeled, so the 148 HR column is a guess. |
| F2 | Ford, 2020 Body Application Guide (copy hosted by a third party) | https://xr793.com/wp-content/uploads/2020/03/2020-Ford-Body-Application-Guide.pdf | **No.** Fetch returned binary PDF data that could not be read. |
| F3 | Ford Body Builder Layout Book, Body and Equipment Mounting Manual (BEMM) | `fordbbas.com/publications`, `fordpro.com/upfit/publications` | **No.** `https://www.fordpro.com/en-us/upfit/publications/` returned 403. `https://fordbbas.com/publications` returned 404, and `https://fordbbas.com/` now serves an unrelated casino page, so the domain looks hijacked. Do not use it. |
| B1 | upfitsupply.com, 148 WB interior cargo measurements (builder/dealer) | https://upfitsupply.com/measurements/ford-transit-148-wb-interior-cargo-measurements/ | **No.** Fetch returned 403. Numbers below are as the planner reported them from search results. |
| B2 | eurocampers.com, roof height and wheelbase guide (retailer) | https://www.eurocampers.com/ford-transit-roof-height-wheelbase-guide | Page loaded, but the response was cut off before the dimensions. The 81.5" figure is as reported in search results. |
| B3 | everywherewithclaire.com, Transit dimensions (blog) | https://everywherewithclaire.com/ford-transit-dimensions/ | **Not fetched.** Figure is as reported in search results. |
| B4 | Ford Transit USA Forum thread quoting Ford's data for the 148 HR | https://www.fordtransitusaforum.com/threads/new-build-layout-planning-resources-dimensions-photos-specs.78163/ | **No.** Fetch returned 409. Figures are as seen in a search excerpt. |

Because no source was opened and read, nothing here qualifies as `spec` under ADR-0010, and no
`ref` was written to the profile. A URL goes in `ref` only after someone has read the number there.

## The 17 values

Columns: value in the profile (inches); the profile's `source`; confidence; model years; what
the sources say, and which one the profile uses.

| key | profile value | profile `source` | confidence | years | sources and choice |
|---|---|---|---|---|---|
| `heightBare` | 81.5 | estimate | medium | not confirmed | **Disagree.** 81.5" is the figure reported for B2, B3, B4 and in the F1 excerpt (one column, unconfirmed); 79" on B1 (HR inside roof height). Profile uses 81.5": it is the most-repeated figure and matches the F1 excerpt. The published figure appears to be a maximum cargo height, while the profile asks for floor-rib tops to roof bows, which may differ. Not checked. Needs a measurement. |
| `widthLowBare` | 71.5 | estimate | low | not confirmed | Guess. No pillar-face-to-pillar-face width found from Ford. The F1 excerpt has 71.4" shoulder room next to "HR Extended Length", a different measurement. Not used. |
| `widthTopBare` | 64 | estimate | low | not confirmed | Guess. No source found. |
| `curveStartBare` | 51 | estimate | low | not confirmed | Guess. No source found. |
| `wellsBare` | 54.8 | estimate (was `spec`, no source) | low | not confirmed | **Disagree.** 53.7" (F1 excerpt, "cargo width between wheelhouses", column unconfirmed); 54" (B1, "between wheel wells"). Profile keeps 54.8": nobody could say where it came from. Replace it with the Ford figure after F1 or F3 is read. |
| `wellStart` | 27 | estimate | low | not confirmed | Guess. No source found. |
| `wellLength` | 36 | estimate | low | not confirmed | Guess. No source found. |
| `wellTub` | 12.625 | estimate | low | not confirmed | Guess. B1 lists wheel wells 35" W x 11" H x 7.5" D, so 11" and 12.625" disagree. Profile keeps 12.625" (the 11" is a dealer figure for the well, not necessarily measured from the steel floor). Measure it. |
| `doorOpening` | 61 | estimate (was `spec`, no source) | low | not confirmed | **Disagree.** 59.8" (F1 excerpt, "rear cargo door opening width", unconfirmed column); 61.5" (B1). Profile keeps 61": no source found. Replace it with the Ford figure after F1 or F3 is read. |
| `slideRear` | 90 | estimate | low | not confirmed | Guess. No source found for the sliding door position from the rear doors; it needs a tape measure. |
| `slideWidth` | 51.2 | estimate (was `spec`, no source) | low | not confirmed | **Disagree.** 48" (B1, "side door opening"). No source for 51.2". Profile keeps 51.2" so layout checks don't change without a reading from Ford. Replace after F1 or F3 is read. |
| `floorAboveGround` | 27.875 | estimate | low | not confirmed | Guess. Depends on load; no source. |
| `floorRib` | 0.375 | estimate | low | not confirmed | Guess. No source found; measure with a straightedge. |
| `buildLength` | 111 | estimate | n/a | not confirmed | Design choice, not a Ford figure. The F1 excerpt has cargo length at floor 143.7" (column unconfirmed) and B4 quotes 143.7" at floor and 133.6" at belt for the 148 HR; neither is the same as this build's length. |
| `wallCavity` | 2.5 | estimate | low | not confirmed | Guess. No source found. |
| `pillarFirst` | 22 | estimate | low | not confirmed | Guess. No source found. The backlog already says Ford's real roof point positions should replace the even spacing. |
| `pillarSpacing` | 24 | estimate | low | not confirmed | Guess. Transit pillars are not evenly spaced. |

Other figures seen in excerpts and not used by the profile: rear door opening height 62.8" (F1
excerpt, column unconfirmed), cargo length at floor 143.7" (F1 and B4 excerpts).

## Why `buildLength`, `pillarFirst`, `pillarSpacing`, `wallCavity` and `floorRib` have no source

- `buildLength` is where this build stops (the bench), so it is a design number.
- `pillarFirst`, `pillarSpacing`, `wallCavity` and `floorRib` are structural details inside the
  body. The figures found were about the cargo box (length, width, height), not wall pillars or
  floor ribs. Builders measure these on a real van.

## How this was researched

On 2026-12-01 these URLs were fetched: F1, F2, F3 (both addresses), B1, B2, B4. Ford's own
publications site could not be reached (403 or 404), a hijacked domain was found where the Body
Builder Advisory Service address used to be, and the two PDF copies were too large or unreadable
for the fetch tool. What is written above as "excerpt" came from search-result snippets, not
from reading the documents. The profile was not changed to match any excerpt.

## Open gaps

1. Read the Ford 2020 and later Body Builder Layout Book and BEMM for the Transit (the owner can
   open them in a browser from Ford's upfit publications page, "Body Builder Layout Book" section,
   "Show More" to reach 2020 and later). Record the URL that actually opens, the page, and the
   model years. Then set `source: 'spec'` with `ref` for `heightBare`, `wellsBare`,
   `doorOpening`, `slideWidth`, and any others Ford publishes. Check whether the profile's
   `heightBare` (floor rib tops to roof bows) matches what Ford reports (cargo height maximum).
2. Confirm which brochure column is the 148 HR non-extended body, and what "Long 148''" covers.
3. Check whether anything changed between 2015 to 2019 and 2020 and later, and fix the `blurb`.
4. The owner measures on the real van and sets `measured`: `widthLowBare`, `widthTopBare`,
   `curveStartBare`, `wellStart`, `wellLength`, `wellTub`, `slideRear`, `floorAboveGround`,
   `floorRib`, `wallCavity`, `pillarFirst`, `pillarSpacing`.
5. Add `ref?: string` to `NumDef` in `src/engine/types.ts` (`/** source URL; required for 'spec' by
   ADR-0010 */`). It was not added in this change because the file could not be rewritten safely
   with the tools available and no value has a `ref` yet. Do this together with item 1.
