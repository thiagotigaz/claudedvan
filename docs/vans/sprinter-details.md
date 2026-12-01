# Mercedes-Benz Sprinter (VS30, 2019 and later): wall ribs and pillars, roof bows, floor tie-downs, floor rib height

Profiles: every Sprinter in `src/vans/` (`sprinter-144-hr`, `sprinter-144-hr-4x4`, `sprinter-144-sr`,
`sprinter-170-hr`, `sprinter-170ext-hr`). Rules: ADR-0010, `docs/MISSION.md`, `docs/vans/README.md` section 4.
Parent research docs: `docs/vans/sprinter-144-hr.md`, `docs/vans/sprinter-170-hr.md`,
`docs/vans/sprinter-170ext-hr.md`, `docs/vans/sprinter-144-hr-4x4.md`, `docs/vans/sprinter-144-sr.md`
(source IDs M1 to M5, V1, U1, D1 and B1 in this doc are carried over from them, except where noted).
Model on `docs/vans/transit-148-hr-details.md`. Written 2026-12-01.

## Read this first

**Status: unfinished research. No number below was read from a page that opened.** The four things
asked for are:

1. distance from the rear door frame to the first wall rib or pillar, and the spacing after it;
2. roof bow spacing;
3. factory floor tie-down positions;
4. cargo floor rib height.

**None of the four was found.** Mercedes-Benz does not publish them in any document that anyone has
read. Under ADR-0010 and `docs/vans/README.md` section 4 this means:

- **Nothing here is `spec`.** The Mercedes Body and Equipment Guideline (BEG) PDF answered 403 again
  (M1, below). No Mercedes drawing was opened.
- **No `ref` was added to a profile and no profile value was changed.** `pillarFirst`,
  `pillarSpacing` and `floorRib` keep their guesses (`estimate`, no `ref`). Only the `note` text of
  `pillarFirst` and `pillarSpacing` was rewritten, so it points at this doc.
- **A search snippet never supports a `ref`.** Every figure from a snippet below is labelled
  "excerpt", and none of them was used for a value.
- Only the owner can set `measured`.
- **Tests, typecheck and build were not run.** This session had no shell. See "Checks".

### Scope and years

- Van: Mercedes-Benz Sprinter **VS30, 2019 and later**, cargo van. All bodies (144 high and
  standard roof, 144 4x4/AWD, 170 high roof, 170 extended high roof) are covered by the mapping
  table, but no figure is body-specific.
- **The 2016/2017 BEG excerpt (B1 in `docs/vans/sprinter-144-hr.md`, sprinter-rv.com) is the older
  NCV3 generation (906) and is not used for any VS30 value.** The VS30 body is a different
  structure. An NCV3 rib or tie-down position says nothing about a 2019 van.
- Model years: "not stated" on every row unless the row gives one. A forum post's date is the date
  of the post, not the van's model year, and the row says which.
- "Pillar", "rib" and "bow": the repo's `pillarFirst` is the **centre of the first wall pillar,
  measured from the inside face of the closed rear doors** (`src/engine/types.ts`;
  `src/model/derive.ts` adds the rear door frame pillar at d = 1.5 and then `pillarFirst`). Which
  Mercedes part that is (the rear door frame, "D pillar", or a rib behind it) is **not confirmed**.

## Sources

"Opened" means someone fetched the page and read the text. "Head only" means the page answered 200
but the fetch was cut off inside the page header or navigation, before any content. "Excerpt" means a
search-result snippet, or a figure carried over from another doc in this repo that records it as an
excerpt. Labels: **Mercedes**; **builder** (a shop that sells or installs parts); **forum** (owner
posts, which are owner measurements).

