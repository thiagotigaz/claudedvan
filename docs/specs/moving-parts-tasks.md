# Tasks: see it from the rear doors, and see the drawers open

The work for [moving-parts.md](moving-parts.md) (the spec, § numbers below) and
[ADR-0028](../adrs/0028-moving-parts.md). Each task is one PR, mergeable on its own, and leaves
`main` working. Once the owner approves the plan, each task becomes a GitHub issue in a milestone
"Moving parts" with the label `moving-parts`, under one epic issue; status lives there
(ADR-0016). A task whose dependencies are open is `blocked`; the PR that closes its last
dependency moves it to `agent-ready`.

**Who does what.** mergecrew branches may not touch `.github/`, `scripts/deploy.sh` or `.npmrc`
(ADR-0011). The task marked **owner** needs a real phone. No task needs a van.

**Rules for every task:**

- **Follow the spec.** If something in it is wrong, change the spec in the same PR and say why.
- **No new dependency.** No three.js on the Setup page.
- **Pure logic in `src/engine/`**, with tests written first, no React and no DOM. Components only
  draw what those functions return.
- **Never invent a number.** Travel comes from the slide (`slideFor`) or a module option; anything
  else is `estimate` with a note.
- **Legibility is the acceptance test.** After a change to a page, run `npm run shots`, look at the
  1400 px and the `-phone.png` (390 px) shots, and put the before and after in the PR. No sideways
  scroll at 390 px; buttons 44 px on phones (MW-03).
- **Size** (ADR-0019, spec §9): paste the `npm run build` size table before and after.
- **Analytics:** each new event or param gets its README Analytics row in the same PR.
- **Checks:** `npm test`, `npm run typecheck` and `npm run build` pass, locally and in CI.
  `src/engine/compose.test.ts` stays green.
- Anything found and not done becomes a `follow-up` issue linked from the PR.

| Id | Title | Depends on | Who |
|---|---|---|---|
| MP-01 | Moving parts in the engine: `Solid.mover`, `Project.movers`, `placed()` | — | mergecrew |
| MP-02 | Every slide-out part is a mover, with travel from its slide | MP-01 | mergecrew |
| MP-03 | `elevation()`: the build seen from the rear doors | MP-01 | mergecrew |
| MP-04 | Setup map: Above and Rear doors tabs | MP-03 | mergecrew |
| MP-05 | Setup map: Closed / Open switch that slides the drawers | MP-02, MP-04 | mergecrew |
| MP-06 | Build 3D: tap a drawer to slide it; Open all / Close all | MP-02 | mergecrew |
| MP-07 | Check: an open drawer hits nothing; aisle left beside it | MP-02, #140 (the family builds' aisle drawers, owner picks the fix) | mergecrew |
| MP-08 | Try it on a real iPhone and Android | MP-05, MP-06 | owner |

Order: MP-01, then MP-02 and MP-03 in parallel, then MP-04, MP-06 and MP-07, then MP-05, then
MP-08.

### MP-01: Moving parts in the engine: `Solid.mover`, `Project.movers`, `placed()`

Spec §4. Add `Solid.mover` and the `Mover` type to `src/engine/types.ts`, and `Project.movers` to
`Project` in `src/engine/compose.ts`; compose fills in `module`. Add `placed(solid, project, open)`
in `src/engine/movers.ts`, where `open` is a fraction (0–1) or a map of mover id to fraction. Tests: a box with no mover never moves; a box with
one moves by `fraction × travel` on each axis; an unknown mover id throws in tests. No module
declares movers yet, so nothing on screen changes.

### MP-02: Every slide-out part is a mover, with travel from its slide

Spec §4. In `src/modules/underbed.ts` (`slab-drawers`, `drawer-bank`) and `src/modules/galley.ts`:
add every drawer box and front, the slab, its fascia and the stove on it, and a chest fridge's
tray and fridge, **closed**, tagged with their mover. Declare each `Mover` with a label a person
reads ("Aisle drawer, passenger side"), its step and its travel: the slide length from `slideFor`
(`source: 'design'`, the note names the slide), the slab's `slab.travel`. Keep the `open` option
working by applying `placed(…, 1)` to movers when `open` is true, so the Build page checkbox still
works until MP-06. Tests: every box with a mover moves with it; `compose.test.ts` composes every
module, open and closed; with `open`, the same boxes come out as today, except that **every**
drawer now comes out, by its slide length.

### MP-03: `elevation()`: the build seen from the rear doors

Spec §5. `src/engine/elevation.ts`, next to `layout.ts`: furniture solids projected on x and h,
seen from the rear doors, nearer drawn over further; the shell outline at the door frame, floor and
wheel tubs; boxes grouped into the same areas as `layout()` so they jump to the same slot; movers
shifted by `open`. Tests: each sample composes; the three under-bed options give three different
elevations; open drawers stick out past the carcass.

### MP-04: Setup map: Above and Rear doors tabs

Spec §5. In `src/components/LayoutMap.tsx` (and `SetupPage.tsx` for the caption): two tabs,
**Above** and **Rear doors**; the rear view draws `elevation()` with the same text and click
rules as the plan. Clicking an area opens its slot in both views. Event `setup_view_changed`.
Shots of Setup at 1400 px and 390 px with each under-bed option, in the PR.

### MP-05: Setup map: Closed / Open switch that slides the drawers

Spec §6. A **Closed | Open** switch on the map. Both views draw every mover at the switch's
fraction, sliding in 0.4 s with a CSS transform, instant with `prefers-reduced-motion`. Starts
closed; not saved. Event `setup_open_toggled`. Shots closed and open, in the PR.

### MP-06: Build 3D: tap a drawer to slide it; Open all / Close all

Spec §7. In `src/scene/Build3D.tsx` and `Scene.tsx`: each mover's boxes in one group; a tap on a
moving part selects it and slides it open or closed over 0.4 s (eased in `useFrame`, `invalidate()`
only while moving; instant with reduced motion); a hand pointer over movers on desktop. In
`BuildPage.tsx`: "Open all" / "Close all" replace the "Slab and drawer out" checkbox, shown only
when a mover is built by this step. Then remove `compose`'s `open` option and `Ctx.open`. Event
`part_slid`. Check `npm run perf`: closed and still, no more draw calls than before.

### MP-07: Check: an open drawer hits nothing; aisle left beside it

Spec §8. **Depends on:** MP-02 and #140. Fully open, the aisle drawers of the family build (into the
toilet cabinet) and of the bathroom-in-front build (into the galley) hit furniture, so #140 fixes
those builds first and every sample still passes every check.

`openChecks` (`src/engine/movers.ts`) is called in `compose`, beside `doorCheck` and `fixtureClear`.
It is not a module check: the under-bed module composes before the galley and the bathroom, so its
module never sees them. One check per mover: fail
when `placed(…, 1)` overlaps furniture built in the finished build, naming it; for drawers and the
fridge tray that open into the aisle, an `ok` check whose value is the aisle left beside the open
part, in inches (`Status` has no "info"). Tests with a sample where a drawer is made to hit the
galley.

### MP-08: Try it on a real iPhone and Android (owner)

On a phone, at dev.claudedvan.com: switch Setup between Above and Rear doors with each under-bed
option; Closed / Open; on Build, tap each drawer and the slab, and Open all / Close all, then turn
the model with one and two fingers. Note anything that is hard to read, slow, or opens when you
meant to turn. File each problem as an issue.
