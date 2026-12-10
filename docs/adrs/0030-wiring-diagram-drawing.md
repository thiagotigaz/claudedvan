# ADR-0030: The Wiring page gets a computed drawing of the parts above its cards, in screen pixels

**Status:** Proposed — 2026-12-09. Spec: [wiring-diagram.md](../specs/wiring-diagram.md). Amends
ADR-0023's "The diagram is HTML on its own page".

## Context

ADR-0023 decided the Wiring page's diagram would be HTML and CSS, not a picture, so it reflows to
390 px, prints and reads as lists to a screen reader. That page shipped (WS-10) as a list of
cards, one per circuit. It is readable, but it doesn't show how the parts connect: you can't see
at a glance that the solar controller and the DC-DC charger both feed the battery, or that the
inverter hangs off the busbar ahead of the fuse block. On 2026-12-09 the owner asked for "a drawn
wiring diagram on the Wiring page (boxes and lines, battery → fuse block → inverter → circuits)".

## Decision

- **A drawing above the cards, not instead of them.** The cards stay as ADR-0023 says: the detail,
  the text version, and what a screen reader reads. The drawing is an overview at the top of the
  page.
- **Computed, never drawn by hand.** `wiringGraph(oneLine, power)` turns the one-line model into
  boxes and wires; `layoutWiring(graph, width)` places them. Both are pure and tested. A build's
  drawing changes when the build does.
- **The parts, not every circuit.** Groups (the fuse block's circuits, the 120 V branches) are one
  box each with a count and a worst status. Seventeen lines don't read at 390 px; the cards list
  them.
- **SVG in screen pixels, not inches.** It is not a scale drawing, so `src/draw/` and its inch
  units don't apply (as ADR-0023 already said for the HTML). Text is a fixed 12 to 14 px, never
  scaled down to fit: rows stack instead.
- **No layout library.** Current flows one way (sources → chargers → battery → busbar → loads), so
  rows in that order are enough. No new dependency.
- **The model says where each feeder goes.** `Branch.to` is set in `circuits()`, so the drawing
  never guesses a connection from a label.

## Consequences

- The Wiring chunk grows from 2.5 KB to a target under 10 KB gzip (budget 25 KB).
- `branchStatus` moves from `OneLine.tsx` to `src/electrical/`, shared by the cards and the drawing.
- The binder's wiring section (WS-11) prints the drawing on its own page.
- A build shape the rows can't draw clearly (several batteries in parallel, two busbars) needs a
  new plan, not a layout library slipped in.
