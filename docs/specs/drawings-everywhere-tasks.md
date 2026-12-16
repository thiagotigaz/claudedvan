# Tasks: drawings for every build, readable on a phone

The work for [drawings-everywhere.md](drawings-everywhere.md) (the spec, § numbers below) and
[ADR-0031](../adrs/0031-drawings-from-the-model.md). Each task is one PR, mergeable on its own,
that leaves `main` working.

Once the owner approves the plan, each task becomes a GitHub issue in a milestone "Drawings
everywhere", labelled `drawings`, under one epic issue; status lives there (ADR-0016). A task
whose dependencies are open is `blocked`. The PR that closes its last dependency moves it to
`agent-ready`.

**Who does what.** mergecrew branches may not touch `.github/`, `scripts/deploy.sh` or `.npmrc`
(ADR-0011). The task marked **owner** needs a real phone. No task needs a van.

**Rules for every task:**

- **Follow the spec.** If something in it is wrong, change the spec in the same PR and say why.
- **No new dependency.**
- **Pure logic in `src/engine/`** (`drawings.ts`, `sheet.ts`), tests first, no React, no DOM.
- **Sizes from the model.** Never type a dimension into a view (CLAUDE.md). Text in drawings stays
  in inches, except the phone markers (ADR-0031).
- **Legibility is the acceptance test.**
  - After any change, run `npm run shots` and look at every sheet the change touches, at 1400 and
    390 px, for the samples that have it.
  - Put before and after shots in the PR.
  - At 390 px: no sideways scroll, nothing under 11 px at the opening zoom, no label cut off.
- **Size** (ADR-0019, spec §9): paste the `npm run build` size table before and after. Never edit
  `scripts/budget.json`.
- **Checks:** `npm test`, `npm run typecheck` and `npm run build` pass, locally and in CI.
- Anything found and not done becomes a `follow-up` issue linked from the PR.

| Id | Title | Depends on | Who |
|---|---|---|---|
| DE-01 | The drawings registry: `drawingsFor`, the page, the tab and the hash read it | — | mergecrew |
| DE-02 | The bed views split into lower bed and bunk; platform-bed drawings (#87) | DE-01 | mergecrew |
| DE-03 | Phone markers, the parts list and tap-to-zoom for the bed views | DE-01 | mergecrew |
| DE-04 | The sheet generator and its legibility test (no visible change) | DE-01 | mergecrew |
| DE-05 | Generated sheets on the page: under-bed storage first | DE-03, DE-04 | mergecrew |
| DE-06 | Galley sheets with named cut-outs and levels | DE-05 | mergecrew |
| DE-07 | Overhead cabinets: dividers and end panels as solids, then their sheet | DE-05 | mergecrew |
| DE-08 | Bathroom: panel solids and cut-list rows, then their sheets | DE-05 | mergecrew |
| DE-09 | The whole-van overview sheet | DE-05 | mergecrew |
| DE-10 | Try every sample's drawings on a real iPhone and Android | DE-06 to DE-09 on dev | owner |

---

### DE-01: The drawings registry

Spec §3, §4, §6.4, §7. **Depends on:** nothing. **Who:** mergecrew.

**May touch:** `src/engine/drawings.ts` and `drawings.test.ts` (new), `src/pages/DrawingsPage.tsx`,
`src/nav.ts`, `src/nav.test.ts`, `src/App.tsx` (the phone tab), `README.md`.

1. **Tests first:**
   - `drawingsFor(project)` gives the bed sheet with the five views for `bunk-over-bed` builds, and
     none for others (until DE-02);
   - `#drawings/side` and `#drawings/bed/side` open the same view;
   - an unknown sheet or view opens the first.
2. `drawingsFor` registers the five current views as the curated bed sheet. The page reads it
   instead of `recipe.modules.bed === 'bunk-over-bed'`.
3. **The empty state:** "Nothing to draw yet: pick a bed or a galley on Setup", with a button to
   Setup. The Drawings phone tab shows when the list isn't empty, and More lists it otherwise.
4. Rewrite PB-10's issue (#165) so it prints `drawingsFor`'s sheets: one turned page per view.

**Done when:**
- [ ] Bunk builds look as before (shots of all five views at 1400 and 390 px).
- [ ] Couple builds show the empty state, and their phone tab moves to More (shot).
- [ ] The checks pass, and the Drawings chunk size is in the PR.

### DE-02: The bed views split into lower bed and bunk; platform-bed drawings

Spec §4. **Depends on:** DE-01. **Who:** mergecrew. Closes #87. If #408 is still open, fix the Top
view's cupboard drawers here, and close it too.

**May touch:** `src/views/*`, `src/engine/drawings.ts`, `src/model/derive.ts` (read only, unless
`g.lower` lacks something the platform bed needs), tests.

1. Split each bed view's content into the layers for the lower bed (deck, ledgers, beams, posts up
   to the deck, under-bed storage) and the layers for the bunk.
