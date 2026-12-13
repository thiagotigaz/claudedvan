# Spec: weekend build calendar

**Status:** Approved by the owner — 2026-12-04. Decision record:
[ADR-0024](../adrs/0024-build-calendar.md). Tasks: [build-calendar-tasks.md](build-calendar-tasks.md).

**In short.** A new Calendar page turns the build's steps and their hours into a plan, weekend by
weekend: which steps you do each weekend, what to buy in a store that week, what to order online
and by which day, and how much money goes out each month. You set four things: when you start,
hours a weekend (8 unless you change it), how many days online orders take (14), and which
weekends are off or longer. Nothing about each step is saved: the plan is worked out again from
the build every time, so it follows every design change and every step you mark done. The
settings ride on the build, like finished steps: kept in this browser and in build files, never in
share links. It uses the purchase tracker (epic #150) to leave out what is already bought, and the
print binder (epic #167) to print one weekend. No new dependency, no server.

The owner picked this idea on 2026-12-04:

> "Turn the steps and their hours into a weekend-by-weekend plan for the year: what you build each
> weekend, what to buy before it, and the cost per month. Uses the purchase tracker."

## 1. Goals

- On a phone in the garage on a Saturday: this weekend's steps, in order, and what to buy for them.
- A finish date for the whole build at your own pace, and how it moves when the design changes.
- Weekends off (trips, holidays) and longer weekends, in two taps.
- Online orders placed in time: each line says the day to order it by.
- Money by month, so the build can be paid for month by month.
- Plain about its limits: step hours are the modules' estimates, and the page says so.

## 2. Non-goals

- No days inside a weekend (Saturday versus Sunday), no times of day, no reminders or
  notifications.
- No "Add to my phone's calendar" (`.ics`) file in this plan (open question 11).
- No timer or log of real hours worked. A step is done or not done (`recipe.done`).
- No reordering of steps to fill a weekend. The build order (ADR-0003) is the order.
- No shipping times per store. One setting covers every online order (open question 5).
- No change to step hours, prices or the build order. The calendar only reads them.
- No server, no login, no sync between devices (the build file is the way across, ADR-0014).

## 3. User stories

| # | As a… | I want to… | Done when |
|---|---|---|---|
| C1 | builder on Saturday morning | see this weekend's steps | The Calendar opens on "This weekend": its steps in build order, with hours, each linking to the step on the Build page. |
| C2 | builder planning the year | see when I'll finish | The top says "41 weekends · finish about Oct 2027" from my start date and hours a weekend. |
| C3 | builder with no van yet | start later | "When do you start?" takes a date; the plan starts on the first weekend on or after it. |
| C4 | parent with weekend trips | skip a weekend | "Skip" on a weekend sets it off; the steps move to the next weekend; "Undo" brings it back. |
| C5 | builder with a long weekend | work more that weekend | The weekend's own hours (− 8 +) change only that weekend. |
| C6 | builder | buy in a store before the weekend | Each weekend lists what its steps need from Home Depot and Lowe's: "Buy this week". |
| C7 | builder | order online in time | Online lines say "Order by Dec 26", 14 days (my setting) before the weekend that needs them. "Order now" at the top collects every order due this week, for any weekend. |
| C8 | builder | not buy twice | Lines fully bought (purchase tracker) leave the lists; part-bought ones show what's left. |
| C9 | builder in the store | mark it bought from the list | "Bought" on a line opens the purchase tracker's form, in place (PT-04). |
| C10 | builder | know the money each month | "Money by month": a row per month with what's left to buy then, tools, and what I spent. |
| C11 | builder | know when I need a helper | Weekends with a two-person step say "Bring a helper" and why. |
| C12 | builder | let glue cure | A step that must cure before the next one ends its weekend early, and says why. |
| C13 | builder who changed the design | see what it did to the plan | The plan updates by itself. With a kept finish date: "Target Oct 2, 2027 · now 2 weekends later". |
| C14 | builder | print one weekend | "Print" on a weekend opens the binder with that weekend's steps and their buy lists. |
| C15 | someone looking at a shared build | see how long it takes | The calendar shows with the default settings, read-only, like the rest of a preview. |

## 4. What exists today

| Area | Today | File |
|---|---|---|
| Steps | Fixed phases `prep`, `floor`, `rough`, `close`, `furniture`, `finish` (`PHASES`); each step has `order`, `needs`, `tools` and `hours?`. `compose` sorts by phase, then order, then slot, and reports a step that needs a later one. So `project.steps` is already an order that keeps every `needs`. | `src/engine/types.ts` `Step`, `src/engine/compose.ts`, ADR-0003 |
| Hours | Set by each module, often from its options (`6 + dividerXs.length`). Module estimates, not timed on a van. The Build page shows "About N hours." | `src/modules/*.ts`, `src/pages/BuildPage.tsx` |
| Progress | `recipe.done`: ids of steps finished on the real van. "Mark done" on the Build page; "12 of 60 steps done". Kept in the browser and build files, never in share links. | `src/engine/types.ts` `Recipe`, `src/builds/store.ts`, `src/builds/file.ts`, `src/engine/share.ts` |
| Shopping lines | `project.bom`: one `PricedLine` per item, merged, bought "at the earliest step" that needs it (`line.step`); `later` lines; the option's link | `src/engine/compose.ts` |
| Stores | `hostOf(link)`, `PREFERRED_STORES` | `src/engine/stores.ts` |
| Tools | `toolsFor(project)`: each tool with the steps that use it, in build order, and its default buying option. Tools ticked "have it" are kept in `camper-workbench.tools.owned`. | `src/engine/tools.ts`, `src/pages/ToolsPage.tsx` |
| Budget | Planned cost by phase or category, with the spare money (`contingency`) | `src/pages/BudgetPage.tsx` |
| Purchases (planned, epic #150) | Per build, own key; `summarize(project, purchases)` gives each line's bought qty, left to buy and status; the Bought form in `src/components/Purchase.tsx` | `docs/specs/purchase-tracker.md`, PT-01 to PT-09 (#141–#149) |
| Print binder (planned, epic #167) | `#print`, Steps choice "All · Not done yet · One phase", kept in `camper-workbench.binder` | `docs/specs/print-binder.md`, PB-02 (#157), PB-07 (#162) |
| Phone navigation (planned) | Four tabs (Build, Setup, Explore, Budget) and a More sheet | `docs/specs/mobile-web.md` §3.1, MW-02 (#128) |

Measured on 2026-12-13 with `compose` on every sample (a throwaway probe, not committed):

| Sample | Steps | Hours (sum of `step.hours`) | Longest step |
|---|---|---|---|
| Family of four, Transit 148 | 65 | 285 | 11.5 h (finish the parts) |
| Family, bathroom in front, Transit | 47 | 213.5 | 10 h |
| Family of four, ProMaster | 37 | 162.5 | 10 h |
| Couple, wet bath, Transit | 34 | 151.5 | 14 h (bathroom) |
| Bare bones, Transit | 33 | 148 | 10 h |
| Couple, Transit / Sprinter / ProMaster | 30 | 130 | 10 h |

Every step of the family build has `hours`. In four other samples the `galley` step has 0 hours.
Of the family build's 123 shopping lines, 44 link to Home Depot or Lowe's, 34 to Amazon, 2 have no
link, and the other 43 go to about 30 other online stores.

## 5. How a plan is made

All of it is pure code in `src/calendar/`, with tests, no React and no DOM, like `src/builds/`
and `src/purchases/`. It takes `today` as an argument, so tests never depend on the clock.

### 5.1 Weekends

- A weekend is named by its Saturday, as a local date `YYYY-MM-DD`.
- **The first weekend** is the one on or after the start date and on or after today. If today is
  Saturday or Sunday, this weekend counts (its Saturday may be yesterday).
- **Hours of a weekend:** its own hours if set (0 means off), else the build's hours a weekend.
- The plan stops after 260 weekends (five years). Past that the page says "More than five years at
  this pace. Add hours a weekend." and shows the first 260.

### 5.2 Packing steps into weekends

Steps not done, in `project.steps` order. For each weekend, while steps are left:

1. A step whose hours (or the hours it has left) fit in what is left of the weekend goes in.
2. A step that doesn't fit:
   - if nothing is in this weekend yet, it takes the whole weekend and the rest continues next
     weekend ("Insulate · part 1 of 2");
   - else the weekend ends and the step starts next weekend.
3. A step with no `hours`, or 0, goes in where it falls and shows "no estimate" (if no `hours`).
4. A weekend with 0 hours is off: it shows in the list as off, with nothing in it.

Steps are never reordered. A step that waits on a cure (§5.3) ends its weekend early, even if a
later step could have filled it. That keeps the plan the same order as the Build page, the voice
and the binder.

With the family build (285 hours) and no weekends off, this gives (probe, 2026-12-13; the 8 and 16
hour rows are pinned by `src/calendar/plan.test.ts`):

| Hours a weekend | Weekends with work | Hours used of those weekends |
|---|---|---|
| 4 | 83 | 86% |
| 6 | 61 | 78% |
| **8** | **44** | 81% |
| 10 | 36 | 79% |
| 12 | 31 | 77% |
| 16 | 21 | 85% |

At 8 hours, 44 working weekends plus about 8 off is one year, which is the owner's plan.

**What "done" does.** Steps marked done are left out and listed at the top as "Done: 12 steps, 54
hours". The calendar doesn't know half a step: a step that spanned two weekends and isn't marked
done is planned again from this weekend. Weekends before this one are not shown; whatever wasn't
done moves forward.

### 5.3 Helpers and cure times

Two optional step fields, set by modules (BC-07):

```ts
// src/engine/types.ts, on Step
/** why a second person is needed, e.g. "4 × 8 ft panels go up overhead" */
helper?: string;
/** the steps that need this one wait this many days: glue, sealant or finish curing */
wait?: { days: number; why: string; ref: string };
```

- **Helper** is a reason in words, a design judgement like the step text. It doesn't change the
  plan; the weekend says "Bring a helper: wall panels (4 × 8 ft panels go up overhead)".
- A step needs a helper when it lists the `helper` tool (`src/tools/index.ts`, already on several
  family steps); `helper` is the reason. The two are kept in step (BC-07): a step has `helper`
  text if and only if its `tools` include `helper`. The planner counts a step as needing a helper
  when it has either.
- **Wait** is a number, so it follows ADR-0010: `ref` is the maker's data sheet or label page that
  gives the cure time. No source, no `wait`. Waits shorter than a day are already inside the
  step's hours and are not modelled.
- **Rule:** a step that `needs` a step with `wait` can't be in the same weekend, nor in a weekend
  whose Saturday is less than `days` after the Saturday of the weekend where the waited step ends.
  Because steps are never reordered, the weekend ends there: "Ends early: the floor glue cures
  for 1 day (maker's data sheet)."

### 5.4 Buying before each weekend

Every shopping line has the step that first needs it (`line.step`). Its weekend is the weekend
where that step starts. For each line:

| Store of the line's chosen option | Listed as | Date |
|---|---|---|
| Home Depot or Lowe's (`homedepot.com`, `lowes.com`) | Buy this week | the weekend's Saturday |
| Any other link, or no link | Order online | Saturday minus the online days (14 unless changed) |

- An order date before today reads "Order now (late)".
- **Left out:** lines whose step is done; lines fully bought (`summarize` from PT-02, #142). A
  part-bought line shows what's left ("2 of 5 sheets bought, 3 to buy").
- **Order now**, at the top of the page: every online line, for any weekend, whose order date is
  in the next 7 days or already past, earliest first.
- **Tools you don't have:** each tool from `toolsFor` that still costs something by the Tools
  page's rule (not owned in `camper-workbench.tools.owned`, not a person, not on the shopping list,
  not stood in for by another tool, not in a kit still to buy), on the weekend of its first step
  that isn't done, with its default option's price and store. A tool used by no step (`always`)
  goes on the first weekend with work. The same in-store or online rule gives its date.
- Lines marked `later` follow the same rule at their step; they show the "later" tag Budget uses.
- The in-store list of stores is one exported constant, `WALK_IN_STORES`, in
  `src/engine/stores.ts`, so a later plan can add a store without touching the calendar.

### 5.5 Money by month

One row per month, from the earlier of this month and the month of the earliest purchase, to
the later of the finish month and the month of the latest purchase (so a purchase dated after the
finish still has its row):

| Column | Meaning |
|---|---|
| Month | "Jan 2027" |
| To buy | left to buy (`summarize`), at the plan's price, of the lines whose date (§5.4) falls in that month; a late order counts in this month |
| Tools | the same for tools you don't have |
| Spent | sum of `paid` of the build's purchases dated in that month (extras included) |

- Under the rows: "Plus 12% spare money: $2,011, not spread over the months." (the build's
  `contingency`).
- A bar under each row, as wide as that month's To buy plus Tools against the biggest month. Plain
  CSS, no chart library (open question 9).
- The sum of To buy over all months equals `summarize`'s left to buy for the whole build, "bought
  later" lines included, as long as no step is done with lines still unbought (those are left out,
  §5.4). A test checks the equality with nothing done.

### 5.6 Kept finish date

"Keep this finish date" stores today's computed finish as `target`. From then on the top line adds
"Target Oct 2, 2027 · now 2 weekends later" (or "1 weekend early", or "on target"), counted in
working weekends. "Clear" removes it. This is how a design change or a slow month shows up, with
no per-step history.

### 5.7 The plan's output

```ts
// src/calendar/plan.ts
type PlannedStep = { step: string; hours: number; part?: [n: number, of: number] };
type Weekend = {
  sat: string;                // YYYY-MM-DD
  hours: number;              // what the weekend has (0 = off)
  own: boolean;               // its hours were set for this weekend
  used: number;
  steps: PlannedStep[];
  helpers: string[];          // step ids with `helper`
  endsEarly?: { step: string; days: number; why: string };
};
type Plan = {
  weekends: Weekend[];        // from the first weekend to the last with work, off ones included
  finish: string | null;      // Sunday of the last weekend with work; null when nothing is left
  done: { steps: number; hours: number };
  noEstimate: string[];       // step ids with no `hours`
  tooLong: boolean;           // stopped at 260 weekends
};
plan(project: Project, settings: CalendarSettings, today: string): Plan

// src/calendar/buy.ts
buyLists(project, plan, settings, today, summary?, ownedTools?): { byWeekend: Map<string, BuyList>; orderNow: BuyItem[] }
months(project, plan, settings, today, summary?, purchases?, ownedTools?): MonthRow[]
```

The family build's 60 steps over a few dozen weekends is a few thousand operations: it runs on
every render, memoised on the project and the settings, with no worker.

## 6. Where the settings live

### 6.1 Options

| Option | Travels in build files | In share links | Duplicate keeps it | Lost on rollback to the release before | Work |
|---|---|---|---|---|---|
| **On the recipe, `recipe.calendar`, like `done`** | **yes, already** | **no: `shareHash` picks fields** | **yes** | **the settings only (old `sanitizeRecipe` drops the key on next save)** | **`sanitizeRecipe`, `checkRecipe`** |
| Own key by build id, like purchases (ADR-0020) | needs file code | no | needs code | nothing | a store, App wiring, file code, delete and Undo |
| Own key, one for the browser | no | no | — | nothing | small, but one plan for every build |

Recommended: **on the recipe** (open question 6). The settings are a few hundred bytes and belong
to the build like its finished steps. A duplicate keeps them, so two designs can be compared at
the same pace. Unlike purchases they are not money and not a year of records: losing them on a
rollback costs 30 seconds. ADR-0024 records it.

### 6.2 Type and checks

```ts
// src/engine/types.ts, on Recipe
/** the weekend calendar's settings; never in share links */
calendar?: {
  start?: string;                    // YYYY-MM-DD; absent: this or the next weekend
  hours?: number;                    // a weekend, 1 to 40, in halves; absent: 8
  weekends?: Record<string, number>; // a Saturday → that weekend's hours, 0 to 40; 0 = off
  onlineDays?: number;               // 0 to 90; absent: 14
  target?: string;                   // YYYY-MM-DD, "Keep this finish date"
};
```

- `sanitizeRecipe` keeps a well-formed `calendar` and drops each bad field on its own.
- `checkRecipe` (files, pasted JSON) does the same: a bad calendar field is **dropped, never
  refuses a build**. Dates must be real calendar dates; `weekends` keys must be Saturdays; at most
  104 entries; no `__proto__`, `constructor` or `prototype` keys. The one exception is the rule
  `checkRecipe` already has: a `__proto__`, `constructor` or `prototype` key anywhere in a build
  file, the calendar included, still refuses the file. "Dropped" is for well-formed JSON with bad
  values.
- Saving prunes `weekends` entries before this weekend, so the map never grows past two years.
- Defaults are not written: a build whose settings are all defaults has no `calendar`.
- Size: a calendar with 104 weekends set is under 3 KB of JSON; the recipe limit is 64 KB.

### 6.3 What travels where

| Path | Calendar | How |
|---|---|---|
| Browser (`camper-workbench.builds`) | yes | on the recipe; the store stays `v: 1` |
| Build files | yes | through `checkRecipe`; the format stays `v: 1` |
| Copy as JSON / load pasted JSON | yes | the recipe, as `done` |
| Duplicate | yes | the recipe |
| Share links (v1 and v2), gallery, Explore | **no** | `shareHash` writes named fields only; a `calendar` in a payload is ignored, as `done` is |
| Compare builds | no | |
| Stage 2 snapshots (S2-02, #58), if built | no | they drop `done`; they drop `calendar` the same way |
| Analytics | no | §9 |

A shared or gallery build being previewed shows its calendar with the defaults and today as the
start, read-only. The settings fold says "Use this build to plan your own weekends."

## 7. Screens

Phones first (390 px). The page is built after MW-02 (#128, the More sheet) and MW-03 (#129, 16 px
inputs and 44 px tap targets). Desktop gets the same page with wider cards. Labels are short and
plain (`docs/OWNER.md`). After a change, `npm run shots` at 1400 px and 390 px.

### 7.1 Where it opens

- **The Calendar page**, `#calendar`. On phones it is the first row of the More sheet; on desktop
  a tab after Budget (open question 12). The page is its own lazy chunk.
- **Setup:** the totals `dl` gains "Finish: about Oct 2027 (8 h a weekend)", linking to the
  Calendar.
- **Build:** the step panel shows "Weekend of Jan 16" under the hours line, linking to the
  Calendar (after MW-05, #131).

### 7.2 The Calendar page on a phone

```
┌──────────────────────────────────────┐
│ Calendar                             │
│ 41 weekends · finish about Oct 2027  │
│ 8 h a weekend · from Sat Jan 9  [Set]│
│ Hours are the build's own estimates. │
│ Done: 3 steps, 15 h                  │
├──────────────────────────────────────┤
│ Order now                            │
│  Kilmat 80 mil · 3 rolls · Amazon    │
│  for Jan 23 · by Jan 9   [Bought]    │
│  Wool insulation · 6 bags · Amazon   │
│  for Jan 30 · by Jan 16  [Bought]    │
├──────────────────────────────────────┤
│ THIS WEEKEND · Jan 9–10     8 of 8 h │
│  4  Check the tank fit and…     1 h ›│
│  5  Sound deadener on the wa…   3 h ›│
│  6  Cut the fan hole and fit…   4 h ›│
│ Buy this week                        │
│  Butyl tape · 1 roll · Home Depot    │
│  $14                     [Bought]    │
│ Tools you don't have                 │
│  Oscillating tool · $79 · Amazon  ›  │
│ [ Skip ] [ − 8 h + ] [ Print ]       │
├──────────────────────────────────────┤
│ ▸ Jan 16–17 · 7 h · 2 steps · $340   │
│ ▸ Jan 23–24 · off           [Undo]   │
│ ▸ Jan 30–31 · 8 h · helper · $95     │
│   Show all 41 weekends               │
├──────────────────────────────────────┤
│ Money by month                       │
│ Month     To buy   Tools   Spent     │
│ Jan 2027  $2,140   $79     $310      │
│ ██████████████                       │
│ Feb 2027  $820     —       —         │
│ █████                                │
│ Plus 12% spare money: $2,011         │
└──────────────────────────────────────┘
```

The names, prices and dates in the mock-up are made up; the step numbers and hours are the family
build's.

- **Top:** the weekend count, the finish month, the hours and start, "Hours are the build's own
  estimates. A first build often takes longer: lower your hours a weekend if you fall behind."
  (first line only; the rest under "Why?"), and the kept target if any.
- **Settings** ("Set"), a fold: When do you start (`<input type="date">`), Hours a weekend
  (`−`/`+`, 44 px, by 1 hour; halves can be typed), Online orders take (`−`/`+`, days), Keep this
  finish date / Clear. Each change applies at once; Undo for 10 s, like the rest of the app.
- **Order now** shows only when something is due; "Nothing to order this week" is not shown.
- **This weekend** is open; the others are one line each (date, hours, steps, a "helper" tag, the
  money for that weekend) and open on tap. The first eight show; "Show all 41 weekends" shows the
  rest. A month heading ("February 2027") goes before each month's first weekend.
- **A weekend, open:** its steps with number, title, hours and "part 1 of 2", each a link to
  `#build/<step id>`; phase name when a phase starts ("Floor starts"); "Bring a helper: …";
  "Ends early: …"; Buy this week; Order online (with dates); Tools you don't have; then Skip (or
  "Back to 8 h"), the weekend's own hours, and Print.
- **Lines:** name, quantity and unit, store, price; a **Bought** button (44 px) after PT-04, which
  opens the purchase tracker's form in the card (BC-06). Before that, the store link.
- **Money by month:** four columns (Month, To buy, Tools, Spent), which fit 390 px at 14 px as the
  purchase tracker's phase table does; the bar on its own line under each row.
- **All done:** "Every step is done." and the money table.
- **Read-only** (preview): no Skip, hours, Bought or settings; the note of §6.3.

### 7.3 Desktop

The same page. Weekend cards in a column of at most 760 px; the money table beside them when the
window is 1100 px or wider.

## 8. Print one weekend

The binder's Steps choice (PB-02, PB-07) gains **One weekend [pick]**, listing the next eight
weekends with work. The Calendar's Print button writes that choice into
`camper-workbench.binder` and opens `#print/steps`; the hash still names sections only, never a
date. The printed steps are the weekend's, each with its "Buy for this step" list, under a heading
"Weekend of Jan 16, 2027 · 7 hours". `binder_print_clicked`'s `steps` param gains `weekend`.

## 9. Analytics

Through `track()`. No money, dates, names, step ids or counts of weekends. Each row goes into the
README Analytics table in the PR that adds it. The page view `calendar` comes with the existing
page views.

| Event | When | Params |
|---|---|---|
| `calendar_changed` | A setting changes on the Calendar | `setting`: `start`, `hours`, `weekend_hours`, `weekend_off`, `online_days` or `target`; `hours` (only for `hours`): `1-4`, `5-8`, `9-12`, `13-16` or `17+` |
| `purchase_recorded` (PT-04) | as today | adds `page`: `budget` or `calendar` |
| `binder_print_clicked` (PB-02) | as today | `steps` may be `weekend` |

These answer: does anyone open the calendar, at what pace do people plan, and do they buy from it.

## 10. Budgets

- **Size (ADR-0019, PF-02 #170):** the page is its own lazy chunk. The planner (used by Setup's
  finish line) adds at most 3 KB gzip to the shell. Each task that adds code pastes the
  `npm run build` size table before and after.
- **Speed:** the plan is memoised on the project and the settings; opening the Calendar on the
  family build at 390 px with 4× CPU throttling (`npm run perf`, PF-01 #169) paints in under 300 ms
  after the chunk loads.

## 11. Risks

| Risk | What the plan does |
|---|---|
| Module hours are guesses; the plan looks precise | The page says the hours are estimates; months, not days, in the finish line; "lower your hours if you fall behind" |
| An agent invents a cure time | `wait` needs a `ref` to a maker's page (ADR-0010 rule); a test fails on a `wait` with no `https://` ref |
| A shipping time that is wrong for a store (overseas shipping takes longer) | One setting, shown next to every order date; per-store times are a later plan |
| Rollback drops the settings | Accepted: 30 seconds to set again; build files keep them |
| The plan jumps when the design changes | That is the point; the kept target shows by how much |
| Steps half done over two weekends | Accepted: done is per step; the step is planned again in full |
| Merge conflicts with FS-07 on `sanitizeRecipe` and `checkRecipe` | BC-03 waits for FS-07 (#187) |
| Vacation dates in a build file someone shares | Files are backups; share links (the way to share) never carry the calendar |

## 12. Out of scope

- An `.ics` file or any phone calendar link (open question 11).
- Shipping times per store, or reading delivery estimates from store pages.
- Logging real hours, or learning the user's pace from finished steps.
- Saturday and Sunday as separate days; cure times shorter than a day.
- Reordering steps to fill gaps, or several people working in parallel.
- Weekday evenings.

## 13. Open questions for the owner

**Owner's answers, 2026-12-04:** all recommended.

| # | Question | Options | Recommended |
|---|---|---|---|
| 1 | How many hours a weekend by default? | 4, 6, 8, 12, 16; or a "my pace" factor on the step hours | **8**, one long day; the other day stays for the family. The family build is then 41 working weekends, a year with about 11 off. No pace factor: one knob is easier, and lowering the hours does the same. |
| 2 | Start date before one is set? | This or the next weekend; ask on first open; no plan until set | **This or the next weekend**, with "When do you start?" at the top. You have no van yet: set the date once it is bought. |
| 3 | Weekends off? | Skip per weekend; US holidays off automatically; every Nth weekend off | **Skip per weekend** (hours 0), plus the weekend's own hours for long weekends. Holidays differ per family. |
| 4 | Two-person steps and cure times? | Ignore; helper tag only; helper tag and cure waits | **Both:** a helper reason that doesn't change the plan, and cure waits of a day or more, only with a maker's source, that end the weekend early. |
| 5 | Ordering ahead? | One "online orders take N days" setting; a time per store; none | **One setting, 14 days**, for every store but Home Depot and Lowe's (bought that week). It is a planning default, not a shipping fact; change it on the page. |
| 6 | Where do the settings live? | On the build (`recipe.calendar`, like finished steps); own key per build (like purchases); one for the browser | **On the build.** Kept in this browser and in build files, a duplicate keeps them, and no new store. A rollback loses only the settings. |
| 7 | Do share links and the gallery carry the calendar? | Never; with finishes in v2 | **Never**, like finished steps. A shared build shows the default plan, read-only. |
| 8 | When the design changes? | Re-plan silently; keep a finish date to compare; freeze a plan per step | **Re-plan every time, plus "Keep this finish date"** to see how much it moved. Freezing steps per weekend would go stale with every design change. |
| 9 | Cost per month as a list or a chart? | Table with bars; a chart library; table only | **Table with a CSS bar per month.** Readable at 390 px, no dependency. |
| 10 | Mark bought from the calendar? | Yes, the purchase tracker's form; only a link to Budget | **Yes, the same form** (PT-04). In the store you open this weekend's list, not the whole Budget. |
| 11 | "Add to my phone's calendar" (`.ics`)? | In this plan; later; never | **Later**, as a `needs-plan` issue. The plan changes with every design change, and phone calendars duplicate re-imported events. |
| 12 | Where does the page go? | In More on phones and a tab on desktop; a fifth phone tab; inside Budget | **More on phones, a tab after Budget on desktop**, plus the finish line on Setup and the weekend on Build. MW-02's four tabs stay. |
| 13 | Mark steps done from the calendar? | Yes, a checkbox per step; no, link to the Build page | **No, a link.** Mark done lives on Build, which warns when a step's needs aren't done. One place to mark. |
