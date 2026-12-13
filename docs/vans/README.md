# Adding a van: the contributor guide

This folder holds one research doc per van, `docs/vans/<van-id>.md`. This page is the guide for
writing a new one and the profile that goes with it. It follows ADR-0010
(`docs/adrs/0010-van-data-must-be-sourced.md`) and "How a van gets added" in `docs/MISSION.md`;
if this page and either of those ever disagree, they win.

Scope is US vans only. Units and axes are the same everywhere (`src/engine/types.ts`, `CLAUDE.md`):

- **Inches everywhere.**
- **Heights** are measured from the finished floor.
- **Depths** run forward from the inside face of the closed rear doors.
- **Widths** are centered on the van, and the driver side is negative.

## 1. Steps to add a van

Research doc, then profile, then fit. This is the same order as `docs/MISSION.md`.

1. **Research doc.** Write `docs/vans/<van-id>.md`. See section 5 for what it contains and
   section 6 for the checklist. `docs/vans/transit-148-hr.md` and `docs/vans/sprinter-144-hr.md`
   are good models.
2. **Profile.** Copy `src/vans/transit-148-hr.ts` to `src/vans/<van-id>.ts` and change the numbers
   and sources. `src/vans/index.ts` finds the file through `import.meta.glob`, so **do not edit
   `index.ts`**.
   - `id` must equal the file name, without `.ts`.
   - `make`, `wheelbase` and `roof` place the van in the Setup picker (make, then wheelbase, then
     roof). `roof` should be one of the labels in `ROOF_ORDER` in `src/vans/index.ts`:
     `'Low roof'`, `'Standard roof'`, `'Medium roof'`, `'High roof'`, `'Extended high roof'`. Any
     other label sorts last.
   - No two vans may share the same make, wheelbase and roof (`src/vans/index.test.ts` fails).
   - Put a header comment on the profile that points to its research doc, as the existing
     profiles do.
   - Write a `blurb` that names the model years.
3. **Fit.** `src/engine/compose.test.ts` composes every module in every van. Keep it passing. If
   a module cannot fit the new van, the module should say so through `checks`, not crash.

## 2. What each profile parameter means

All 18 keys of `VanKey` in `src/engine/types.ts`. The labels are the ones in
`src/vans/transit-148-hr.ts`. All values are inches.

| key | what it is | where it is measured |
|---|---|---|
| `heightBare` | Floor rib tops to roof bows | The cargo height, rear view. Published figures are often a maximum cargo height, which may differ from this. Say so in the doc. |
| `widthLowBare` | Pillar face to pillar face, below the curve | Inside faces of the steel pillars, floor to window line. |
| `widthTopBare` | Pillar face to pillar face at the roof | The walls lean in toward the roof, so this is narrower than `widthLowBare`. It drives the upper bunk length. |
| `curveStartBare` | Height where the walls start curving in | Measured up from the steel floor. Must stay under the roof height; a `max` on the parameter can enforce that (see `docs/vans/promaster-136-lr.md`). |
| `wallCavity` | Pillar face to outer skin | Depth of the wall cavity that holds insulation, wires and pipes. |
| `floorRib` | Height of the steel floor ribs | Lay a straightedge across two ribs and measure down to the valley. |
| `floorAboveGround` | Steel floor above the ground at the rear doors | Van loaded. Sets the cooking height of a rear slab. |
| `wellsBare` | Between the steel wheel tubs | Top view: the clear gap between the two tubs. |
| `wellStart` | Wheel tub start, from the rear doors | Top view: depth from the rear doors to the near end of the tub. |
| `wellLength` | Wheel tub length | Top view: along the van. |
| `wellTub` | Wheel tub height above the steel floor | Side view. |
| `doorOpening` | Rear door opening width | Across the van at the rear doors. |
| `slideRear` | Sliding door opening, rear edge, from the rear doors | Passenger side. Nothing gets built across the opening. Decides where a bathroom can go. |
| `slideWidth` | Sliding door opening width | Passenger side, measured along the van. |
| `slideHeight` | Sliding door opening height | Top of the opening, measured up from the steel floor. The overhead cabinets use it, less the new floor, to decide where they stop at the door. |
| `pillarFirst` | First wall pillar ahead of the rear door frame | Depth from the rear door frame. |
| `pillarSpacing` | Spacing between wall pillars | Some vans, like the Transit, have uneven pillars; measure each and say so in the note. |
| `buildLength` | Rear doors to the back of the part of the van the build covers | **A design number, not a manufacturer figure.** It says where this build stops (for example, the back of a 2nd-row bench). Never look for it in a guide. |

A numeric parameter can also carry `min` and `max` (`NumDef` in `types.ts`). Use them only when
they help: a `min` keeps the value sensible (`min: 50` on a height), and a `max` on
`curveStartBare` keeps the curve start under the roof height.

### Diagrams

