# Spec: see it from the rear doors, and see the drawers open

**Status:** Approved by the owner — 2026-12-07. Decision record: [ADR-0028](../adrs/0028-moving-parts.md).
Tasks: [moving-parts-tasks.md](moving-parts-tasks.md). Ticket: #362.

**In short.** Setup's floor plan shows the van only from above, and only closed. Two of the three
under-bed options look almost the same from above, and nothing shows a drawer or the kitchen slab
pulled out. This plan adds a **rear-doors view** next to the plan on Setup, drawn from the composed
build like the plan is. It also makes every slide-out part (drawers, the kitchen slab, galley
drawers, a chest fridge's tray) a **moving part** that a module declares once. Setup can then show the build open or
closed, and on the Build page you **tap a drawer to watch it slide out** and tap again to close it.
Nothing new is downloaded on Setup (no three.js there). No new dependency.

The owner asked for this on 2026-12-06:

> "On the setup page we only show the top. You should be able to see from the back as well. When
> I'm selecting under the bed options, I can barely see the difference from the top. Also it does
> not show the drawers extended. Not only on the setup page but also on the build page, we should
> be able to click those drawers and see them sliding out, opening and closing, so you can
> visualize the design."

## 1. Goals

- On Setup, see the build **from above and from the rear doors**, and switch between them in one
  tap. Changing the under-bed option visibly changes the rear view.
- On Setup, see the build **closed or open**: every drawer and the slab at full travel, sliding
  between the two.
- On Build, **tap a drawer or the slab in 3D** to slide it open; tap again to close it. "Open all"
  and "Close all" do every moving part at once.
- How far a part slides comes from its slide (full-extension slides travel their own length), not
  from a guessed fraction.
- Works on a 390 px phone. Setup stays light (SVG only); the Build page's 3D does no more work
  while nothing is moving.

## 2. Non-goals

- Hinged parts (cupboard doors, the rear doors, the bed platform lid). They swing round a hinge,
  which needs a pivot and an angle, not a travel. Later (§10), after this lands.
- The bunk lift. It already has its own slider (`t`, `Solid.move`) and stays as it is.
- A full walk-around Van page (#179, parked).
- Remembering which drawers are open in the address or in a saved build.

## 3. What exists today

| Thing | Today | Where |
|---|---|---|
| Setup floor plan | `LayoutMap`: footprints from `layout(project)`, seen from above, rear doors at the bottom. Click a footprint to open its slot. Always closed. | `src/components/LayoutMap.tsx`, `src/engine/layout.ts` |
| Rear view | Only on Drawings: `RearView`, hand-drawn from `g` for the kitchen-slab layout. It doesn't draw the drawer bank or the open garage from their solids. | `src/views/RearView.tsx` |
| Open state | One boolean: `compose(recipe, { open })`. With it, `slab-drawers` pulls the slab out by `slab.travel` and **one** drawer by `0.75 × drawer length`; `drawer-bank` pulls one drawer per row by `0.75 × length`; the galley pulls one drawer per bay sideways into the aisle by `0.75 × length`, and a chest fridge's tray by its full slide length. The 0.75 is not sourced. | `src/modules/underbed.ts`, `src/modules/galley.ts`, `src/engine/compose.ts` |
| Build page | A "Slab and drawer out" checkbox in Show. Ticking it composes the whole build again; parts jump, no slide. | `src/pages/BuildPage.tsx` |
| Clicking a part in 3D | Selects and names it (`handlers`, `describe()`). | `src/scene/Scene.tsx` |
| Slides | Lengths the catalog sells (`SLIDES_BB`, `SLIDES_LOCK`) and `slideFor(boxLen, kind)`. | `src/modules/hardware.ts` |

## 4. Moving parts in the engine (ADR-0028)

A module adds its moving parts **closed**, and says how each one moves:

```ts
// src/engine/types.ts
interface Solid {
  // …
  /** this box slides with a moving part: which one (Project.movers) */
  mover?: string;
}
interface Mover {
  id: string;            // unique in the build: 'slab', 'underbed-drawer-1', 'galley-drawer-2'
  label: string;         // 'Kitchen slab', 'Aisle drawer, passenger side'
  module: string;        // filled in by compose
  step: string;          // the step that builds it; it can open from that step on
  /** where it goes fully open, in inches along x (across), h (up), d (forward from the rear doors) */
  travel: { x?: number; h?: number; d?: number };
  /** where the travel number comes from */
  source: 'spec' | 'design' | 'estimate';
  ref?: string;
  note?: string;
}

// src/engine/compose.ts
interface Project { /* … */ movers: Mover[] }
```

- Every box that slides with the part (box, front, the stove on the slab) carries the same
  `mover` id. Views move them by `fraction × travel`, with `fraction` from 0 (closed) to 1 (open).
  **Opening never runs `compose` again.**
- **Every** drawer and the slab is a mover, not one per row. Showing "both states" is now the
  view's job.
- **Travel.** A full-extension slide moves the drawer its own length, so `travel` is the slide
  length from `slideFor` (`source: 'design'`, the note names the slide). The kitchen slab keeps
  `slab.travel`. A part whose slide is unknown uses `estimate` with a note. The 0.75 goes.
- `compose`'s `open` option and `Ctx.open` are removed once the Build page no longer uses them
  (MP-06). Until then they keep working, so each task merges on its own.
- A helper `placed(solid, project, open)` returns the box shifted by its mover's travel ×
  fraction. `layout()`, the rear elevation (§5), checks (§8) and the 3D all use it.

## 5. The rear-doors view on Setup

A new pure projection, `elevation(project, 'rear', open)` in `src/engine/elevation.ts`, the twin
of `layout()`:

- It projects the furniture solids on x (across) and h (up), looking forward from the rear doors,
  driver side on the left (as `RearView`). Nearer boxes are drawn over further ones, by `d0`.
- It draws the shell outline at the rear door frame (`g.shell`), the floor, and the wheel tubs.
- It groups boxes into the same areas as `layout()` (bed, under-bed, galley, bathroom, bay), so a
  click jumps to the same slot. The wheel wells and the sliding door are left out: the tubs are
  in the shell, and the door is not furniture seen from behind.
- Each mover is shifted by `open` (0 to 1), so open drawers stick out towards you, drawn over what
  is behind them.

`LayoutMap` gets two tabs, **Above** and **Rear doors** (open question 1 asks about **Side**).
Both read `layout()` and `elevation()`; both use the inch-sized text rules of the plan. The
caption under the map follows the tab ("Seen from above, rear doors at the bottom" / "Seen from the
open rear doors, driver side on the left").

The point of the view: the three under-bed options must look different at a glance.

| Option | From above | From the rear doors |
|---|---|---|
| Kitchen slab and two drawers | One box between the wells | The slab under the shelf, the stove bay above it |
| Bank of pull-out drawers | One box between the wells | 1–3 columns of drawer fronts, in tiers |
| Open garage | One box between the wells | An empty opening up to the bed |

A test composes each sample with each under-bed option and checks that the three rear elevations
differ.

## 6. Open and closed on Setup

- A two-way switch on the map, **Closed | Open**, 44 px tall on phones. It slides every mover from
  0 to 1 or back in 0.4 s (CSS transform on the mover's group), instantly with
  `prefers-reduced-motion`.
- Open, the plan shows drawer boxes past the carcass and into the aisle or past the rear doors;
  the rear view shows them coming towards you.
- Clicking a footprint still jumps to its slot. The switch is the only way to open things on Setup
  (open question 2).
- The switch's state is per page view; it starts closed.

## 7. Tap a drawer on the Build page

- **Tap or click a moving part** in 3D: it slides open over 0.4 s; tap again to close. It is also
  selected, as today, so its name shows (open question 3).
- The pointer becomes a hand over a moving part on desktop.
- **"Open all" / "Close all"** buttons replace the "Slab and drawer out" checkbox in Show. They show
  only when the build has a mover that is built by the current step.
- A mover can't open before its step: before that step, it isn't built.
- **Animation without re-composing.** Each mover's boxes sit in one three.js group; a `useFrame`
  eases the group's position and calls `invalidate()` only while something is moving. When nothing
  moves, the canvas draws nothing new (`frameloop="demand"` stays).
- The build-how-to plan (ADR-0027) wants a tap on some parts to open their inside. When both land,
  a tap on a moving part slides it; its inside opens from the part panel (open question 3).

## 8. A check: open drawers hit nothing

A check per mover, using `placed(…, 1)`. `openChecks` in `src/engine/movers.ts` makes them, and
`compose` calls it beside `doorCheck` and `fixtureClear`. They are not a module check: the under-bed
module composes before the galley and the bathroom (`SLOTS` order in `src/engine/types.ts`), so its
module never sees what its drawers would hit.

- **Fail** (`open-<mover id>`, "… opens clear") when a box of the fully open part overlaps, by more
  than 1/16", furniture built in the finished build (no `until`; kinds `ply`, `lumber`, `drawer`,
  `metal`, `future`; not a layer, a mark or the base), naming what it hits and by how many inches.
  Not counted: the mover's own boxes, boxes of other movers (checked closed), a box the part already
  overlaps closed (its carcass and slides), and soft parts (the curtain).
- **Aisle left** (`aisle-<mover id>`): for drawers and trays that open into the aisle (x travel, or d
  travel towards the cab), an `ok` check whose value is how much aisle is left beside the open part,
  in inches: from its side to the nearest other furniture or to the wall, over the depth and height
  the open part takes beyond its closed place. A number to read, not judged (no sourced minimum
  yet). `Status` has only `ok`, `warn` and `fail`, so there is no separate "info" kind.

## 9. Phones, speed, analytics

- **Phones.** Tabs and the Closed/Open switch are 44 px; the rear view fits 390 px with no sideways
  scroll; text stays legible (run `npm run shots`, look at the `-phone.png`).
- **Size** (ADR-0019): Setup's chunk grows by at most 4 KB gzip; the Build 3D chunk by at most
  3 KB gzip. Paste the `npm run build` table before and after.
- **Draw calls.** Closed and still, the 3D draws no more calls than today (`npm run perf`).
- **Analytics** (README rows in the same PR): `setup_view_changed` (`view`: `above` or `rear`),
  `setup_open_toggled` (`state`), `part_slid` (`mover_kind`: `drawer` for drawers and the chest
  fridge's tray, `slab` for the kitchen slab; `state`; `via`: `tap` or `all`). No ids of the build,
  no prices.

## 10. Later, not in this plan

- Hinged parts: cupboard and power cupboard doors, the bed lid, rear and sliding doors (a pivot and
  an angle on `Mover`).
- The Drawings page's hand-drawn views using `placed()` to draw open drawers dashed.
- The bunk lift as a mover.

## 11. Risks

| Risk | What we do |
|---|---|
| A module forgets to tag a box (a front stays behind) | A test: every box of a mover moves with it; `compose.test.ts` composes every module open and closed |
| The rear view is busy with the bunk and the bed in front | Furniture only, the same filter as `layout()`; a bed above 40" is drawn as an outline |
| Tapping to open fights tapping to select or to turn the model | Tap = select + slide; drag = turn, as today; tested on a real phone (MP-08) |
| Travel numbers look precise but aren't | Every mover carries `source`, shown in the part panel like van numbers |

## 12. Open questions for the owner

**Owner's answers, 2026-12-07:** all recommended (1A, 2A, 3A, 4A, 5A).

| # | Question | Options | Recommended |
|---|---|---|---|
| 1 | Which views on Setup? | A. Above and Rear doors. B. Above, Rear doors and Side. | **A.** The rear view is the one that tells the under-bed options apart; Side can come later. |
| 2 | How do you open things on Setup? | A. One Closed / Open switch for the whole map. B. Tap each drawer on the map. | **A.** A tap on the map already jumps to the slot, and footprints on a phone are small. |
| 3 | On Build, what does a tap on a drawer do? | A. Slides it and selects it. B. Selects it; a "Slide out" button in the part panel moves it. | **A.** It is what you asked for: click it and watch it slide. |
| 4 | Hinged doors in this plan? | A. Not now; slides only (§10). B. Include the cupboard doors. | **A.** Ship sliding first; hinges need a different model. |
| 5 | The open-drawer check | A. Fail when it hits something; aisle left shown as a number. B. Also warn under a set aisle width. | **A.** We have no sourced minimum aisle width. |