2. `platform-bed` gets Side, Rear, Top and Floor from the lower-bed layers, with its deck height,
   beam and ledger positions, deck sheets and seams, and the flare. Corner detail stays bunk-only.
3. Each view's `bounds`, `focus` and `MIN_TEXT` work for both beds.

**Done when:**
- [ ] The four couple samples show the platform bed's four views (shots at 1400 and 390 px).
- [ ] The family build's five views are the same as before DE-02 (before and after shots).
- [ ] The checks pass.

### DE-03: Phone markers, the parts list and tap-to-zoom for the bed views

Spec §6.1–6.3, ADR-0031. **Depends on:** DE-01. **Who:** mergecrew.

**May touch:** `src/draw/prims.tsx` (`Callout`), `src/draw/Sheet.tsx`, `src/draw/startView.ts`,
`src/pages/DrawingsPage.tsx`, the page's CSS, tests.

1. **Tests first:** in a pure helper,
   - markers are numbered in build order;
   - the zoom for a part puts its dimension text at 11 px or more on a 390 px screen;
   - dimension text that would be under 11 px at Fit is hidden at Fit.
2. On screens ≤ 700 px, `Callout` draws a 22 px numbered marker in screen pixels (a counter-scaled
   group) in the margin column, with its leader. The list under the drawing gives the number, the
   part's name, its cut-list size and the height ladder.
3. A view opens at Fit. Tapping a marker or a row zooms to the part and highlights its row; Fit goes
   back. Markers are buttons with an `aria-label` (spec §8).
4. Desktop is unchanged.

**Done when:**
- [ ] At 390 px, every bed view of the family build and of a couple build reads at its opening zoom
  (shots), and tapping a marker zooms to it (a short GIF in the PR).
- [ ] The desktop shots are the same as before.
- [ ] The checks pass, and the Drawings chunk plus its CSS stays within budget.

### DE-04: The sheet generator and its legibility test (no visible change)

Spec §5, §6.3, §10. **Depends on:** DE-01. **Who:** mergecrew.

