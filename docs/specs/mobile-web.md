# Mobile web: every page works on a phone

**Status:** Approved by the owner — 2026-12-03. Tasks: [`mobile-web-tasks.md`](mobile-web-tasks.md).

The owner, on 2026-12-03: "Just make it web mobile working fine." This comes before the weight
budget (#94), offline garage mode (#95) and stage 2. It is the plain website in a phone browser:
no installable app, no offline mode, no new dependency.

## 1. Goal

On a 390 px wide phone (iPhone 13 to 16, most Androids), in Safari and Chrome:

- Every page is reachable in one or two taps from any page.
- No page scrolls sideways. Wide content (drawings, tables, cut bars) fits or scrolls inside its
  own box.
- Every number on the page can be read without zooming the browser.
- The finger can always scroll the page. A 3D view or drawing never traps the scroll.
- Buttons, tabs and checkboxes are at least 44 px tall to tap.
- Tapping a text box or dropdown doesn't zoom the page (iOS zooms below 16 px).

Desktop (1400 px) looks the same as today.

## 2. What is wrong today

Screenshots at 390 px through DevTools device metrics (`scripts/shot3d.mjs`), 2026-12-03.

| Page | Problem | Seen |
|---|---|---|
| All | The top menu is one row of 9 tabs that scrolls sideways. Budget, Tools, Sources and Parts are off the screen with no sign they exist. | Every page |
| All | Text boxes and dropdowns are 14 px, so iOS zooms in on tap and the page stays zoomed. | `styles.css` |
| Build | The 3D view takes 60% of the screen height and catches every touch, so the step text below it can only be reached by finding a strip outside the 3D. The page scrolls inside an inner box, so the browser's address bar never hides. | Build |
| Build | The legend, step title, "Mark done" and the next/back arrows are far apart: you scroll down to mark done, then up to go to the next step. | Build |
| Drawings | The drawing is fitted to the width, so its labels are about 3 px tall and can't be read. Half of the drawing box is empty. One finger on the drawing pans it; the page doesn't scroll. | Drawings, side |
| Sources | The table's value column is off the right edge: the page lists parameter names but not the numbers. | Sources |
| Parts | The category and price columns are off the right edge. | Parts |
| Budget | Swap dropdowns cut off the option text and price. Text talks about `data/catalog.csv` and `npm run dev`, which mean nothing on the public site. | Budget |
| Cut list | Offcut labels on short pieces are cut in half ("" of"). | Cut list |
| Setup, Tools, Explore | Work. Small fixes only (tap sizes). | — |

These are screenshots, not a real phone. Touch scrolling and the iOS zoom come from the code
(`touch-action: none` on the 3D and drawing boxes, 14 px inputs) and need the owner's phone to
confirm (MW-09).

## 3. Design

### 3.1 Navigation (below 700 px)

- The top bar keeps the title and shows four tabs: **Build, Setup, Explore, Budget**, plus a
  **More** button.
  (Amended by ADR-0029: Explore folded into Setup, and Drawings took its tab.)
- More opens a sheet with Drawings, Cut list, Tools, Parts and Sources, as full-width 48 px rows.
  It closes on pick, on tap outside and on Escape.
- If the open page is one of the five in More, the More button shows its name ("Cut list ▾") so
  the current page is always visible.
- Hash routes don't change. Desktop keeps one row of nine tabs.

### 3.2 Build page

- The page itself scrolls (no inner scroll box), so the address bar hides as you scroll.
- The 3D view is `45svh` tall (`svh` stays stable when the address bar moves), at least 260 px.
- "Touch" here means a touch screen (`pointer: coarse`) at 900 px wide or less. Wider, the 3D sits
  in a grid with its own scrolling panels, so one finger turns it (an iPad in landscape).
- Touch on the 3D: **two fingers** turn and zoom it; **one finger** scrolls the page. A short
  hint shows over the 3D on first touch ("Two fingers to turn"). A **⤢** button opens the 3D full
  screen, where one finger turns it, and **✕** closes it.
- A sticky bar at the bottom of the screen holds **‹ Back**, **Mark done** and **Next ›**, so a
  step can be read, marked and left without scrolling back up. The step picker stays at the top.
- The legend folds into one line ("Legend ▾").

### 3.3 Drawings

- The drawing box is `60svh` and opens zoomed so the drawing's text is at least 11 px on screen,
  centered on the bed. **Fit** still shows the whole drawing.
- Pinch zooms, two fingers pan; one finger scrolls the page, as on Build.
- View tabs (Side, Rear, Top, Corner detail, Floor) wrap to two rows instead of scrolling off.

### 3.4 Tables

Below 640 px, the wide tables (Sources, Parts, Budget lines) become stacked rows: each row is a
card with the name in bold and the other columns as "label: value" lines under it. The Budget
swap dropdown takes the full width and shows the price first ("$70 · Kilmat 80 mil…").

### 3.5 Cut list

A piece too short for its label shows only the number, and an offcut too short for "off" shows
nothing (the length is in the board's list below the bar).

### 3.6 Small things everywhere

- Inputs, dropdowns and text areas are 16 px on phones.
- Buttons and tabs are at least 44 px tall on phones; checkboxes have a 44 px tap area.
- Text that only makes sense to someone running the code (`data/catalog.csv`, `npm run dev`,
  `src/vans/…`) shows only on the local dev server.

## 4. Checking it

- `npm run shots` writes a `<page>-phone.png` for every page at 390 × 844, through DevTools device
  metrics, and fails if any page's width is more than the screen (#114).
- Every task's PR shows the phone shots it changed, before and after.
- MW-09: the owner tries each page on a real iPhone and an Android and files what's wrong as
  `bug` issues.

## 5. Out of scope

Installable app and offline (#95), weight budget (#94), a separate mobile site, new pages,
changes to the desktop layout, lighter 3D (only if MW-09 finds the 3D too slow; then it gets its
own issue).

## 6. Analytics

One user property, `viewport`: `phone` (< 700 px), `tablet` (700–1100) or `desktop`. It tells
us how many visitors are on phones. No new events.
