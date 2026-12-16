# Tasks: one clash check for every part of the build

The work for [clash-check.md](clash-check.md) (the spec, § numbers below) and
[ADR-0032](../adrs/0032-solids-declare-fit.md). Each task is one PR, mergeable on its own, that
leaves `main` working.

Once the owner approves the plan, each task becomes a GitHub issue in a milestone "Clash check",
labelled `clash-check`, under one epic issue; status lives there (ADR-0016). A task whose
dependencies are open is `blocked`. The PR that closes its last dependency moves it to
`agent-ready`.

**Who does what.** mergecrew branches may not touch `.github/`, `scripts/deploy.sh` or `.npmrc`
(ADR-0011). No task needs a phone or a van.

**Rules for every task:**

- **Follow the spec.** If something in it is wrong, change the spec in the same PR and say why.
- **No new dependency.**
- **Pure logic in `src/engine/`,** tests first.
- **The shopping list doesn't change.** BOM, steps and checks stay as they were (the pinned compose
  test), unless the task says otherwise. Tagging intent changes no geometry.
- **Speed:** give compose's time for the family build before and after (`npm run perf` or a vitest
  bench). The check must stay under 0.2 ms.
- **Checks:** `npm test`, `npm run typecheck` and `npm run build` pass, locally and in CI.
- Anything found and not done becomes a `follow-up` issue linked from the PR.

| Id | Title | Depends on | Who |
|---|---|---|---|
| CC-01 | `fit`, `within`, `cuts`, `Check.parts`, flips recorded, settle solids get their module (no visible change) | — | mergecrew |
| CC-02 | `clashes()` and the ratchet test of today's pairs (no visible change) | CC-01 | mergecrew |
| CC-03 | Tag the intended overlaps until the ratchet lists only real clashes | CC-02 | mergecrew |
| CC-04 | Bought bulky items need a solid | CC-02 | mergecrew |
| CC-05 | Show it: two `fit` checks on Setup, "Show in 3D", the overlap in Build 3D | CC-03 | mergecrew |

---

### CC-01: Intent fields, flips and settle solids (no visible change)

Spec §4, §5 step 5. **Depends on:** nothing. **Who:** mergecrew.

**May touch:** `src/engine/types.ts`, `src/engine/geom.ts`, `src/engine/compose.ts`, tests.

1. **Tests first:**
   - `boxes().add` with reversed `h` or `d` records `flipped: 'h' | 'd'` on the solid;
   - reversed `x` records nothing (mirroring);
   - every solid of every sample has a `module` (the settle solids included).
2. Add `fit`, `within` and `cuts` to `Solid`, and `parts` to `Check`, all optional, with doc
   comments that copy the spec's table.
3. Compose sets `module` on the settle solids (`compose.ts:239-241`).

**Done when:**
- [ ] The tests pass, and the BOM, steps and checks of every sample are as they were.

### CC-02: `clashes()` and the ratchet test (no visible change)

Spec §5, §7 step 1. **Depends on:** CC-01. **Who:** mergecrew.

**May touch:** `src/engine/clash.ts` and `clash.test.ts` (new), tests.

1. **Tests first:**
   - two boxes from different modules overlapping by 1" are a clash;
   - 1/4" contact is not;
   - the same module is not;
   - `space` lets a box sit inside but not cross its walls;
   - `pass` crosses a 3/4" panel but clashes with a tank;
   - `within` reports poking out;
   - a part past `halfAt` is a shell problem unless it is `pass`;
   - a flipped box is reported;
   - the bunk raised is tested;
   - a pair listed in a module check's `parts` is skipped.
2. `clashes(project)` sorts by `d0` and sweeps, as spec §5 says, and returns the pairs and the shell
   problems. It is not called from compose yet.
3. **The ratchet** (`src/engine/clash.test.ts`): compose every sample and list its clashes. The
   expected list is today's pairs. A new pair fails, and so does a listed pair that no longer
   happens (remove it).
4. Time it on the family build; give the number in the PR.

**Done when:**
- [ ] `clashes()` finds the family build's AC × fan and heater tank × drain, unless their tickets
  have landed.
- [ ] The ratchet test passes.
- [ ] It runs in under 0.2 ms.

### CC-03: Tag the intended overlaps

Spec §3, §4, §7 step 2. **Depends on:** CC-02. **Who:** mergecrew.

**May touch:** `src/modules/*.ts` (only `fit`, `within`, `cuts` on solids, and `parts` on checks),
`src/engine/clash.ts` (defaults), tests.

1. Tag each intended overlap the spec lists:
   - the power cupboard and bay as `space`, with the batteries, inverter and busbars `within` them;
   - drains, relief lines and heater pipes as `pass`;
   - ceiling backers `cuts` the furring;
   - the hard-point `cuts` the floor foam;
   - the reserved galley as `space`;
   - mattresses and curtains as `soft`.
2. Add `parts` to the module checks that already judge a pair: the galley over the wheel well, tank
   fits, the TV, the bench and the cabinets.
3. Shrink the ratchet list after each tag, until it holds only real clashes. Each remaining pair
   names its issue (#444, #445, #449, #453), or a new `follow-up` issue you open.
4. Compose every module on every van, as `compose.test.ts` does, and add the same ratchet over that
   sweep.

**Done when:**
- [ ] The sample ratchet holds only real clashes, each naming its issue.
- [ ] The sweep ratchet is in `npm test`.
- [ ] The BOM, steps and checks are unchanged.

### CC-04: Bought bulky items need a solid

Spec §8. **Depends on:** CC-02. **Who:** mergecrew.

**May touch:** `src/engine/clash.test.ts` (or a new test), `src/modules/*.ts` (solids for items
that lack one), tests.

1. **Test:** for every sample and the module sweep, each bought item in a space-taking group (spec
   §8) has a solid. Its part id ties it to the item: through `parts[*].items`, or the solid's part
   id.
2. Add solids for the items that lack one, where the module knows the place. The grey tank waits
   for a plumbing plan: list it as known, and open a `needs-plan` issue for grey water if there is
   none.

**Done when:**
- [ ] The test passes, with the known gaps listed.
- [ ] Any BOM change is listed, and the BOM hash is re-pinned if it changes.

### CC-05: Show it

Spec §5 step 6, §6. **Depends on:** CC-03. **Who:** mergecrew.

**May touch:** `src/engine/compose.ts`, `src/engine/clash.ts`, `src/pages/SetupPage.tsx` (check
links), `src/scene/*` (the overlap box), `src/pages/buildHash.ts`, tests, shots.

1. Compose calls `clashes()` once at the end and adds `parts-clash` and `parts-shell` (group `fit`,
   `warn`).
2. Setup's check list gets a "Show in 3D" link per pair, to the later step with the part selected.
   Build 3D draws the overlap box in the highlight colour at that step.
3. `compose.test.ts` allows those two checks to warn for the pairs the ratchet lists. Everything
   else stays as it was.

**Done when:**
- [ ] The family build shows its real clashes on Setup (shots at 1400 and 390 px), and "Show in 3D"
  opens the step with the overlap drawn (shot).
- [ ] The checks pass, and compose's time is in the PR.
