# Spec: finishes and paint colours

**Status:** Approved by the owner — 2026-12-03. Issue #66. Decisions: [ADR-0015](../adrs/0015-finishes.md).
Tasks: [finishes-tasks.md](finishes-tasks.md). Replaces the draft plan in PR #47.

**In short.** Pick paint, stain or a clear coat for the cabinets, the bed frame, the counters, the
walls and the ceiling, in any colour, and pick the van's own paint from Ford's list. The shopping
list buys the paint, primer, stain and clear coat by area, and the build gets the steps to apply
them. Finishes are part of the build: they are kept in this browser and in build files, and share
links carry them, with the swapped store parts. Painted and stained parts, and the van's paint,
show in their colours in the Build page's 3D. No new page.

The owner asked (2026-12-02):

> "More features like being able to paint cabinets and things like that; being able to share a
> build with a friend with all the details, all the colors, everything painted, all the items
> selected and so on."

The owner's answers to the review of PR #47 (2026-12-03), written in as decisions:

| # | Decision |
|---|---|
| 1 | Share links carry finishes **and swapped parts**, never progress. Build files already carry progress. |
| 2 | No Van page now. It is parked in #179 (`needs-plan`). Real colours show in the Build page's 3D instead. |
| 3 | Product finishes (vinyl plank floor, metal hardware, countertop wood) stay ordinary swaps. Finishes are coatings and colours. |
| 4 | First finishes: paint, stain and clear on cabinets and walls, plus the van's exterior colour. |
| 5 | The owner has no van yet (2026-12-03). The family sample starts in Oxford White (YZ), Ford's standard Transit colour, as a sample choice, not a claim about the owner's van. When a van is bought, its colour replaces it. |
| 6 | ADR-0015 covers finishes, paint and how they travel with a build. The Van page and an exterior model get a later ADR. |

## 1. Goals

- Paint, stain, clear coat or nothing, per finish group (§4), with a colour for paint and stain.
- A per-part override: "all fronts navy, but the galley doors white".
- The van's exterior colour from the maker's paint list, each colour with its code and a source.
- The shopping list, budget and steps follow the finishes: quantities from area, prices from the
  catalog, steps in the right phase.
- Finishes and swapped parts travel with the build: browser storage, build files, share links,
  the gallery, stage 2 short links.
- Real colours in the Build page's 3D, within the phone budgets (ADR-0019).

## 2. Non-goals

- No Van page, exterior body model, viewpoints, walk mode, moving parts or textures (#179, a later
  ADR).
