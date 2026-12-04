# Tasks: compare builds side by side

The work for [compare-builds.md](compare-builds.md) (the spec, § numbers below) and
[ADR-0026](../adrs/0026-compare-builds.md). Each task is one PR, mergeable on its own, and leaves
`main` working. Once the owner approves the plan, each task becomes a GitHub issue in a milestone
"Compare builds" with the label `compare-builds`, under one epic issue; status lives there
(ADR-0016). A task whose dependencies are open is `blocked`; the PR that closes its last
dependency moves it to `agent-ready`.

**Who does what.** mergecrew branches may not touch `.github/`, `scripts/deploy.sh` or `.npmrc`
(ADR-0011). Tasks marked **owner** need a real phone or GA4. No task needs a van.

**Rules for every task:**

- **Follow the spec.** If something in it is wrong, change the spec in the same PR and say why.
- **No new dependency.**
- **Pure logic in `src/compare/`** (and `src/engine/` for CB-01), with tests written first, no
  React and no DOM. Components only lay out what those functions return.
- **Never invent a number.** Every number on the page comes from `compose`, the catalog or a van
  profile. Test fixtures are the samples in `src/recipes/`.
- **No purchases, progress or saved-build ids** in Compare, its links or its analytics
  (ADR-0020, spec §9, §11).
- **Phones first.** After a change to a page, run `npm run shots`, look at the 1400 px and the
  `-phone.png` (390 px) shots, and put the before and after in the PR. No sideways scroll at
  390 px; selects 16 px and buttons 44 px on phones (MW-03).
- **Size** (ADR-0019, spec §10): paste the `npm run build` size table before and after. Compare is
  a lazy chunk of at most 15 KB gzip from CB-04 on.
- **Analytics:** each new event or param gets its README Analytics row in the same PR. No prices,
  names or recipe contents.
- **Checks:** `npm test`, `npm run typecheck` and `npm run build` pass, locally and in CI.
  `src/engine/compose.test.ts` stays green.
- Anything found and not done becomes a `follow-up` issue linked from the PR.

