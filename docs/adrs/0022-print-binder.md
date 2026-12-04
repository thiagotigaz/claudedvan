# ADR-0022: The build binder is the browser's print of a print page; the 3D prints as pictures taken in the browser

**Status:** Accepted — 2026-12-03. Plan: [`specs/print-binder.md`](../specs/print-binder.md).

## Context

The owner wants the build on paper for the garage wall and the store (#97): the shopping list by
store, the cut list, the tools, the steps with their pictures and instructions, the wiring runs
and the drawings. An offline garage app (#95) is parked, so paper (or a PDF on the phone) is how
the build leaves the screen.

Constraints:

- The site is static and every build lives in the visitor's browser (ADR-0011, ADR-0014). There
  is no server to make a PDF.
- The owner rejected an earlier drawing for being unreadable; legibility is the acceptance test
  (CLAUDE.md).
- Drawings are SVG with text sized in inches (`src/draw/prims.tsx`). The 3D is WebGL, and
  browsers keep only about 16 WebGL contexts alive at once, so 60 live 3D views on one page is
  not possible.
- Only the lower bed with a lifting bunk has 2D drawings. Most steps (floor, insulation, wiring,
  panels) exist only in 3D.
- A new dependency needs a strong reason.

## Decision

- **The browser prints it.** A print page at `#print` lays the binder out with `@media print`
  CSS and `@page` rules for US Letter. The Print button calls `window.print()`. "Save as PDF" in
  the browser's print dialog (desktop, Android) or the print sheet's share button (iPhone) makes
  the PDF. No PDF library, no server.
- **The 3D prints as pictures taken in the browser.** When the binder opens, one hidden 3D view
  of fixed size draws each step in turn, from the step's own camera view with the Build page's
  labels, and keeps each frame as a JPEG. The picture's labels are HTML laid over the image, so
  they print as sharp text. One WebGL context is used however many steps there are.
- **Drawings print as SVG at a stated scale.** Each view gets its own page, at a scale chosen to
  fill the page, and its text is enlarged in print by the factor that brings the smallest text
  to 8 pt (the same `ScaleCtx` mechanism the close-up views use).
- **Page headers and footers** use CSS `@page` margin boxes (build name, van, date, page n of N)
  where the browser supports them (Chrome and Edge). Elsewhere the document title carries the
  build name and date into the browser's own header, and the cover page carries everything.

## Consequences

- No new dependency, and the PDF keeps live store links, so a saved PDF on a phone can still open
  the product pages.
- What the paper looks like depends a little on the browser: Safari and Firefox don't print
  margin boxes, so their pages lack the build name and page numbers in the margin unless the
  user turns on the browser's own headers. The cover and the step numbers make the pages findable
  anyway.
- The binder page has to wait for the pictures before printing; it shows progress and prints
  without pictures if WebGL is missing.
- The scene code that decides what a step shows (visible parts, highlights, labels, camera) moves
  out of `BuildPage.tsx` into `src/scene/` so the Build page and the binder share it.
- A headless-Chrome script prints the binder to PDF and checks text sizes and overlaps, the way
  `npm run shots` checks screens.

## Alternatives considered

- **A PDF library in the browser** (jsPDF, pdfmake, react-pdf). Rejected: a large dependency
  that re-does text layout, page breaks and SVG drawing that the browser already does, and the
  drawings would need a second renderer.
- **A server that makes the PDF** (headless Chrome on the host). Rejected: the site has no
  server for builds, and the build would have to leave the browser.
- **Pictures made ahead of time** by a script for the sample builds. Rejected: a visitor's own
  build differs from every sample, and the owner changes the design often.
- **2D drawings only, no 3D pictures.** Rejected: only the bed has 2D drawings, so most steps
  would print with no picture.
- **Printing the live 3D canvas.** It does print today (the canvas keeps its last frame), but
  only one step at a time and with the WebGL context limit in the way.
