# Spec: compare builds side by side

**Status:** Approved by the owner — 2026-12-04. Decision record: [ADR-0026](../adrs/0026-compare-builds.md).
Tasks: [compare-builds-tasks.md](compare-builds-tasks.md).

**In short.** Setup's "Compare builds" already puts two builds next to each other. This plan makes
it the place to decide between layouts or vans: up to three builds, the numbers that decide (cost,
cost by phase, seats, beds, water days, days off the grid, hours of work, checks), what each build
has that the others don't, and an "Only what differs" switch. It works on a 390 px phone. Any
build can be tried on another van without saving anything. A comparison can be shared as a link.
Purchases never show here (ADR-0020). No server, no new dependency.

The owner picked this idea (2026-12-04):

> "Put two or three builds next to each other: total cost, seats and beds, water and power days,
> what each has that the other doesn't. Useful when deciding between layouts or vans."

## 1. Goals

- Two or three builds side by side, readable on a phone held upright.
- The numbers that decide first: cost now, with spare money and later; cost by phase; seats;
  sleeps; fresh water and how many days it lasts; days off the grid; hours of work; holes in the
  body; checks that fail or warn.
- What each build has that the others don't: modules, options, swapped store parts, shopping
  lines, and (after the finishes plan) colours.
- Hide what is the same with one switch.
- Compare a sample, a gallery build or a friend's link with your own build.
- The same build on two vans, to choose the van.
- Send a comparison to someone as a link.

## 2. Non-goals

- No purchases, "spent" or receipts. ADR-0020: they never reach Compare builds.
- No weight row. No module has a weight yet; that is #94 (`needs-plan`). When #94 lands, it adds a
  row here.