**May touch:** `src/engine/sheet.ts` and `sheet.test.ts` (new), `src/engine/types.ts` (the
optional `drawing` on a module's contribution), tests.

1. **Tests first:**
   - projection: a 10 × 20 × 30 box projects to the right rectangles in top, side and end;
   - nearer boxes are listed first;
   - dimension chains merge edges under 1" apart;
   - at most 8 dimensions per view;
   - a box of negative or zero size makes the view report a problem instead of shapes.
2. `generatedSheet(project, moduleId)` returns the views, shapes, dimensions and numbered labels.
   Each label carries its part's name and cut-list size by part id.
3. **The legibility test** (`src/engine/sheet.test.ts`, run like `compose.test.ts`):
   - compose every furniture module on every van, and generate its sheet;
   - fail on text boxes that overlap, on dimension text under 11 px at the opening zoom of a 390 ×
     506 px box (markers excluded), on a negative box, and on a label for a part that isn't in the
     cut list.

   Modules that fail today are listed in the test as known, each with the task that fixes it
   (DE-06 to DE-08).

**Done when:**
- [ ] The generator and the test are in `npm test` and pass, with the known list in the PR.
- [ ] Nothing visible changes.

### DE-05: Generated sheets on the page: under-bed storage first

Spec §5, §6. **Depends on:** DE-03, DE-04. **Who:** mergecrew.

**May touch:** `src/views/GeneratedView.tsx` (new), `src/engine/drawings.ts`,
`src/pages/DrawingsPage.tsx`, `src/modules/underbed.ts` (curated `drawing` data only), tests.

1. `GeneratedView` draws a generated view with the same primitives and fills as the bed views,
   markers on phones and labels on desktop.
2. `drawingsFor` adds a generated sheet for `open-garage`, `drawer-bank` and `slab-drawers`, with
   rear and top views. The slab's current bed-view layer stays, and the sheet adds the drawers.
3. Curated data: drawer heights and the slab's travel as named dimensions.

**Done when:**
- [ ] Every sample with under-bed storage shows its sheet (shots at 1400 and 390 px).
- [ ] The DE-04 test passes for these modules without a known entry.
- [ ] The checks pass.

### DE-06: Galley sheets with named cut-outs and levels

Spec §5. **Depends on:** DE-05. **Who:** mergecrew.

**May touch:** `src/modules/galley.ts` (curated `drawing` data, and solids only if a panel is
missing), tests, shots.

1. `galley-build` gets three views: from the aisle, from above, and from the end. The named
   dimensions are the sink and cooktop cut-outs (from the end, from the wall), the counter height,
   the kick and the door widths.
2. `galley-later` gets one view: its reserved footprint, L × D × H.

**Done when:**
- [ ] The family build's galley sheet reads at 1400 and 390 px (shots).
- [ ] Every label's size matches its cut-list row (the DE-04 test).
- [ ] The checks pass.

### DE-07: Overhead cabinets: dividers and end panels as solids, then their sheet

Spec §3, §5. **Depends on:** DE-05. **Who:** mergecrew.

**May touch:** `src/modules/storage.ts`, tests, shots.

1. Model the dividers and end panels as solids, from the same numbers the cut list uses. Keep the
   three slices that follow the wall curve as they are.
2. The sheet gets an elevation along each wall (the runs, door widths and where the cabinets stop),
   plus an end view with the wall curve behind, labelled "end panel: trace the wall".

**Done when:**
- [ ] The family build's cabinets sheet reads at 1400 and 390 px (shots).
- [ ] The BOM is unchanged: the pinned compose test passes, or the PR lists every changed line.
- [ ] The checks pass.

### DE-08: Bathroom: panel solids and cut-list rows, then their sheets

Spec §3, §5. **Depends on:** DE-05. **Who:** mergecrew.

**May touch:** `src/modules/bathroom.ts`, tests, shots.

1. `toilet-cabinet` and `wet-bath` get one solid per panel and a cut-list row for each, sized from
   their options. The wet bath's walls follow the van's wall curve the way the galley does.
2. Each gets a sheet: from the aisle and from above, with the door and the lid or shower pan height
   named.

**Done when:**
- [ ] The two bathroom samples show their sheets (shots at 1400 and 390 px).
- [ ] The cut list lists the panels.
- [ ] The checks pass. Re-pin the BOM hash if it changes, and list the lines.

### DE-09: The whole-van overview sheet

Spec §4. **Depends on:** DE-05. **Who:** mergecrew.

**May touch:** `src/engine/drawings.ts`, `src/engine/sheet.ts`, `src/views/GeneratedView.tsx`, tests.

1. It is the first sheet of every build that has furniture: the view from above, and the view from
   the driver side. Each furniture module is an outline with its name and overall size, inside the
   van outline (`g.shell`, `halfAt`), with the sliding door and the wheel wells marked.
2. On phones, the module names are markers, with the list below. A tap on a module opens its own
   sheet.

**Done when:**
- [ ] Every sample's overview reads at 1400 and 390 px (shots).
- [ ] The checks pass.

### DE-10: Try every sample's drawings on a real iPhone and Android

Spec §1, §6. **Depends on:** DE-06 to DE-09 on the dev site. **Who:** owner.

1. Open Drawings for each sample on a real iPhone and a real Android. Check that you can read every
   sheet without pinching, that tapping a marker zooms to its part, and that Fit brings it back.
2. Write anything that's hard to read or wrong as a comment, with a screenshot. Each becomes an issue.