- No laminate, vinyl wrap, carpet liner or fabric yet. They fit the same model later (§13).
- Product choices (floor, hardware, countertop wood) aren't finishes. They stay swaps on Budget.
- No progress (`done`) in share links.
- No preview images (S2-06, #62).
- No model-year field on builds (open question 1).
- Exterior paint has no cost: it is the colour the van came in.
- Sprinter and ProMaster paint lists wait for a maker's document (§5.3).

## 3. What exists today

| Area | Today | File |
|---|---|---|
| Recipe | `name`, `van`, `modules`, `values`, `contingency`, `swaps`, `done` | `src/engine/types.ts` `Recipe` |
| Colours in 3D | One colour per `SolidKind`, from CSS variables, so it follows dark mode. No per-part colour. The van's steel is `--steel-3d`. | `src/scene/Scene.tsx` `KIND_TOKEN` |
| Finish in the shopping list | One catalog row `finish` (Varathane water-based polyurethane, two-quart pack, `lot`, no `Group`), qty 1, asked by `galley` (step `galley-top`), `bunk` and `platform` (step `deck`); compose merges them into one line | `data/catalog.csv`, `src/modules/galley.ts`, `bunk.ts`, `platform.ts` |
| Share link | `#share/<base64url JSON>`, `v: 1`: `name`, `van`, `modules`, `values`, `contingency`. Leaves out `swaps` and `done`. `MAX_PAYLOAD` 16,000. | `src/engine/share.ts` |
| Checks | `checkRecipe(raw, subject, { unknownSwaps })` for links, files and the gallery; `drop` mode counts `droppedSwaps` | `src/engine/validate.ts` |
| Storage | `camper-workbench.builds` (`v: 1`), each recipe through `sanitizeRecipe` on load | `src/builds/store.ts` |
| Build files | `claudedvan-build` / `claudedvan-builds`, `v: 1`, recipes through `checkRecipe` in `drop` mode | `src/builds/file.ts` |
| Purchases (planned, epic #150) | Keyed by plan line id (`PricedLine.asked`); buying another option writes `recipe.swaps` | `docs/specs/purchase-tracker.md` §4–§5 |

There is no separate recipe migration file, and none is needed: `sanitizeRecipe` and
`checkRecipe` are the one place an older recipe is read, and the store and files carry their own
`v`.

## 4. Finish groups

A **finish group** is a family of parts that usually get the same finish. Groups are a fixed list
in `src/engine/types.ts` (`FINISH_GROUPS`), like `PHASES` and `SLOTS`, so every module uses the
same ids and the README lists them next to the shared step ids.

| Group id | Name | Parts today (module) | Default |
|---|---|---|---|
| `walls` | Walls | surface `wall-panel` (walls) | `natural` |
| `ceiling` | Ceiling | surface `ceiling-panel` (walls) | `natural` |
| `cabinet-boxes` | Cabinet boxes | `galley-carcass`, `galley-shelf` (galley); `cabinet`, `cabinet-lip` (storage); `carcass`, `partition`, `divider`, `shelf`, `bank-back`, `bank-divider` (underbed); `toilet-cabinet`, `bath-wall` (bathroom) | `clear` |
| `cabinet-fronts` | Doors and drawer fronts | `galley-door`, `galley-front` (galley); `cabinet-door` (storage); `drawer-front`, `bank-front`, `slab-fascia` (underbed) | `clear` |
| `counters` | Counters | `countertop` (galley); `slab` (underbed) | `clear` |
| `bed-frame` | Bed frame | `ledger`, `bed-beam`, `bed-deck`, `post-rear`, `stretcher`, `bunk-frame`, `bunk-deck` (bunk); `ledger`, `bed-beam`, `bed-deck` (platform); `center-leg` (underbed) | `clear` |
| `exterior` | Van paint | the van's steel (kind `steel`) | not set |

The defaults follow today's plan: the wood that today's `finish` lot seals (galley, bed) gets a
clear coat, the other cabinets get the same, and the walls and ceiling are left as they are.

**New parts from the family build fixes** (epic #155) are tagged too: the power cupboard under
the bed (FB-06, #67: its carcass and shelf or tray as `cabinet-boxes`, its vented door as
`cabinet-fronts`) and the galley's cupboard over the driver tank (FB-10, #90: end panel and shelf
as `cabinet-boxes`, door as `cabinet-fronts`). Whichever of those tasks and FS-04 lands second
tags them; the tag test (FS-04) fails on an untagged visible part, so neither can forget.

Not in a group, keeping the look of their kind: appliances (`fridge-unit`, `tv`, `heater*`,
`battery*`), structural metal (`guide`, `post-foot`, `plate`), tanks, the floor, mattresses, the
bench, and build-only kinds (`mark`, `deadener`, `foam`, `insul`). The floor and hardware are
products: change them with a swap on Budget.

### 4.1 Materials

A **material** is how a surface is finished. Materials are a registry in
`src/finishes/materials.ts`, like `src/tools/index.ts`.

| Material id | Fits | Colour | Buys | Quantity from |
|---|---|---|---|---|
| `paint` | walls, ceiling, cabinet-boxes, cabinet-fronts, bed-frame | `#rrggbb` or a palette id | primer and interior paint | area × coats ÷ coverage, per colour |
| `stain` | walls, ceiling, cabinet-boxes, cabinet-fronts, counters, bed-frame | `#rrggbb` or a stain tone id | stain, then the clear coat over it | area × coats ÷ coverage, per tone |
| `clear` | walls, ceiling, cabinet-boxes, cabinet-fronts, counters, bed-frame | none | water-based polyurethane (the `finish` row) | area × coats ÷ coverage |
| `natural` | the same as `clear` | none | nothing | |
| `factory` | exterior only | a paint code from the van's list | nothing | |

Counters take no paint: a butcher block counter is food-contact wood, and paint wears through.

### 4.2 Colours

- **Interior paint:** any `#rrggbb` from a colour picker, plus a short palette of named swatches
  (`src/finishes/palette.ts`: "Warm white", "Sage", "Navy", "Charcoal", …). Generic names, not a
  paint brand's names, so nothing claims to match a product. Paint is tinted in the store, so the
  colour doesn't change the price.
- **Stain:** a palette of generic tones ("Golden oak", "Walnut", "Ebony", …) or `#rrggbb`.
- **Exterior:** only the maker's paints for that van (§5). No free colour.

### 4.3 Data model

```ts
// src/engine/types.ts
export const FINISH_GROUPS = [
  { id: 'walls', name: 'Walls' },
  { id: 'ceiling', name: 'Ceiling' },
  { id: 'cabinet-boxes', name: 'Cabinet boxes' },
  { id: 'cabinet-fronts', name: 'Doors and drawer fronts' },
  { id: 'counters', name: 'Counters' },
  { id: 'bed-frame', name: 'Bed frame' },
  { id: 'exterior', name: 'Van paint' },
] as const;
export type FinishGroupId = (typeof FINISH_GROUPS)[number]['id'];

export interface Solid   { /* … */ finish?: FinishGroupId }
export interface Surface { /* … */ finish?: FinishGroupId }

export interface Recipe {
  // …existing fields
  /**
   * Keyed by a finish group id or a part id (a part id wins over its group). Values:
   * `paint/#2f4f4f`, `paint/navy`, `stain/walnut`, `clear`, `natural`, `factory/YZ`.
   * A key left out uses the group's default.
   */
  finishes?: Record<string, string>;
}
```

- **Strings, like `swaps`.** `sanitizeRecipe` already keeps string maps, the JSON stays small and
  readable, and it travels in a link unchanged.
- **Group first, part second.** "All fronts navy" is one key; "but the galley doors white" is one
  more, `galley-door`. Part ids are the ids that already link 3D boxes, the cut list and the parts
  panel (CLAUDE.md). No part id may equal a group id (a test checks).
- **Modules stay a framework.** A module only tags its solids and surfaces with a group
  (`boxes().as({ finish: 'cabinet-fronts' })`, like `layer` and `until`). It never knows about
  colours, materials or prices. A new module that tags its parts gets finishes for free.

**Resolution** (`src/finishes/resolve.ts`, pure, tested): `recipe.finishes[part]` if valid for the
part's group; else `recipe.finishes[group]` if valid; else the group's default. Valid means: the
material exists and fits the group, and the colour is a `#rrggbb` hex, a palette id, or (for
`exterior`) a code in the van's paint list. An invalid entry is ignored and counted, never an
error. Switching vans keeps interior finishes and drops an exterior code the new van doesn't have.

