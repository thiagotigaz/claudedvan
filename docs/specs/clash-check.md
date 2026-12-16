# Spec: one clash check for every part of the build

**Status:** Approved by the owner — 2026-12-16 (all recommendations). Decision record:
[ADR-0032](../adrs/0032-solids-declare-fit.md). Tasks:
[clash-check-tasks.md](clash-check-tasks.md).

**In short.** Nothing in the engine checks that parts from different modules stay apart and inside
the van. Each module checks the few things its author thought of, and modules see only the parts of
modules that ran before them. So clashes get through while every check passes. In the reference
family build:
- the rooftop AC housing overlaps the MaxxFan hood by 3/4";
- the diesel heater's tank sits on the sink drain;
- the battery tray pokes through the power cupboard's partition.

This plan gives each 3D part a small piece of intent, `fit`: whether others may sit inside it, pass
through it, or ignore it. One check then runs after the whole build is composed and lists every real
overlap, and every part that pokes through the van's skin or roof. It shows on Setup with a "Show in
3D" link, and the 3D highlights the overlap. It starts as a warning.

Found in the project review of 2026-12-14. The owner picked this plan the same day.

## 1. Goals

- **No silent clash.** Two parts from different modules that overlap by more than a tolerance, and
  that nothing says may overlap, produce a warning naming both parts and the overlap in inches.
- **No part through the skin or roof** unless it is meant to pass (a flue, a vent, a drain).
- **Slot order stops mattering.** The check runs once, after every module, so a later module can't
  hide a clash with an earlier one.
- **Fast:** under 0.2 ms per build, because Setup composes about 32 what-ifs per edit.
- **Few false alarms.** On day one the samples show only the real clashes, which are already
  ticketed. A new module that forgets to declare intent fails a test, not the owner's eyes.

## 2. Non-goals

- Fixtures inside closed furniture (an alarm behind a door: #445 fixes that case) and runs (wires,
  pipes) against solids: later, if this works.
- Under the van: there is no chassis model. The fuel-tank zones stay `noDrill` marks (#444, #450).
- Curved parts: everything is an axis-aligned box today, and stays so.
- Moving parts' open paths: `openChecks` (`src/engine/movers.ts:99`) already tests them.
- Fixing the clashes it finds: #444, #445, #449 and #453 do that.

## 3. What exists today

Measured on 2026-12-14 with a probe over the 8 samples, plus 512 builds (16 vans × 32 module
swaps).

- **Solids are boxes.** `Solid` (`src/engine/types.ts:295`) has `part`, `kind`, `step`, the six
  extents, `module` (set by compose), and optional `move`, `mover`, `layer`, `until` and `finish`.
  `kind` is a drawing colour and is used loosely: the heater tank is `'drawer'`, the bench is
  `'mattress'`. So it can't say what may overlap.
- **`boxes().add` swaps reversed coordinates** (`src/engine/geom.ts:8`). Modules rely on that to
  mirror sides: about 200 reversed calls in the samples. But `galley-carcass` (124 builds) and
  `galley-door` (62) come in reversed on d, which is a real negative size, drawn as a positive box.
- **The van shell.** Only `src/modules/base.ts:21-27` makes shell solids: floor steel, wheel tubs and
  roof bows. The walls are numbers in `g` (`halfAt`, `pillarAt`, `skinAt`, `roof`, `slider`;
  `src/model/derive.ts:35-65`).
- **Overlap checks are pairwise and scattered.**
  - Engine: `doorCheck` and `fixtureClear` (`layout.ts`), `openChecks` (`movers.ts`).
  - Modules: galley, bathroom, tanks, TV, bench, cabinets, solar, roof AC gap.
  - There are three copies of an `overlaps` helper, and four different lists of what doesn't count.
- **Slot order.** Modules run in `SLOTS` order, and `ctx.solids` holds only earlier modules' parts
  (`src/engine/compose.ts:186`). `heat.ts:49` guesses later slots' parts by hand.
- **Settle solids,** the 17 power parts added in the final pass (`compose.ts:239-241`), get no
  `module`.
- **Probe counts.** Pairs are from different modules, overlapping more than 0.1" on all three axes:

  | Sample | Solids | Overlapping pairs | Left after the §4 rules | Real |
  |---|---|---|---|---|
  | family-four-transit | 273 | 30 | 5 | AC × fan 0.75"; heater tank × drain 1.75"; battery tray × partition 0.25", and 0.75" outside its cupboard |
  | family-bath-front-transit | 157 | 17 | 5 | AC × fan; galley over the wheel well (already warns) |
  | couple-sprinter | 88 | 8 | 3 | none new |
  | the other five | 88–137 | 6–12 | 0–2 | none |

  The intended overlaps:
  - power gear inside the cupboard or bay;
  - drains and heater pipes through the floor layers;
  - ceiling backers sitting in the furring;
  - a hard-point replacing floor foam;
  - backing plates touching floor steel;
  - the drain stub rising into a reserved galley.

  Overlaps inside one module (25 in the family build) are all intended: the toilet in its
  cabinet, the sink in the counter.

  Of the 512 sweep builds, the 77 that pass every check all have silent overlaps: AC × fan in 77,
  tank × drain in 74.
- **Timing** (Node, warm):
  - compose: 1.76 ms;
  - naive all-pairs check: 0.76 ms;
  - sorted by d and swept, with typed arrays: **0.06 ms**.

## 4. Intent: `fit` on a solid

```ts
interface Solid {
  // …existing fields
  fit?: 'space' | 'soft' | 'pass';
  within?: string;     // a part id this solid must stay fully inside
  cuts?: string[];     // part ids this solid notches or replaces where they meet
}
```

| `fit` | Meaning | Examples |
|---|---|---|
| `space` | others may sit fully inside it | a power cupboard, an electrical bay, a reserved galley, a wheel-well box |
| `soft` | ignored: it squashes or hangs | mattresses, curtains, cushions |
| `pass` | may cross panels up to 1.5" thick and the skin; still clashes with tanks, appliances and other `pass` parts | drains, relief lines, flues, vents, cable glands |
| (none) | solid: overlapping another solid is a clash | panels, tanks, appliances, batteries |

**Defaults from today's fields, so most solids need no change:**
- `kind: 'future'` → `space`;
- marks and deadener → ignored;
- two parts with `layer` (wall, ceiling) → they notch each other;
- shell solids (floor steel, tubs, bows) are part of the shell, not of a module.

**`within`** says a part must stay inside a container: the battery tray inside the cupboard. Poking
out is reported as a clash with the container. **`cuts`** says a part notches or replaces another
where they meet: the hard-point replaces the floor foam, and ceiling backers are let into the
furring.

## 5. The check: `clashes(project)`

`src/engine/clash.ts` (new, pure) runs once at the end of `compose`, next to `openChecks`:

1. **Pairs.** Take every solid with a `module`, sort by `d0`, and sweep: compare only boxes that
   overlap in `d`, then in `x` and `h`. Check only pairs from different modules.
2. **Rules.**
   - Skip pairs that §4 allows.
   - Ignore contact of 1/4" or less on the thinnest axis.
   - Skip a pair that one module's own check already judges: the check lists its `parts` (a new
     optional `Check.parts`).
