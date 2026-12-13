# Ford Transit Trail, high roof, 148" (regular length): van data

Profile: `src/vans/transit-trail-148-hr.ts` (`transit-trail-148-hr`). Rules: ADR-0010, `docs/MISSION.md`,
`docs/vans/README.md`. Baseline: the regular van, `docs/vans/transit-148-hr.md` (`src/vans/transit-148-hr.ts`).

## Read this first

**Status: unfinished research.** No value in the profile has been read from a Ford document, and no
page about the Trail was read in full.

- All 18 values are `estimate`. None has a `ref`. There are no `spec` and no `measured` values.
- 16 values are copied from `transit-148-hr`. The one that differs is `floorAboveGround`, which adds the
  reported 3.5" lift to the regular van's guess. It is a derived guess, **not a published floor height**.
- Every Ford page was blocked (403). The three third-party pages were fetched, but the fetch tool
  returned only the page head (scripts and styles) before cutting off, or failed. The Trail figures below
  (3.5" ride height, 2.25" lift, 1.25" tire, 6.7" ground clearance, 2.75" wider track, 87.5" cargo width)
  come from search-result excerpts seen while planning. They are **not confirmed** by a page someone read.
- The Trail is **not** in `docs/vans/transit-lineup.md`. That doc does not mention it, so nothing here was
  cross-checked against it. Adding the Trail to the lineup map is a follow-up.
