# Spec: finishes, the finished van, and sharing a whole build

**Status:** Proposed — 2026-12-02. Decisions: [ADR-0015](../adrs/0015-finishes-finished-van-and-share-v2.md).
Work split into one-PR tasks: [finishes-and-finished-van-tasks.md](finishes-and-finished-van-tasks.md).
Builds on the accounts spec in PR #45 ([accounts-and-explore.md](accounts-and-explore.md),
ADR-0014, tasks AE-01 to AE-14). Nothing here needs the backend except where it says so.

The owner asked:

> "More features like being able to paint cabinets and things like that; being able to share a
> build with a friend with all the details, all the colors, everything painted, all the items
> selected and so on. Ideally we can navigate and interact with the van, and see the van ready,
> including the color of the van, not only the skeleton. Plan it, don't code."

## 1. Goals

- Pick a finish for every visible surface: paint, stain, clear coat, laminate, vinyl wrap, carpet
  liner or fabric, and a color. Cabinets, counters, cabinet doors, walls, ceiling, floor,
  mattresses, upholstery, hardware.
- Pick the van's exterior color from the maker's real paint list for that van, each color with its
  paint code and a source.
- A finish changes the shopping list, the budget and the build steps: paint and primer by the
  quart, laminate by the sheet, fabric by the yard, each quantity computed from area.
- A **finished van** view next to the step-by-step Build page: every finished part at once, in its
  real colors, inside a low-poly van body in its paint color, with windows and wheels.
- Move around it: orbit, preset spots (bed, bench, galley, rear doors, sliding door), and a
  walk-through. Open drawers and doors, raise the bunk, flip the TV down, click any part to see
  what it is, its finish, and where to buy it.
- Share everything with a friend in one link: van, modules, values, finishes, exterior color,
  swapped store items, and progress if you want. The friend lands in the finished van, read-only,
  and can copy the build.
- Phones work: the finished view stays inside a phone's budget.

## 2. Non-goals (for this spec)

- No photo-real rendering: no ray tracing, no baked lighting, no shadows from every light.
- No custom wraps, decals or two-tone exterior paint. The exterior is one factory color.
- No brand logos or badges on the van body (§8.3).
- No uploaded photos or textures from users.
- No collaborative editing; the friend sees a copy, not a live session.
- No VR or AR.
- No server-side rendering of the 3D view, except the optional social image in §9.6.
- Exterior paint has no cost: it is the color the van came in, not a repaint.

## 3. What exists today

| Area | Today | File |
|---|---|---|
| Recipe | `van`, `modules`, `values` (`<owner>.<param>`), `contingency`, `swaps` (catalog item → alternative in the same `Group`), `done` (step ids) | `src/engine/types.ts` `Recipe` |
| Colors | One color per `SolidKind` (`lumber`, `ply`, `drawer`, `mattress`, ...), read from CSS variables, so the model changes with dark mode. No per-part color. | `src/scene/Scene.tsx` `KIND_TOKEN`, `useTokens`; `src/styles.css` |
| Finish in the shopping list | One catalog row, `finish` ("Water-based polyurethane and primer and paint", a `lot` of two quarts), qty 1, added by the galley (`galley-top`), the bunk (`deck`) and the platform bed (`deck`); compose merges it into one line | `data/catalog.csv`, `src/modules/galley.ts`, `bunk.ts`, `platform.ts` |
| Floor | Glue-down vinyl plank (`vinyl`, group `vinyl-floor`), one product | `src/modules/floor.ts` |
| Countertop | Butcher block, birch by default, acacia as a swap (`countertop-4ft` group) | `data/catalog-storage.csv` |
| Share link | `#share/<base64url JSON>`, version 1: `name`, `van`, `modules`, `values`, `contingency`. **It leaves out `swaps` and `done`.** Capped at 16,000 characters (`MAX_PAYLOAD`). Opens on Setup, read-only, with a banner and "Use this build". | `src/engine/share.ts`, `src/App.tsx` |
| Saved builds | Only in this browser (`camper-workbench.recipe`). PR #45 adds accounts, saved builds, `#open/<id>` and Explore. | `src/App.tsx`, PR #45 |

Measured on 2026-12-02 with the sample builds (a throwaway vitest probe, not committed):

| Build | Recipe JSON | Share hash today | Solids | Part ids | Surfaces | Steps |
|---|---|---|---|---|---|---|
| `family-four-transit` | 1,004 chars | 975 chars | 285 | 90 | 23 | 58 |
| `bare-bones-transit` | 461 | 385 | 133 | 35 | 23 | |
| `couple-transit` | 469 | 391 | 90 | 25 | 23 | |

### What the 3D renderer can and can't do today

Build page: `src/pages/BuildPage.tsx`, components in `src/scene/Scene.tsx`. three.js 0.187,
@react-three/fiber 9, drei 10.

**Can:**

- One `<Canvas frameloop="demand">`, so it only draws when something changes. `OrbitControls`,
  five fixed views (`VIEWS`: aisle, rear, side, top, under).
- Axis-aligned boxes (`Box`: one `mesh` with `boxGeometry`, `meshStandardMaterial`, plus drei
  `Edges` outlines), curved wall and ceiling ribbons (`SurfaceMesh`, culled from outside so you see
  in), tubes for wires and pipes (`RunMesh`), small cubes for wire ends (`FixtureMesh`), spheres
  for fastening points.
- Hide what a later step covers (`until`), step wall and ceiling layers aside on the camera's side
  (`CameraWatch`, `layer`), "See inside the walls".
- Click or hover any part, wire or pipe: `describe(project, id)` gives its name, size, step and
  priced lines, and the panel can swap a catalog item.
- Bunk slider and "Slab and drawer out": both **re-run `compose`** with `t` or `open`, which
  rebuilds every solid.
- HTML name tags that follow 3D points (`LabelProjector`), drop-in animations (`useAppear`).
- `preserveDrawingBuffer`, so `scripts/shot3d.mjs` can screenshot it.

**Can't:**

