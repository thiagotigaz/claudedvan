# Van data: open questions

One page that lists, per van, every profile value that has **no published source that anyone
read**, why, and what would settle it. It is built from the confidence column of each van's
research doc in this folder (`docs/vans/<van-id>.md`). It adds no number and changes none.

Rules behind it: ADR-0010, `docs/MISSION.md` and `docs/vans/README.md` section 4. `spec` means a
manufacturer page that someone **opened and read**, with the number on the page. A search excerpt,
a binary or 403 fetch, or a cut-off page never counts. **No profile value is `spec` today**, and
none is `measured`.

Written 2026-12-01. Follow-ups are also in the PR description, not in `docs/BACKLOG.md`
(`CLAUDE.md`: `mergecrew/*` branches never edit it).

## How to read each list

- **copied**: the value is the same as another profile's (usually a 148 HR, 159 HR or 144 HR
  profile), which is itself an estimate.
- **derived**: worked out from a copied value plus a length shift (for example 90 - 17.7).
- **guess**: no figure found anywhere.
- **excerpt only**: a figure exists, but it was seen only in a search snippet, a cut-off page or an
  unreadable PDF. The profile may keep it as `estimate` with a `ref`.
- **design**: a choice, not a measurement (`buildLength`). It is `estimate` in the profiles by
  convention (`docs/vans/README.md` section 4) and is never looked up in a guide.

"Owner measures" means only the owner can set `measured` (`CLAUDE.md`).

## Values that need a manufacturer page actually opened

These were `source: 'spec'` before this change. Each rested on an excerpt or an unread, dealer-hosted
PDF, so they are `estimate` now. Each can become `spec` the moment someone opens the page and sees
the number.

| van | key | value | candidate source | why it is not `spec` |
|---|---|---|---|---|
| `promaster-136-hr` | `heightBare` | 77.1 | Ram Body Builder chart ("Ram chart" in the docs), third column | the chart is an image URL, never fetched; the column was read from a search excerpt |
| `promaster-159ext-hr` | `wellsBare` | 56 | same Ram chart, 159 extended column, row W201 | PDF came back as binary; excerpt only |
| `promaster-159ext-hr` | `slideWidth` | 49.2 | same Ram chart, row L508 | same |
| `transit-148el-hr` | `heightBare` | 81.5 | Ford interior dimensions table, `jimriehlcommercial.com/brochures/ford-transit.pdf` | dealer-hosted PDF came back as binary |
| `transit-148el-hr` | `wellsBare` | 54.8 | same Ford table, single rear wheel | same |

Also waiting on the same Ram chart (all `estimate` already): `promaster-136-hr` `wellsBare` and
`slideWidth`, `promaster-136-lr` `heightBare` (66.3, second column), `wellsBare` and `slideWidth`.
Also waiting on a Ford table or Ford page: the `heightBare` and `wellsBare` of `transit-130-lr`,
`transit-130-mr`, `transit-148-lr`, `transit-148-mr` and `transit-148-hr`.
Also waiting on the Mercedes BEG (`06062025_BEG_Sprinter_907.pdf`, 403) or a 2D drawing: the
Sprinter `heightBare`, `widthLowBare`, `wellsBare`, `doorOpening` and `slideWidth`.

## Cross-van issues already recorded in the docs

- **`promaster-159-hr` `wellsBare` is 49.6.** Every source that gives the gap says 55.8 or 56.0,
  and Ram's chart (excerpt) says 56.0. Nothing supports 49.6. It was left alone on purpose: the
  value feeds `betweenWells` in `src/engine/compose.ts`, so it needs its own change with
  `npm test` and a look at the `family-four-promaster` recipe. Do not "fix" it as part of a
  documentation pass. See `docs/vans/promaster-159-hr.md`, open gap 2.
- **`transit-130-mr` may not exist in 2026.** `docs/vans/transit-lineup.md` row C5 says Ford does
  not offer a 130" medium roof in 2026; builder pages and a 2025 dealer page list it. The profile
  follows the builder pages. Settle it from Ford's 2025 and 2026 spec tables.