`Project` gains `finishes: Map<partId, ResolvedFinish>` (material, colour, hex, label, and where it
came from: part, group or default), so the 3D, `describe` and Setup don't resolve twice.

## 5. The van's paint colours

### 5.1 Data

One file per model line, shared by every body of that line: `src/vans/paints/ford-transit.ts`.
`VanProfile` gains `paints?: Paint[]`; every Transit profile points at the same list.

```ts
export interface Paint {
  /** the maker's paint code, e.g. Ford's two-character code */
  code: string;
  name: string;
  /** US model years it was offered on this van */
  years: [from: number, to: number];
  /** where the name and code were read */
  ref: string;
  /** display colour: our approximation unless hexRef cites a published swatch */
  hex: string;
  hexSource: 'estimate' | 'swatch';
  hexRef?: string;
}
```

Rules (ADR-0010 applied to paint): every colour has a code and a `ref`; a colour whose code wasn't
found in a source isn't listed; the hex is an estimate unless a swatch value is cited, and Setup
says "approximate colour" next to it. A test fails on a paint with no code or no `ref`. The table
and its sources are also written to `docs/vans/transit-paints.md`, like the other van research.

### 5.2 Ford Transit paints

Researched on 2026-12-02 for PR #47. The most authoritative source is Ford's yearly Transit order
guide (the "Exterior Color / Code" table, which also lists colours added and deleted each year).
Ford hosts the 2025 guide; the other years were read in dealer or blog copies of the same Ford
document. No hex values were collected: every display hex starts as `estimate`.