| Id | Title | Depends on | Who |
|---|---|---|---|
| CB-01 | Modules report numbers: `Project.facts` | — | mergecrew |
| CB-02 | `buildFacts` and `glance`: the deciding numbers and cost by phase | CB-01, CB-03 | mergecrew |
| CB-03 | `compareBuilds`: parts, options, store parts, lines, checks, only in this build | — | mergecrew |
| CB-04 | The Compare view: up to three columns, phone layout, "Only what differs" | CB-02, CB-03, MW-03 (#129) | mergecrew |
| CB-05 | Any build on any van; `#compare`; ways in from My builds and Explore | CB-04 | mergecrew |
| CB-06 | Colours and finishes in Compare | CB-04, FS-06 (#186), FS-07 (#187) | mergecrew |
| CB-07 | Share a comparison as a link | CB-05 | mergecrew |
| CB-08 | Try it on a phone; GA4 dimensions | CB-04 to CB-07 on dev | owner |

CB-01 and CB-03 can start at once. CB-02 follows both (it uses CB-03's row types). CB-06 and
CB-07 touch different parts of `CompareBuilds.tsx` and can run in parallel; the later one
rebases. CB-01 touches `water.ts` and `power.ts`, which FB-07 (#68), FB-09 (#89) and FB-10 (#90)
also change; CB-07 touches `share.ts`, which FS-08 (#188) also changes. The later PR rebases.

---

### CB-01: Modules report numbers: `Project.facts`

Spec §5.1. **Depends on:** nothing. **Who:** mergecrew.

**May touch:** `src/engine/types.ts` (`Facts`, `Contribution.facts`, `settle`'s return),
`src/engine/compose.ts` (merge facts into `Project.facts`), `src/modules/water.ts`,
`src/modules/power.ts`, `src/engine/compose.test.ts`, `src/modules/water.test.ts`,
`README.md` ("How it is built": one line on `facts`).

**Do:**

- The `Facts` type of §5.1 and `Project.facts`, always an object (`{}` for a build with no water
  and no power).
- `compose` merges each contribution's `facts`, and each `settle`'s, in slot order.
- `water.ts`: `freshGal` and `greyGal` from the tanks it places, the same sums its checks use.
  Export `GAL_PER_PERSON_DAY = 2` and use it in the `tank-fresh` check, whose text stays the same.
- `power.ts`: `powerDays` and `usableWh` from the `budget()` each `settle` already computes, for
  the battery bank and the power station.
- No check text, total or step changes.

**Tests:** the family sample reports `freshGal` 48 and a `powerDays` equal to what its
`energy-days` check shows (rounded the same way); a build with no water and no power module has
`facts` `{}`; a power station build reports `powerDays`; no two modules set the same key in any
sample; every module in every van still composes (`compose.test.ts`).

**Done when:** `npm test` passes and the family build's total, steps and checks are unchanged
(compare `npm test` output or a snapshot of totals before and after).

---

### CB-02: `buildFacts` and `glance`: the deciding numbers and cost by phase

Spec §5.2, §6 (the first two sections). **Depends on:** CB-01, CB-03. **Who:** mergecrew.

**May touch:** `src/compare/facts.ts` (new), `src/compare/facts.test.ts` (new).

**Do:**

- `buildFacts(project)`: every fact of §5.2. `byPhase` from each "now" shopping line's step's
  phase (`project.steps[project.stepIndex.get(line.step)]`). Seats and sleeps through `cardFacts`.
  Water days = `freshGal / (GAL_PER_PERSON_DAY × max(1, sleeps))`, one decimal.
- A cache by `recipeKey(recipe)` and van, as `summaryOf` does, cleared past 400 entries.
- `glance(facts[])` returns the sections "At a glance" and "Cost by phase" as `Section`s, with the
  texts of §5.2 ("Van's own", "No bed", "No tank", "No battery", "No limit", "All pass"), `same`,
  and `delta` from column A for money and counts.

**Tests,** written first, on the samples: the six phases add up to `now` within a cent; the
family build gives 4 seats, sleeps 4, 48 gal, 6 days for 4, 266 h and 60 steps (today's numbers;
update the test if a family-build PR changes them, never the code to match); a build with no seats
module gives "Van's own"; a build with no power module gives "No battery"; `powerDays` Infinity
gives "No limit"; the same build twice gives every row `same`; the deltas of column A are empty and
B's are B minus A.

**Done when:** `npm test` passes and nothing outside `src/compare/` changed.

---

### CB-03: `compareBuilds`: parts, options, store parts, lines, checks, only in this build

Spec §6. **Depends on:** nothing. **Who:** mergecrew.

**May touch:** `src/compare/rows.ts` (new: `Cell`, `Row`, `Section`, `SectionId`),
`src/compare/diff.ts` (new), `src/compare/diff.test.ts` (new).

**Do:**

- `compareBuilds(builds)` for two or three `{ recipe, project }`, returning the sections of §6
  after "Cost by phase": Only in this build, Parts of the build, Options, Store parts, Shopping
  lines, Checks. (Colours and finishes come in CB-06.)
- Parts: one row per slot with a module in any column, in `groupSlots()` order; cell text the
  module name, `money` from `project.totals.byModule`; an empty slot shows the slot's `none` name
  or "None".
- Options: only for slots with the same module in every column, only values that differ (resolved
  with `valuesFor`), labelled "Module · Option" and worded as Setup words them (inches with shop
  fractions through the existing formatter). Van measurements only when every column has the same
  van.
- Store parts: each catalog `Group` whose chosen item differs (from each project's `bom`): item
  name and unit price.
- Shopping lines: per column, the lines (by catalog id) not in every column, with count and money,
  and the list.
- Checks: every check id that is not `ok` in at least one column; "—" where a build lacks it.
- Only in this build: per column, module names no other column has, or "Nothing".
- `same` on every row; sections with nothing to show still return (the view says "All the same").

**Tests,** written first: two copies of one sample give `same` everywhere and empty "only" lists;
the family build, the couple build and the family build with the bathroom by the bench, in that
order, give "only in" A the water tanks, galley counter, overhead cabinets, diesel heater, battery
bank and solar, B the platform bed and open garage, and C "Nothing" (§8.1's mock-up); a
changed option on the same module gives exactly one Options row; options are skipped for slots
whose modules differ; a swap in one build gives one Store parts row; three builds where only C
differs mark the row not `same`; a check that warns in one build and is absent from the other
shows "—"; line money per column adds up to the lines listed.

**Done when:** `npm test` passes and nothing outside `src/compare/` changed.

---

### CB-04: The Compare view: up to three columns, phone layout, "Only what differs"

Spec §7.1, §8, §10, §11. **Depends on:** CB-02, CB-03, MW-03 (#129). **Who:** mergecrew.

**May touch:** `src/components/CompareBuilds.tsx`, `src/compare/picks.ts` (new: the remembered
columns), `src/compare/picks.test.ts` (new), `src/pages/SetupPage.tsx` (the builds list and the
lazy import only), `src/styles.css` (the compare block), `src/analytics.ts` (if a helper is
needed), `scripts/shots.sh`, `scripts/shots-compare.json` (new seed), `README.md` (Analytics, and a
sentence on Compare builds in the **Setup** bullet of the page list).

**Do:**

- `CompareBuilds` renders `glance()` and `compareBuilds()` for two or three columns: "+ Add a
  build", ✕ on B and C, A always there.
- `picks.ts`: load and save `camper-workbench.compare` (`{ v: 1, cols, differ }`, ids only),
  check it on load, fall back when a saved build is gone; pure over a `Storage`-like object like
  `src/builds/store.ts`.
- Setup stops composing every sample and saved build for the list: the pickers get recipes and
  names; only the shown columns compose, only in Compare mode. `CompareBuilds` is a lazy chunk
  (`React.lazy`), with a short "Working out the builds…" while it loads.
- Phone layout below 640 px as §8.1: labels on their own line, values in equal columns, sticky
  header with letters and selects, "Only in this build" full width per build, folds with counts,
  floor plans one at a time with A/B/C chips at one scale. Desktop as §8.2.
- "Only what differs", on at first and remembered.
- Analytics: `compare_opened` (`source: tab`, `builds`) and `compare_changed` (`build` with
  `kind`, `added`, `removed`, `differences` with `on`).
- `scripts/shots.sh`: `compare` at 1400 px and `compare-phone` at 390 px with three builds (family,
  couple, family with the bathroom by the bench), seeded through `scripts/shots-compare.json`.

**Tests:** `picks.ts`: round trip; a missing saved build falls back to the next build not shown;
a bad stored value starts fresh; never more than three columns; link columns are not saved.

**Done when:** in `compare-phone.png` all three columns' "At a glance" values are readable with no
sideways scroll and no text over text; the header stays at the top in a scrolled shot; with
"Only what differs" on, two copies of the same sample show "All the same" under each fold; the
1400 px shot shows three columns and three floor plans; opening Setup in "Plan the build" mode
composes only the active build (checked by a console count or the Performance panel, said in the
PR); the size table shows the Compare chunk at 15 KB gzip or less.

---

### CB-05: Any build on any van; `#compare`; ways in from My builds and Explore

Spec §7.1 (gallery), §7.2, §7.3, §11. **Depends on:** CB-04. **Who:** mergecrew.

**May touch:** `src/components/CompareBuilds.tsx`, `src/compare/picks.ts`, `src/compare/*.test.ts`,
`src/pages/SetupPage.tsx` (mode follows the hash), `src/App.tsx` (`fromHash`, "Save as a new
build"), `src/components/MyBuilds.tsx` (one button), `src/pages/ExplorePage.tsx` (one link),
`src/analytics.ts` (`routeOf` knows `compare`), `src/analytics.test.ts`, `src/styles.css`,
`README.md` (Analytics).

**Do:**

- The picker gains a "Gallery" group from `GALLERY` (shown only when it has builds).
- The Van row is a van `<select>` per column, grouped by make (`vanGroups`). Another van composes
  `{ ...recipe, van }` in memory; the header adds "on <van name>"; the pick is kept in `picks`.
  "Save as a new build" under that column adds it to My builds (`build_created`, source
  `compare`).
- `#compare` opens Setup in Compare mode; switching Setup's mode writes `#compare` or `#setup`, so
  Back works. MW-02's navigation shows Setup as the open tab.
- My builds: "Compare builds" next to "New build" opens Compare with A your build and B your most
  recently changed other build. Explore: "Compare with your build" in an opened card's note opens
  Compare with B that card's build.
- Analytics: `compare_opened` sources `address`, `my_builds`, `explore`; `compare_changed`
  `what: van` with `van_id`; `build_created` source `compare`. `routeOf('#compare')` is page
  `compare`.

**Tests:** a van pick survives a reload of `picks`; a column on another van composes with that
van's id and keeps module options; `routeOf` and `cleanUrl` for `#compare`; a gallery pick with
an empty `GALLERY` never shows the group.

**Done when:** in the shots, the family build on the Mercedes-Benz Sprinter 144 high roof shows its
failing checks next to the Transit column at 390 px and 1400 px; `#compare` opened in a new tab
lands on Compare; Back from Compare returns to "Plan the build"; "Save as a new build" adds one
build and Compare stays open.

---

### CB-06: Colours and finishes in Compare

Spec §6 (Colours and finishes). **Depends on:** CB-04, FS-06 (#186), FS-07 (#187). **Who:**
mergecrew.

**May touch:** `src/compare/diff.ts`, `src/compare/diff.test.ts`, `src/compare/facts.ts` (the
cache key only), `src/components/CompareBuilds.tsx`, `src/styles.css`.

**Do:**

- A "Colours and finishes" section from `Project.finishes`: one row per `FINISH_GROUPS` group with
  parts in any column (material and colour name, a 20 px swatch), part overrides as their own
  rows, and the van's paint ("Not set" when empty, "approximate colour" as on Setup).
- `same` compares material and colour, not the label text.
- The facts and rows cache key includes `finishes` (if `recipeKey` doesn't yet, add it there with
  a test, since `summaryOf` has the same need).

**Tests:** two builds differing only in the cabinet fronts' colour give one differing row; a part
override shows as its own row; a build with only defaults against another with only defaults
gives "All the same".

**Done when:** a seeded comparison of the family build with navy fronts against the plain family
build shows one differing finishes row with both swatches, readable at 390 px.

---

### CB-07: Share a comparison as a link

Spec §9, §11. **Depends on:** CB-05. **Who:** mergecrew.

**May touch:** `src/engine/share.ts` (export the payload helpers, no behaviour change),
`src/engine/share.test.ts`, `src/compare/link.ts` (new), `src/compare/link.test.ts` (new),
`src/App.tsx` (read `#compare/…` like `#share/…`, clear the hash), `src/components/CompareBuilds.tsx`,
`src/analytics.ts`, `src/analytics.test.ts`, `README.md` (Analytics; a line on comparison links).

**Do:**

- `share.ts` exports `sharePayload(recipe)` (what `shareHash` puts after `#share/`) and
  `decodePayload(payload, subject)` (what `decodeShare` does after the prefix). `shareHash` and
  `decodeShare` use them; every existing share test passes unchanged.
- `link.ts`: `compareHash(recipes)` → `#compare/<p1>~<p2>[~<p3>]`; `decodeCompare(hash)` → two or
  three recipes, or the first error prefixed "Build 2 of the link: ". Limits of §9.
- App reads `#compare/…` on load and on `hashchange`, fills "From the link" columns, opens Compare
  and replaces the hash with `#compare`. Each link column has "Save as my build" (`build_created`,
  source `compare`). Your builds and the active build don't change.
- "Share this comparison" copies the link as Setup's share bar does, with the message of §9.
- Analytics: `compare_link` (`action`, `builds`, `valid`). `cleanUrl` cuts `#compare/…` to
  `#compare`.

**Tests:** round trip of two and three samples; a link with one bad part refuses with "Build 2 of
the link: …"; four parts refuse; a part over `MAX_PAYLOAD` refuses; no `done`, purchases or ids in
the hash (decode a link made from a build with progress); `cleanUrl` drops the payload; share
links made before this PR still decode (the existing fixtures).

**Done when:** a comparison link copied on desktop opens the same columns in a private window,
read-only, and "Save as my build" adds that build; the PR states the length of a link of three
family-size builds.

---

### CB-08: Try it on a phone; GA4 dimensions (owner)

**Depends on:** CB-04 to CB-07 on dev. **Who:** owner.

**May touch:** GA4 only; bugs go in new issues.

**Do:**

- On dev.claudedvan.com, on a phone, upright: compare your build with two samples; turn "Only what
  differs" off and on; put the family build on a Sprinter in column B; share the comparison to
  another phone or a laptop and open it there.
- In GA4, register the event-scoped dimensions `what`, `on` and `builds`. `source`, `kind`,
  `valid` and `van_id` exist already; register `action` if PT-09 (#149) hasn't.

**Done when:** each problem found is a `bug` issue in the milestone with a screenshot, and the
dimensions exist.
