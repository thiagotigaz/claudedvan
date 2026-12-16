# Spec: drawings for every build, readable on a phone

**Status:** Approved by the owner — 2026-12-16 (all recommendations). Decision record:
[ADR-0031](../adrs/0031-drawings-from-the-model.md). Tasks:
[drawings-everywhere-tasks.md](drawings-everywhere-tasks.md). Related plans:
[print-binder.md](print-binder.md) (PB-10 prints the drawings) and
[moving-parts.md](moving-parts.md) (`elevation()`, `placed()`).

**In short.** The Drawings page draws one bed, the lower bed with a lifting bunk, and nothing
else. Four of the eight sample builds, every couple build among them (Sprinter and ProMaster
included), get an empty page. Yet Drawings is one of the four phone tabs. Even the family build has
no drawing of its galley, bathroom or overhead cabinets, though the cut list lists their parts. On a
phone, the drawings that do exist can't be read: a view opens zoomed into a fragment with its labels
cut off, and "Fit" shows the whole drawing with text about 4 px tall.

This plan does three things:
1. Every build gets drawings. The bed's hand-made views stay, and are split so the platform bed
   uses them too (#87). Every other furniture module gets sheets generated from its 3D parts, with
   dimensions and labels placed by code.
2. On phones, labels become numbered markers in the drawing's margin, with a list of what each
   number is below the drawing. A tap zooms to the part, so text is never under 11 px.
3. One registry of drawings feeds the page, the phone tab and the print binder.

Found in the project review of 2026-12-14. The owner picked this plan the same day.

## 1. Goals

- **Every sample build has drawings** of each piece of furniture it builds. A build with none (bare
  van, nothing built yet) says so, and the Drawings tab shows only then.
- **Readable at 390 px.** No text under 11 px on screen at the zoom a view opens at. No label cut
  off by the screen edge. Legibility is the acceptance test (CLAUDE.md).
- **Built from the model.** Sizes come from the composed project (solids, `g`, the cut list), never
  hand-typed in a view (CLAUDE.md: dimensions come from a van profile or a module option).
- **The drawings agree with the cut list.** A part labelled on a drawing has the same name and size
  as its cut-list row.
- **A new module gets drawings without a new view file.** It can add named dimensions and notes as
  data.
- **The binder prints the same drawings** (PB-10, #165).

## 2. Non-goals

- Drawings of the van itself (body, paint). That's the walk-around Van page idea (#179).
- Drawing moving parts open. Drawings show everything closed; `placed()` comes later (moving-parts
  §10).
- Exploded views, hidden lines, section cuts of furniture, and joinery details (pocket screws,
  dados). The bed keeps its two cuts (Corner and Floor) because they already exist.
- Wiring and plumbing on drawings: the Wiring page and the 3D layers (#340) cover them.
- Editing a build from a drawing.

## 3. What exists today

- **The page.** `src/pages/DrawingsPage.tsx:12-53` lists five views: Side, Rear, Top
  (`PlanView`), Corner detail and Floor. Each exports `bounds(g)`, `MIN_TEXT` and `focus(g)`.
  "Drawings exist" is a hard-coded `recipe.modules.bed === 'bunk-over-bed'` (`:73`). Under-bed
  storage is drawn only for `slab-drawers` (`:74`). The Parts panel lists every part of the build,
  drawn or not (`:90-94`).
- **The views read only `g`** (from `src/model/derive.ts`) and the `STOCK` constants
  (`src/views/types.ts:21-26`), never `project.solids`. Callouts are placed by hand in a margin
  column with leader lines (`src/draw/prims.tsx:196-222`; `SideView.tsx:36-47`). Height ladders
  (`Levels`, `prims.tsx:166-187`) and dimension labels ("26 1/2" clear") are written per view. The
  margins take about half of the side view's 162" width (`SideView.tsx:8-15`).
- **Text is sized in inches** and scaled by `ScaleCtx`. On phones (≤ 700 px) `Sheet.tsx:64-74`
  opens a view zoomed until its `MIN_TEXT` is 11 px (`startView.ts`), centred on the bed.
- **Measured at 390 × 844** (drawing box 390 × 506, 2026-12-14):

  | View | At start: px per inch, labels fully on screen | At Fit: px per inch, text size |
  |---|---|---|
  | Side | 8.5, 3 of 45 | 2.41, 3.1–4.1 px |
  | Rear | 7.3, 0 of 33 | 2.45, 3.7–4.2 px |
  | Top | 7.3, 0 of 21 | 2.62, 3.9–4.5 px |
  | Corner | 56, 2 of 13 | 16.6, 3.2–3.7 px |
  | Floor | 98, 1 of 10 | 31, 3.5–3.9 px |

  11 px text in inches needs about 7.3 px per inch, so a phone shows only about 53" of drawing at
  that size. The margin labels sit 40"+ from their parts, so any close-up loses them.
- **What already projects solids:**
  - `layout()` (`src/engine/layout.ts`) makes the plan of areas that Setup's floor plan draws. Only
    things starting below 30" count, so overhead cabinets are left out.
  - `elevation(project, 'rear')` (`src/engine/elevation.ts:60`), from the moving-parts plan, is a
    rear view that draws nearer boxes over further ones.
  - Both are in the shell bundle already.
- **How good the solids are, per module:**
  - The galley is one box per panel, which projects well.
  - The overhead cabinets are three stacked slices approximating the wall curve; dividers and end
    panels are not solids.
  - The toilet cabinet is one box, and the wet bath has no cut-list rows at all.
  - Parts with no solid (pegs, slides, rope) can't be projected.
  - Solids link to cut-list rows by part id; `PartRow.size` is a ready-made string.
- **Sizes:**
  - The Drawings lazy chunk is 10.4 of 25 KB gzip.
  - CSS is 12.5 of 13 KB. After #474, a lazy page's own CSS counts in its own line.
- **Open issues that touch this:**
  - #87, platform bed drawings: closed by DE-02.
  - #408, Top view drawers on cupboard sides: fix it before or in DE-02.
  - #165 (PB-10) and #158 (PB-03): print, and the print checker.
  - #468, item 4: Floor view foam colour.
  - #151: negative geometry; a generated view must never draw a negative box.

## 4. What a build gets: sheets and the registry

A **sheet** is one titled set of views of one thing, as on a paper plan: "Galley counter: from the
aisle, from above, from the end". A build's drawings are a list of sheets:

1. **The whole van** (DE-09): from above and from the driver side, every furniture module as an
   outline with its name and overall size. This is the first sheet, so every build has at least
   one.
2. **One sheet per furniture module.** Bed, under-bed storage, galley, overhead cabinets, bathroom,
   bench and tanks, in build order.

```ts
// src/engine/drawings.ts (new, pure)
interface SheetRef {
  id: string;            // 'bed', 'galley-build', 'overview', …
  title: string;         // "Galley counter"
  module?: string;       // the module id it draws
  views: ViewRef[];      // 1–3
}
interface ViewRef {
  id: 'side' | 'rear' | 'top' | 'end' | 'aisle' | 'corner' | 'floor';
  label: string;         // "From the aisle"
  kind: 'curated' | 'generated';
}
drawingsFor(project: Project): SheetRef[]
```

- **Curated views** are today's hand-made React views, registered by module id. The bed's five
  views are curated. DE-02 splits them into lower-bed layers and bunk layers, so `platform-bed` uses
  the lower-bed set (Side, Rear, Top, Floor) and `bunk-over-bed` adds the bunk, as today.
- **Generated views** come from §5, for every other module that adds solids in the furniture
  phase.
- `drawingsFor` decides "drawings exist": the page, the phone tab (§6.4) and PB-10 all read it, and
  nothing checks module ids by hand any more.
- The hash stays `#drawings/<view>`, and becomes `#drawings/<sheet>/<view>`. Old
  `#drawings/side` links open the bed sheet's Side view.

## 5. Generated views

```ts
// src/engine/sheet.ts (new, pure)
generatedSheet(project: Project, module: string): Sheet
interface Sheet {
  views: View[];
}
interface View {
  id: ViewRef['id'];
  bounds: Box2;          // inches, y up
  shapes: Shape[];       // boxes projected from solids, nearest first
  dims: Dim[];           // dimension lines, placed
  labels: Label[];       // numbered markers and what each is
}
```

1. **Projection.** Take the module's solids (`solid.module === id`, closed, `placed()` at 0) and
   project them orthographically:
   - top: x across, d along;
   - side or aisle: d along, h up, seen from the open side of the van;
   - end: x across, h up.

   Each box becomes a rectangle, filled by material, as the bed views fill them today. Nearer boxes
   draw over further ones, as `elevation()` does. The van outline comes from `g.shell` and
   `g.halfAt`, so the wall curve shows behind the overhead cabinets.
2. **Dimensions.**
   - **Overall:** width, depth and height of the module, always.
   - **One chain along the longest edge** of each view, through the edges of its boxes, merged when
     two edges are under 1" apart.
   - **A height ladder** at the side, from `project.info` levels for that module (counter top, deck
     top, shelf), named as the module names them.
   - **At most 8 dimensions per view.** A module's curated data (step 3) picks which, when there
     are more.
3. **Curated data, optional.** A module may add `drawing` to its contribution:
   `{ dims?: NamedDim[], levels?: NamedLevel[], notes?: string[], hide?: string[] }`. This holds
   named dimensions ("Sink cut-out, 22" from the end") and notes, plus parts to leave out. Without
   it, the module still gets the generated defaults.
4. **Labels.** One marker per part id (not per box), numbered in build order. The list (§6) gives
   the part's name and its cut-list size, read from `PartRow` by part id, so the drawing and the cut
   list can't disagree.
5. **No bad geometry.** A view with a box of negative or zero size, or a part outside the van
   outline, shows no drawing. It shows the failing check instead: "This galley doesn't fit; see
   Checks".

**Modules that need work first (in their own tasks):**
- **Overhead cabinets:** their dividers and end panels become solids.
- **Toilet cabinet and wet bath:** they get panel solids and cut-list rows.
- **Parts with no solid** (slides, pegs, rope) aren't drawn. They appear in the list with "not
  drawn".

## 6. On a phone

### 6.1 Numbered markers and the list

On screens ≤ 700 px:
- A view's labels become **numbered markers**: a circle with its number, 22 px, in screen pixels,
  that doesn't scale with zoom (ADR-0031). It sits in the margin column where the label would be,
  with the same leader line.
- **Below the drawing, an HTML list:** number, part name, cut-list size, and the height ladder as
  rows ("Counter top: 36"").
- **Linework and dimension text stay in inches** and scale with zoom, as today.

On desktop the views stay as they are: full labels, in inches.

### 6.2 Opening zoom and tap-to-zoom

- A view opens at Fit (the whole view in the box). Every marker can be read, because it is in
  pixels.
- **A tap on a marker or a list row zooms to that part.** The zoom puts the part's dimension text
  at 11 px or more, and the part's row stays highlighted. "Fit" goes back.
- **Pinch and two-finger pan** work as they do today; one finger scrolls the page.

### 6.3 Text size bar

At the zoom a view opens at, nothing on screen is under 11 px: markers are 22 px; dimension text
that would be under 11 px is hidden at that zoom and shows once you zoom in. A test checks this for
every view of every sample at 390 px (DE-04).

### 6.4 The tab

Drawings stays a phone tab when `drawingsFor(project)` lists any sheet. With this plan every
sample has one, the overview at least. A build with no furniture yet shows "Nothing to draw yet:
pick a bed or a galley on Setup", with a button to Setup.

## 7. Print

PB-10 (#165) prints the sheets from `drawingsFor`, one turned Letter page per view. Generated views
must pass the PB-03 checker (#158): no text under 8 pt, no overlaps, fills told apart in grayscale.
On paper the full labels print, not markers. PB-10's issue text changes in DE-01 so it reads the
registry instead of "bunk builds only".

## 8. Accessibility

Each view is an SVG with `role="img"` and an `aria-label` naming the sheet and view. The list
under it is real HTML, so screen readers read the parts, sizes and levels. Markers are buttons
with labels ("3: Galley side panel, 23 1/4 x 34 1/2").

## 9. Size

The Drawings chunk stays under its 25 KB lazy budget, JS plus its own CSS (after #474). The
projection and layout code is pure TypeScript with no new dependency. If DE-04 puts the chunk
over 20 KB, it stops and says so in the PR.

## 10. Risks

| Risk | Mitigation |
|---|---|
| Generated views come out cluttered, and the owner rejected an unreadable drawing before | At most 8 dimensions per view; markers instead of labels on phones; a test like `compose.test` composes every module on every van and fails on overlapping text, text under the bar, or a negative box (DE-04); shots of every sheet in every PR |
| Some solids are too rough to draw (cabinets, bathroom) | Those modules get solids and cut-list rows first, in their own tasks (DE-07, DE-08) |
| Splitting the bed views breaks the bunk drawings | DE-02 has shots of all five bed views before and after, at 1400 and 390 px, for the family build |
| Pixel-sized markers break the "text in inches" rule | ADR-0031 limits the exception to markers on phones; everything else stays in inches |
| The registry and the binder drift apart | PB-10 reads `drawingsFor`, and DE-01 rewrites its issue |

## 11. Decisions

The owner took every recommendation on 2026-12-16: 1A, 2A, 3A, 4A, 5A.

1. **How drawings are made.**
   - **A (recommended):** a hybrid. The bed keeps its hand-made views; every other module's are
     generated from its 3D parts, and modules can add named dimensions and notes as data.
   - B: hand-drawn views for each module, about 7 modules × 3 views, and every new module needs its
     own.
   - C: generated only, retiring the bed views.
2. **Phone labels.**
   - **A (recommended):** numbered markers in screen pixels, with a list under the drawing and
     tap-to-zoom (ADR-0031). The rest stays in inches, and 11 px at 390 px is the bar.
   - B: every label at a fixed pixel size, a wider exception to the inch rule.
   - C: keep inches, open zoomed in (as today).
3. **Order of work.**
   - **A (recommended):** first the registry, the platform bed and the phone markers (DE-01 to
     DE-03), so every couple build has drawings. Then the generator with under-bed storage, then the
     galley, overhead cabinets and bathroom, then the overview.
   - B: the generator first, for all modules at once.
4. **What a sheet is.**
   - **A (recommended):** a whole-van overview sheet first, then one sheet per furniture module.
   - B: per-module sheets only.
   - C: the overview only.
5. **The binder.**
   - **A (recommended):** PB-10 prints the registry's sheets, one turned page per view.
   - B: PB-10 ships for bunk builds first, and this plan extends it later.