| Id | Document | URL |
|---|---|---|
| G22 | 2022 Transit order guide (dealer copy) | https://www.imlaycityfordsales.com/static/dealer-18410/pdf/2022_Transit_Order_Guide.pdf |
| G23 | 2023 Transit options guide (June 2022, mirror) | https://faroutride.com/wp-content/uploads/2022/06/2023-Transit-Options-Guide.pdf |
| G24 | 2024 Transit order guide (dealer copy) | https://dealerimages.dealereprocess.com/image/upload/v1700241126/2024_Transit_s772z5.pdf |
| G25 | 2025 Transit order guide (Ford) | https://www.fromtheroad.ford.com/content/dam/fordmediasite/us/en/library/2025/order-guides/2025_Ford_Transit_Order_Guide.pdf |
| G26 | 2026 Transit order guide (mirror; Ford hosts the same file under `.../2026/order-guides/`) | https://faroutride.com/wp-content/uploads/2026/05/2026-Ford-Transit-Order-Guide.pdf |
| G27 | 2027 Transit order guide (mirror) | https://faroutride.com/wp-content/uploads/2026/05/2027-Ford-Transit-Order-Guide.pdf |
| B20 | 2020 Transit brochure (names, no codes) | https://pictures.dealer.com/kellehermotorfordfd/6aded4a60a0e09a772ab9b791056a797.pdf |
| ATU20 | Paint supplier page, 2020 Transit (codes only) | https://www.automotivetouchup.com/touch-up-paint/ford/2020/transit/ |

