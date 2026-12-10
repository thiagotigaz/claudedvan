# Spec: a drawn wiring diagram on the Wiring page

**Status:** Approved by the owner — 2026-12-09 (all recommendations). Decision record:
[ADR-0030](../adrs/0030-wiring-diagram-drawing.md). Tasks: [wiring-diagram-tasks.md](wiring-diagram-tasks.md).
Builds on [wiring-and-safety.md](wiring-and-safety.md) §5 (the one-line model) and §9 (the Wiring page).

**In short.** The Wiring page lists every circuit as a card (one card per wire, with its fuse,
gauge, length and drop), but it shows no picture of how the parts connect. This plan adds a
drawing at the top of the page: boxes for the parts and lines for the wires, from the charging
sources to the battery, its main fuse and switch, the busbar, and out to the fuse block, the
inverter, the 120 V panel and the big 12 V loads. Each group of circuits is one box with its count
and its worst status; tapping a box opens its cards below. The drawing is computed from the same
`circuits()` model as the cards, so it is never drawn by hand and can't disagree with them. It is
SVG in screen pixels, made to read at 390 px without zooming. No new dependency.

Asked for on 2026-12-09 (from the mergecrew session, confirmed by the owner): "a drawn wiring
diagram on the Wiring page (boxes and lines, battery → fuse block → inverter → circuits; today it's
only a list of cards)".

## 1. Goals

- See the whole electrical system at a glance: what charges the battery, what protects it, and
  what it feeds, in the order the current flows.
- Readable on a phone at 390 px, with no sideways scroll and no pinch-zoom (legibility is the
  acceptance test, CLAUDE.md).
- Every box and line comes from `project.circuits` and `project.power`. A build with no inverter
  has no inverter box; a power station takes the battery's place.
- Problems show on the drawing: a wire or group with a failing or warning check is coloured, with
  the same ✓ ▲ ✕ marks as the cards.
- The cards stay. They are the detail (what to write on each end, the step, the limits) and the
  version a screen reader reads.

## 2. Non-goals

- A drawing of every circuit. The fuse block's circuits and the 120 V branches are counted in their
  group's box, not drawn one by one (§5.2, decision 1).
- Terminal-by-terminal or wire-colour drawings. Those are the build how-to's (`build-how-to.md`,
  HT-06 #338, HT-07 #339).
- Editing anything on the drawing. Change the build on Setup.
- A scale drawing. Lengths on the drawing mean nothing; the cards give the feet.
- Printing changes. The binder's wiring section (WS-11, #234) prints the page and gets the drawing
  with it (§8).

## 3. What exists today

| Thing | Today | Where |
|---|---|---|
| Wiring page | `#wiring`, lazy chunk (2.5 KB gzip on 2026-12-09, budget 25 KB). Segments 12 V / Charging / 120 V, a link to the Electrical checks, then the cards. Desktop: 12 V on the left, Charging and 120 V on the right. | `src/pages/WiringPage.tsx` |
| The cards | `OneLineView`: battery box, notes, feeders, "Fuse block (N)" with its circuits, charging feeds, the 120 V source box and its branches. Each circuit is a `<details>` row with its status from `branchStatus`. | `src/components/OneLine.tsx` |
| The model | `circuits()` returns `OneLine`: `charging` (alternator, solar, shore feeds), `battery`, `feeders`, `dc` (fuse block circuits), `ac` (source, transfer, panel, branches), `notes`. A `Branch` says where it starts (`from`), not what it reaches. | `src/electrical/circuits.ts` |
| Power parts | `project.power`: `battery`, `main-fuse`, `switch`, `shunt`, `busbar`, `fuse-block`, `dcdc`, `inverter`, `inverter-charger`, `shore-charger`, `solar-controller`, `pv-breaker`, `station`, `feeder`, `transfer`, `ac-panel`. | `src/engine/types.ts` (`PowerKind`, `PowerPart`) |
| Analytics | `wiring_viewed` with `section` (`12v`, `charging`, `120v`). | `src/analytics.ts`, README "Analytics" |
| Shots | `wiring.png` (1400 px), `wiring-phone.png` (390 px), `wiring-shore-phone.png` (the shore build). | `scripts/shots.sh` |

## 4. The drawing's model: `wiringGraph`

A pure function in `src/electrical/diagram.ts` (new):

