# Architecture and design decisions

One file per decision, numbered, never renumbered. Each says what was decided, why, what else was
considered, and whether it still holds. When a decision changes, write a new ADR that supersedes
the old one and mark the old one `Superseded by ADR-NNNN`; don't rewrite history.

Agents: read these before changing anything they touch. If your change contradicts one, stop and
write the superseding ADR in the same PR, or ask the owner.

| ADR | Decision | Status |
|---|---|---|
| [0001](0001-adopt-adrs.md) | Record decisions as ADRs | Accepted; where open work goes amended by 0016 |
| [0002](0002-framework-vans-modules-recipes.md) | The app is a framework: van profiles, swappable modules per slot, recipes | Accepted |
| [0003](0003-build-order-by-phase.md) | Every part belongs to a step; steps sit in fixed phases | Accepted |
| [0004](0004-units-and-coordinates.md) | Inches, and one coordinate system everywhere | Accepted |
| [0005](0005-bed-structure.md) | Bed on wall ledgers and beams; rear post feet through the floor on steel plates | Accepted; front posts amended by 0009; holes in the steel amended by 0012 and 0025 |
| [0006](0006-bunk-safety.md) | The rope only lifts the bunk; nothing printed carries a person | Accepted |
| [0007](0007-wiring-and-water-routing.md) | One electrical bay, home runs, wires high, water low, cross under the floor | Accepted; amended by 0021 (power cupboard) |
| [0008](0008-catalog-and-trusted-stores.md) | Prices from shared catalog files; several options per part, best value first | Accepted; where purchases live amended by 0020 |
| [0009](0009-ready-made-water-tanks.md) | Ready-made water tanks over the wheel wells; front posts start at the bed | Accepted; tank straps amended by 0021 |
| [0010](0010-van-data-must-be-sourced.md) | Every van number has a source or stays an estimate | Accepted |
| [0011](0011-hosting-and-voice.md) | Static site on claudedvan.com; voice-over recorded offline | Accepted |
| [0012](0012-owner-family-build.md) | The owner's own build: what is picked and why | Accepted, changes often |
| [0013](0013-sound-deadening.md) | Sound deadener on the walls, floor and wheel wells | Accepted |
| [0014](0014-saving-builds-in-stages.md) | Saving and sharing builds in stages: the browser first, a backend only when the numbers ask | Accepted; the Explore page amended by 0029 |
| [0015](0015-finishes.md) | Finishes are coatings and colours in the recipe, priced and scheduled, and they travel with the build | Accepted |
| [0016](0016-work-tracking-in-github-issues.md) | Open work and its status live in GitHub issues; docs change only when work is done | Accepted; practice amended 2026-12-14 |
| 0017, 0018 | Not used: these numbers went to two plan PRs that were closed unmerged on 2026-12-03 (#124 weight budget, #125 garage offline). The ideas wait as #94 and #95. | — |
| [0019](0019-phone-performance.md) | A size budget in every build; the page before the 3D, the 3D before analytics | Accepted; budgets owner-only and the CSS line amended 2026-12-14 |
| [0020](0020-purchase-tracker.md) | Purchases live in the browser, per build, in their own key; never in links or the gallery | Accepted |
| [0021](0021-family-build-fixes.md) | A power cupboard under the bed, and water tanks held by what surrounds them | Accepted |
| [0022](0022-print-binder.md) | The build binder is the browser's print of a print page; the 3D prints as pictures | Accepted |
| [0023](0023-wiring-and-safety.md) | Circuits are computed from the runs and judged against cited rules; safety rules attach to steps like the van maker's | Accepted; the diagram amended by 0030 |
| [0024](0024-build-calendar.md) | The weekend calendar is worked out from the build every time; its settings ride on the recipe | Accepted |
| [0025](0025-hot-water-and-propane.md) | Hot water and propane are swappable options; propane lives in one sealed, floor-vented locker | Accepted |
| [0026](0026-compare-builds.md) | Compare builds is a read-only view over composed builds; numbers come from modules; a comparison shares as a list of share links | Accepted |
| [0027](0027-build-how-to.md) | Build steps open into cited sub-steps; connections and inside views come from the model where it can say them; system layers are a view setting, not recipe data | Accepted |
| [0028](0028-moving-parts.md) | Modules declare moving parts closed, with a travel; views slide them without composing again; Setup gets a rear elevation from the solids | Accepted |
| [0029](0029-explore-into-setup.md) | Explore folds into Setup's first fold until the gallery has builds of its own; `#explore` opens that fold | Accepted; amends 0014 |
| [0030](0030-wiring-diagram-drawing.md) | The Wiring page gets a computed drawing of the parts above its cards, in screen pixels; groups of circuits are one box | Accepted |
| [0031](0031-drawings-from-the-model.md) | Drawings come from one registry; generated from solids unless curated; phone labels are numbered markers in screen pixels | Accepted |
| [0032](0032-solids-declare-fit.md) | Solids say how they may overlap; one clash check runs after the whole build | Accepted |