| id | label | what | URL | opened? |
|---|---|---|---|---|
| M1 | Mercedes | Body and Equipment Guideline Sprinter BM907, Edition 2025-6 (PDF) | https://mbvans.com/content/dam/mb-vans/us/upfitter/06062025_BEG_Sprinter_907.pdf | **No.** Fetched 2026-12-01: **403 Access Denied** (an Akamai error page that names the same file on `dam.oneweb.mercedes-benz.com`). Same result as the earlier sessions. |
| M2 | Mercedes | Upfitter Portal, BEG index | https://www.mbvans.com/en/upfitter/tech-info/beg | **Head only** (parent doc `sprinter-144-hr.md`). Not fetched again. No document links read. |
| M4 | Mercedes | Upfitter Portal, 2D drawings list | https://www.mbvans.com/en/upfitter/tech-info/drawings/2d | **Head only.** Fetched 2026-12-01: 200, page title "Mercedes-Benz Vans Upfitter Portal-2D Drawings". The response was cut off inside the navigation menu, before any drawing link. The menu shows that the portal links to Model Overview, Body & Equipment Guidelines, Incomplete Vehicle Document and Technical Bulletins as well. No MY19 Cargo 144 HR drawing was seen or opened, so no pillar or tie-down position was read. |
| M3, M5 | Mercedes | VS30 nomenclature bulletin; US Sprinter cargo van page | see `sprinter-144-hr.md` | **No** (403) and **head only**. Not fetched again. |
| V1 | builder (planner site) | Vanometry, Sprinter dimensions | https://vanometry.com/dimensions/sprinter-van-dimensions | Read in earlier sessions for cargo-box numbers only. It gives no rib, bow or tie-down figure. Not fetched again. |
| D1 | builder | DVA Mechanics, 2022 Sprinter 170 high roof (roof rack) | https://dvamechanics.com/blogs/sprinter/2022-mercedes-sprinter-170-high-roof-dva | **Head only** (parent doc `sprinter-170-hr.md`). **Excerpt only** for the factory roof rail spacing of **51.875"** (VS30), which that doc records and this session did not see on any page. |
| DVA1 | builder | DVA Mechanics, Sprinter interior cargo rails (wall, floor, L-track) | https://dvamechanics.com/blogs/sprinter/sprinter-interior-cargo-rails-wall-floor-ltrack-setup | **Head only.** Fetched 2026-12-01: 200, cut off inside the page head. Only the meta description was read: floor track rated at 1,124 lbf, and "wall mounts at 24" spacing", plus L-track add-ons. That is the shop's own product advice. It does not say that Mercedes pillars or ribs are 24" apart, and it is **not used**. A search excerpt says wall struts sit "every 12 to 16 inches" (excerpt only, from the plan, not seen on a page by this session). The two do not agree. |
| DVA2 | builder | DVA Mechanics, Sprinter roof layout: fan, solar, crossbars | https://dvamechanics.com/blogs/sprinter/sprinter-roof-layout-fan-solar-crossbars-planning-guide | **Head only.** Fetched 2026-12-01: 200, cut off inside the page head. Only the meta description was read: the 144" wheelbase has about 128" of usable roof, and a fan (14 x 14") fits at one of two flat spots. That is roof flat area, not bow spacing, and it is **not used**. |
| SS1 | forum | Sprinter-Source, "VS30 standing height?" (started 2022-01-27, a 2021 170 cargo and crew question) | https://sprinter-source.com/forums/index.php?threads/106749/ | **Partly read.** Fetched 2026-12-01: 200. The title, date and first post were read: the poster quotes the manufacturer standing height of 79.1" (cargo) and 76.7" (crew) and asks whether it is measured with the floor protection board in place. The response was cut off inside the second post. **No ceiling-rib-to-floor-rib height was read**, so it is not a source for `floorRib` or `heightBare`. |
| B1 | builder (BEG copy) | Sprinter Body & Equipment Guidelines 2016/2017, sprinter-rv.com | https://www.sprinter-rv.com/wp-content/uploads/2010/09/Sprinter-Body-Equipment-Guidelines_2016.pdf | **No.** Excerpt only, in `sprinter-144-hr.md`. **Older NCV3 generation. Not used for VS30.** |

Not found at all: a Mercedes diagram or table of wall pillar, roof bow, tie-down or floor rib
positions that anyone read. Mercedes' own pages (M1, M2, M3) are blocked for the tool. The owner can
open M1 and the M4 drawings in a browser.

## 1. Wall ribs and pillars, measured from the rear door frame

**No source found.** No page, snippet or document read gives the distance from the rear door frame
(or the inside face of the closed rear doors) to the first wall rib, or the distance between ribs.