- **`transit-148-mr` 2027 height is 70.3", not 72.0".** Seen as a search excerpt of Ford's 2027
  pages (ford.com 403). The profile keeps 72 (2025 and 2026). 2020 to 2024 are unchecked.
- **Wheel tub heights disagree across the ProMaster profiles.** `promaster-159-hr` uses 11,
  `promaster-136-hr`, `promaster-136-lr` and `promaster-159ext-hr` use 17 (a builder's figure).
  Settle with one measurement.
- **Wheel-well gap on the 170 Sprinters:** 53 against about 56 (Titan Vans excerpt).
  **Roof height on the 170 Sprinters:** 79 against 78 (DVA excerpt).
- **`sprinter-170ext-hr` `slideRear` 129** may be about 4.5" too far back (an Upfit Supply excerpt
  lists 124.5" of passenger wall). The regular 170 value, 114, may carry the same issue.
- **Stale sentence in `docs/vans/promaster-136-lr.md`.** It says the 136 HR profile marks its
  height `spec`. That is no longer true. That doc was outside this change, so fix it the next time
  it is touched.

## Keys the owner must measure

Only a tape measure gets these to `measured`. No document is likely to publish them.

- Every van: `widthTopBare`, `curveStartBare`, `wellStart`, `slideRear`, `floorRib`, `wallCavity`,
  `pillarFirst`, `pillarSpacing`. These are structural details inside the body. The figures found
  in sources are about the cargo box, not these.
- Every van, because the published figure is not defined the way the profile defines it:
  `heightBare` (the profile wants floor rib tops to roof bows; sources give a max cargo or standing
  height), `widthLowBare` (sources give the widest point, not pillar face to pillar face),
  `wellsBare`, `wellLength`, `wellTub`, `doorOpening`, `slideWidth`, `floorAboveGround` (sources
  give an unloaded load height; the profile wants the van loaded).
- `buildLength` is **not** on this list. It is a design number: where the build stops. It is not
  measured and not looked up.

## Per van

Settled by: **Ford** = Ford's Body Builder Layout Book or the Ford spec table;
**Ram** = Ram's Body Builder guide or the Ram chart; **Mercedes** = the BEG or the MY19 144 HR 2D
drawing; **owner** = the owner measures.

### `promaster-136-hr` (Ram 136" high roof)

| key | value | reason | settled by |
|---|---|---|---|
| `widthTopBare` | 73 | copied from 159 HR, guess | owner |
| `curveStartBare` | 62 | copied from 159 HR, guess | owner |
| `wellStart` | 30 | copied from 159 HR, guess | Ram guide or owner |
| `wellLength` | 34 | copied from 159 HR, guess; Upfit Supply says 35 | owner |
| `doorOpening` | 61.6 | copied from 159 HR, guess; others say 61 to 63.4 | Ram chart or owner |
| `floorAboveGround` | 21 | copied from 159 HR, guess; an unlabelled table cell agrees | owner, loaded |
| `floorRib` | 0.25 | copied from 159 HR, guess | owner |
| `wallCavity` | 2.5 | copied from 159 HR, guess | owner |
| `pillarFirst` | 20 | copied from 159 HR, guess | Ram guide or owner |
| `pillarSpacing` | 24 | copied from 159 HR, guess | Ram guide or owner |
| `widthLowBare` | 75.6 | excerpt only; widest point, not pillar to pillar (low) | owner |
| `slideRear` | 68.8 | derived: 92 - 23.2 (low) | owner |
| `slideWidth` | 49 | unlabelled table cell, excerpt only (low) | Ram chart |
| `wellTub` | 17 | builder excerpt (low) | owner |
| `buildLength` | 90 | design (113 - 23.2) | n/a |

Excerpt only, `estimate`: `heightBare` 77.1 (Ram chart), `wellsBare` 55.8 (dealer, 403).
Years: 76.0 to 77.1 on 2017 to 2023 pages, 77.6 on 2026; nothing for 2014 to 2016.

### `promaster-136-lr` (Ram 136" standard roof)

| key | value | reason | settled by |
|---|---|---|---|
| `heightBare` | 66.3 | Ram chart second column, excerpt only; five figures from 65.4 to 68 (low) | Ram chart, then owner |
| `widthLowBare` | 75.6 | copied from 136 HR (low) | owner |
| `widthTopBare` | 73 | copied from 136 HR, guess | owner |
| `curveStartBare` | 53 | scaled guess (62 x 66.3 / 77.1) | owner |
| `wellStart` | 30 | copied, guess | Ram guide or owner |
| `wellLength` | 34 | copied, guess | owner |
| `wellTub` | 17 | builder excerpt, copied (low) | owner |
| `doorOpening` | 61.6 | copied, guess | owner |
| `slideRear` | 68.8 | copied, derived (low) | owner |
| `slideWidth` | 49 | unlabelled table cell (low) | Ram chart |
| `floorAboveGround` | 21 | copied, guess | owner, loaded |
| `floorRib` | 0.25 | copied, guess | owner |
| `wallCavity` | 2.5 | copied, guess | owner |
| `pillarFirst` | 20 | copied, guess | Ram guide or owner |
| `pillarSpacing` | 24 | copied, guess | Ram guide or owner |
| `buildLength` | 90 | design, copied from 136 HR | n/a |

Excerpt only: `wellsBare` 55.8 (dealer, 403). Years: 65.4 on 2017 to 2023 pages, 66.9 on 2021, 2022
and 2026 pages; nothing for 2014 to 2016.

### `promaster-159-hr` (Ram 159" high roof)

| key | value | reason | settled by |
|---|---|---|---|
| `wellsBare` | 49.6 | **disagrees with every source (55.8 or 56.0)**; no source for 49.6 | its own change, then Ram chart |
| `widthTopBare` | 73 | guess | owner |
| `curveStartBare` | 62 | guess | owner |
| `wellStart` | 30 | guess | Ram guide or owner |
| `wellLength` | 34 | guess; Upfit Supply says 35 | owner |
| `wellTub` | 11 | guess; Upfit Supply says 17 | owner |
| `doorOpening` | 61.6 | guess; Upfit Supply says 61 | owner |
| `slideRear` | 92 | guess | owner |
| `slideWidth` | 49 | guess; Upfit Supply says 48.5 | Ram chart or owner |
| `floorAboveGround` | 21 | unlabelled table column (low) | owner, loaded |
| `floorRib` | 0.25 | guess | owner |
| `wallCavity` | 2.5 | guess | owner |
| `pillarFirst` | 20 | guess | Ram guide or owner |
| `pillarSpacing` | 24 | guess | Ram guide or owner |
| `buildLength` | 113 | design | n/a |

Published, read on a third-party page (`estimate` with `ref`): `heightBare` 76.1 (nobody says 76.1;
76.0 to 77.6 published), `widthLowBare` 75.6. Years: not confirmed.

### `promaster-159ext-hr` (Ram 159" extended high roof)

| key | value | reason | settled by |
|---|---|---|---|
| `widthTopBare` | 73 | copied from 159 HR, guess | owner |
| `curveStartBare` | 62 | copied, guess | owner |
| `floorRib` | 0.25 | copied, guess | owner |
| `wallCavity` | 2.5 | copied, guess | owner |
| `pillarFirst` | 20 | copied, guess | Ram guide or owner |
| `pillarSpacing` | 24 | copied, guess | Ram guide or owner |
| `widthLowBare` | 75.6 | widest point, not pillar to pillar (low) | owner |
| `wellStart` | 44.4 | derived: 30 + 14.4 (low) | owner |
| `slideRear` | 106.4 | derived: 92 + 14.4 (low) | owner |
| `wellTub` | 17 | builder excerpt (low) | owner |
| `doorOpening` | 61 | builder excerpt, others say 60 and 63.4 (low) | owner |
| `buildLength` | 127.4 | design (113 + 14.4) | n/a |

Excerpt only, demoted from `spec`: `wellsBare` 56, `slideWidth` 49.2 (Ram chart). Dealer or builder
figures (medium): `heightBare` 77.1, `wellLength` 35, `floorAboveGround` 21. Years: 2020 to 2026,
mostly 2020 to 2022 and 2026.

### `sprinter-144-hr` (Mercedes 144" high roof)

| key | value | reason | settled by |
|---|---|---|---|
| `widthTopBare` | 64 | guess, copied from Transit 148 HR | owner |
| `curveStartBare` | 55 | guess (about 70% of the roof) | owner |
| `wellStart` | 27 | guess, copied from Transit 148 HR | Mercedes 2D drawing or owner |
| `slideRear` | 80 | guess (133 - 50 - 3) | Mercedes 2D drawing or owner |
| `floorRib` | 0.25 | guess | owner |
| `wallCavity` | 2.5 | guess | owner |
| `pillarFirst` | 22 | guess | Mercedes 2D drawing or owner |
| `pillarSpacing` | 24 | guess | Mercedes 2D drawing or owner |
| `wellLength` | 36 | upfit shop excerpt (low) | owner |
| `wellTub` | 12 | upfit shop excerpt, no measuring point (low) | owner |
| `slideWidth` | 50 | one third-party page (low) | Mercedes BEG or owner |
| `floorAboveGround` | 27.4 | dealer excerpt, unloaded (low) | owner, loaded |
| `buildLength` | 100 | design (133 - 33) | n/a |

Read on a third-party page (medium): `heightBare`, `widthLowBare`, `wellsBare`; excerpt only
(medium): `doorOpening`. Years: 2019 and later; the main source says unchanged since 2022.

### `sprinter-144-sr` (Mercedes 144" standard roof)

| key | value | reason | settled by |
|---|---|---|---|
| `widthTopBare` | 64 | guess, copied from 144 HR guess | owner |
| `curveStartBare` | 47 | scaled guess (55 x 68 / 79.1) | owner |
| `wellStart` | 27 | guess, copied from 144 HR | Mercedes 2D drawing or owner |
| `slideRear` | 80 | guess, copied from 144 HR | Mercedes 2D drawing or owner |
| `floorRib` | 0.25 | guess | owner |
| `wallCavity` | 2.5 | guess | owner |
| `pillarFirst` | 22 | guess | Mercedes 2D drawing or owner |
| `pillarSpacing` | 24 | guess | Mercedes 2D drawing or owner |
| `wellLength` | 36 | upfit shop excerpt (low) | owner |
| `wellTub` | 12 | upfit shop excerpt (low) | owner |
| `floorAboveGround` | 27.5 | dealer excerpt, unloaded (low) | owner, loaded |
| `buildLength` | 100 | design | n/a |

Years: 2019 and later; the main source says unchanged since 2022.

### `sprinter-170-hr` (Mercedes 170" high roof)

| key | value | reason | settled by |
|---|---|---|---|
| `widthTopBare` | 62 | guess | owner |
| `curveStartBare` | 45 | guess | owner |
| `wellStart` | 40 | guess | Mercedes 2D drawing or owner |
| `wellLength` | 36 | upfit shop excerpt (low) | owner |
| `wellTub` | 12 | upfit shop excerpt (low) | owner |
| `doorOpening` | 61 | one excerpt (low) | Mercedes BEG or owner |
| `slideRear` | 114 | guess (174 - 10 - 50) | Mercedes 2D drawing or owner |
| `floorAboveGround` | 27 | dealer excerpt, 403, unloaded (low) | owner, loaded |
| `floorRib` | 0.25 | guess | owner |
| `wallCavity` | 2.5 | guess | owner |
| `pillarFirst` | 20 | guess | owner |
| `pillarSpacing` | 24 | guess | owner |
| `buildLength` | 141 | design (174 - 33) | n/a |

Read on a third-party page: `heightBare` 79 (78 elsewhere), `widthLowBare` 70, `wellsBare` 53 (about
56 elsewhere), `slideWidth` 50.

### `sprinter-170ext-hr` (Mercedes 170" extended high roof)

| key | value | reason | settled by |
|---|---|---|---|
| `widthTopBare` | 62 | copied from 170 HR, guess | owner |
| `curveStartBare` | 45 | copied, guess | owner |
| `wellStart` | 55 | derived: 40 + 15 (low) | owner |
| `wellLength` | 36 | upfit excerpt, `ref` set (low) | owner |
| `wellTub` | 12 | upfit excerpt, `ref` set (low) | owner |
| `slideRear` | 129 | derived: 114 + 15; a 124.5 lead (low) | owner |
| `floorAboveGround` | 27 | copied from 170 HR, guess (low) | owner, loaded |
| `floorRib` | 0.25 | copied, guess | owner |
| `wallCavity` | 2.5 | copied, guess | owner |
| `pillarFirst` | 20 | copied, guess | owner |
| `pillarSpacing` | 24 | copied, guess | owner |
| `buildLength` | 156 | design (141 + 15) | n/a |

Excerpt only: `doorOpening` 61 (`ref` set to an Upfit Supply page that was not read). Read on a
third-party page: `heightBare`, `widthLowBare`, `wellsBare`, `slideWidth`.

### `transit-130-lr` (Ford 130" low roof)

| key | value | reason | settled by |
|---|---|---|---|
| `widthLowBare` | 71.5 | copied from 148 HR, guess; the published 70.2 is to the trim | owner |
| `widthTopBare` | 64 | copied, guess for a high roof | owner |
| `curveStartBare` | 36 | scaled guess (51 x 56.9 / 81.5) | owner |
| `wellLength` | 36 | copied, guess | owner |
| `wellTub` | 12.625 | copied, guess | owner |
| `doorOpening` | 61 | copied, guess | owner |
| `floorAboveGround` | 27.875 | copied, guess | owner, loaded |
| `floorRib` | 0.375 | copied, guess | owner |
| `wallCavity` | 2.5 | copied, guess | owner |
| `pillarFirst` | 22 | copied, guess | Ford or owner |
| `pillarSpacing` | 24 | copied, guess | Ford or owner |
| `wellStart` | 27 | derived (low) | Ford or owner |
| `slideRear` | 72.3 | derived: 90 - 17.7 (low) | Ford or owner |
| `slideWidth` | 51.2 | an unlabelled "63.0 x 51.2" on a high roof page (low) | owner |
| `buildLength` | 93.3 | design (111 - 17.7) | n/a |

Excerpt only (medium): `heightBare` 56.9, `wellsBare` 54.8. Years: seen on 2025 and 2026 pages;
2015 to 2026 not checked year by year.

### `transit-130-mr` (Ford 130" medium roof)

Same list as `transit-130-lr`, except `curveStartBare` 45 (scaled guess, 51 x 72 / 81.5) and
`widthTopBare` 64 (guess, a medium roof may be shaped differently). Excerpt only (medium):
`heightBare` 72.0, `wellsBare` 54.8. No profile value carries a `ref`.
**Open: does Ford sell this body in 2026?** (lineup row C5). Years: 2025 and 2026 pages only.

### `transit-148-hr` (Ford 148" high roof)

Every value is `low` except `heightBare` (medium) and `buildLength` (design). No value has a `ref`.

| key | value | reason | settled by |
|---|---|---|---|
| `widthLowBare` | 71.5 | guess | owner |
| `widthTopBare` | 64 | guess | owner |
| `curveStartBare` | 51 | guess | owner |
| `wellsBare` | 54.8 | was `spec` with no source; 53.7 and 54 also seen | Ford table, then owner |
| `wellStart` | 27 | guess | Ford or owner |
| `wellLength` | 36 | guess | owner |
| `wellTub` | 12.625 | guess; a builder says 11 | owner |
| `doorOpening` | 61 | was `spec` with no source; 59.8 and 61.5 also seen | Ford table, then owner |
| `slideRear` | 90 | guess | Ford or owner |
| `slideWidth` | 51.2 | was `spec` with no source; a builder says 48 | Ford table, then owner |
| `floorAboveGround` | 27.875 | guess | owner, loaded |
| `floorRib` | 0.375 | guess | owner |
| `wallCavity` | 2.5 | guess | owner |
| `pillarFirst` | 22 | guess | Ford or owner |
| `pillarSpacing` | 24 | guess; the pillars are not even | Ford or owner |
| `buildLength` | 111 | design | n/a |

Excerpt only: `heightBare` 81.5. Years: the blurb says "2015 and later"; the owner's year is
unconfirmed and nothing supports "2020 only". The blurb was left as it is.

### `transit-148-lr` (Ford 148" low roof) and `transit-148-mr` (Ford 148" medium roof)

Both copy the 148 HR floor, tub, door and pillar values.

| key | value | reason | settled by |
|---|---|---|---|
| `widthLowBare` | 71.5 | copied, guess | owner |
| `widthTopBare` | 64 | copied, guess for a high roof | owner |
| `curveStartBare` | 36 (lr), 45 (mr) | scaled guess | owner |
| `slideRear` | 90 | copied, guess | Ford or owner |
| `wellStart` | 27 | copied, guess | Ford or owner |
| `wellLength` | 36 | copied, guess | owner |
| `wellTub` | 12.625 | copied, guess | owner |
| `doorOpening` | 61 | copied, guess | owner |
| `floorAboveGround` | 27.875 | copied, guess | owner, loaded |
| `floorRib` | 0.375 | copied, guess | owner |
| `wallCavity` | 2.5 | copied, guess | owner |
| `pillarFirst` | 22 | copied, guess | Ford or owner |
| `pillarSpacing` | 24 | copied, guess | Ford or owner |
| `slideWidth` | 51.2 | a high roof dealer cell, unlabelled (low) | owner |
| `buildLength` | 111 | design, copied from 148 HR | n/a |

Excerpt only (medium): `heightBare` and `wellsBare` (lr: 56.9 and 54.8; mr: 72 and 54.8, with a
`ref` to Emery, a page that was read). `transit-148-mr` open question: the 2027 height is 70.3";
2020 to 2024 are unchecked. `transit-148-lr` years: 2015 to 2026 not checked year by year.

### `transit-148el-hr` (Ford 148" extended high roof)

| key | value | reason | settled by |
|---|---|---|---|
| `widthLowBare` | 71.5 | copied from 148 HR, guess | owner |
| `widthTopBare` | 64 | copied, guess | owner |
| `curveStartBare` | 51 | copied, guess | owner |
| `wellLength` | 36 | copied, guess | owner |
| `wellTub` | 12.625 | copied, guess | owner |
| `doorOpening` | 61 | copied, guess; Upfit Supply says 53 | owner |
| `floorAboveGround` | 27.875 | copied, guess | owner, loaded |
| `floorRib` | 0.375 | copied, guess | owner |
| `wallCavity` | 2.5 | copied, guess | owner |
| `pillarFirst` | 22 | copied, guess | Ford or owner |
| `pillarSpacing` | 24 | copied, guess | Ford or owner |
| `wellStart` | 55.5 | derived: 27 + 28.5 (low) | owner |
| `slideRear` | 118.5 | derived: 90 + 28.5 (low) | owner |
| `buildLength` | 139.5 | design (111 + 28.5) | n/a |

Excerpt only, demoted from `spec`: `heightBare` 81.5, `wellsBare` 54.8 (Ford table). Medium:
`slideWidth` 51.2 (a dealer page, unlabelled "63.0 x 51.2"). Years: 2015 to 2026 per one chart,
checked only against 2026 sources.

## Reference-quality notes (not value changes)

- A few `estimate` values carry a `ref` to a page that returned 403 or came back cut off, so the
  number is an excerpt reading: for example `transit-130-lr` and `transit-148-lr` `heightBare`
  and `wellsBare` (Cornerstone Ford, 403), and the Jack Powell `ref` on `promaster-136-hr` and
  `promaster-136-lr` `wellsBare`. This is allowed for `estimate`, but the Sources page counts
  them as linked. Whoever opens those pages should record that in the van's doc.
- `docs/vans/transit-148-hr.md` open gap 5 says to add `ref?: string` to `NumDef`. It is already
  there (`src/engine/types.ts`), so that item is stale. The doc was outside this change.
- The header comments in the profiles still contain the text "set `source: 'spec'`" as a how-to.
  They are comments, not values.