| Colour (Ford's name) | Code | US model years | Source | Confidence |
|---|---|---|---|---|
| Oxford White | YZ | 2020–2027 | G22–G27, B20 | Ford document |
| Race Red | PQ | 2020–2027 | G22–G27, B20 | Ford document |
| Agate Black Metallic | UM | 2020–2027 | G22–G27, B20 | Ford document |
| School Bus Yellow (fleet only) | BY | 2020–2027 | G22–G27, B20 | Ford document |
| Carbonized Gray Metallic | M7 | 2021–2027 | G22–G27 | Ford document; 2021 inferred |
| Ingot Silver Metallic | UX | 2020–2026 | G22–G26; G27 lists it as deleted | Ford document |
| Iconic Silver Metallic | JS | 2027 | G27, "New Colors" | Ford document |
| Blue Metallic | FT | 2023–2027 | G23 ("New"), G24–G27 | Ford document |
| Wild Green (fleet only) | FC | 2026–2027 | G26 ("New"), G27 | Ford document |
| Avalanche Gray Metallic | DR | 2021–2025 | G22–G25; G26 deletes it | Ford document; 2021 inferred |
| Abyss Gray Metallic | ME | 2021–2025 | G22–G25; G26 deletes it | Ford document; 2021 inferred |
| Blue Mist | MT | 2023 | G23; G24 lists it as deleted | Ford document |
| Blue Jeans Metallic | N1 | 2020–2022 | G22, B20; G23 deletes it | Ford document |
| Magnetic | J7 | 2020 | name B20, code ATU20 | code from a paint supplier |
| Diffused Silver | FK | 2020 | name B20, code ATU20 | code from a paint supplier |
| Green Gem | W6 | 2020 | name B20, code ATU20 | code from a paint supplier |
| Kapoor Red | AW | 2020 | name B20, code ATU20 | code from a paint supplier |

Gaps: no 2021 order guide was found. A Ford press release names Avalanche, Abyss and Carbonized
Gray as new for 2021; the 2021 rows assume the 2021 list matched 2022's. Model years before 2020
are not covered. Paint supplier pages mix in colours from other markets and models, so they are
used only for a code whose name a Ford document gives, never as the list of colours offered.

### 5.3 Other vans, and the family sample

- **Sprinter and ProMaster:** only paint supplier pages were found, which mix markets. Their lists
  stay empty until a maker's order guide is read (a `research` follow-up issue). With an empty list,
  Setup says "No maker colours for this van yet" and the steel keeps today's grey.
  Update: the Sprinter list now exists, from Mercedes-Benz USA's dealer ordering guides
  ([`docs/vans/sprinter-paints.md`](../vans/sprinter-paints.md)). The ProMaster list is still empty
  ([`docs/vans/promaster-paints.md`](../vans/promaster-paints.md)).
- **The family sample:** the owner has no van yet (2026-12-03), so FS-11 sets the family sample's
  `finishes.exterior` to `factory/YZ`, Oxford White, Ford's standard Transit colour. It is a sample
  choice, and the recipe's note says so. When the owner buys a van, its colour replaces it. Nothing
  in the app claims a colour for a van it doesn't know.

## 6. Shopping list, budget and steps

A compose stage, `applyFinishes` in `src/engine/finishes.ts`, runs after every module's `settle`
and before the steps are sorted (where the cut-list lumber lines are added today). It:

1. **Measures area per (material, colour)** from the tagged solids and surfaces:
   - a thin panel (smallest side 1" or less) counts both faces and its edges;
   - lumber counts its four long faces;
   - a wall or ceiling ribbon counts its developed area along the curve, one face.

   Every face of furniture is counted, hidden or not: the build already says to seal every face of
   the plywood ("seal every plywood part", `bunk.ts`).
2. **Turns area into quantity** with the material's coverage, coats and waste, rounded up to whole
   units. Coverage (sq ft per quart or gallon) is a sourced number (`NumDef` with `source` and
   `ref`, ADR-0010): `spec` when read on the product page or label of the default catalog item,
   `estimate` with a note otherwise. Coats and waste are `design` values. No coverage number is
   written in this spec, because none has been read yet: FS-05 reads them.
3. **Adds priced lines** from `data/catalog-finish.csv` (new; ids unique across files, the shared
   header, ADR-0008): primer, interior paint, stain, each in a `Group` with several buying options,
   best value first, preferred stores first, `Price Status` and `Checked` on every row. Quart and
   gallon are separate rows in separate groups (a swap is between stores or brands of the same
   size); the stage picks the cheaper of quarts or gallons plus quarts for each colour.
4. **Keeps the `finish` row as the clear coat.** `finish` stays in `data/catalog.csv` with the same
   id and unit (the two-quart pack of Varathane water-based polyurethane it already is), renamed
   "Water-based polyurethane, 2 quarts", given a `Group` so other options can be added, and its
   note no longer mentions paint. Galley, bunk and platform stop asking for it; the stage asks for
   it from the clear-coat area (and the clear coat over stain), in two-quart packs. So:
   - **Purchases recorded against `finish`** (purchase tracker, keyed by the line's `asked` id)
     keep matching the clear-coat line.
   - A build with no clear coat left (everything painted or `natural`) has no `finish` line; its
     purchases show under "No longer in the plan" and still count in Spent and their phase
     (purchase-tracker §5).
   - With the defaults, the family build's total changes only by the clear-coat quantity, which is
     now measured instead of fixed at one pack per module; FS-06 states the before and after.
5. **Finish lines are ordinary lines.** They group under their step on Budget, the what-if price
   deltas on Setup (`src/components/whatIf.ts`) work for them, and "Buy another option" in the
   purchase tracker writes `recipe.swaps[asked]` as for any line. Changing a finish (paint to
   stain) removes the paint lines; their purchases go to "No longer in the plan", the same rule as
   changing a module.
6. **Adds steps** in fixed phases, only when something needs them:

   | Step id | Phase, order | Needs | When | What |
   |---|---|---|---|---|
   | `wall-finish` | close, 45 | `wall-panels`, `ceiling-panels` | walls or ceiling not `natural` | Prime and paint, stain or seal the panels while the van is empty. After the ceiling (40), before any furniture. |
   | `finish-parts` | furniture, 2 | `wall-finish` if present | any cabinet, counter or bed-frame group not `natural` | Cut the cabinet, counter and bed parts from the cut list; sand, prime and finish them flat on sawhorses, every face and edge, before they go in the van. |
   | `finish-touchup` | finish, 5 | the furniture steps present | same as `finish-parts` | Last coat, fill screw holes, touch up. Before the mattresses (10). |

   Module steps that cut those parts say "use the parts cut in Finish the parts" when
   `finish-parts` exists, and every `show` token still resolves. Steps name their tools by id
   (`roller`, `brush`, `sander`); missing tools get rows in `data/catalog-tools-*.csv`.
7. **`describe(project, id)`** gains `finish: { group, material, colour, label }` and the finish's
   priced lines, so clicking a cabinet door can show "Doors and drawer fronts: paint, Navy" and the
   quart of paint with its store links.

**Elsewhere, with no extra work:** the new steps and lines appear on Budget, Tools and Parts, and
in the print binder (ADR-0022, epic #167): the shopping list by store (PB-04, #159) and the steps
(PB-07, #162; step pictures PB-09, #164). The steps have no voice clip until the owner records them
(#85).

## 7. How finishes travel with a build

| Path | Finishes | Swaps | Done (progress) | Change |
|---|---|---|---|---|
| Browser (`camper-workbench.builds`) | kept | kept | kept | `sanitizeRecipe` keeps `finishes`; store stays `v: 1` |
| Build files | kept | kept | kept | through `checkRecipe`; format stays `v: 1` |
| "Copy as JSON" and pasting it | kept | kept | kept | none beyond `sanitizeRecipe` |
| Share link | **kept (v2)** | **kept (v2)** | never | `v: 2` |
| Gallery (`src/gallery/<id>.ts`, submitted as a share link) | kept | kept | never | follows the link |
| Stage 2 short links (S2-02, #58) | kept | kept | never | the zod shape keeps both |

Purchases aren't on the recipe (ADR-0020), so none of these paths changes for them.

### 7.1 `sanitizeRecipe` and `checkRecipe`

- `sanitizeRecipe` keeps `finishes` as a string map (its `strings()` helper) and drops non-strings.
- `checkRecipe` checks the shape: `finishes` is a plain object of at most 200 entries, keys match
  `^[a-z0-9-]{1,64}$`, values are strings of at most 48 characters. A wrong shape refuses the build
  with a message in the house style ("The link has colours that are not a list of finishes.").
- Entries that are well formed but unknown here (a material or palette id that doesn't exist, a
  group the material doesn't fit, a paint code not in the van's list) are **dropped and counted**
  in every mode, as `droppedFinishes`, next to `droppedSwaps`. Colours never refuse a build.
- Part-id keys can't be checked without composing; a part id that isn't in the build is ignored at
  resolve time.

### 7.2 Share link version 2

```json
{ "v": 2, "name": "…", "van": "…", "modules": {}, "values": {}, "contingency": 12,
  "swaps": {}, "finishes": {} }
```

- `shareHash` always writes `v: 2`. `swaps` and `finishes` are left out when empty, so a build with
  no choices makes a link about as short as today's.
- `done` is never written, and a `done` in a payload is ignored.
- `decodeShare` reads v1 exactly as today (same messages) and v2. In v2, swaps go through
  `checkRecipe` in `drop` mode: a link lives for years, and a catalog row renamed since must not
  break it. A v above 2 fails with "This link was made by a newer version of the workbench. Reload
  the page."
- v1 links decode forever. Three real v1 hashes, made from `main` before the change, are frozen
  as test fixtures and never regenerated.
- When anything was dropped, the shared-build banner adds one line: "2 colours and 1 part in this
  build aren't known here, so they use the defaults."
- Length, measured on 2026-12-02 with the family build (a throwaway probe, base64url of the JSON):
  v1 is 968 characters; with 11 group finishes and 10 swaps, 1,887. `MAX_PAYLOAD` stays 16,000, so
  no compression and `decodeShare` stays synchronous.
- Setup's share text changes from "A link leaves out your finished steps and any swapped parts" to
  "A link carries the build, its colours and swapped parts. Your finished steps stay here."
- An older release of the app opening a v2 link says "The link was made by a different version of
  the workbench." That is accepted.

This changes the saved-builds spec's "no change to share links": it is amended in this PR
(`docs/specs/saved-builds-and-explore.md` §2, §3, §4, §6, §7, §8, §9, and the stage 2 outline), so a
gallery submission keeps its swaps and colours, and stage 2 snapshots keep both and drop `done`.

### 7.3 Rollback

A release from before FS-07 drops `finishes` from a build the next time it saves it (its
`sanitizeRecipe` doesn't know the key). Build files keep them. The deploy notes say so; nothing
else to do.

## 8. Setup: "Colours and finishes"

A new fold on Setup, after the module groups, phones first (390 px), after MW-03 (#129: 16 px
inputs, 44 px tap targets). No new page.

```
┌──────────────────────────────────────┐
│ Colours and finishes              ▾  │
│ Van paint                            │
│ [Not set                          ▾] │  Oxford White · YZ · 2020–2027, …
│ ■ approximate colour                 │
│ Doors and drawer fronts              │
│ [Paint ▾]  +$38                      │  material, with its price change
│ (●)(●)(●)(●)(●)  [ custom ]          │  44 px swatches, then <input type=color>
│ Cabinet boxes                        │
│ [Clear coat ▾]  default              │
│ …                                    │
│ Per part: Galley doors · Warm white ✕│
└──────────────────────────────────────┘
```

- One block per group that has parts in this build, stacked; no sideways scroll at 390 px.
- Material select lists only the materials that fit the group, each with its price change.
- Swatches and a colour input for paint and stain; nothing for clear and natural.
- Van paint: a select of the van's paints with name, code and years, "Not set" first; "approximate
  colour" next to the swatch; with an empty list, "No maker colours for this van yet".
- "Per part": the overrides, each with the part's name (`describe` title) and a remove button.
  Overrides are added from the Build page's click panel (FS-10).
- Read-only while previewing a shared or gallery build, like the rest of Setup.
- Analytics: `finish_changed` with `group` and `material` only (§11).

## 9. Real colours in the Build page's 3D

The Build page keeps its step-by-step look. Colour rules, in one pure function
(`src/scene/colors.ts`, no three.js import) used by the Build page's 3D and, after PB-08 (#163)
moves the step scene out of `BuildPage.tsx`, by the binder's step pictures:

- A part with `paint` or `stain` shows its finish colour from its finish step on: `wall-finish`
  for walls and ceiling; from the moment it appears for the furniture groups (they are finished
  before they go in). Before that it shows its kind's colour.
- `clear` and `natural` parts keep their kind's colour, so a build with only the defaults looks
  exactly as today.
- The van's steel (`steel` kind and the shell ribbons) shows the exterior paint when it is set,
  from the first step; else today's `--steel-3d`.
- Finish colours don't change with dark mode; kind colours still do.
- Outlines keep their kind colours, so PF-05's merged outlines (one line object per colour and
  opacity, #173) stay as few as they are. No new meshes: one per box, as today.
- Hover, selection, "this step" highlight and the appear animation are unchanged.
- The click panel shows the part's finish line and its priced lines (`describe`), and, unless
  read-only, "Change finish" with the same controls as Setup, which writes a part override.
- The legend gains one line: "Painted and stained parts show their colour."

## 10. Budgets

- **Size (ADR-0019).** The PF-02 budget (`scripts/budget.json`, #170) applies. Each task that adds
  code or catalog rows pastes the size table before and after. The whole plan may add at most
  6 KB gzip to the shell (paints, finishes engine, catalog rows, the Setup fold) and 2 KB gzip to
  the Build 3D chunk. A task that would pass its line asks the owner in its PR, as ADR-0019 says.
  Catalog rows count in the shell until PF-06 (#174) moves Spec and Notes out.
- **Draw calls.** At step 51 of the family build, at most 280 draw calls per frame (PF-05's
  target), with and without a painted build: `npm run perf -- fps` in FS-10.
- **Phones.** Every UI change is checked at 390 px (`npm run shots`, the `-phone.png` shots).

## 11. Analytics and privacy

- No build contents to analytics: no colours, hex values, paint codes, finish keys or part ids.
- One new event: `finish_changed` with `group` (a `FINISH_GROUPS` id) and `material` (a material
  id), sent from Setup and from the click panel. Its row goes in the README Analytics table in the
  same PR. The `share` event is unchanged.
- The share payload already never reaches GA4 (`cleanUrl`); a test proves it for a v2 link.

## 12. Risks

| Risk | What we do |
|---|---|
| Coverage numbers invented by an agent | `NumDef` with `source` and `ref`; a test that `spec` has a `ref`; reviewers open the URL |
| Factory paint hex looks wrong | `hexSource: 'estimate'`, "approximate colour" on Setup; the code and name are what count |
| Totals jump when the fixed `finish` lot goes | FS-06 states the family total before and after and explains any change over $25 |
| `finish-parts` repeats module steps that also say "cut" | FS-06 rewords them, and a test checks every `show` token resolves |
| Old links break | Frozen v1 fixtures |
| A swap or colour removed from the catalog breaks old links or files | Dropped and counted, never fatal; a notice says how many |
| A new part comes without a finish group | The tag test fails on any untagged visible part not on its allow-list |
| Colours make the 3D slower on phones | No new meshes, outlines stay per kind; FS-10 measures step 51 |

## 13. Later, not in this plan

- The Van page, exterior body, viewpoints, moving parts, walk mode and textures: #179, with its own
  ADR. The research in PR #47 (licences, body numbers, draw-call budget) is there to reuse.
- Laminate, vinyl wrap, carpet liner and upholstery fabric: new materials in the same registry,
  bought by the sheet, roll or yard. A `needs-plan` issue when wanted.
- Sprinter and ProMaster paint lists, from a maker's document.

## 14. Open questions for the owner

**Owner's answers, 2026-12-03:** all recommended, including the defaults in this spec (walls and ceiling unfinished, cabinets clear-coated, no default van paint).

| # | Question | Recommended |
|---|---|---|
| 1 | Should a build record the van's model year, so the paint picker shows only that year's colours? | **Not now.** The picker shows each colour's years, which is enough to pick the right one. Revisit with the Van page (#179), which needs more about the body anyway. |
| 2 | Which interior colours should the family sample start with? | **None until you pick them on Setup.** FS-11 sets only the van's paint (Oxford White). Picking interior colours is a recipe change you can make any time. |
| 3 | A switch on the Build page to turn real colours off? | **No.** Only painted and stained parts and the van's steel change; everything else keeps the kind colours that make steps readable. Add a switch only if a painted build turns out hard to read in the shots. |