Every dimension is tagged with its profile key. They are sketches, not to scale.

```
A. CROSS-SECTION, rear view (looking forward from the rear doors)

         |<---- widthTopBare ---->|
          .----------------------.   <- roof bows
         /                        \        ^
        /                          \       |
       |                            |  ----+---- curveStartBare
       |                            |       |    (up from the steel floor)
       |                            |       | heightBare
       |<----- widthLowBare ------->|       | (floor rib tops to roof bows)
       |____________________________|  -----v---- floor rib tops
     |-|                          |-|
 wallCavity                   wallCavity
 (pillar face to outer skin)


B. TOP VIEW (floor plan). Driver side (x negative) is at the top.
   Rear doors at the left, d = 0. Depth d grows toward the front, to the right.

   driver side
   +--------------------------------------------------------------------+
   |  |<-- wellStart -->|<-- wellLength -->|                            |
 R |  |                 [   wheel tub     ]                            |
 E |                                                                    |
 A |  |<- pillarFirst ->|   | pillar | pillar | ...  (pillarSpacing)    |
 R |                                                                    |
   |<-- doorOpening --> (across the van, at the rear doors)             |
 D |      wellsBare = the gap between the two tubs                      |
 O |                 [   wheel tub     ]                                |
 O |                                                                    |
 R +--------------------[ sliding door opening ]------------------------+
 S    passenger side    |<-slideRear->|<- slideWidth ->|
 d=0  |<------------------------ buildLength ------------------>|
                  (design choice: where the build stops)


C. SIDE VIEW (rear doors on the left)

        ^  . . . . . . . . . . . . . . . . . . . . . . .  roof bows
        |
 height |
 Bare   |               +------+  ^
        |               | wheel|  | wellTub (above the steel floor)
        |               | tub  |  v
        v  ____________ +------+ ___________________  floor rib tops
          ^   ^  ^  ^  ^  ^  ^  ^  ^  ^  ^  ^  ^       <- floorRib (rib height,
          |   steel floor ribs                             measured to the valley)
          | floorAboveGround  (steel floor to ground at the rear doors, van loaded)
  ________v_______________________________________  ground
```

## 3. Where to find body builder guides

Each link below comes from a research doc in this folder, or was opened while writing this page.
Mark every link you add to a research doc the same way those docs do: **opened**, or
**blocked or unverified** (say what happened: 403, 404, head only, excerpt only). Do not invent a
URL. Check the model year on anything you open.

### Ford

- **Ford Body Builder Layout Book and Body and Equipment Mounting Manual (BEMM)**, from Ford's
  upfit publications page: `https://www.fordpro.com/en-us/upfit/publications/`.
  *Opened* in a browser by the owner (automated fetches get 403). The MY2020 and MY2021 layout books
  and the 12/2020 BEMM were downloaded and read on 2026-12-02: `docs/vans/transit-ford-manuals.md`.
  **The PDFs are Ford's copyright and the repo is public:** keep them in `docs/vans/manuals/`, which is
  gitignored, and commit only the numbers with page references. The same goes for the Mercedes and Ram
  manuals.
- **Ford's yearly spec PDFs** on `fromtheroad.ford.com`. The URLs are in
  `docs/vans/transit-lineup.md`, rows S1 (2025) and S2 (2026). *Blocked or unverified:* other
  docs record 403 and search excerpts only, so nothing from them counts as read yet.
- **Do not use `fordbbas.com`.** `docs/vans/transit-148-hr.md` (F3) found that it now serves an
  unrelated casino page and looks hijacked.

### Mercedes-Benz (Sprinter)

- **Body and Equipment Guideline (BEG)** from the Upfitter Portal:
  `https://www.mbvans.com/en/upfitter/tech-info/beg`. *Opened* (200), but the fetch was cut off
  in the page header before the document links (`docs/vans/sprinter-144-hr.md`, M2).
- **The BEG PDF** `https://mbvans.com/content/dam/mb-vans/us/upfitter/06062025_BEG_Sprinter_907.pdf`.
  *Blocked:* 403 Access Denied (M1). Open it in a browser.
- **2D drawings** `https://www.mbvans.com/en/upfitter/tech-info/drawings/2d`. *Opened, head
  only* (M4). A search excerpt listed MY19 Cargo 144 HR and other drawings as PDF and DXF. The
  drawings might hold interior dimensions and pillar positions; nobody has opened one.

### Ram (ProMaster)

- **Ram Body Builder chart**, "ProMaster Views & Charts" (the URL is in
  `docs/vans/promaster-159ext-hr.md`, row "Ram chart"):
  `https://www.ramtrucks.com/BodyBuilder/service/Image?imageId=MtQrP%2FFqLY5r%2Fest8MtGjGgHzAHGUTU0WB3rWuqSY7YmQ2vEhuBWBOxF6R12bStT%0A`.
  *Unverified:* an image URL, seen only as a search excerpt, never fetched. It gave the only
  `spec`-candidate numbers so far, and the edition year is not shown.
