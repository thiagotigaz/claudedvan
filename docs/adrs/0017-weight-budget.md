# ADR-0017: Weight comes from the shopping list; the van's ratings are sourced numbers

**Status:** Proposed — 2026-12-03. Spec: [`specs/weight-budget.md`](../specs/weight-budget.md).
Tasks: [`specs/weight-budget-tasks.md`](../specs/weight-budget-tasks.md).

## Context

No module has a weight today. The owner's van is probably a T-350 passenger van with about
2,660 lb of payload (`docs/vans/transit-250-hr-options.md`), and the family build adds wood,
48 gal of water, a 300 Ah battery, a roof air conditioner and solar. A rough count from the current
modules (spec §9) puts the family build, with four people and full water, a few hundred pounds
over that. The planner should say so before anything is bought.

Three things need a decision because they touch the framework (ADR-0002) and the data rules
(ADR-0008, ADR-0010):

1. Where a part's weight lives, so swaps and new modules get it for free.
2. Where the van's ratings live, given that most are unknown until someone reads a label.
3. Where the trip load (people, gear, water) lives, without a new field in recipes, share links
   or build files.

## Decision

- **Every catalog row has a weight per unit, with a source.** Three new columns in
  `data/catalog*.csv`: `Weight Lb` (per `Unit`, as sold), `Weight Source` (`spec`, `measured`,
  `estimate` or `off`) and `Weight Ref` (a URL for `spec`, otherwise a short note that says where
  the number came from or that it is a guess). `off` means the item doesn't ride in the van:
  tools, load-test sandbags. The rule is ADR-0010's: never invent a number; a guess is an
  `estimate` that says so.
- **The build's weight is its shopping list.** Weight = sum of `qty x Weight Lb` over every priced
  line, now and later, after swaps. Sheet goods and boards count as whole units bought, so
  offcuts make the total a little heavy, on the safe side. 3D solids are not weighed: walls and
  ceilings are surfaces with no thickness, and two sources for one part would double count.
- **What the shopping list can't see, modules add.** A new optional `Contribution.mass` lists
  contents and anything that isn't a catalog line: water in the tanks, diesel in the heater tank,
  propane in a cylinder. Each has pounds, a position and a source. Liquid densities come from
  `data/materials.csv`, which also holds the solid densities that sheet and board weights in the
  catalog are worked out from.
- **Positions come from the 3D layout.** A line's position is the volume center of the solids it
  builds: the part named on the line (new optional `BomLine.part`), else the parts whose
  `info.items` list the item, else the module's solids, else the middle of the build area. The
  axle split uses only the position along the van (`d`, ADR-0004) and the lever rule between the
  axles.
- **The van's ratings are optional, sourced numbers on the profile.** `VanProfile.weights`
  holds `NumDef`s for GVWR, payload, front and rear GAWR, and the empty van's weight on each
  axle. A missing or zero value is unknown, and the check says to read the door-jamb label. The
  Setup page lets anyone type their label's numbers, saved as recipe values under the van id,
  the same way shell dimensions are today.
- **The trip load is recipe values, not a new field.** People, their weight, gear and how full
  the tanks are live under the `load.` owner in `Recipe.values` (`load.adults`, `load.kidLb`, …),
  defined in `src/engine/weight.ts`. Share links, build files and `checkRecipe` already carry
  values, so nothing changes in their format.
- **Three checks, the usual statuses:** payload, front axle, rear axle. Under 90% of the rating is
  `ok`, 90 to 100% is `warn` ("close"), over 100% is `fail` ("over").

## Consequences

- Every new catalog row needs a weight. A test fails if a row used by any module in any van has
  no `Weight Source`.
- Swapping a battery or a tank changes the weight with no module code: the swapped row has its
  own weight.
- About 380 catalog rows need a weight once. Most are small; the heavy ones (sheets, boards,
  appliances, tanks, batteries) are a few dozen and get real sources first.
- The family build's numbers stay `estimate` until the owner reads the label (#80) and weighs the
  empty van per axle at a truck scale.
- A module that holds something heavy that isn't bought (water, fuel) must add it as `mass`, or
  the total is short. Reviewers check this like they check `step` on every solid.

## Alternatives considered

- **Weigh the 3D solids by volume and material density.** More exact for wood, and positions come
  free. Rejected for now: wall and ceiling panels are surfaces with no thickness, appliances are
  boxes with no density, and both sources would count the same plywood twice. Possible later for
  sheet goods only, if offcuts turn out to matter.
- **Required weight keys in `VanDefs` for every van.** Forces numbers into 17 profiles, most of
  which would be guesses. Optional keys let a van show "unknown" honestly.
- **A new `load` field on `Recipe`.** Cleaner to read, but it changes share links, build files,
  `checkRecipe` and the gallery format. Values already go everywhere a recipe goes.
- **Weights in the module code.** Breaks ADR-0008's split (modules compute quantities, the catalog
  holds facts about items) and makes swaps wrong.