- No editing from Compare. "Plan the build" is where a build changes.
- No more than three builds at once (open question 1).
- No 3D side by side. The floor plans stay the visual comparison.
- No "merge the best of both" build.
- No server and no short links. Comparison links are long like share links; stage 2 short links
  (#58) would shorten both.
- No print layout of its own. The browser prints the page; the binder (#167) doesn't include it.

## 3. User stories

| # | As a… | I want to… | Done when |
|---|---|---|---|
| C1 | family choosing a layout | see two layouts' cost, seats, beds, water and power days at once | "At a glance" shows each of them for every column, on one phone screen for two builds. |
| C2 | builder | see a third option | "+ Add a build" adds a third column; ✕ on a column removes it. At most three. |
| C3 | builder | see only what is different | "Only what differs" hides rows where every column is the same, below "At a glance" and "Cost by phase". Remembered. |
| C4 | builder | know what I give up | "Only in this build" lists, per column, the modules no other column has. |
| C5 | builder | see where the money goes | "Cost by phase" has six rows (Prep to Finish); each part row shows its module's cost. Money and numbers show the change from column A. |
| C6 | builder | compare a sample with mine | The pickers list my build, my other builds, the samples and the gallery. |
| C7 | builder deciding on a van | see my build on another van | The "Van" row of each column is a van picker. Changing it shows the build on that van, with its checks; nothing is saved. "Save as a new build" keeps it. |
| C8 | builder | get there fast | `#compare` opens it; My builds has "Compare builds"; an opened Explore card has "Compare with your build". |
| C9 | builder | send a comparison to my partner | "Share this comparison" copies a link. It opens the same columns, read-only, with "Save as my build" on each. |
| C10 | anyone | not leak what I paid | No purchases, progress or saved-build ids in Compare, its links or its analytics. |
| C11 | builder on a phone | not scroll sideways or lose track of columns | At 390 px there is no sideways scroll; the column letters and names stay at the top while scrolling. |

## 4. What exists today

| Area | Today | File |
|---|---|---|
| Where | A mode of Setup: "Plan the build" and "Compare builds" tabs, remembered in `camper-workbench.setup.mode`. No address of its own. | `src/pages/SetupPage.tsx` |
| Columns | Two, A and B, each a `<select>`: "Your build", "Your other builds", "Samples". No gallery. B starts at the first build whose recipe id differs from A's. | `src/components/CompareBuilds.tsx` |
| Totals rows | Build now, with spare money, bought later, steps, holes in the body (list), checks that fail, checks that warn, problems. Money shows B minus A. | same |
| Van rows | Van name; "Values changed": a count of changed values, not which ones. | same |
| Part rows | One row per slot that has a module in either build, under the Setup groups (`groupSlots()`), with the module name. | same, `src/components/slotGroups.ts` |
| Differences | Rows that differ get a left bar and a tint (`tr.diff`). Equal rows always show. | `src/styles.css` (`/* compare */`) |
| Floor plans | Both builds' floor plans at one scale (`unionFrame`). | `src/components/LayoutMap.tsx` |
| Phone | Below 640 px the pickers and maps stack. The table stays three columns (26/37/37%), about 40 rows long, with no sticky header. | `src/styles.css` |
| Cost of opening Setup | Setup composes all eight samples and every saved build for the compare list on every visit, even in "Plan the build" mode. | `SetupPage.tsx` (`samples`, `saved`) |
| Numbers elsewhere | Seats and sleeps from modules (`cardFacts`). Fresh water only as the `tank-fresh` check, whose text says "days for four at 2 gal each a day" in every build. Days off the grid only as the `energy-days` check text. Every step has `hours` (the family build: 60 steps, 266 h). | `src/gallery/explore.ts`, `src/modules/water.ts`, `src/engine/energy.ts`, `src/modules/*.ts` |
| Summaries | `summaryOf(recipe)` caches a build's totals, steps, holes and bad checks by `recipeKey`. | `src/components/whatIf.ts` |
| Analytics | Nothing for Compare. | `README.md` Analytics |
| Purchases | Planned (epic #150); never in Compare (ADR-0020, purchase-tracker spec §8). | `docs/specs/purchase-tracker.md` |

What stays: the Setup mode tab, the pickers' groups, the left-bar marking, money as a change from
the first column, the floor plans at one scale.

What changes: up to three columns; new rows that need numbers `compose` doesn't expose yet; rows
built by pure, tested code instead of inside the component; the phone layout; only the shown
builds compose; an address, entry points and a link.

## 5. The numbers: `Project.facts` and `buildFacts`

### 5.1 Modules report numbers, not just text

Water and power days exist only inside check text today. Reading numbers back out of
`"1.7 days"` would break the day someone rewords a check. So modules report them:

```ts
// src/engine/types.ts
/** Numbers a build reports for comparing, beside its checks. */
export interface Facts {
  /** gallons the fresh tanks hold */
  freshGal?: number;
  /** gallons the grey tanks hold */
  greyGal?: number;
  /** days from a full battery with these loads and this charging; Infinity when charging keeps up */
  powerDays?: number;
  /** what the battery gives from full, watt-hours */
  usableWh?: number;
}

export interface Contribution {
  // …existing fields
  facts?: Facts;
  settle?: (all: Whole) => Pick<Contribution, 'checks' | 'solids' | 'facts'>;
}

export interface Project {
  // …existing fields
  facts: Facts;
}
```

- `water.ts` sets `freshGal` and `greyGal` from the tanks it places. `power.ts` sets `powerDays`
  and `usableWh` in its `settle`, from the same `budget()` its checks use, for the battery bank and
  the power station.
- `compose` merges every contribution's `facts` in slot order. A test checks no two modules set
  the same key in any sample.
- The check texts don't change in this plan.
- The water check's own number, 2 gal a person a day, becomes an exported constant
  `GAL_PER_PERSON_DAY` in `src/modules/water.ts`, used by the check and by Compare.

### 5.2 `buildFacts`: one build's numbers

Pure, in `src/compare/facts.ts`, cached by `recipeKey` like `summaryOf`:

| Fact | From | Shown as |
|---|---|---|
| `van` | `recipe.van` | the van's name |
| `now`, `spare`, `later` | `project.totals` | `$16,760` |
| `byPhase` | each "now" shopping line's step's phase; the six add up to `now` | `$3,206` |
| `seats` | `cardFacts` (most belted seats any module declares) | `4`, or "Van's own" when no module says (#113) |
| `sleeps` | `cardFacts` (sum of module `sleeps`) | `4`, or "No bed" |
| `freshGal`, `waterDays` | `project.facts.freshGal`; days = gallons ÷ (`GAL_PER_PERSON_DAY` × sleeps, at least 1) | `48 gal`, `6 days for 4`; "No tank" |
| `powerDays` | `project.facts.powerDays` | `1.7 days`, "No limit" (Infinity), "No battery" |
| `hours`, `steps` | sum of `step.hours`; step count | `266 h · 60 steps` |
| `holes` | steps that cut the body (`cutsBody`) | a count |
| `fail`, `warn` | check counts by status | `0 fail · 10 warn`, "All pass" |
| `problems` | `project.problems` | a red row on top when any build has one |

Hours are the modules' own estimates per step, so the row says "about". Measured on `main`
2026-12-04 with `compose`, every step of every sample has `hours`.

## 6. Rows and differences: `compareBuilds`

Pure, for two or three composed builds. The view only lays rows out.

```ts
// src/compare/rows.ts: the shapes every section uses
type Cell = { text: string; status?: Status; money?: number; none?: boolean };
interface Row { id: string; label: string; cells: Cell[]; same: boolean; delta?: (number | undefined)[] }
interface Section { id: SectionId; name: string; rows: Row[] }

// src/compare/facts.ts: "At a glance" and "Cost by phase", from each build's facts (§5.2)
function glance(facts: BuildFacts[]): Section[];

// src/compare/diff.ts: every other section, from the recipes and composed projects
function compareBuilds(builds: { recipe: Recipe; project: Project }[]): Section[];
```

`same` is true when every cell's `text` is equal. `delta` is each column's number minus column A's,
for money and counts only (column A's own delta is empty).

| Section | Rows | `same` hides it when "Only what differs" is on |
|---|---|---|
| At a glance | Van, Build now, With spare money, Bought later, Seats, Sleeps, Fresh water, Days off the grid, Work, Holes in the body, Checks (§5.2). Problems on top when any. | never |
| Cost by phase | Prep, Floor, Rough-in, Close, Furniture, Finish | never |
| Only in this build | One row; each cell lists the module names no other column has, or "Nothing" | never |
| Parts of the build | One row per slot with a module in any column, under the Setup groups. Cell: module name and its cost (`totals.byModule`); an empty slot shows the slot's `none` name (for seats, "The bench the van came with") | yes |
| Options | For a slot with the same module in every column: each option whose value differs (for example "Galley counter, built now · Length"), worded as Setup words it. For the same van in every column: van measurements that differ. | yes (only differing rows are made) |
| Store parts | Each catalog `Group` where the chosen item differs (read from each build's shopping lines, which apply `recipe.swaps`): item name and unit price | yes (only differing rows are made) |
| Shopping lines | Per column: lines (by catalog id) that not every column has, as a count and money ("n lines · $x"), and the list folded under it | never (already differences) |
| Checks | Every check id that warns or fails in at least one column, by its label. Cell: value and status colour; "—" where the build doesn't have that check | yes |
| Colours and finishes | After FS-06 (#186): one row per finish group with parts in any column (material and colour, a swatch), and the van's paint | yes |

Two copies of the same build give every row `same: true`.

## 7. Picking builds

### 7.1 Columns

| Group in the picker | What | Notes |
|---|---|---|
| Your build | the active build | as today |
| Your other builds | saved builds (ADR-0014) | as today |
| Samples | `RECIPES` | as today |
| Gallery | `GALLERY` | new; empty today, shows when it has builds |
| From the link | builds from a comparison link (§9) | only while those columns are open |

- Two columns to start: A is your build, B the first build whose recipe id differs (today's rule).
- "+ Add a build" adds C (the next build not shown). ✕ on B or C removes it; A can't be removed but
  can be changed.
- The picks are kept in `camper-workbench.compare` as
  `{ v: 1, cols: [{ kind, id, van? }], differ: boolean }`. Only ids, never recipes. A saved
  build deleted since falls back to the next build not shown. Link columns aren't kept.
- **Only the shown builds compose**, and only in Compare mode. The picker lists names, which need
  no compose. Today Setup composes all eight samples and every saved build on every visit.

### 7.2 The same build on another van

The "Van" row in "At a glance" is a van `<select>` in each column, grouped by make like Explore's
filter (`vanGroups`). Picking another van composes `{ ...recipe, van }` in memory:

- The column header adds the van: "Our Transit · on Mercedes-Benz Sprinter 144 high roof".
- Van measurements the build changed are kept per van id (`valuesFor`), so they don't follow to
  another van; module options do.
- The build's checks on the new van show as they are; a module that doesn't fit says so through
  its checks (MISSION "Fit"). Measured 2026-12-04: the family build composes on all 16 vans with
  no problems, with 0 to 14 failing checks depending on the van.
- Nothing is saved. Under a column with another van, "Save as a new build" adds it to My builds
  (`build_created`, source `compare`) and leaves Compare open.

### 7.3 Ways in

| From | Opens with |
|---|---|
| Setup's "Compare builds" tab | the remembered columns |
| The address `#compare` | the remembered columns; Setup's tab shows Compare. Switching Setup's mode writes `#compare` or `#setup`, so Back works. The address alone sets the mode, so `camper-workbench.setup.mode` is no longer kept. |
| My builds: "Compare builds" under the list, next to "New build" (not on each row, see #122) | A your build, B your most recently changed other build |
| Explore: "Compare with your build" in an opened card's note | A your build, B that card's build. It leaves the card's preview first, so A is the build you own, not the card. |
| A comparison link (§9) | the link's builds |

## 8. Screens

Phones first (390 px), after MW-03 (#129: 16 px selects, 44 px tap targets). Labels are short
and plain (`docs/OWNER.md`). Run `npm run shots` and look at both widths.

### 8.1 Phone (below 640 px)

Each row's label is its own line; the values sit under it in two or three equal columns. With
three builds each column is about 115 px, enough for `$16,760` and a two-line module name. Long
names wrap, never cut.

```
┌──────────────────────────────────────┐
│ [Plan the build] [Compare builds]    │  Setup's mode tabs, as today
├────────────┬────────────┬────────────┤  sticky under the top bar
│ A          │ B        ✕ │ C        ✕ │  letter, then a native select:
│ Our        │ Couple,    │ Family of  │  the name in two lines; the
│ Transit  ▾ │ Transit 1▾ │ four, ba…▾ │  phone's own picker shows it all
├────────────┴────────────┴────────────┤
│ [✓ Only what differs]  [Share ⧉]     │  44 px
│ AT A GLANCE                          │
│ Van                                  │
│ Ford Tran…▾ Ford Tran…▾ Ford Tran…▾  │  try it on another van
│ Build, now                           │
│ $16,760     $3,595      $11,047      │
│             −$13,165    −$5,713      │  change from A, muted
│ Sleeps                               │
│ 4           2           4            │
│ Fresh water                          │
│ 48 gal      No tank     No tank      │
│ 6 days                               │
│ for 4                                │
│ Days off the grid                    │
│ 1.7 days    No battery  No battery   │
│ Work, about                          │
│ 266 h       127 h       203 h        │
│ Checks                               │
│ 10 warn     All pass    4 warn       │
│ COST BY PHASE                        │
│ Furniture                            │
│ $5,248      $337        $4,044       │
│ …                                    │
│ ONLY IN THIS BUILD                   │  full width, one line per build
│ A  Ready-made tanks over the wheel   │
│    wells · Galley counter, built     │
│    now · Overhead cabinets · Diesel  │
│    air heater · 12V lithium battery  │
│    bank · Rigid solar panels on the  │
│    roof                              │
│ B  Fixed platform bed for two ·      │
│    Open garage                       │
│ C  Nothing                           │
│ ▸ Parts of the build · 14 differ     │  folds, 44 px, with the number
│ ▸ Options · n differ                 │  of rows that differ
│ ▸ Checks · n differ                  │
│ ▸ Shopping lines                     │
│ FLOOR PLANS                          │
│ (A) (B) (C)                          │  one plan at a time, same scale:
│ ┌──────────────────────────────────┐ │  flipping shows what moved
│ │        floor plan of A           │ │
│ └──────────────────────────────────┘ │
└──────────────────────────────────────┘
```

Numbers are today's samples on `main` (2026-12-04), as an example only.

- The header row (letters and selects) sticks under the top bar while the page scrolls, so a value
  is never far from its build's name.
- "Only in this build" runs full width, one paragraph per build with its letter, because module
  names are long and this is the list the owner asked for.
- "At a glance", "Cost by phase" and "Only in this build" are open. The other sections are folds
  with a count of differing rows, closed at first on phones.
- With "Only what differs" on, a fold with no differing rows shows "All the same".
- Floor plans: one at a time with A/B/C chips (44 px), all at one scale (`unionFrame`).
- No sideways scroll at 390 px (MW-01's check). Text 13 px; money in the mono font.

### 8.2 Desktop

A table: labels in the first column, one column per build, the header row sticky. Every section
open. Floor plans side by side at one scale, as today.

### 8.3 Both

- A differing row keeps today's left bar and tint. Check values use the fail and warn colours.
- The change from A shows under each value in columns B and C, muted, for money and counts only
  ("−$13,165", "+2").
- A build with problems (an unknown module) shows them in a red row on top, as today.
- Read-only, always. Columns from a link have "Save as my build"; a column on another van has
  "Save as a new build".

## 9. Comparison links

- **Format:** `#compare/<p1>~<p2>[~<p3>]`. Each `<p>` is exactly what follows `#share/` in that
  build's share link (`shareHash`), so a comparison carries what share links carry: the build,
  and after FS-08 (#188) its swapped parts and colours. Never progress, purchases or saved-build ids. `~` isn't in the base64url alphabet, so it splits safely.
- **Reading:** each part goes through the same checks as a share link (`decodeShare`'s payload
  path, `checkRecipe`). Two or three parts; the whole hash at most `3 × MAX_PAYLOAD` plus the
  separators. One bad part refuses the link with that part's message, prefixed "Build 2 of the
  link: ".
- **Opening:** like `#share/`: read on load and on `hashchange`, then the hash becomes `#compare`
  so a reload or analytics never sees the payload. The builds fill "From the link" columns in
  their order; your own builds and active build don't change. Each has "Save as my build", which
  adds it to My builds (`build_created`, source `compare`) and **keeps your open build open**, so
  column A doesn't change (owner, 2026-12-09). "Use this build" on a shared build still opens it.
- **Copying:** "Share this comparison" copies the link the way Setup's share bar does, and says
  "Link copied. It holds the builds, not what you bought or finished."
- **Length:** the family build's share link is 1,001 characters today (measured 2026-12-04), so
  three family-size builds make about 3,000; with swaps and colours (FS-08) the finishes spec
  measured 1,887 per build, about 5,700 for three. Browsers open far longer links. Some chat apps
  shorten long links in their preview; that is the same as share links today.

## 10. Speed and size

- Only the two or three shown builds compose (§7.1). On a laptop in node, `compose` takes about
  1 ms for a sample once warm and about 15 ms for the first; a phone is several times slower.
- Facts and rows are cached by `recipeKey` and van, like `summaryOf`.
- `CompareBuilds` loads as its own lazy chunk when Compare mode opens, at most 15 KB gzip
  (the limit for a lazy page chunk in [phone-performance.md](phone-performance.md) §4.1, ADR-0019). The shell gets smaller by what `CompareBuilds` and its
  imports weigh today. Each task that adds code pastes the `npm run build` size table before and
  after.

## 11. Analytics

Through `track()`. No prices, names, saved-build ids or recipe contents. Each row goes into the
README Analytics table in the PR that adds the event.

| Event | When | Params |
|---|---|---|
| `compare_opened` | Compare is shown | `source`: `tab`, `address`, `my_builds`, `explore`, `link`; `builds`: `2` or `3` |
| `compare_changed` | A column or the switch changes | `what`: `build`, `van`, `added`, `removed`, `differences`; `kind` (for `build`): `current`, `saved`, `sample`, `gallery`, `link`; `van_id` (for `van`); `on` (for `differences`): `yes` / `no` |
| `compare_link` | A comparison link is copied or opened | `action`: `copy` or `open`; `builds`: `2` or `3`; `valid` (for `open`): `yes` / `no` |

`build_created` gains the source `compare`. `routeOf` and `cleanUrl` turn `#compare/…` into
`#compare`, with a test, so the payload never reaches GA4.

These answer: does anyone compare, from where, on a phone or not (the `viewport` property), with
three builds or two, across vans, and do comparisons get shared.

## 12. Risks

| Risk | What the plan does |
|---|---|
| Three columns too narrow on a phone | Labels on their own line; ~115 px columns; names wrap; shots at 390 px with three builds in every UI task |
| Lost track of which column is which | Sticky header with letter and name |
| Water days read as a promise | "about", and "for 4" (the sleeps) on the page; `GAL_PER_PERSON_DAY` is the number the water check already uses |
| Hours read as a promise | "Work, about"; they're the steps' own estimates |
| A long comparison link cut by a chat app | Same as share links; stage 2 short links (#58) if it becomes a problem |
| Setup slower on phones | Only shown builds compose, only in Compare; lazy chunk |
| A module renamed since a link was made | `checkRecipe` handles it as for share links |
| Purchases leaking | Compare reads recipes and composed projects only; purchases aren't on either (ADR-0020) |
| Conflicts with MW, FS and FB tasks in `SetupPage.tsx`, `styles.css`, `water.ts`, `power.ts`, `share.ts` | Dependencies in the tasks file; the later PR rebases |

## 13. Later, not in this plan

- A weight row, when #94 gives modules weights.
- Seats for builds that keep the van's own bench, when #113 gives van profiles their seats.
- The water check's text says "for four" in every build; #199 fixes it apart from this plan.
- Short comparison links, with stage 2 (#58), if its gate is met.
- Compare in the print binder (#167), if asked.

## 14. Open questions for the owner

**Owner's answers, 2026-12-04:** all recommended.

| # | Question | Recommended |
|---|---|---|
| 1 | How many builds at once: two, up to three, or up to four? | **Up to three, starting with two.** Three columns of about 115 px still fit a 390 px phone with labels on their own line; four would be under 90 px and cut prices. |
| 2 | Which rows "At a glance"? | **Van, build now, with spare money, bought later, seats, sleeps, fresh water with days, days off the grid, hours of work, holes in the body, checks (fail and warn counts).** Then cost by phase. No weight until #94. |
| 3 | Show hours of work, when they are the steps' own estimates? | **Yes, as "Work, about 266 h"**, the total only. Time is what a family weighs next to money, and every step already has hours. |
| 4 | "Only what differs": on or off at first? | **On**, remembered. "At a glance", "Cost by phase" and "Only in this build" always show in full, so the deciding numbers never hide. |
| 5 | How deep is the part-level diff? | **Modules (with their cost), options, swapped store parts and checks as rows; shopping lines as a count and money per build, with the list folded.** Every line in full would be 123 rows for the family build alone. |
| 6 | Changes shown against what? | **Column A**, so A is the build you're deciding from. With three builds, B and C each show their change from A. |
| 7 | Phone layout: columns, swipe one build at a time, or two at a time with a switcher? | **Columns, labels on their own line, sticky header** (mock-up §8.1). Swiping hides the other build, which is the point of comparing. |
| 8 | The same build on two vans: how? | **A van picker in each column's Van row**, composed in memory, nothing saved, with "Save as a new build". No separate "Try on another van" screen. |
| 9 | Water days: how many people, and how much water each? | **The bed count (sleeps), at 2 gal a person a day**, the number the water check uses today, written on the page ("6 days for 4"). Changing the 2 gal is a later option on the water module, not this plan. |
| 10 | Where does Compare live? | **Setup's Compare mode, as today, plus the address `#compare`** and buttons in My builds and Explore. No new tab: MW-02 (#128) keeps four tabs on phones. |
| 11 | Can a comparison be shared as a link? | **Yes**, as `#compare/` with each build's share payload, read-only until "Save as my build". It carries exactly what share links carry, never progress or purchases. |
