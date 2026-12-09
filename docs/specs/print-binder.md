# Print the binder: the build on paper

**Status:** Approved by the owner — 2026-12-03. Tasks: [`print-binder-tasks.md`](print-binder-tasks.md).
Decision: [ADR-0022](../adrs/0022-print-binder.md). Issue: #97.

The owner wants the build on paper, for the garage wall and the store: the shopping list by
store, the cut list, the tools, the steps with their pictures, the wiring runs and the drawings.
The offline garage app (#95) is parked, so a printed binder, or a PDF saved on the phone, is how
the build goes into the garage. It is the browser's own print, with a print page and print CSS: no
PDF library and no server (ADR-0022).

## 1. Stories

- **Garage wall.** I print the whole build once from my laptop, punch it, and put it in a binder.
  I tape the drawing of the bed and the cut list to the wall. I can read every number from arm's
  length.
- **At the store.** I print only the shopping list, or save it as a PDF on my phone. It's grouped
  by store, with a box to tick per line, the quantity, and the store's item number where the
  store has one.
- **One phase at a time.** Before a weekend of rough-in, I print just that phase's steps and the
  wiring runs, and tick each step done on paper.
- **Phone only.** I don't have a computer. I tap Print the binder on my phone, then Save as PDF
  (or Share), and open the PDF later in the garage. The store links in it still work.
- **Someone else's build.** I open a shared or gallery build and print it before deciding to use
  it.

## 2. What printing looks like today

Headless Chrome, print to PDF, US Letter, the family build, 2026-12-03. There is no print CSS yet.

| Page | Pages | What prints |
|---|---|---|
| All | — | The nine-tab menu on the first page, buttons and dropdowns, nothing to say which build or when. |
| Build | 1 | One step only. The page is a fixed-height box, so the step text is cut off mid-instruction. The 3D does print, with its labels, because its canvas keeps its last frame. |
| Drawings | 1 | The side view comes out 7.4" wide, about 1:22. Its labels are 4 to 6 pt, too small to read. The side panel is cut off after Checks. |
| Cut list | 2 | The board bars print well and stay readable. The board-length buttons print. |
| Budget | 14 | Grouped by phase, not by store. The "Needed at" column is cut off at the right edge. Swap dropdowns, Mark bought and the text about `data/catalog.csv` print. |
| Tools | 2 | Only the open group (Cutting) prints. The other groups' tools are missing. |

Print lays a page out at the paper's text width: 7.7" (739 CSS px) with the margins used here,
7.25" (696 px) with the binder's margins (§3.4). So the `max-width: 900px` rules always apply on
paper, and at the binder's margins the phone rules below 700 px apply too. Print CSS overrides
what it needs, and phone rules that must not reach paper are written
`@media screen and (max-width: …)`.

## 3. Design

### 3.1 How it opens

- **Setup:** a **Print the binder** button in "My builds, share and save". It opens `#print`.
- **Budget, Cut list, Tools:** a **Print** link in the page head opens `#print/shop`,
  `#print/cut` or `#print/tools`: that section only, no cover.
- **Build:** a **Print steps** link in the step panel opens `#print/steps`.
- `#print` is not in the menu. The hash names sections only (ids below), never the build.
- The binder prints the build every page is showing, including a shared or gallery build being
  previewed.
- Ctrl+P on any other page prints that page cleanly (§3.8).

The binder page on screen:

- Title "Print the binder", the build name and van.
- **Sections**, as checkboxes: Cover, Shopping list by store, Cut list, Tools, Steps, Wiring and
  plumbing runs, Drawings. Drawings is off and says why when the build has no drawings ("Drawings
  exist for the lower bed with a lifting bunk so far").
- **Steps:** All steps · Not done yet · One phase [pick]. "Not done yet" leaves out steps marked
  done on the Build page (`recipe.done`).
- **Pictures of each step** (on by default).
- "About 58 pages", estimated from the laid-out height of each section.
- A big **Print** button. While the step pictures are being drawn it reads "Drawing step pictures
  12 of 60" and is disabled.
- Under 700 px: "On a phone: tap Print, then Save as PDF or Share."
- Below that, the binder itself at paper width (a preview). On narrower screens it's scaled down to
  fit; it's there to see the pages, not to read on a phone.
- The last choice of steps and pictures is kept in this browser (`camper-workbench.binder`).

### 3.2 What's in it, in order

Section ids are fixed; the hash and analytics use them.

| # | Section | Id | Contents | Pages, family build (rough) |
|---|---|---|---|---|
| 1 | Cover | `cover` | Build name, van, date, what's picked, totals, checks to read first, contents | 1 |
| 2 | Shopping list by store | `shop` | Every line to buy, grouped by store, with boxes | 5 |
| 3 | Cut list | `cut` | Board diagrams at the length you buy, then every part | 3 |
| 4 | Tools | `tools` | Every tool, by kind, with boxes | 3 |
| 5 | Steps | `steps` | Phase by phase: picture, instructions, check, buy list, a done box | 40 with pictures, 14 without |
| 6 | Wiring and plumbing runs | `wiring` | Every run and every wire or pipe end, with lengths and positions | 3 |
| 7 | Drawings | `drawings` | Side, Rear, Top, Corner detail, Floor; one per page, to scale | 5 |

The family build (60 steps, 123 shopping lines, 54 tools, 35 runs) comes to about 60 pages with
pictures. A couple build (28 steps) comes to about 30. The page estimate on screen lets people
choose before using the paper.

### 3.3 The sections

**Cover.** No header or footer.

- Build name (28 pt), van, "Printed Dec 3, 2026".
- What's picked: one line per slot ("Bed: lower bed with a lifting bunk").
- Totals, as a table: planned cost, plus the spare %, steps, hours (sum of `step.hours`), tools
  still to buy, shopping lines and stores, boards.
- **Read first:** every check that isn't `ok`, with its value and detail (for example "Bench
  crash test: ask the maker").
- Contents: the sections included, in order. Browsers can't print page numbers into a contents
  list, so steps are found by their numbers.
- "Prices from store listings checked between <oldest> and <newest>" (the `Checked` dates of the
  lines in this build). "Prices change; check before you buy." "Made with claudedvan.com."

**Shopping list by store.** Every line of the Budget's "This build", the same quantities and
totals.

- One group per preferred store (ADR-0008) that has lines, the store with the most lines first.
  Then **Other stores**, one group sorted by store name, with the store on each line. Then **No
  store yet** for lines with no link.
- Inside a group, lines in build order (by the step that needs them), so the top of each list is
  what's needed first.
- Columns: ☐ · Item (name in bold, what it's for under it, "swapped" if swapped) · Item # · Qty
  and unit · Each · Total · Step (number).
- **Item #** comes from the store link where the store puts one in it: Home Depot's Internet
  number (the digits at the end of `/p/…`), Amazon's ASIN (`/dp/…`), Lowe's item number
  (`/pd/…`). Otherwise blank. It is read from the link, never typed in.
- The item name links to the store page, so a saved PDF opens the product.
- A price that is an estimate prints "(estimate)" after it. Store subtotals in each heading;
  the grand total at the end matches the Budget's planned total.
- Lines bought, by the purchase tracker (`summarize(project, purchases)`, purchases kept in the
  browser per ADR-0020), print with the box ticked and "bought"; part-bought lines print "part
  bought".
- Lines bought later (tanks, appliances) go in a last group, **Buy later**.

**Cut list.**

- **Boards to buy:** for each stock, the board diagrams at the length the shopping list buys
  (the catalog item's `Length In`; 96 in, 8 ft, if it has none, as `compose` buys), packed the
  same way as the Cut list page (`packBoards`). Each board is a full-width bar with its pieces and the offcut, and a ☐. The
  heading says how many boards and of what length, and it matches the shopping list.
- Then every part, by group, as on the Cut list page: ☐ · Part · Stock · Qty · Size · Notes ·
  Step.

**Tools.**

- Every group and every tool, not just the open one. ☐ "have it", ticked for tools ticked on the
  Tools page in this browser. Tool name and its tag (Needed, Worth having, Borrow or rent, Budget
  option). The one-line why. "First needed at step 13". The price and store, or "On the Budget
  already", or "Comes in the … kit".
- The Tools page's totals at the top: needed, to buy; worth having.
- Buying options beyond the default are left out.

**Steps.** In build order, filtered by the Steps choice.

- Each phase starts on a new page with its name, its note from `PHASES` (for example "Nothing
  gets closed until it is tested and photographed"), and its step count and hours.
- Each step (the examples are made up):
  - "Step 23 · Rough-in, walls open", the title, and on the right "☐ Done ____" (or "✓ Done"
    for a step marked done).
  - "About 3 hours · Tools: drill, step bit, deburring tool".
  - The why, in italics.
  - "Done first: 12. Floor ply, 14. Rivnuts".
  - The picture (§3.6).
  - The instructions, numbered, at 10 pt. Instructions added by other modules (`extend`) and
    the van manual's rules are already in the list.
  - On the layout step, the table of marks (forward from the rear doors, sideways from the
    center line, height), with a ☐ per mark.
  - **Before moving on:** the step's check, in a box.
  - **Buy for this step:** qty × item, one line each, no prices.

**Wiring and plumbing runs.**

- A lead line: "Write the name in the first column on both ends of every wire. Photograph every
  wall before it closes."
- One table per system, in the 3D legend's order (12V, Charging 2 AWG, 120V, Speaker, Cold water,
  Hot water, Fill hose): ☐ · Name (write on both ends) · From · To · Length with tails (ft) ·
  Cable or hose · Step.
- **Wire and pipe ends:** ☐ · End · Height from the floor · Forward from the rear doors ·
  Across (driver or passenger side, inches from the center line) · Cable or fitting · Step.
  Inches with shop fractions.
- **Totals:** per cable or hose, the feet of all its runs and what the shopping list buys (the
  line's quantity and unit).

**Drawings.** Only for builds with the lower bed and lifting bunk, like the Drawings page.

- Side, Rear, Top, Corner detail and Floor, each on its own page. The default layers, bunk
  down, the raised position dashed. Storage under the bed is drawn only for the slab and
  drawers, as on the Drawings page.
- The page is turned: the drawing is rotated a quarter turn counter-clockwise, so its top faces
  the punched edge and it uses the long side of the paper.
- A title strip: "D1 · Side · Scale 1:17 · Inches. Use the numbers, don't measure the paper.",
  the view's caption, the legend and a 12" scale bar.

### 3.4 Pages

- US Letter, portrait. Margins: 0.75" left (for a three-hole punch), 0.5" right, 0.6" top and
  bottom. Text column 7.25" × 9.8".
- **Header:** build name on the left, van on the right. **Footer:** "Printed Dec 3, 2026" on the
  left, "Page 3 of 58" on the right. 8 pt, grey #444. They are `@page` margin boxes, which Chrome
  and Edge print; the cover has none (`@page :first`).
- Safari and Firefox don't print margin boxes. For them the page sets `document.title` to
  "Family of four, Transit 148 — binder — Dec 3, 2026" while it's open, so the browser's own
  header shows it if the user turns headers on. The cover and the step numbers carry the rest.
  The browser's own header shows the URL `…/#print`, which holds no build data.
- **Page breaks:**
  - Every section starts on a new page; so does every phase in Steps; every drawing has its own
    page.
  - A heading never ends a page (`break-after: avoid`).
  - A step's title, tools line and picture stay together (`break-inside: avoid`). Its
    instructions may run onto the next page.
  - A table row never splits; table headers repeat on each page.
  - A board bar never splits.
- The light colors always print, whatever the screen theme. Backgrounds print only where they carry
  meaning (cut bars, picture tags), with `print-color-adjust: exact` there.
- Links print as plain text (no URL after them) and stay clickable in a saved PDF.

### 3.5 Legibility

The acceptance test. Numbers are on paper.

| Thing | Rule |
|---|---|
| Any text, anywhere | 8 pt or more |
| Instructions, body text | 10 pt |
| Tables | 9 pt, rows at least 0.28" tall |
| Step title | 15 pt; section title 20 pt; cover name 28 pt |
| Header and footer | 8 pt |
| Grey text | no lighter than #444, so it survives a black-and-white laser |
| Checkboxes | 0.16" (4 mm) squares, 0.75 pt border |
| Status | in words, never color alone ("bought", "estimate", "fail") |
| Drawing scale | 1:n, the smallest whole n (halves below 4) that fits the 9.8" × 6.85" drawing area of a turned page |
| Drawing text | 8 pt or more: `size × k × boost ÷ n × 72` pt, where `k` is the view's `ScaleCtx` |
| Drawing lines | part outlines 0.75 pt or more; dimension, extension and leader lines 0.4 pt or more; the 12" grid 0.25 pt light grey; no 1" grid |
| Drawing fills | light enough that black text on them reads in grey; plywood gets a light hatch in print so it differs from lumber without color |
| Step pictures | the full 7.25" text width, 4.1" tall, drawn at 1600 × 900 px (220 dpi); label tags 9 pt |
| Cut bars | full text width; piece labels 8 pt or more; a piece too short for its label follows the Cut list page's rule (MW-08) |

**The drawing scale and text boost.** Text in drawings is sized in inches, so it shrinks with the
scale. At the scale that fits Letter, the views' text comes out under 8 pt, so in print each view
is wrapped in a `ScaleCtx` boost: `boost = 8 pt ÷ (smallest text in the view, in pt, at that
scale)`, never less than 1. `ScaleCtx` already scales text, ticks, label offsets and callout
gaps together, so labels keep their spacing. The close-up views (Corner, Floor) multiply their
own `K` by the outer value instead of replacing it.

| View | Size (in) | Scale | Smallest text | Without boost | Boost | Labels after |
|---|---|---|---|---|---|---|
| Side | 162 × 101 | 1:17 | 1.3 (notes) | 5.5 pt | 1.45 | 10.5 pt |
| Rear | 159 × 114 | 1:17 | 1.5 (dims) | 6.4 pt | 1.26 | 9.1 pt |
| Top | 149 × 123 | 1:18 | 1.5 | 6.0 pt | 1.33 | 9.1 pt |
| Corner detail | 24 × 13 | 1:2.5 | 1.5 × 0.13 | 5.6 pt | 1.42 | 9.0 pt |
| Floor | 13 × 4 | 1:1.5 | 1.3 × 0.075 | 4.7 pt | 1.71 | 10.5 pt |

Sizes are the family build's bounds on 2026-12-03; other builds differ by a few inches, so the
scale and boost are computed, not fixed. If a boost makes labels collide, the fix goes in the view (more room for
the callout column, or raising the 1.3" and 1.4" notes in Side to 1.5", which brings its boost
to 1.26), never a smaller print size. Views are not split across pages.

### 3.6 The 3D on paper

Only the bed has 2D drawings; most steps exist only in 3D. So each step prints a picture of its
3D, taken in the browser (ADR-0022).

- When the binder opens with pictures on, one hidden 3D view of fixed size (1600 × 900 px) draws
  each step in the chosen range in turn and keeps a JPEG (quality 0.85, about 200 KB). One WebGL
  context, however many steps.
- Each picture is what the Build page shows when that step opens: the step's own view
  (`step.view`, else Aisle), walls as the Build page shows them, the step's parts highlighted,
  bunk down, slab closed.
- Its labels are the Build page's label tags for that step, placed as HTML over the image at the
  positions the 3D projects them to, so they print as sharp 9 pt text. Overlapping tags stack the
  way the Build page stacks them.
- Pictures are kept while the page is open and redrawn only when the build changes.
- Progress shows on the Print button. Ctrl+P before they're done prints "Picture not ready" in
  their place.
- No WebGL (blocked, old device, context lost): the steps print without pictures, and the page
  says "This browser can't draw the 3D, so the steps print without pictures."
- three.js loads only when pictures are on, as it does now only for the Build page.
- One picture per step, not one per instruction.

### 3.7 Phones

- The binder page works at 390 px: options stacked, Print full width, the preview scaled to fit.
- Print on iPhone opens the print sheet; its share button saves the PDF to Files. Print on
  Android Chrome offers Save as PDF.
- Drawing 60 pictures on a phone takes some seconds; the progress shows it. MW and the owner's
  phone check (PB-11) say whether that's fine.

### 3.8 Ctrl+P on the other pages

A small print stylesheet (`src/print.css`) for every page:

- Hides the menu, the More sheet, banners, the 3D and drawing tool buttons, swap dropdowns,
  Mark bought, play controls and the Build page's bottom bar.
- Shows the build name at the top.
- Lets the Build page's step panel run onto more pages instead of being cut off.
- Fits wide tables to the page (wrap, no cut-off columns).
- Prints every Tools group, not only the open one.
- Ends each page with "For the whole build on paper, use Print the binder on the Setup page."

## 4. Checking it

- `npm run binder` (dev server running) runs `scripts/print.mjs` through headless Chrome, the way
  `npm run shots` does, for two sample builds: the family build (bunk bed, drawings, 64 steps on
  2026-12-09) and a couple build (platform bed, no drawings). For each, under print media at paper width, it:
  - prints `SMALL <section> "<text>" <pt>` for any text under 8 pt, measured from the rendered
    page (SVG text: font size × the SVG's scale on screen);
  - prints `OVERLAP <section> "<a>" "<b>"` for any two text boxes that overlap inside a drawing
    or a picture's tags;
  - prints `WIDE <section> <element> <in>` for anything wider than the 7.25" column;
  - writes `.shots/binder-<build>.pdf` and prints `PAGES <build> <n>`;
  - writes `.shots/binder-<build>-<section>.png`, each section at paper width, to look at;
  - exits non-zero on any SMALL, OVERLAP or WIDE.
- Then open the PDF and look at the pages: breaks, turned drawings, headers, pictures that show
  what their step says. Headless Chrome can't render PDF pages to images, so the PNGs show
  sections, not pages.
- Every PB PR shows the section PNGs it changed and the page count before and after.
- Pure logic gets Vitest tests: grouping by store, item numbers from links, the run tables, the
  drawing scale and boost.
- PB-11: the owner prints the family build on a real printer and saves the PDF on an iPhone and
  an Android.

## 5. Analytics

One event, `binder_print_clicked`, when Print is pressed on the binder page:

| Param | Values |
|---|---|
| `sections` | section ids from §3.2, joined with commas, e.g. `cover,shop,cut` |
| `steps` | `all`, `todo` or `phase` |
| `pictures` | `yes` or `no` |

No build name, ids, counts or prices. The binder page's page view (`print`) comes with the
existing page views. Ctrl+P on other pages sends nothing.

## 6. Out of scope

A4 and other paper sizes (the mission is US vans; a browser can still scale Letter to A4);
plywood sheet layouts (the Cut list page doesn't have them yet); QR codes (a dependency); a
picture per instruction; editing on paper; an offline or installable app (#95); a server-made
PDF (ADR-0022).

## 7. Open questions for the owner

**Owner's answers, 2026-12-03:** all recommended.

| # | Question | Recommended |
|---|---|---|
| 1 | A picture of the 3D for every step makes the family build about 60 pages (about 34 without). Pictures on by default? | Yes, on, with the "Pictures of each step" box and the page count shown before printing. |
| 2 | Drawings on Letter come out at about 1:17 with the text enlarged to 8 pt or more. Or split each view across two pages at 1:12 (1" = 1 ft), or print on 11 × 17? | Letter, one turned page per view, text enlarged. One sheet per view on any home printer; the numbers are on the drawing, so nobody measures the paper. |
| 3 | Left margin 0.75" for a three-hole punch? | Yes. |
| 4 | Shopping list inside each store: in the order the build needs it, or by category? | Build order, so the top of each list is what you need first. Stores with the most lines first, small stores together under "Other stores". |
| 5 | Print the store's item number read from the link (Home Depot Internet #, Amazon ASIN, Lowe's item #)? | Yes; it's what the store's app and the counter ask for. Blank when the link has none. |
| 6 | Where does Print the binder live? | On Setup, plus a Print link on Budget, Cut list, Tools and Build that prints only that part. Not in the menu, which on phones has room for four tabs. |
| 7 | Letter only? | Yes, for now. A4 when someone outside the US asks. |