- **Ram Body Builder site** `https://www.ramtrucks.com/BodyBuilder`. *Opened, head only*
  (200, checked while writing this page). It returned a page titled "Ram Upfit Guide", not a
  list of body builder guides. Look for the guides from there in a browser.
- **Old guide address** `http://www.ramtrucks.com/en/bodybuildersguide/2016/rampromaster/`.
  *Blocked or dead:* it answered 200 but served Ram's home page (`docs/vans/promaster-159-hr.md`,
  R1).
- Older ProMaster guides (2014, 2016) and a Ram Canada 2020 guide turn up in web searches. None
  has been opened for this repo, so none is listed here. A forum thread says Ram's guide says
  little about structure (not verified); do not cut big structural beams on its say-so.

### Lower-ranked sources

When no manufacturer guide can be read, use them in this order (same as MISSION.md):
manufacturer guides and spec sheets, then dealer spec pages, then well-documented builder
measurements. A dealer or builder number is `estimate` with its URL in `ref`. When sources
disagree, list all of them in the doc and say which one the profile uses and why.

## 4. Labeling a number: spec, estimate, measured, design

The type is `Source` in `src/engine/types.ts`. The rules are in ADR-0010 and `CLAUDE.md`.

| `source` | use it when | `ref` and `note` |
|---|---|---|
| `spec` | A published manufacturer source that someone actually **opened and read**, with the number on the page. Never promote from a search excerpt, a snippet or a page that was cut off. | URL of the page in `ref`. |
| `estimate` | A builder's, dealer's or third-party measurement. Or a guess. | Measurement: the URL in `ref`. Guess: no `ref`, and a `note` that says it is a guess. A value copied or scaled from another van stays `estimate`, and the note says it was copied or scaled, and from where. |
| `measured` | The owner measured it on the real van. | **Only the owner sets this.** Agents and contributors never do. |
| `design` | Exists in the `Source` type and in the README "Van profile" paragraph: a choice, not a measurement. | Use it only for the profile's own choices. |

**`buildLength` convention.** It is a design number, but the existing profiles label it
`estimate` with a "design choice" note. Follow the existing profiles, and mention it in the PR.

Say it in two places:

- the `source` field, `ref` and `note` in the profile, and
- the doc's value table, with one row per key: value in inches, `source`, confidence, model years
  (in every row), all the figures found, and which one the profile uses and why.

Confidence words used so far: **high, medium, low, guess, n/a** (`n/a` for design numbers).

The Sources page (`src/engine/vanSources.ts`) lists only parameters with a non-empty `ref`. Its
estimate count includes estimates that have a `ref`.

## 5. What a research doc contains

Model it on `docs/vans/transit-148-hr.md`:

- a "Read this first" note: what was opened, what was only an excerpt, what is unfinished;
- a Sources table that says whether each page was **opened**;
- the value table above, covering all 18 keys;
- an "Open gaps" list, including what only the owner can measure.

## 6. New-van PR checklist

- [ ] `docs/vans/<van-id>.md` exists and covers all 18 keys: value in inches, URL, confidence,
      model years, and "figures found, and choice" for each
- [ ] It has a Sources table saying whether each page was opened, a "Read this first" note and an
      "Open gaps" list
- [ ] src/vans/<van-id>.ts: id equals the file name; make, wheelbase and roof are set; the blurb
      names the model years; the header comment points to the research doc
- [ ] No `spec` value without a URL in `ref`, and no invented number
- [ ] No `measured` unless the owner did it
- [ ] Make, wheelbase and roof are unique in the picker, and roof uses a label from ROOF_ORDER
- [ ] `npm test` passes (includes src/engine/compose.test.ts, src/vans/index.test.ts and
      src/engine/vanSources.test.ts)
- [ ] `npm run build` passes (CI runs `npm ci`, `npm test` and `npm run build`)
- [ ] `npm run typecheck` passes (CI does not run it, so run it locally)
- [ ] A module that cannot fit the van says so through `checks` rather than crashing
- [ ] The van shows on the Sources page with its linked sources and estimate count
- [ ] Follow-ups and open gaps are filed as GitHub issues labelled `follow-up` and linked from the PR
- [ ] No changes to `src/engine/*`, other vans or modules

Open work lives in GitHub issues (ADR-0016); `docs/BACKLOG.md` is retired. Don't write status into
the docs: status changes on the issue.

## 7. Worked examples and pointers

- `docs/vans/transit-148-hr.md`: the model for a doc with disagreeing sources and no `spec` values.
- `docs/vans/sprinter-144-hr.md`: the model for a doc where a page was opened and read.
- `docs/vans/transit-lineup.md`: the map of the Ford lineup (wheelbase, length, roof, series).
- `docs/vans/transit-250-hr-options.md`: options and weights, not dimensions.