```ts
wiringGraph(oneLine: OneLine, power: PowerPart[]): WiringGraph

interface WiringGraph {
  nodes: WNode[];   // in flow order: sources, chargers, battery, protection, busbar, loads
  edges: WEdge[];   // each a wire between two nodes
}
interface WNode {
  id: string;                 // stable: 'alternator', 'dcdc', 'battery', 'busbar', 'fuse-block', …
  kind: 'source' | 'charger' | 'battery' | 'protection' | 'busbar' | 'group' | 'load' | 'inverter' | 'panel';
  label: string;              // "2 × 300 Ah battery", "Fuse block", "Inverter 2,000 W"
  sub?: string;               // "600 Ah · BMS 400 A", "17 circuits", "Ford CCP2 · 175 A"
  status: 'ok' | 'warn' | 'fail';
  section: '12v' | 'charging' | '120v';
  runs: string[];             // the run ids whose cards this box opens
}
interface WEdge {
  from: string; to: string;   // node ids
  fuse?: number;              // amps, drawn as a fuse mark on the line
  gauge?: string;             // "2/0 AWG"
  system: 'dc' | 'ac' | 'pv' | 'main';
  status: 'ok' | 'warn' | 'fail';
  run?: string;               // the run id, when the edge is one wire with a card
}
```

**Nodes, in flow order** (each only when the build has it):

1. **Sources:** the alternator feed (`charging.alternator`: Ford's CCP2 or the starter battery), the
   solar panels (`charging.solar`), the shore inlet (`charging.shore`).
2. **Chargers:** the DC-DC charger (`dcdc` part), the solar controller (`solar-controller`), the
   shore charger (`shore-charger`). An inverter-charger is one node that is both a charger and the
   120 V source.
3. **Battery:** `oneLine.battery`, or the power station (`station` part) in its place. With
   neither: a dashed box "No battery picked yet" (the note `circuits()` already writes).
4. **Protection:** main fuse, switch, shunt, drawn as marks on the battery-to-busbar line, not as
   boxes.
5. **Busbar.**
6. **What the busbar feeds:** one node per feeder (`oneLine.feeders`): the fuse block, the inverter
   or the power cupboard pair, the 12 V air conditioner, the amplifier. The DC-DC and solar feeders
   are the edges from their chargers.
7. **Groups:** "Fuse block" with `sub` = "17 circuits" and the worst status of `oneLine.dc`; the
   120 V panel with its branch count and worst status. A 120 V source with no panel yet says
   "no breaker panel yet" in `sub`.

**Edges** carry the feeder's fuse and gauge and take the status of its branch (`branchStatus`,
moved from `OneLine.tsx` to `src/electrical/` so both views use it).

**What `Branch` gains:** `to?: 'fuse-block' | 'inverter' | 'cupboard' | 'dcdc' | 'mppt' | 'appliance' | 'amp'`
(new), set in `circuits()` where each feeder is recognised (`run-main` → `dcdc`, `run-cupboard` →
`cupboard`, PV pairs → `mppt`, `amp-kit-8awg` → `amp`, other `main` runs → `appliance`). Today the
cards don't need it; the drawing does, so it never guesses from a label.

## 5. The drawing

### 5.1 How it looks

SVG, `viewBox` in screen pixels (not inches: ADR-0030), width = the page column. Boxes have 8 px
corners, 14 px text (12 px for `sub`), lines 2 px. Colours come from the app's CSS variables
(`--ok`, `--warn`, `--fail`, `--line`, `--ink`) so dark and light themes both work. Every line is
labelled with its fuse and gauge ("150 A · 2/0 AWG") beside it, never across another line.

On a phone, 390 px (column about 358 px), one column, top to bottom:

```
┌──────────────────────────────────┐
│ Ford CCP2 · 175 A   (pp. 130–131)│  source
└───────────────┬──────────────────┘
                │ 80 A · 2 AWG  ▲
┌───────────────┴──────────────────┐   ┌───────────────┐
│ DC-DC charger 50 A               │   │ Solar 300 W   │
└───────────────┬──────────────────┘   └──────┬────────┘
                │                     60 A PV │
                │                  ┌──────────┴───────┐
                │                  │ MPPT 100/30      │
                │                  └──────────┬───────┘
                │                     40 A    │
┌───────────────┴─────────────────────────────┴──────┐
│ 2 × 300 Ah battery · 600 Ah · BMS 400 A            │
└───────────────┬────────────────────────────────────┘
                ├─[300 A]─ switch ─ shunt
═══════════════ busbar ══════════════════════════════
   │150 A · 2/0 ▲       │80 A · 4 AWG ▲    │60 A · 6 AWG
┌──┴────────────┐  ┌────┴──────────┐  ┌────┴──────────┐
│ Inverter      │  │ Air           │  │ Fuse block    │
│ 2,000 W       │  │ conditioner   │  │ 17 circuits ▲ │
└──┬────────────┘  └───────────────┘  └───────────────┘
   │ 120 V
┌──┴──────────────────────┐
│ Breaker panel           │
│ 4 circuits ✓            │
└─────────────────────────┘
```