- Model years: the Trail debuted for 2023 and is reported in 148 medium roof, 148 high roof and 148 EL high
  roof. This profile covers 2023 and later. The sources reach only **2023** (the FarOutRide page title says
  2023; the other pages' years are not confirmed), so nothing is checked for 2024 to 2026.
- Picker: the regular `transit-148-hr` already uses Ford, 148, "High roof", and `src/vans/index.test.ts`
  rejects duplicates. The Trail therefore uses the roof label `'High roof (Trail)'`. That label is not in
  `ROOF_ORDER`, so it sorts last in the picker, which the README allows. `index.ts` is not changed.

## Scope and naming

- Van: Ford Transit Trail (US), 148" wheelbase, high roof, regular-length body, cargo van. AWD, raised
  suspension and a flared body are what make it a Trail.
- The 148 EL (extended) Trail and the medium roof Trail are separate vans and are not in this profile.
- Naming follows `transit-148-hr.md`: "regular length" means the non-extended 148" body.

## Sources

"Opened" below means the fetch returned a page. Nothing counts as read unless the number was seen on the
page.

| id | what | URL | opened? |
|---|---|---|---|
| T1 | FarOutRide, 2023 Ford Transit Trail features and specs (blog) | https://faroutride.com/ford-transit-trail-2023-tech-features/ | **Unverified.** Fetch returned 200 but was cut off in the page head, before the article text. A range request failed. Ride height, lift, tire, ground clearance and track figures are as reported in a search excerpt. |
| T2 | CarBuzz, Transit Trail camper van 2023 | https://carbuzz.com/cars/ford/transit-trail-camper-van/2023/ | **Blocked/unverified.** Fetch failed ("request failed") with and without `www`. Figures are as reported in a search excerpt. |
| T3 | The Wayward Home, Sprinter vs Transit (blog) | https://www.thewaywardhome.com/sprinter-vs-transit/ | **Unverified.** Fetch returned 200 but was cut off in the page head. The 87.5" cargo width, 81.5" height and 143.7" length are as reported in a search excerpt. |
| F1 | Ford upfit publications (Body Builder Layout Book, BEMM) | https://www.fordpro.com/en-us/upfit/publications/ | **Blocked.** 403 Access Denied (checked 2026-12-01). Same result recorded in `transit-148-hr.md` F3. |
| F2 | Ford 2025 Transit technical specifications (PDF) | https://www.fromtheroad.ford.com/content/dam/fordmediasite/us/en/library/2025/specs/2025%20Ford%20Transit%20Technical%20Specifications.pdf | **Blocked/unverified.** Recorded as 403 and excerpt only in `transit-250-hr-options.md` S1 and `transit-lineup.md`. Not fetched again. Does not name the Trail in any excerpt seen. |
| F3 | Ford 2026 Transit specifications (PDF) | https://www.fromtheroad.ford.com/content/dam/fordmediasite/us/en/library/2026/specs/2026_Ford_Transit_Specs.pdf | **Blocked/unverified.** 403 recorded in `transit-148-mr.md`. Not fetched again. |
| F4 | Ford Trail pages, order guides | not found | **Not found.** No Ford Trail page URL has been opened. Order guides are listed in `transit-250-hr-options.md` S2 and S3 (403 or excerpt). The Trail is not confirmed in them. |

Because no source was opened and read, nothing here qualifies as `spec` under ADR-0010, and no `ref`
was written to the profile. A URL goes in `ref` only after someone has read the number there.

## What differs from the regular 148 HR

| difference | what the sources report | effect on the profile |
|---|---|---|
| Ride height | T1 (excerpt): up 3.5", made of a 2.25" suspension lift and a 1.25" taller tire profile. T1/T2 (excerpt): 6.7" ground clearance. | `floorAboveGround` 27.875 + 3.5 = **31.375**, a derived estimate with no `ref`. The 27.875 itself is a guess, so the sum is a guess. It assumes the whole 3.5" lifts the floor at the rear doors, which a tire change and a front/rear lift may not do evenly. Measure it. |
| Track and flares | T1/T2 (excerpt): track 2.75" wider, flared body. | No interior effect reported. `widthLowBare`, `doorOpening` and `wellsBare` are marked "no Trail-specific source found". |
| Wheel tubs | No source found for a different tub gap or size. | `wellsBare`, `wellStart`, `wellLength`, `wellTub` copied from `transit-148-hr`, no Trail-specific source. A wider track does not by itself say the tubs move. |
| Interior cargo width | T3 (excerpt): 87.5" interior cargo width next to 81.5" interior height and 143.7" cargo length (same as the regular van's figures). | 87.5" is **not used**. It is not a pillar-to-pillar width: the regular 148 profile has 71.5" (a guess), and Ford's 70.2" figure (see `transit-148el-hr.ts`) is to the trim. 87.5" is far wider than any inside wall-to-wall width recorded for the regular van, and what it measures is not stated in the excerpt (not confirmed). It is not `widthLowBare`. |
| Interior height and length | T3 (excerpt): 81.5" and 143.7", same as the regular van. | No change. `heightBare` stays 81.5 (not floor-rib-top to roof-bow). |

## The 18 values

Columns: value in the profile (inches); the profile's `source`; confidence; model years; what the
sources say, and which one the profile uses. "Years" means 2023 and later were intended; only 2023 appears
in a source title and nothing was read in full, so every row says "2023 (not confirmed)".

| key | profile value | profile `source` | confidence | years | sources and choice |
|---|---|---|---|---|---|
| `heightBare` | 81.5 | estimate | low | 2023 (not confirmed) | 81.5" is the figure for the regular 148 HR (`transit-148-hr.md`; 79" on one builder page). T3 (excerpt) lists 81.5" for the Trail, not read in full. Copied from `transit-148-hr`. Published figures appear to be a maximum cargo height, which may differ from floor-rib tops to roof bows. Needs a measurement. |
| `widthLowBare` | 71.5 | estimate | low | 2023 (not confirmed) | Copied from `transit-148-hr`, no Trail-specific source found. T3's 87.5" is not a pillar-to-pillar width and is not used. |
| `widthTopBare` | 64 | estimate | low | 2023 (not confirmed) | Copied from `transit-148-hr`, a guess. No Trail-specific source found. |
| `curveStartBare` | 51 | estimate | low | 2023 (not confirmed) | Copied from `transit-148-hr`, a guess. No Trail-specific source found. |
| `wellsBare` | 54.8 | estimate | low | 2023 (not confirmed) | Copied from `transit-148-hr`, no Trail-specific source. The regular van has 53.7", 54" and 54.8" figures (see its doc). Track is reported wider; no source says the tub gap changes. |
| `wellStart` | 27 | estimate | low | 2023 (not confirmed) | Copied from `transit-148-hr`, a guess. No Trail-specific source found. |
| `wellLength` | 36 | estimate | low | 2023 (not confirmed) | Copied from `transit-148-hr`, a guess. No Trail-specific source found. |
| `wellTub` | 12.625 | estimate | low | 2023 (not confirmed) | Copied from `transit-148-hr`, a guess. No Trail-specific source found. The regular van's doc lists 11" from a builder page. |
| `doorOpening` | 61 | estimate | low | 2023 (not confirmed) | Copied from `transit-148-hr`. The regular van's doc lists 59.8" and 61.5" too. No Trail-specific source found. |
| `slideRear` | 90 | estimate | low | 2023 (not confirmed) | Copied from `transit-148-hr`, a guess. No Trail-specific source found. Needs a tape measure. |
| `slideWidth` | 51.2 | estimate | low | 2023 (not confirmed) | Copied from `transit-148-hr`. The regular van's doc lists 48" from a builder page. No Trail-specific source found. |
| `slideHeight` | 63.0 | estimate | low | 2023 (not confirmed) | Copied from `transit-148-hr` (Ford H508, 63.0"). Ford's table has no Trail column, so this is not `spec` here. From the steel floor. Measure it. |
| `floorAboveGround` | 31.375 | estimate | guess | 2023 (not confirmed) | **Derived.** 27.875 (regular 148 HR guess) plus 3.5" (Trail ride height increase, T1 excerpt). Not a published floor height, no `ref`. See "What differs". |
| `floorRib` | 0.375 | estimate | low | 2023 (not confirmed) | Copied from `transit-148-hr`, a guess. Measure with a straightedge. |
| `buildLength` | 111 | estimate | n/a | 2023 (not confirmed) | Design choice, not a Ford figure. Copied from `transit-148-hr`. T3's 143.7" cargo length is not the same thing. |
| `wallCavity` | 2.5 | estimate | low | 2023 (not confirmed) | Copied from `transit-148-hr`, a guess. No Trail-specific source found. |
| `pillarFirst` | 22 | estimate | low | 2023 (not confirmed) | Copied from `transit-148-hr`, a guess. No Trail-specific source found. |
| `pillarSpacing` | 24 | estimate | low | 2023 (not confirmed) | Copied from `transit-148-hr`, a guess. Transit pillars are not evenly spaced. |

Other figures seen in excerpts and not used: 6.7" ground clearance, 2.75" wider track (no profile key
for either), 87.5" interior cargo width (see above), 143.7" cargo length (design, not used).

## How this was researched

On 2026-12-01 these URLs were fetched: T1 (head only, then a range request that failed), T2 (failed twice),
T3 (head only) and F1 (403). F2 and F3 were not fetched again, because the 403 is already recorded in other
docs. Everything labelled "excerpt" came from search-result snippets seen while planning, not from reading
the pages. The profile uses the 3.5" lift only as a derived estimate with a note saying so.

## Open gaps

1. Open T1 and T2 in a browser and read the ride height, lift, tire, ground clearance and track figures.
   Confirm whether the 3.5" is at the rear doors. If a page is read, `floorAboveGround` can get a `ref`,
   but it stays `estimate` (a builder page, not Ford).
2. Read Ford's own Trail material (Trail page, spec PDFs F2 and F3, order guides, the Body Builder Layout
   Book and BEMM at F1) in a browser. Record the URL that opens, the page and the model years. Then set
   `source: 'spec'` with a `ref` for whatever Ford publishes (`heightBare`, `wellsBare`, `doorOpening`,
   `slideWidth`). Check whether the Trail has a different tub gap or tub size.
