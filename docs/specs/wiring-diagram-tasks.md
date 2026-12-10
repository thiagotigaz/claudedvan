# Tasks: a drawn wiring diagram on the Wiring page

The work for [wiring-diagram.md](wiring-diagram.md) (the spec, § numbers below) and
[ADR-0030](../adrs/0030-wiring-diagram-drawing.md). Each task is one PR, mergeable on its own, and
leaves `main` working. Once the owner approves the plan, each task becomes a GitHub issue in a
milestone "Wiring diagram" with the label `wiring-diagram`, under one epic issue; status lives
there (ADR-0016). A task whose dependencies are open is `blocked`; the PR that closes its last
dependency moves it to `agent-ready`.

**Who does what.** mergecrew branches may not touch `.github/`, `scripts/deploy.sh` or `.npmrc`
(ADR-0011). The task marked **owner** needs a real phone. No task needs a van.

**Rules for every task:**

- **Follow the spec.** If something in it is wrong, change the spec in the same PR and say why.
- **No new dependency.**
- **Pure logic in `src/electrical/`**, with tests written first, no React and no DOM.
- **Legibility is the acceptance test.** After a change to the page, run `npm run shots`, look at
  `wiring.png` (1400 px), `wiring-phone.png` and `wiring-shore-phone.png` (390 px), and put the
  before and after in the PR. No sideways scroll at 390 px; tap targets 44 px on phones (MW-03).
- **Size** (ADR-0019, spec §7): paste the `npm run build` size table before and after. Never edit
  `scripts/budget.json`.
- **Analytics:** each changed event gets its README Analytics row in the same PR.
- **Checks:** `npm test`, `npm run typecheck` and `npm run build` pass, locally and in CI.
- Anything found and not done becomes a `follow-up` issue linked from the PR.

| Id | Title | Depends on | Who |
|---|---|---|---|
| WD-01 | The drawing's model and layout: `Branch.to`, `wiringGraph`, `layoutWiring` (no visible change) | — | mergecrew |
| WD-02 | The drawing on the Wiring page: SVG, status, taps that open the cards | WD-01 | mergecrew |
| WD-03 | Try it on a real iPhone and Android | WD-02 on dev | owner |

---

### WD-01: The drawing's model and layout (no visible change)

Spec §4, §5.3, §5.4. **Depends on:** nothing. **Who:** mergecrew.

**May touch:** `src/electrical/circuits.ts` (`Branch.to`), `src/electrical/diagram.ts` (new),
`src/electrical/diagram.test.ts` (new), `src/electrical/status.ts` (new: `branchStatus` moved from
`src/components/OneLine.tsx`, which imports it from there), `src/electrical/circuits.test.ts`.

**Do:**

- `Branch.to` as spec §4 says, set where `circuits()` recognises each feeder.
- Move `branchStatus` (and the gauge helper it uses) to `src/electrical/status.ts`; `OneLine.tsx`
  imports it. No change in what the cards show.
- `wiringGraph(oneLine, power)`: the nodes and edges of spec §4, in flow order, each with its
  status and the run ids it opens.
- `layoutWiring(graph, width)`: boxes, lines and labels in pixels (spec §5.3), with text split into
  lines at a fixed 0.6 em per character.

**Tests (written first):**

- `circuits.test.ts`: in the family build, `run-main` has `to: 'dcdc'`, `run-cupboard` `to:
  'cupboard'`, the PV pair `to: 'mppt'`; every feeder has a `to`.
- `wiringGraph` for the family build, `couple-transit`, the shore build (`scripts/shots-shore.json`'s
  recipe) and a build with a power station: the nodes each should have and not have (spec §5.4);
  the fuse block node counts `oneLine.dc.length`; each edge's fuse and gauge equal its branch's.
- `layoutWiring` at 358 px and at 720 px, for the same four builds: no box overlaps a box, no label
  overlaps a box, line or label, every box is inside the width, no text under 12 px, every node and
  edge drawn once.

**Done when:** the tests pass, the cards look the same (`wiring.png` and `wiring-phone.png` before
and after), and `npm test`, `npm run typecheck`, `npm run build` pass.

---

### WD-02: The drawing on the Wiring page

Spec §5.1, §5.2, §6, §7, §8. **Depends on:** WD-01. **Who:** mergecrew.

**May touch:** `src/components/WiringDiagram.tsx` (new), `src/pages/WiringPage.tsx`,
`src/components/OneLine.tsx` (an id per section and `data-run` already exist; open a card from
outside), `src/styles.css` (`.wd-*` rules), `src/analytics.ts` (`wiring_viewed` `from`),
`README.md` (Analytics row), `scripts/shots.sh` (a power-station wiring shot, with its seed file).

**Do:**

- `WiringDiagram` renders `layoutWiring(wiringGraph(…), width)` as SVG at the top of the page,
  above the segments; width from the page column (a `ResizeObserver`, re-laid out on resize).
  Colours from the CSS variables; ✓ ▲ ✕ beside each status colour.
- Each box and each line with a card is an `<a>` with a 44 px tap area. A tap scrolls to that part
  of the cards and opens it (spec §5.2), and sends `wiring_viewed` with `from: 'diagram'`; the
  segments and rows send `from: 'list'`.
- Accessibility as spec §6. Print: the drawing in black, the marks kept, on its own page
  (`break-after: page`).
- Memoise the graph and layout on `project.circuits` and the width.

**Tests:** a render test in `src/pages/WiringPage.test.tsx`: the family build shows one box per
graph node with its label; a build with no rough-in shows no drawing; tapping the fuse block box
opens its section.

**Done when:**
- Shots: `wiring.png`, `wiring-phone.png`, `wiring-shore-phone.png` and the new power-station shot,
  before and after, every label legible with nothing overlapping, no sideways scroll at 390 px.
- The Wiring chunk is under 10 KB gzip in the size table.
- `npm test`, `npm run typecheck`, `npm run build` pass.

---

### WD-03: Try it on a real iPhone and Android (owner)

**Depends on:** WD-02 on dev.claudedvan.com. **Who:** owner.

**May touch:** nothing in the repo. Problems go in new issues.

**Do:** On dev.claudedvan.com, on each phone, with the family build: open Wiring and read the
drawing without zooming; tap the fuse block box, a feeder line and the battery, and check each opens
the right cards; swap the inverter to 1,000 W on Setup and see the drawing change; print the page
or save it as PDF.

**Done when:** each problem found is a `bug` issue in the milestone with a screenshot, and a
comment on the issue says what was tried.