(Numbers on this mock are made up; the drawing reads them from the build.) The sources row and the
busbar row lay out side by side only while every box keeps at least 104 px and its text unwrapped
past two lines; otherwise they stack. The shore inlet comes in on the right and joins the
inverter-charger or the shore charger.

On a desktop the same drawing, up to 720 px wide, centred above the two columns of cards. No
horizontal scroll at 1,024 px.

### 5.2 Taps

- Tapping a box or a line scrolls to its part of the cards and opens it: a group box to its list
  (Fuse block, 120 V), a feeder line to its card (`data-run`), a source to Charging.
- Each box and each line with a card is a link (`<a>` inside the SVG) with a 44 px tap area,
  focusable with the keyboard, its name read as its accessible text.
- `wiring_viewed` gets `section` values from the box tapped, plus a new param `from`
  (`diagram` or `list`), so the owner can see whether people use the drawing.

### 5.3 Layout: `layoutWiring`

A pure function next to `wiringGraph`: `layoutWiring(graph, width) → { boxes, lines, height }`,
every box and label with x, y, width and height in pixels, and text already split into lines
(measured with a fixed average width per character for the app's font, 0.6 em, so it runs in
tests with no DOM; the shots check the real font). Rows in flow order; within a row, boxes share the width
equally, or stack when a box would be under 104 px. Lines are straight or have one right-angle
bend; a line's label goes on the side with room.

Tested rules (these are the acceptance test for layout, alongside the shots):

- No box overlaps another box; no label overlaps a box, a line or another label.
- Every box fits inside `width`; at 358 px no text is under 12 px and no box text is cut.
- Every node and edge of the graph is drawn exactly once.

### 5.4 Builds without parts of it

Same cases as wiring-and-safety §9.3:

- No electrical rough-in: no drawing (the page already says "No wiring in this build").
- Rough-in but no battery: a dashed battery box "No battery picked yet"; the fuse block and its
  fuses still show (they are what to buy later).
- A power station: the station's box in the battery's place, its 12 V port feeding the fuse block;
  no busbar.
- No 120 V: no inverter or panel boxes. 120 V branches and no source: the panel box says "spare
  until an inverter or shore power is added".
- Shore power with a separate inverter and no transfer switch: the two 120 V sources meet at a box
  marked ✕ with the `transfer` check's text.

## 6. Accessibility

The SVG has `role="group"` and a `<title>`: "Wiring diagram: <n> parts. The circuits are listed
below." Each box link reads its label, `sub` and status ("Fuse block, 17 circuits, 2 warnings").
The cards below are unchanged and stay the full text version.

## 7. Size and speed

The drawing is in the Wiring page's lazy chunk; it never loads three.js. Target: the chunk stays
under 10 KB gzip (2.5 KB today, budget 25 KB). `wiringGraph` and `layoutWiring` run once per
composed build (memoised on `project.circuits`).

## 8. Print

WS-11 (#234) prints the Wiring page's content in the binder. With this plan the drawing prints
first, on its own page, in black with the status marks (✓ ▲ ✕) so colour isn't needed. WS-11's
issue gets a note to keep the drawing on one page.

## 9. Risks

| Risk | What we do |
|---|---|
| Unreadable on a phone (the owner rejected an unreadable drawing before) | Fixed-size text in screen pixels, groups instead of every circuit, stacking rows; the layout tests and the 390 px shots are the acceptance test. |
| The drawing and the cards disagree | Both read `project.circuits`; `branchStatus` moves to one place; a test checks every feeder's fuse and gauge on the drawing equals its card's. |
| Odd builds make odd drawings | Shots of four builds: the family build, the couple build, the shore build (`scripts/shots-shore.json`) and a build with a power station. |
| A hand layout grows into a graph library | No dependency; the flow order is fixed by the system's shape (sources → battery → busbar → loads), so rows suffice. If a build ever needs more, that is a new plan. |

## 10. Decisions

The owner took every recommendation on 2026-12-09: 1A, 2A, 3A, 4A.

| # | Question | Options | Recommendation |
|---|---|---|---|
| 1 | How much does the drawing show? | A. The parts, with each group of circuits as one box (count and worst status). B. Every circuit drawn as its own line. | **A.** Seventeen fuse-block lines don't fit 390 px readably; the cards already list them. |
| 2 | Where does it go? | A. At the top of the Wiring page, above the cards. B. A "Drawing / List" switch. | **A.** One scroll, nothing hidden, and it prints with the page. |
| 3 | What does a tap do? | A. Scroll to and open that part of the cards. B. Show a popup on the drawing. | **A.** The cards already have the detail; no second way to show it. |
| 4 | Problems on the drawing? | A. Colour the box or line and add ✓ ▲ ✕ (status in black on paper). B. No status on the drawing. | **A.** Seeing where the warning is is the point of a picture. |