3. Check 2024 to 2026 Trails. Only 2023 appears in a source. Fix the `blurb` if anything changed.
4. Add the Trail to `docs/vans/transit-lineup.md` (it is not mentioned there). Not done in this change.
5. The owner measures on the real van and sets `measured`: ride height and `floorAboveGround`, the
   wheel tub gap (`wellsBare`), `wellStart`, `wellLength`, `wellTub`, `widthLowBare`, `widthTopBare`,
   `curveStartBare`, `slideRear`, `floorRib`, `wallCavity`, `pillarFirst`, `pillarSpacing`.
6. Decide whether `'High roof (Trail)'` should get a place in `ROOF_ORDER` (a change to `index.ts`, outside
   this change). Until then the Trail sorts last in the roof list.

## Ford's layout book (read 2026-12-02)

The owner downloaded Ford's Transit layout books for MY2020 and MY2021 and the BEMM (12/2020) from the
publications page in a browser. Neither book covers the Trail (2023 and later), so this profile stays
`estimate`. The regular 148 high roof's Ford figures (81.5" max cargo height, 54.8" between the wheel
tubs, 61.7" rear door, 51.2" sliding door) are the likely values. Drill zones, mounting points and
CCP1/CCP2: `docs/vans/transit-ford-manuals.md`.