- No per-part color or material: color comes only from the part's `kind`, and follows dark mode.
- No van body: the view covers the build area only, from the rear doors to the 2nd-row bench
  (`buildLength`, 111" on the Transit 148 HR), drawn as outline lines (`ShellLines`) and steel
  ribbons. No cab, no exterior, no wheels, no windows, no paint.
- Only axis-aligned boxes: nothing can be drawn mid-swing (a door at 40°), no cylinders, no
  meshes loaded from files.
- One mesh plus an `Edges` line object per solid: about 570 objects for the family build's 285
  solids, before surfaces, runs and fixtures. Fine on a laptop; too many draw calls for a phone
  (§8.7).
- No first-person controls, no camera spots inside the van, no textures, no environment light.
- Opening a drawer recomposes the whole build, and opens all of them at once.

## 4. Finishes: what can be finished

A **finish group** is a family of parts that usually get the same finish. Groups are a fixed list
in `src/engine/types.ts` (`FINISH_GROUPS`), like `PHASES` and `SLOTS`, so every module uses the
same ids and the README lists them next to the shared step ids.

| Group id | What | Parts today (module) | Default material |
|---|---|---|---|
| `exterior` | Van body paint | the exterior shell (§8.3) | `factory`, the van's first listed color |
| `walls` | Wall panels, rear door panels | surface `wall-panel` (walls) | `clear` |
| `ceiling` | Ceiling panel | surface `ceiling-panel` (walls) | `clear` |
| `floor` | Floor covering | `floor-vinyl` (floor) | `vinyl-plank`, the default catalog item |
| `cabinet-boxes` | Carcasses, shelves, partitions | `galley-carcass`, `galley-shelf` (galley); `cabinet`, `cabinet-lip` (storage); `carcass`, `partition`, `divider`, `shelf`, `bank-back`, `bank-divider` (underbed); `toilet-cabinet`, `bath-wall` (bathroom) | `clear` |
| `cabinet-fronts` | Doors, drawer fronts, fascias | `galley-door`, `galley-front` (galley); `cabinet-door` (storage); `drawer-front`, `bank-front`, `slab-fascia` (underbed) | `clear` |
| `counters` | Countertops, the rear slab top | `countertop` (galley); `slab` (underbed) | `clear` (what `finish` buys today) |
| `bed-frame` | Ledgers, beams, decks, posts, bunk frame | `ledger`, `bed-beam`, `bed-deck`, `post-rear`, `stretcher`, `bunk-frame`, `bunk-deck` (bunk); `ledger`, `bed-beam`, `bed-deck` (platform); `center-leg` (underbed) | `clear` |
| `mattresses` | Mattress covers | `lower-mattress`, `bunk-mattress` | the mattress's own cover (`natural`, a display color) until `fabric` arrives in FV-16 |
| `upholstery` | Seat covers, cushions | `bench` (base: the factory bench, color only, nothing to buy). Room for future cushion modules. | `natural`, gray, until `fabric` arrives |
| `hardware` | Pulls, hinges, latches, faucet, sink | `faucet`, `sink` (galley); hinges and latches are bought, not drawn | `metal`, the default catalog items |

Parts not in a group keep a fixed look from their kind: appliances (`fridge-unit`, `tv`,
`heater`, `battery`), metal hardware of the structure (`guide`, `post-foot`, `plate`), tanks.
Build-only kinds (`mark`, `deadener`, `foam`, `insul`, `steel`) never show in the finished view.

### 4.1 Materials

A **material** is how a surface is finished. Materials are a registry in `src/finishes/materials.ts`,
like `src/tools/index.ts`. Each says which groups it fits, how it is bought, and how it renders.

| Material id | Fits groups | Bought as | Quantity from | Renders as |
|---|---|---|---|---|
| `factory` | `exterior` | nothing (the van's paint) | | the paint color, glossy (roughness 0.35, clearcoat) |
| `paint` | walls, ceiling, cabinet-boxes, cabinet-fronts, bed-frame | primer and interior latex, by the quart or gallon | area × coats ÷ coverage | flat color, roughness 0.6 |
| `stain` | walls, ceiling, cabinet-boxes, cabinet-fronts, counters, bed-frame | wood stain plus clear coat, by the quart | area × coats ÷ coverage | the stain color over wood, roughness 0.5 |
| `clear` | walls, ceiling, cabinet-boxes, cabinet-fronts, counters, bed-frame | water-based polyurethane, by the quart (today's `finish` row) | area × coats ÷ coverage | the wood's own color, roughness 0.45 |
| `laminate` | cabinet-fronts, counters | 4 x 8 ft laminate sheets plus contact cement | area, packed onto sheets | flat color, roughness 0.3 |
| `vinyl-wrap` | cabinet-fronts, walls | peel-and-stick film by the roll | area ÷ roll area, plus waste | flat color, roughness 0.4 |
| `liner` | walls, ceiling | automotive carpet liner by the yard, plus spray adhesive | area ÷ (roll width × yard) | flat color, roughness 0.95 |
| `fabric` | mattresses, upholstery | fabric by the yard | cut pieces packed on the bolt width | flat color, roughness 0.9 |
| `vinyl-plank` | floor | the floor product (catalog group `vinyl-floor`) | area (the floor module already counts cases) | the product's color |
| `metal` | hardware | the hardware's catalog variant in that finish, where one exists | the module's own count | black, brushed nickel, chrome, stainless |
| `natural` | any wood group; mattresses and upholstery | nothing | | the wood's own color; for a mattress or the bench, a display color only |

The first release (FV-01 to FV-04) has `factory`, `paint`, `stain`, `clear`, `natural`,
`vinyl-plank` and `metal`. `laminate`, `vinyl-wrap`, `liner` and `fabric` follow in FV-16; until
then the mattress and upholstery groups only take a display color, with nothing to buy.

Coverage numbers (square feet per quart, coats, roll sizes, bolt width) are **sourced numbers**,
held as `NumDef` with `source` and `ref` the same way van numbers are (ADR-0010): `spec` when read
on the product page or label of the default catalog item, `estimate` with a note otherwise. The
number of coats is a `design` value. No coverage number is written in this spec, because none has
been read yet; tasks FV-04 and FV-16 read them.

### 4.2 Colors

- **Interior:** any color from a color picker (`#rrggbb`), plus a short palette of named swatches
  for quick picks (`src/finishes/palette.ts`: "Warm white", "Sage", "Navy", "Charcoal", ...).
  These are generic names, not a paint brand's color names, so nothing claims to match a
  product. Paint is tinted in the store, so the color doesn't change the price.
- **Wood:** `clear`, `stain` and `natural` render on a wood base color per species (birch, pine,
  acacia), read from the catalog item the part is made from. Stain colors are a palette of
  generic tones ("Natural", "Golden oak", "Walnut", "Ebony"), also free hex.
- **Products with a fixed color** (vinyl plank, laminate, hardware in a finish): the color comes
  from the catalog item. A catalog row can carry its display color in its `Spec` text as
  `color #rrggbb`; until then the material's default stands in.
- **Exterior:** only the maker's paint colors for that van (§6). No free color.

A display hex for a factory paint is our approximation of the color on screen. It is marked as
such (`hexSource: 'estimate'`) unless a published swatch value is cited.

### 4.3 Data model

```ts
// src/engine/types.ts
export const FINISH_GROUPS = [
  { id: 'exterior', name: 'Van paint' },
  { id: 'walls', name: 'Walls' },
  { id: 'ceiling', name: 'Ceiling' },
  { id: 'floor', name: 'Floor' },
  { id: 'cabinet-boxes', name: 'Cabinet boxes' },
  { id: 'cabinet-fronts', name: 'Doors and drawer fronts' },
  { id: 'counters', name: 'Counters' },
  { id: 'bed-frame', name: 'Bed frame' },
  { id: 'mattresses', name: 'Mattresses' },
  { id: 'upholstery', name: 'Upholstery' },
  { id: 'hardware', name: 'Hardware' },
] as const;
export type FinishGroupId = (typeof FINISH_GROUPS)[number]['id'];

export interface Solid {
  // ...existing fields
  /** which finish group paints this part; none means it keeps its kind's look */
  finish?: FinishGroupId;
  /** how it moves in the finished view (§8.5) */
  motion?: Motion;
}
export interface Surface {
  // ...existing fields
  finish?: FinishGroupId;
}

export interface Recipe {
  // ...existing fields
  /**
   * Finishes, keyed by a finish group id or by a part id (a part id wins over its group).
   * Value: `<material>/<color>`, for example `paint/#2f4f4f`, `stain/walnut`, `factory/YZ`,
   * `vinyl-plank/vinyl`, `metal/black`. Leave a key out for the module's default.
   */
  finishes?: Record<string, string>;
}

export interface Contribution {
  // ...existing fields
  /** this module's default finish per group, when the recipe doesn't pick one */
  finishDefaults?: Partial<Record<FinishGroupId, string>>;
}
```

Why this shape:

- **Strings, like `swaps` and `modules`.** `sanitizeRecipe` already keeps string maps
  (`strings()`), the JSON stays small and readable, and it travels in a share link unchanged.
- **Group first, part override second.** "Paint all the cabinet fronts navy" is one key. "But the
  galley doors white" is one more key, `galley-door`. Part ids are the ids that already link 3D
  boxes, the cut list and the parts panel (CLAUDE.md), so they are stable.
- **Modules stay a framework.** A module only tags its solids with a group (`finish:
  'cabinet-fronts'`) and may give defaults. It never knows about colors, materials or prices. A
  new module that tags its parts gets finishes, prices and the finished look for free.
- **The exterior is just another group**, so "all the colors" live in one place. Its color must be
  a paint code from the van's list.

Resolution, in `src/finishes/resolve.ts` (pure, tested):

1. `recipe.finishes[part]`, if valid for the part's group;
2. else `recipe.finishes[group]`, if valid;
3. else the module's `finishDefaults[group]`;
4. else the material registry's default for the group.

"Valid" means: the material exists and fits the group; the color is a `#rrggbb` hex, a palette
id, a catalog item id in the material's catalog group, or (for `exterior`) a code in the van's
paint list. An invalid entry is ignored and counted (§9.4), never an error. Switching vans keeps
interior finishes and drops an exterior code the new van doesn't have.

## 5. Shopping list, budget and steps

A finish changes what you buy. A new compose stage, `applyFinishes` in `src/engine/finishes.ts`,
runs after every module's `settle` and before the steps are sorted, the same place the cut-list
lumber lines are added today. It:

1. **Measures area per (material, color)** from the solids and surfaces tagged with a group:
   - a thin panel (smallest side 1" or less) counts both faces and its edges;
   - lumber counts all four long faces;
   - a wall or ceiling ribbon counts its developed area along the curve;
   - a mattress counts its top, bottom and four sides, for a zipped cover.

   Every face is counted, hidden or not: sealing both faces of plywood in a van that sees damp is
   what the build already asks for ("seal every plywood part", `bunk.ts`).
2. **Turns area into quantity** with the material's sourced coverage, coats and waste, rounded up
   to whole units (quarts, gallons when cheaper, sheets, rolls, yards).
3. **Adds priced lines** from new catalog rows in `data/catalog-finish.csv` (ids unique across
   files, ADR-0008). Each material has a `Group` with several buying options, the best value as
   the default, preferred stores first: interior paint and primer (Home Depot, Lowe's, Amazon),
   stain, polyurethane (the existing `finish` row moves here or stays as the clear default),
   laminate sheets and contact cement, vinyl wrap rolls, carpet liner and spray adhesive, upholstery
   fabric by the yard. Rows carry `Price Status` and `Checked`; no invented prices or URLs.
4. **Replaces the fixed `finish` lot.** Galley, bunk and platform stop adding `{ item: 'finish',
   qty: 1 }`; the stage adds what the chosen finishes need instead. With every group on `clear`,
   the family build's total must stay within a few dollars of today's (task FV-04 says how close).
5. **Product finishes become swaps.** For `vinyl-plank`, `metal`, and a countertop species, the
   finish names a catalog item in the module's group. The stage treats it as a swap of that item
   (the same code path as `recipe.swaps`), and the finish wins if both are set. The Budget page's
   swap menu for that line writes the finish, so there is one source of truth.
6. **Adds steps** in the right phase, only when something needs them:

   | Step id | Phase, order | Needs | When | What |
   |---|---|---|---|---|
   | `wall-finish` | close, 45 | `wall-panels`, `ceiling-panels` | walls or ceiling not `natural` | Prime and paint, stain, or seal the panels while the van is empty. Liner: glue it before the trim. After the ceiling (40), before any furniture. |
   | `finish-parts` | furniture, 2 | `wall-finish` if present | any cabinet, counter or bed group not `natural` | Cut the cabinet, counter and bed parts from the cut list; sand, prime and finish them flat on sawhorses, every face and edge, before they go in the van. Laminate goes on here. |
   | `finish-touchup` | finish, 5 | the furniture steps present | same as `finish-parts` | Last coat, fill screw holes, hardware on. Before the mattresses (10). |

   Mattress covers extend the existing `mattresses` step with one instruction (`extend`). Floor
   color needs no step: the vinyl is already laid in `floor-vinyl`.

   Steps name their tools by id (`tools: ['roller', 'sander']`), so the Tools page lists them;
   new tools get rows in `data/catalog-tools-*.csv`.
7. **Parts panel and `describe`.** `describe(project, id)` gains `finish: { group, material,
   color, label }` and the finish's priced lines, so clicking a cabinet door shows "Doors and drawer
   fronts: paint, Navy" and the quart of paint with its store links.

Budget page: finish lines group under their step like any other line. Setup's what-if price deltas
(`src/components/whatIf.ts`) work for finishes too: each material choice shows how the build's
price changes.

## 6. The van's outside: paint and body

### 6.1 Paint colors per van

The maker's colors live in one file per model line, shared by every body of that line:
`src/vans/paints/ford-transit.ts`, later `mercedes-sprinter.ts`, `ram-promaster.ts`. A
`VanProfile` points at its list (`paints: FORD_TRANSIT_PAINTS`).

```ts
export interface Paint {
  /** the maker's paint code, e.g. Ford's two-character code */
  code: string;
  name: string;
  /** model years it was offered on this van, US market */
  years: [from: number, to: number];
  /** where the name and code were read */
  ref: string;
  /** display color, our approximation unless `hexRef` cites a published swatch */
  hex: string;
  hexSource: 'estimate' | 'swatch';
  hexRef?: string;
}
```

Rules (ADR-0010 applied to paint): every color has a code and a `ref`; a color whose code wasn't
found doesn't go in the list; the hex is an estimate unless a swatch value is cited. A test fails
on a paint with no code or no `ref`.

The research for the Ford Transit is in §6.3. The other makes are task FV-17.

### 6.2 Body dimensions

The profile describes the inside of the cargo area only. Drawing the outside needs a few more
numbers, as an optional `exterior` block on `VanProfile`, each a `NumDef` with a source:

| Key | Meaning | Where it comes from |
|---|---|---|
| `lengthOverall` | Bumper to bumper | Ford brochure / spec page (already gathered in `docs/vans/transit-lineup.md`: 235.5" for the 148" medium and high roof) |
| `heightOverall` | Ground to roof | same (several published values disagree; `transit-lineup.md` lists them) |
| `widthBody` | Body width without mirrors | Ford spec |
| `wheelbaseActual` | Axle to axle | Ford spec (nominal `wheelbase` is already in the profile) |
| `rearOverhang` | Rear axle to the rear body face | Ford spec or Body Builder Layout Book |
| `tireDiameter` | From the tire size on the door label | worked out from the size; source is the size |
| `hoodLength`, `windshieldRake`, `noseHeight` | The cab's rough shape | `estimate` with a note: drawn from photos, not published |

The rear axle sits at `wellStart + wellLength / 2` from the rear doors, which the profile already
has, so the wheels line up with the wheel tubs inside. A van with no `exterior` block draws a
plain box body from its interior numbers with a note that the outside is a guess.

Exterior options that aren't colors go in `values` with the owner `exterior`, reusing
`valuesFor`: `exterior.windows` (`cargo`, `slider-window`, `all-around`, the passenger van) and
`exterior.wheels` (`steel`, `alloy`). These are only looks.

### 6.3 Ford Transit paint colors

Researched on 2026-12-02. The most authoritative source is Ford's yearly Transit order guide (the
"Exterior Color / Code" table near the end, which also lists colors added and deleted each year).
Ford hosts the 2025 guide; the other years were read in dealer or blog copies of the same Ford
document. No hex values were collected: every display hex starts as `estimate`.

Sources:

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

| Color (Ford's name) | Code | US model years | Source | Confidence |
|---|---|---|---|---|
| Oxford White | YZ | 2020–2027 | G22–G27, B20 | Ford document |
| Race Red | PQ | 2020–2027 | G22–G27, B20 | Ford document |
| Agate Black Metallic | UM | 2020–2027 | G22–G27, B20 | Ford document |
| School Bus Yellow (fleet only) | BY | 2020–2027 | G22–G27, B20 | Ford document |
| Carbonized Gray Metallic | M7 | 2021–2027 | G22–G27 | Ford document; 2021 inferred (below) |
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
are not covered. Paint supplier pages mix in colors from other markets and models (for example
"Cinza Berlin"), so they are used only for a code whose name a Ford document gives, never as the
list of colors offered. The years matter: the picker shows every color with its years. Filtering by
the van's model year needs a year field the app doesn't have yet (§13).

Sprinter and ProMaster: only paint supplier pages were found, which mix markets, so their lists
wait for a maker's order guide (task FV-17). Leads: https://www.automotivetouchup.com/touch-up-paint/mercedes-benz/2023/sprinter/
and https://automotivetouchup.com/touch-up-paint/dodge/2023/promaster. Until then those vans have
an empty paint list: the picker says "No maker colors for this van yet", and the body is drawn in
a neutral gray that is not presented as a paint color.

## 7. Data flow

```
Recipe (finishes, swaps, values incl. exterior.*)
  └─ compose
       ├─ modules: solids/surfaces tagged with `finish`, `motion`; finishDefaults
       ├─ applyFinishes: areas → BOM lines (catalog-finish.csv), steps, swaps
       └─ Project (+ finishes: resolved per part)
            ├─ Build page: unchanged look (kind colors), finish shown in the click panel
            ├─ Budget, Tools, Parts: new lines, steps and tools appear by themselves
            └─ Van page (#van): finished parts in real colors + exterior shell
```

`Project` gains `finishes: Map<string, ResolvedFinish>` keyed by part id, so the view and
`describe` don't resolve twice.

## 8. The finished van view

### 8.1 Where it lives

A new page, **Van** (`#van`), lazy-loaded like the Build page, using the same scene code. The
Build page keeps its step-by-step look; a "See it finished" button on its last step, and a link in
the nav, open the Van page. Reasons for a page rather than a toggle on Build:

- Build's state (step, instruction, play, voice, labels, layers) means nothing in the finished
  view; mixing them makes both harder to follow.
- The finished view has its own controls (spots, walk, open/close, paint) and its own camera.
- A shared link opens straight into it (`#van`), which a Build-page toggle can't express cleanly.

Hash: `#van/<spot>/<selected part>`, for example `#van/galley/galley-door`. `analytics.ts` adds
`van` to `PAGES`, and `cleanUrl` keeps only `#van`.

### 8.2 What it shows

- Every solid and surface that is visible after the last step with the walls closed: the same rule
  the Build page applies at its last step (`visible(step, until)`, `closed`, no `layer` parts, no
  runs, wire ends only for sockets and lights). This becomes one pure selector,
  `finishedParts(project)` in `src/engine/finished.ts`, used by both pages and tested.
- Each part in its resolved finish (§4), with real colors that **don't** change with dark mode.
  The page background still follows the theme.
- No outlines (`Edges`) except on the hovered or selected part.
- The exterior shell (§8.3) in its paint color, with windows and wheels. The wall on the camera's
  side fades out as the Build page's layers do today (`CameraWatch`), so you can see in from
  outside; from inside, the whole body is drawn.
- The cab: two front seats and the dash as simple boxes, the 2nd-row bench (today a `future` box
  in `base.ts`) in its upholstery color.

### 8.3 The exterior model

**Decision: build the body procedurally from the profile's numbers, not from downloaded
models.**

| | Procedural shell from the profile | A low-poly model file per van shape |
|---|---|---|
| Fits every van in `src/vans/` | Yes, from its numbers; ProMaster and Sprinter get their own nose numbers | Only vans someone found or made a model for; 16 profiles today |
| Matches the interior | Exactly: same wall curve (`g.halfAt`), wheel tubs, door openings | Has to be scaled and aligned by hand, and drifts when a profile number changes |
| Licensing | None: we write it | Paid marketplaces forbid it (below). CC0/CC-BY models are allowed, but none found is a high-roof Transit |
| Trademarks | No badges, no logos; a generic van in the right proportions | Branded models carry the maker's trade dress; licenses grant no trademark rights |
| Size and phones | A few thousand triangles, one or two draw calls | The closest free Transit found is 31.1k triangles; needs Draco or Meshopt |
| Looks | Boxy but recognizable: high roof, sloped hood, windshield, windows, wheels | Better, if a good one existed |

What the licenses say (read 2026-12-02):

- **CGTrader** royalty-free license, §21A.6: "The resale or redistribution by the Buyer of any
  Product … is expressly prohibited", and §21A.3 asks software to prevent end users "from gaining
  access to the Product". A model in a public repo and a public website breaks both.
  https://www.cgtrader.com/pages/terms-and-conditions
- **TurboSquid** license: "Giving away the 3D Model file itself is not allowed"
  (https://blog.turbosquid.com/turbosquid-3d-model-license/). Ford models "require approval from
  Ford for any type of use"
  (https://www.turbosquid.com/help/en/articles/9937458-ford-license-restrictions), and brand
  responsibility "applies equally whether you license a 3D model or create it yourself"
  (https://www.turbosquid.com/help/en/articles/9937426-associated-brands-information).
- **Sketchfab** Editorial license: assets "cannot be used for any commercial or promotional use"
  (https://sketchfab.com/licenses).
- **CC BY 4.0** §2(b)(2): "Patent and trademark rights are not licensed under this Public
  License." https://creativecommons.org/licenses/by/4.0/legalcode.en
- Free candidates seen: "Low-poly ford tranzit" on Sketchfab, CC BY 4.0, 31.1k triangles, not a
  high roof (https://sketchfab.com/3d-models/low-poly-ford-tranzit-3cc80c11c06a4eebb6f87c9f6a6e1f74);
  generic vans on Poly Pizza, CC BY 3.0 (https://poly.pizza/m/BbRojf2v3H); Kenney's Car Kit is CC0
  (https://kenney.nl/assets/car-kit) but its vans weren't checked.

So the shell is generic and unbadged, and the brand name only describes it ("Ford Transit 148
high roof"), as the app does today. If a better look is wanted later, the only models we can
commit are CC0 or CC-BY ones, credited in `public/models/LICENSES.md`, compressed with Meshopt or
Draco (three.js `GLTFLoader.setMeshoptDecoder` / `setDRACOLoader`,
https://threejs.org/docs/pages/GLTFLoader.html; drei `useGLTF`,
https://drei.docs.pmnd.rs/loaders/gltf-use-gltf), loaded only on the Van page, and aligned to
the profile by a test. That is an open question (§13), not part of this plan.

How the shell is built (`src/scene/exterior.ts`, a pure function from `Geo` and the exterior
numbers to `BufferGeometry` pieces, so it can be tested without WebGL):

- **Body:** the wall cross-section the interior already uses (`g.halfAt(h)`), pushed out by the
  wall cavity and the skin, swept from the rear body face to the B pillar. Rounded rear corners
  with a few segments.
- **Cab:** a tapered prism from the B pillar forward: windshield rake, hood, bumper.
- **Openings:** rear doors (two leaves, hinged at the outer edges), sliding door on the passenger
  side at `slideRear` and `slideWidth`, front doors. Drawn as separate pieces so they can open.
- **Glass:** windshield, front door windows, and the windows `exterior.windows` asks for, as one
  dark translucent material.
- **Wheels:** cylinders of `tireDiameter`, 16 to 24 segments, at the rear axle and the front axle
  (`wheelbaseActual` ahead). Tire plus a rim in the `exterior.wheels` style.
- **Lights and bumpers:** flat boxes, no detail.
- **Budget:** at most 8,000 triangles and at most 8 draw calls for the whole exterior (one per
  material: paint, glass, tire, rim, trim, lights).

### 8.4 Moving around

- **Orbit** (today's `OrbitControls`) from outside, with a ground plane and a soft shadow blob
  under the van.
- **Spots:** buttons that move the camera to a point and a look-at target, computed in
  `src/engine/spots.ts` from the project (`layout(project)` footprints, `g.zone`, `g.shell`), never
  hard-coded inches in the view (CLAUDE.md):

  | Spot | Eye | Looks at |
  |---|---|---|
  | `outside` | 3/4 front, passenger side | the van |
  | `rear` | behind the van, rear doors open | the bed and slab |
  | `slider` | outside the sliding door, door open | the galley across the aisle |
  | `bed` | lying on the lower bed, head end | the ceiling and the bunk |
  | `bunk` | on the bunk (bunk builds) | the cabinets |
  | `bench` | seated on the 2nd-row bench | the beds and the TV |
  | `galley` | standing at the galley | the counter |
  | `top` | above, roof cut away | the floor plan |

  Eye heights (seated, standing, lying) are `design` values in `spots.ts`, capped below the
  ceiling. A spot whose footprint isn't in the build (no galley) isn't offered.
- **Walk:** a first-person mode inside the van. Desktop: drag to look, WASD or arrow keys to move.
  Phone: drag to look, tap the floor to walk there. Movement stays inside the floor and out of
  every footprint from `layout(project)`, so you can't walk through the galley. Eye height is the
  standing height, or lower under the bunk. Leaving walk mode returns to orbit at the same spot.

### 8.5 Interaction

Moving parts get a `motion` on their solids, set by the module that draws them:

```ts
export type Motion =
  | { group: string; kind: 'slide'; along: 'x' | 'h' | 'd'; by: number }          // a drawer
  | { group: string; kind: 'hinge'; axis: 'x' | 'h' | 'd'; at: Pt; deg: number }; // a door, the TV
```

`group` ties together the parts that move as one (a drawer box and its front:
`galley-drawer-3`). The renderer wraps a group's boxes in a `<group>` and animates its position
or rotation about `at`, so opening one drawer doesn't recompose anything. The Build page keeps
its "Slab and drawer out" checkbox, which still composes with `open`.

| Thing | How | Who sets it |
|---|---|---|
| Galley drawers and doors | click to open or close one; "Open all" | galley |
| Overhead cabinet doors | flip up on a hinge at the top | storage (today drawn flipped when `ctx.open`) |
| Under-bed drawers, slab | slide out the rear | underbed |
| Bunk | the existing slider, which recomposes with `t` (checks depend on it) | bunk |
| TV | flips down from the ceiling, hinge at the mount | media (today drawn down only) |
| Rear and sliding doors | open from the spots, or click | exterior shell |
| 2nd-row bench fold | only if the owner says what the factory bench does (§13) | base |

Clicking a part opens the same panel as the Build page: what it is, its finish (group, material,
color), its size, the step that builds it, and its priced lines with store links (`describe`,
`LineRow`). "Change finish" in that panel sets a part override (§4.3), unless read-only.

### 8.6 Flat colors first, textures later

- **First:** flat colors with per-material roughness and metalness, one hemisphere light, two
  directional lights, and a small generated environment for the paint's reflections (drei
  `Environment` presets download an HDR file; three.js's `RoomEnvironment` is built in code). No
  shadows except a blob under the van.
- **Later (FV-15):** small tiling textures for wood grain, fabric, carpet liner and the floor,
  from CC0 libraries: Poly Haven ("Our assets are all licensed as CC0",
  https://polyhaven.com/license) or ambientCG. 512 or 1,024 px, WebP or KTX2, at most 1.5 MB in
  all, loaded only on the Van page, with a "Simple colors" switch for slow phones.

### 8.7 Performance budget

PlayCanvas's guideline is "100-200 draw calls is a rough target for low end mobile devices"
(https://developer.playcanvas.com/user-manual/optimization/guidelines/). three.js publishes no
budget. Discover three.js advises fewer draw calls and capping the pixel ratio on mobile
(https://discoverthreejs.com/tips-and-tricks/). The Van page's budget, for the family build at
phone size (390 x 844):

| Measure | Budget |
|---|---|
| Draw calls, interior and exterior | 150 or fewer |
| Triangles | 150,000 or fewer |
| Exterior shell | 8,000 triangles, 8 draw calls |
| Device pixel ratio | capped at 2 |
| Textures (when added) | 1.5 MB download, 1,024 px max |
| Frame loop | `demand`, as today: no frames while nothing moves |
| JavaScript | the Van page is its own lazy chunk; three.js stays out of the first load |

How the interior gets there: static finished parts are **batched by material**, one
`InstancedMesh` of a unit box per material, each instance scaled and placed from its `Solid`.
Raycasting an `InstancedMesh` returns `instanceId`, which maps back to the part id for clicks.
Parts with a `motion` are drawn on their own so they can move. The family build's 285 solids
become a few dozen draw calls. Batching is a pure function (`batches(finishedParts, finishes)` in
`src/scene/batch.ts`), so its count is tested in CI.

### 8.8 Testing the 3D work

CI runs `npm test`, `typecheck` and `build`, with no browser. So every piece that can be pure is:

- `finishedParts(project)`: what shows; no marks, deadener, insulation or runs; every sample.
- `resolveFinish`, the area measures, quantities, and step placement (vitest).
- `exteriorGeometry(geo, exterior)`: triangle count under budget; the body contains every interior
  solid; wheels centered on the wheel tubs; doors line up with `slideRear`/`slideWidth` and the
  rear opening; works for every van in `VANS`.
- `spots(project)`: every eye inside the shell, above the floor, below the ceiling, outside every
  solid; one per expected footprint.
- `batches(...)`: draw calls for every sample build under budget.
- `motion`: a drawer slid fully out stays inside `g.shell` width plus the aisle; hinge angles in
  range.

By eye, through `npm run shots` (CLAUDE.md: legibility is the acceptance test): the script gains
Van page shots, `v-outside`, `v-rear`, `v-slider`, `v-bed`, `v-bench`, `v-galley`, `v-top`, at
desktop and at phone size, through `scripts/shot3d.mjs`. In dev only, the page exposes
`window.__vanStats` (renderer `info.render.calls` and `triangles`); `shot3d.mjs` prints them next to
each shot, so a PR shows its numbers against §8.7.

## 9. Sharing a complete build

### 9.1 What a link carries

Today's v1 link has the name, van, modules, values and spare money, and drops `swaps` and `done`.
**Version 2** carries everything that describes the build:

```json
{ "v": 2, "name": "...", "van": "...", "modules": {}, "values": {}, "contingency": 12,
  "swaps": {}, "finishes": {}, "done": [] }
```

- `values` already carries `exterior.windows`, `exterior.wheels` and every changed dimension.
- `finishes` carries every color, the exterior paint included.
- `swaps` carries the store items picked on the Budget and Build pages.
- `done` is sent only when "Include my progress" is ticked next to "Copy share link"; off by
  default. The friend sees the ticks read-only.
- Keys are left out when empty, so a build with no choices makes the same short link as before.

### 9.2 How long links get

Measured with the family build (throwaway probe, base64url of the JSON):

| Payload | Characters in the hash |
|---|---|
| v1 today | 968 |
| v2, 11 group finishes and 10 swaps | 1,887 |
| v2, 11 groups, 20 part overrides, 30 swaps, all 58 steps done | 4,528 |
| the same, deflated before base64 | 1,522 |

Chrome "limits URLs to a maximum length of 2MB"
(https://chromium.googlesource.com/chromium/src/+/main/docs/security/url_display_guidelines/url_display_guidelines.md),
and the hash never reaches the server, so the server sets no limit. The app's own cap is
`MAX_PAYLOAD`, 16,000 characters. A heavy v2 build uses under a third of it, so **v2 is plain
base64url JSON, no compression**: `decodeShare` stays synchronous and needs no new dependency.

A share link is right for most builds. A **saved build** (`#open/<id>`, PR #45, AE-06 and AE-12)
is the answer when:

- the hash would pass 8,000 characters. That threshold is a design choice, half of
  `MAX_PAYLOAD`, not a measured limit of any chat app; it is there because very long links are
  awkward to paste and some apps wrap them. Setup then says "This link is long. Save the build to your account for a
  short link." Past `MAX_PAYLOAD`, the link button is disabled with that message;
- you want the friend to see your later changes: a link is a snapshot, a saved public build
  updates;
- you want a social preview (§9.6).

Without the backend (AE-14 not live), every build still shares by hash; only builds past
`MAX_PAYLOAD` can't, and none comes close today.

### 9.3 The friend's view

- A `#share/…` link opens the **Van page** (`#van/outside`), not Setup, with the existing
  read-only banner. The banner gains "See the steps" (Build) next to "Use this build" and "Back to
  my build". `#open/<id>` (AE-12) opens the same way.
- Read-only means what it means today (`readOnly`, `previewing` in `App.tsx`): no edits, no
  swaps, no finish changes, no progress ticks. Opening drawers, the bunk slider, spots and walk
  mode all work, because they don't change the build.
- "Use this build" replaces the local build after the confirm, as today. Signed in, "Save a copy
  to my builds" (AE-12's button) copies it to the account; the copy keeps finishes and swaps,
  and drops `done` (AE-06 rule).
- If some finishes in the link aren't known here (a catalog row or paint was removed), the build
  opens with defaults for those and a one-line notice: "2 colors in this build aren't available
  here, so they use the defaults."

### 9.4 Versions and old links

- `share.ts` keeps `VERSION = 1` decoding forever. v1 links are frozen as test fixtures (real
  hashes made today), so a later change can't break them.
- A new `src/engine/migrate.ts` turns any older recipe into the current shape: v1 has no
  `finishes`, so it gets module defaults, which look like today's wood and white. `sanitizeRecipe`
  (localStorage, pasted JSON), `decodeShare`, and the server's `parseRecipe` (AE-05) all call it.
- A link with `v` newer than the app says: "This link was made by a newer version of the
  workbench. Reload the page." (The static site may be cached.)
- Unknown finish keys, materials, colors and paint codes are dropped and counted, never fatal.
  Unknown vans and modules stay fatal, as today.
- `Recipe` gets no version field: the share payload's `v` is the link format, and the recipe is
  kept forward-compatible by `sanitizeRecipe` dropping what it doesn't know.

### 9.5 Saved builds must carry finishes (PR #45)

PR #45's server validation (spec §6 step 2, task AE-05) **drops unknown top-level keys**, so a
saved build would lose its `finishes` unless the zod shape knows them. Task FV-14 adds to
`server/src/recipe.ts`: `finishes`, an object of at most 300 entries, keys a group id or a
part-id pattern (`^[a-z0-9-]{1,64}$`), values `^[a-z-]{1,24}/[A-Za-z0-9#-]{1,64}$`. `checkRecipe`
(`src/engine/validate.ts`) checks materials and groups against the registry and drops what it
doesn't know, as in §9.4. The 64 KB cap is far away (§9.2). Explore cards (AE-12) can show the
exterior color as a swatch, from the stored recipe.

### 9.6 Social preview images

A hash link can't have its own preview: the part after `#` never reaches the server, so link
unfurlers only see the site's generic tags. Only a **public saved build** can, and only with
server work:

- When a build is made public (AE-11), the browser renders the Van page's `outside` spot at
  1200 x 630 and uploads a PNG (`PUT /api/projects/:id/preview`, at most 300 KB, owner only).
- The server serves `/b/<id>`: a tiny HTML page with `og:title` (the build name), `og:image` (the
  PNG) and a redirect to `/#open/<id>`. Caddy routes `/b/*` to the API.
- Private builds and deleted builds have no image; deleting the build deletes the image.

This needs AE-06, AE-07 and AE-14 live, and new storage on the server. It is useful only if
people share in chats that unfurl links. It is the last task (FV-18) and an open question.

## 10. Privacy and analytics

- **No build contents to analytics.** No colors, hex values, paint codes, finish keys, part
  overrides, names, or the share payload. The share hash already never reaches GA4 (`cleanUrl`);
  a test proves the same for a v2 link and for `#van/<spot>/<part>`.
- New events carry fixed ids only, like `module_changed` does today:

  | Event | When | Params |
  |---|---|---|
  | `finish_changed` | A finish is picked on Setup or the Van page | `group`, `material` (no color) |
  | `van_view_opened` | The Van page opens | `from`: `nav`, `build`, `share`, `open` |
  | `van_spot` | A spot is picked | `spot` |
  | `walk_started` | Walk mode starts | |
  | `part_opened` | A drawer, door or the TV is opened | `kind`: `drawer`, `door`, `tv`, `vehicle-door` |
  | `share` (existing) | Copy share link | adds `progress`: `yes` or `no` |

  The README "Analytics" table gets each row in the same PR as the event.
- `done` leaves the browser only when the person ticks "Include my progress".
- The social image (§9.6) is uploaded only for builds the owner made public, and deleted with them.

## 11. UI changes

| Where | Change | Files |
|---|---|---|
| Setup | A new fold, "Colors and finishes", after the module groups: one row per finish group used by this build, a material select and a swatch row plus a color picker; "Per part" lists overrides with a remove button; the exterior row is a select of the van's paints, with code and years. Each choice shows its price change. | `src/pages/SetupPage.tsx` (one `FoldDef`), new `src/components/FinishPicker.tsx` |
| Setup, share fold | "Include my progress" checkbox; the long-link notice; the guide text no longer says swaps are left out. | `src/pages/SetupPage.tsx` |
| Nav | "Van" page link | `src/App.tsx` `PAGES` |
| Van page | Canvas, spots bar, walk button, "Open all", bunk slider, selected-part panel with finish and buy links | new `src/pages/VanPage.tsx`, `src/scene/Finished.tsx`, `src/scene/Exterior.tsx`, `src/scene/Walk.tsx` |
| Build page | "See it finished" on the last step; the click panel shows the part's finish | `src/pages/BuildPage.tsx` |
| Budget | Finish lines; the swap menu for a product finish writes the finish | `src/pages/BudgetPage.tsx`, `src/components/Buy.tsx` |
| Banner | Shared builds open on the Van page; "See the steps" | `src/App.tsx` |

## 12. Risks

| Risk | What we do |
|---|---|
| Coverage numbers or fabric widths invented by an agent | `NumDef` with `source` and `ref`, a test that `spec` has a `ref`, reviewers check the URL |
| Factory paint hex looks wrong | `hexSource: 'estimate'` shown as "approximate color" in the picker; the code and name are what count |
| The finished view is slow on phones | Budgets in §8.7, batching, stats printed by `shot3d.mjs`, simple-colors switch |
| The procedural shell looks like a toy | Accept for v1; a CC0/CC-BY model is the later option (§8.3, §13) |
| Saved builds lose finishes | FV-14 before AE-11 ships, or in the same release |
| Old links break | Frozen v1 fixtures; migration tests |
| `finish-parts` overlaps module steps that also say "cut" | FV-04 rewords those steps when a finish is on ("cut in Finish the parts") and a test checks every `show` token still resolves |
| Totals jump when the fixed `finish` lot is replaced | FV-04 compares the family build before and after and documents the difference in the PR |
| Trade dress | Generic, unbadged shell; brand names only describe the van |

## 13. Open questions for the owner

1. **A page or a mode?** The plan adds a "Van" page and keeps Build as it is. Would you rather
   have a "Finished" switch on the Build page?
2. **Exterior look.** Is a clean, boxy, unbadged van in the right proportions and paint good
   enough, or do you want a nicer model later (CC0/CC-BY only, so likely made for us)?
3. **Which finishes matter most to you?** The plan starts with paint, stain and clear for
   cabinets and walls, the floor product and the exterior color. Laminate, vinyl wrap, carpet
   liner and fabric come after. Change the order?
4. **Your bench.** "Fold the bench" needs to know what the factory 2nd-row bench in your van does
   (fold flat, flip, remove). Until then it is drawn fixed.
5. **Progress in links.** Off by default, with a checkbox. Fine?
6. **Social previews.** Worth a server feature (§9.6), or skip it?
7. **Walk mode on phones.** Tap-to-walk, or only the preset spots on phones?
8. **Your van's color and year.** Which color and model year is it? The family sample can start
   in that color. Should builds get a model-year field, so the picker only shows that year's
   colors?

## 14. Phasing: what ships first

| Phase | Tasks | You get |
|---|---|---|
| 1. Finishes in the build | FV-01 to FV-06 | Pick paint, stain or clear for every group and the Transit's color; the shopping list, budget and steps follow; links carry everything |
| 2. The finished van | FV-07 to FV-11 | The Van page: real colors, the van body in its paint, spots, click for finish and price, fast on phones; shared links open into it |
| 3. Interaction | FV-12, FV-13 | Open drawers, doors and the TV, walk through |
| 4. Saved builds and more | FV-14 to FV-17 | Saved builds keep finishes (with PR #45); textures; laminate, wrap, liner, fabric; Sprinter and ProMaster paints and bodies |
| 5. Optional | FV-18 | Social preview images for public builds |

Phase 1 is the most value for the least risk: it is all engine and Setup work, testable in CI,
and it is what makes a shared link carry "all the colors, everything painted, all the items
selected". Phase 2 is what makes it worth showing a friend.