| what | value (in) | source | label | years | note |
|---|---|---|---|---|---|
| First wall pillar from the rear door | none | | | | `pillarFirst` is a guess: 22 on the 144 profiles, 20 on the 170 profiles (the 144 profile's note says it was copied from the Transit 148 high roof; the 170 profile's note only says "guess"). |
| Spacing between pillars | none | | | | `pillarSpacing` is a guess: 24 on every Sprinter profile. |
| Wall mount spacing for L-track | 24 (meta description) | DVA1 | builder, head only | not stated | A shop's advice for its own wall tracks, not a Mercedes rib position. Not used. |
| Wall struts | "every 12 to 16" | DVA1 | builder, excerpt | not stated | A range, not one figure. Disagrees with the 24" above. Only an `estimate` at best, and **not suitable for `pillarSpacing`** without a single measured figure. Not used. |

- **Disagreement:** the two DVA1 figures (24" and 12 to 16") do not agree, and neither says what it is
  measured from or whether it is a Mercedes rib or the shop's own mounting choice.
- **Per-body:** nothing found shows that a figure applies to one body and not another. The extended
  body adds 15" of floor behind the rear axle (V1, `sprinter-170ext-hr.md`), so it **may have its own
  spacing**. No source was found for it. The 170 ext profile's note already says that.
- Confidence in the current values: **guess** for all of them. A tape measure on the real van, or the
  BEG or a 2D drawing, can settle this.

## 2. Roof bows, kept separate from the factory roof-rack points

These are different things. The model treats pillars as bows (see "Model limitation").

**Roof bow spacing: no usable source found.**