3. **Shell.** A solid that reaches past `halfAt(h)` (the skin), above `g.shell.roof`, or below the
   floor steel is reported, unless it is `pass`. Roof units are measured by their full housing, not
   their hole.
4. **The bunk raised.** Bunk parts are also tested at their raised position (`move`). Drawers stay
   with `openChecks`.
5. **Bad boxes.** A solid that came in reversed on `h` or `d` is reported as "negative size".
   `boxes().add` keeps swapping `x` for mirroring, but records the flip.
6. **Output.** Two checks, group `fit`:
   - `parts-clash`: "2 clashes", with the detail listing each pair ("Rooftop AC housing and MaxxFan
     hood overlap 3/4" (galley side)") and their part ids in `parts`;
   - `parts-shell`: "1 part through the van", with its part.

## 6. Where it shows

- **Setup's check list,** with the other checks, failing and warning first. Each pair has a "Show in
  3D" link to `#build/<step>/<view>/<part>` (`src/pages/buildHash.ts:36`). The step is the later of
  the two parts' steps.
- **Build 3D** draws the overlap box in the highlight colour at that step.
- **Compare** shows the count like any check.
- **`compose.test.ts`** requires every sample to pass every check (`:28`), so the check stays
  `warn` and the test allows the known clashes until their tickets land (§7).

## 7. Rollout

1. **The engine, not shown.**
   - `fit`, `within`, `cuts`, `Check.parts`, the flip record, and `module` on settle solids.
   - `clashes()` with its tests.
   - A ratchet test listing today's sample pairs: a new pair fails CI, and a fixed pair must be
     removed from the list.
2. **Tag the intended overlaps** found in §3, module by module, until the ratchet list holds only
   real clashes.
3. **Show it** as a `warn` on Setup and in 3D, once #444, #445, #449 and #453 have landed, or with
   their pairs still listed as known.
4. **A guard for new modules.** Composing every module on every van (as `compose.test.ts` does)
   fails if a new module brings an overlap that isn't listed. Bulky bought items without a solid
   fail a test (§8).
5. **Fail level** for deep overlaps comes later, only with the owner's OK (§10, Q1).

## 8. Bought items without a solid

The grey tank is bought "at the drain" but never drawn, so nothing can clash with it. A test lists
the catalog groups that take space (tanks, batteries, fridges, heaters, water heaters, inverters,
chargers, toilets, the TV) and fails when a build buys one with no solid for it. A known gap (the
grey tank, which waits for a plumbing plan) is listed with its issue.

## 9. Risks

| Risk | Mitigation |
|---|---|
| Intent isn't tagged on new parts, and warnings flood | Defaults from existing fields cover most solids; the ratchet and the every-module test fail in CI, not on the owner's screen |
| Exemptions are too broad (all `future`, all `soft`) and hide real clashes | `pass` still clashes with tanks and appliances; `space` lets others inside but not through its walls; the probe's real clashes stay in the ratchet test as cases that must be found |
| Setup slows down | The swept check is 0.06 ms; DE-style perf numbers are in the PR |
| The check and module checks report the same clash twice | `Check.parts` lets compose skip pairs a module already judges |

## 10. Decisions

The owner took every recommendation on 2026-12-16: 1A, 2A, 3A, 4A, 5A.

1. **How strict.**
   - **A (recommended):** warn only, ignoring contact of 1/4" or less. A fail level for deep
     overlaps (over 1/2") comes later with your OK.
   - B: fail above 1/2" from the start.
   - C: a 1/16" tolerance, as the drawer check uses.
2. **How it reads.**
   - **A (recommended):** one check for clashes and one for parts through the van, each listing its
     pairs.
   - B: one check per pair (many more rows on Setup and Compare).
3. **Which positions.**
   - **A (recommended):** closed, plus the bunk raised; drawers stay with their own check.
   - B: closed only.
4. **Bought bulky items must have a solid,** enforced by a test.
   - **A (recommended):** yes, with known gaps listed.
   - B: no.
5. **Scope.**
   - **A (recommended):** solids and the shell now; fixtures inside closed furniture and runs later,
     as their own plan.
   - B: everything at once.