| what | value (in) | source | label | years | note |
|---|---|---|---|---|---|
| Bow positions or spacing | none | | | | Nothing found. |
| Usable roof length | about 128 (144" wheelbase) | DVA2 | builder, head only (meta description) | not stated | Flat roof area for a fan or solar, not bow spacing. Not used. |
| Fan flat spots | two flat spots for a 14 x 14 fan | DVA2 | builder, head only (meta description) | not stated | Not bow spacing. Not used. |
| **Factory roof-rack points (not bows): rail spacing** | **51.875** | D1 | builder, **excerpt only** | VS30 (the page says so) | This is the spacing of the **roof rail mounting points**, not roof bows, and not wall pillars. It is recorded in `sprinter-170-hr.md` and was not seen on a page this session. It is **not a bow spacing** and is not used for any profile value. Which body it applies to is not confirmed (the D1 page is about the 170 high roof). |

- **Roof bow positions measured from the rear doors: no source found.**
- The model has **no key** for bows or roof-rack points. Confidence: **low**.

### Model limitation (record only; no code changed)

`roofGap` in `src/modules/climate.ts` treats `g.shell.pillars` (derived from `pillarFirst` and
`pillarSpacing`) as the roof bow positions. It is used by the air conditioner, the fan and a solar
step. If the real bow spacing differs from the wall pillar spacing, the AC and fan gaps the app finds
will not match the van. Fixing it needs a separate bow list in the model (`src/engine/types.ts`,
`src/model/derive.ts`, `src/modules/climate.ts`). That is outside this task. It is the same
limitation as `docs/vans/transit-148-hr-details.md`, and the follow-up belongs in the PR
description, not in `docs/BACKLOG.md`.

## 3. Factory floor tie-downs

**Positions: no source found.** Nothing read gives the distance of a factory floor tie-down from the
rear door face or the side wall, the number of tie-downs, or the thread size.

| what | value | source | label | years | note |
|---|---|---|---|---|---|
| Position of floor tie-downs | none | | | | |
| Floor track load rating (the shop's own L-track product) | 1,124 lbf | DVA1 | builder, head only (meta description) | not stated | The rating of the track DVA sells, not a Mercedes anchor. Not used. |
| Hole size of factory anchors | none | | | | |

- The model has **no key** for tie-downs. Do not add one. Confidence: **low**.
- The BEG (M1) or the owner's manual probably show them. Neither was read.

## 4. Cargo floor rib height

**No source found.** `floorRib` stays at the guess of 0.25" on every Sprinter profile.

| what | value (in) | source | label | years | note |
|---|---|---|---|---|---|
| Height of the steel floor ribs | none | | | | Nothing found. The Sprinter-Source thread (SS1) is about standing height, and the part that was read gives a ceiling figure only. |
| Standing height (not rib height) | 79.1 cargo, 76.7 crew | SS1 | forum, quoting the manufacturer | a 2021 170 (post of 2022-01-27) | A published standing height. It is not floor rib to roof bow and is not used. `heightBare` already uses 79.1 for the 144 HR (V1). |

- Confidence in 0.25: **guess**. Lay a straightedge across two ribs and measure down to the valley.

## Profile mapping

| profile | `pillarFirst` | `pillarSpacing` | `floorRib` | what changed |
|---|---|---|---|---|
| `sprinter-144-hr` | 22 (unchanged) | 24 (unchanged) | 0.25 (unchanged) | **Note only** on `pillarFirst` and `pillarSpacing`. No `ref`. |
| `sprinter-144-hr-4x4` | 22 (unchanged) | 24 (unchanged) | 0.25 (unchanged) | **Note only.** Same body as the 2WD van. |
| `sprinter-144-sr` | 22 (unchanged) | 24 (unchanged) | 0.25 (unchanged) | **Note only.** Standard roof: no figure found for this roof either. |
| `sprinter-170-hr` | 20 (unchanged) | 24 (unchanged) | 0.25 (unchanged) | **Note only.** |
| `sprinter-170ext-hr` | 20 (unchanged) | 24 (unchanged) | 0.25 (unchanged) | **Note only.** The extra 15" of body may have its own spacing. |
| `sprinter-170-sr` | | | | **Does not exist** (`docs/vans/sprinter-170-sr.md` records that it was deliberately not created). Not added. |

- **Keys changed:** none by value. `pillarFirst` and `pillarSpacing` notes only. `source`
  (`estimate`) and `ref` (none) did not change on any of the 15 rows.
- **Keys not changed:** `floorRib` (no note change either), and the other 14 keys on each profile.
- Floor tie-downs, roof bows and roof-rack points have **no profile key**, so none of them is in a profile.
- `docs/vans/open-questions.md` was **not edited**: no key's status or "waiting on" entry changed.
- Old docs (`sprinter-144-hr.md`, `sprinter-170-hr.md` and the others) are unchanged.

## Open gaps

Need a browser (the tool is blocked or cut off by these pages):

1. Open the Mercedes BEG (M1, or the 2026-9 edition listed on M2) and look for the rear door frame, the
   wall rib and roof bow positions, the tie-down layout and the floor rib profile. Record the URL
   that opens, the page and the model years, then set `source: 'spec'` with that URL in `ref`.
2. Open the M4 drawing list and look for a **MY19 Cargo 144 HR** drawing (PDF or DXF). It may show
   ribs, bows and tie-downs. Check the drawing for the 170 and the 170 ext too.
3. Open DVA1 and DVA2 in a browser and read the body text: the wall strut spacing ("12 to 16"?) and
   whatever it says about bows. Decide whether it is a Mercedes rib spacing or the shop's own.
   Without one measured figure, it stays an `estimate` at best, and not for `pillarSpacing`.
4. Read the rest of SS1 (the thread continues past the first post) for any ceiling-rib-to-floor-rib
   height. Confirm the 51.875" figure on D1 by opening the page.

Need the owner's tape measure on the real van (only the owner sets `measured`):

5. `pillarFirst`: inside face of the closed rear doors to the centre of the first wall pillar, both
   sides, and whether it differs between bodies (144, 170, 170 ext).
6. `pillarSpacing`: every wall pillar position, so a real average (or an uneven list) can be written.
7. Roof bow positions from the rear doors, and the roof rack points from the same origin.
8. Position, number and thread size of every floor tie-down, from the rear door face and the side wall.
9. `floorRib`: a straightedge across two ribs, down to the valley.

Other:

10. Follow-ups for the PR description (not done here): a bow list in the model so `roofGap` stops
    using wall pillars, and `docs/BACKLOG.md` entries. Branches named `mergecrew/*` never edit
    `docs/BACKLOG.md`.

## Checks

- **The shell was not available in this session**, so `npm test`, `npm run typecheck` and
  `npm run build` were **not run**. Nothing here claims they pass. Run all three before merging.
- The code change is `note` strings only on five profiles. No `value`, `source` or `ref` moved, so
  `src/engine/vanSources.test.ts` (rows match only keys with a non-empty `ref`) and the estimate
  count are unaffected by design, as is `src/vans/index.test.ts` and `src/engine/compose.test.ts`.
  That is an argument, not a test result.
- Check `git diff src/vans/` shows only note text.

## How this was researched

On 2026-12-01 these were fetched: M1 (403), M4 (200, head only), DVA1 (200, head only), DVA2 (200,
head only) and SS1 (200, first post read, then cut off). Everything marked excerpt is from another
doc in this repo or from the plan, and was not seen on a page this session.
