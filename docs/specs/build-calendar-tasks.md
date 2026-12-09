# Tasks: weekend build calendar

The work for [build-calendar.md](build-calendar.md) (the spec, § numbers below) and
[ADR-0024](../adrs/0024-build-calendar.md). Each task is one PR, mergeable on its own, and leaves
`main` working. Once the owner approves the plan, each task becomes a GitHub issue in a milestone
"Build calendar" with the label `build-calendar`, under one epic issue; status lives there
(ADR-0016). A task whose dependencies are open is `blocked`; the PR that closes its last
dependency moves it to `agent-ready`.

**Who does what.** mergecrew branches may not touch `.github/`, `scripts/deploy.sh` or `.npmrc`
(ADR-0011), and never edit `docs/BACKLOG.md`. Tasks marked **owner** need a real phone or GA4.
None needs a van.

**Rules for every task:**

- **Follow the spec.** If something in it is wrong, change the spec in the same PR and say why.
- **Never invent a number.** Step hours stay as the modules set them. A cure time (`wait`) has a
  `ref` to the maker's page (ADR-0010). The 8 hours and 14 days are user settings with defaults,
  and the page says the hours are estimates.
- **No new dependency.** Dates are plain `YYYY-MM-DD` strings and `Date` in local time; formatting
  through `Intl.DateTimeFormat`; bars are CSS.
- **Pure logic in `src/calendar/`**, tests first, no React and no DOM, like `src/builds/` and
  `src/purchases/`. Every function takes `today` as an argument.
- **Phones first.** After a change to a page, run `npm run shots`, look at the 1400 px and the
  `-phone.png` (390 px) shots, and put the before and after of the pages you changed in the PR. No
  sideways scroll at 390 px; inputs 16 px and buttons 44 px on phones (MW-03).
- **Size budget** (ADR-0019, PF-02 #170): paste the `npm run build` size table before and after.
  The page is a lazy chunk; the whole plan adds at most 3 KB gzip to the shell (spec §10).
- **No money, dates or names in analytics** (spec §9). Each new event or param gets its README
  Analytics row in the same PR.
- **The calendar never reaches** share links, the gallery or analytics (spec §6.3).
- **Checks:** `npm test`, `npm run typecheck` and `npm run build` pass, locally and in CI.
  `src/engine/compose.test.ts` stays green.
- Anything found and not done becomes a `follow-up` issue linked from the PR.

| Id | Title | Depends on | Who |
|---|---|---|---|
| BC-01 | Weekend planner: `plan()` | — | mergecrew |
| BC-02 | Buy lists and money by month | BC-01, PT-02 (#142) | mergecrew |
| BC-03 | `Recipe.calendar`: kept in the browser and files, never in links | FS-07 (#187) | mergecrew |
| BC-04 | The Calendar page: weekends, settings, skip, target | BC-01, BC-03, MW-02 (#128), MW-03 (#129) | mergecrew |
| BC-05 | Buy before each weekend and money by month on the page | BC-02, BC-04, PT-03 (#143) | mergecrew |
| BC-06 | Mark bought from the calendar | BC-05, PT-04 (#144) | mergecrew |
| BC-07 | Steps say when they need a helper or a cure wait | BC-01 | mergecrew |
| BC-08 | Finish date on Setup, the weekend on Build | BC-04, MW-05 (#131) | mergecrew |
| BC-09 | Print one weekend | BC-04, PB-07 (#162) | mergecrew |
| BC-10 | Plan a year on a real phone; GA4 dimensions | BC-04 to BC-09 on dev | owner |

BC-01 can start now. BC-07 can run alongside everything after BC-01. BC-02 waits only for the
purchase tracker's `summarize` (PT-02); BC-03 only for FS-07, because both change
`sanitizeRecipe` and `checkRecipe`. BC-05, BC-08 and BC-09 can run in parallel after BC-04; BC-05
and BC-06 touch the same page file, so BC-06 comes after. PT-05 (#145) also adds a line to Setup's
totals `dl`; whichever of PT-05 and BC-08 lands second rebases.

---

### BC-01: Weekend planner: `plan()`

Spec §5.1, §5.2, §5.3 (the rule only), §5.6, §5.7. **Depends on:** nothing. **Who:** mergecrew.

**May touch:** `src/calendar/dates.ts` (new), `src/calendar/plan.ts` (new),
`src/calendar/plan.test.ts` (new), `src/calendar/dates.test.ts` (new), `src/engine/types.ts`
(`CalendarSettings`, and `Step.helper?` and `Step.wait?` as typed fields with no values yet), and
the numbers in the spec's §4 and §5.2 tables.

**Do:**

- `dates.ts`: `saturdayOf(date)` (the date if Saturday, the day before if Sunday, else the next
  Saturday), `addDays`, `isSaturday`, `isRealDate`, all on `YYYY-MM-DD` in local time, no time
  zones in the strings.
- `CalendarSettings` exactly as `Recipe.calendar` in spec §6.2 (the type only; `Recipe` itself
  changes in BC-03), and `DEFAULTS = { hours: 8, onlineDays: 14 }`.
- `plan(project, settings, today)` returning `Plan` (§5.7): the first weekend (§5.1), packing
  (§5.2), weekends with their own hours and 0 for off, `helpers` (steps with `helper` text or the
  `helper` tool), `wait` ending the weekend (§5.3), `finish`, `done`, `noEstimate`, the 260-weekend
  stop.
- `vsTarget(plan, target)`: weekends early or late, counted in working weekends (§5.6).
- No visible change.

**Tests (written first):** with made-up steps and with the family sample (`RECIPES[0]`):

- the family build at 8 hours and at 16 hours with nothing done: the working-weekend counts are
  pinned to what `plan()` measures (a probe on 2026-12-09 gave 43 and 21, for 64 steps and 283 h),
  each at least `ceil(total hours ÷ hours a weekend)`. The spec's §4 and §5.2 tables were measured
  on 2026-12-04 at 60 steps and 266 h: put the measured numbers in them in the same PR. Never
  change `plan()` to match an old number;
- `today` on a Wednesday starts on the next Saturday; on a Sunday, on the day before; a start
  date in the future wins over today;
- a 10-hour step in 8-hour weekends is split 8 + 2 with `part` 1 of 2 and 2 of 2;
- a 3-hour step that doesn't fit the 2 hours left starts the next weekend; steps are never out of
  build order;
- a weekend set to 0 is off and empty; one set to 16 takes 16;
- steps in `done` are left out and counted; a done id not in the build is ignored;
- a step with `wait: { days: 1 }` ends its weekend, and the step after starts the next weekend;
  with `days: 10`, two weekends later;
- a step with no `hours` is `noEstimate` and takes no time;
- a step with the `helper` tool and one with `helper` text both land in `helpers`;
- 1 hour a weekend on the family build stops at 260 with `tooLong`;
- `vsTarget` says 2 late, 1 early, or 0.

**Done when:** `npm test` passes; nothing outside `src/calendar/`, the types and the spec's §4 and
§5.2 tables changed.

---

### BC-02: Buy lists and money by month

Spec §5.4, §5.5. **Depends on:** BC-01, PT-02 (#142). **Who:** mergecrew.

**May touch:** `src/calendar/buy.ts` (new), `src/calendar/buy.test.ts` (new),
`src/engine/stores.ts` (`WALK_IN_STORES`, `isWalkIn(link)`), `src/engine/tools.ts` and its test (the
moved tool-cost rule), `src/pages/ToolsPage.tsx` (imports the moved rule only).

**Do:**

- `WALK_IN_STORES = ['homedepot.com', 'lowes.com']` and `isWalkIn(link)` beside
  `PREFERRED_STORES`.
- `buyLists(project, plan, settings, today, summary?, ownedTools?)`: per weekend, Buy this week
  and Order online (with the order date) from each line's step and its chosen option's link; tools
  you don't have from `toolsFor`, by the Tools page's rule (move `inKit` and `toBuy` from
  `ToolsPage.tsx` into `src/engine/tools.ts` so both count the same), on the weekend of the tool's
  first step that isn't done, and `always` tools on the first weekend with work; `orderNow` (online
  orders due in the next 7 days or late, earliest first). Lines of done steps and fully bought lines left out; part-bought lines with what's left
  (`summary` from PT-02). Without `summary`, every line counts as not bought.
- `months(project, plan, settings, today, summary?, purchases?, ownedTools?)`: rows of §5.5
  (To buy, Tools, Spent), from the earlier of this month and the first purchase's month to the
  later of the finish month and the last purchase's month.
  Money rounded to cents at the end.

**Tests** on the family sample: a Home Depot line is "Buy this week" on its step's weekend; an
Amazon line is ordered 14 days before, and 3 with `onlineDays: 3`; an order date before today
reads late and is in `orderNow`; a fully bought line is gone and a part-bought one shows what's
left; a line of a done step is gone; an owned tool is gone; a tool already on the shopping list is
not counted twice; with nothing done or bought, the months' To buy adds up to `summarize`'s left
to buy for the whole build (§5.5); Spent by month adds up to the purchases' total.

**Done when:** `npm test` passes; `buy.ts` reads nothing but its arguments.

---

### BC-03: `Recipe.calendar`: kept in the browser and files, never in links

Spec §6. **Depends on:** FS-07 (#187), which changes the same functions. **Who:** mergecrew.

**May touch:** `src/engine/types.ts` (`Recipe.calendar?`), `src/engine/compose.ts`
(`sanitizeRecipe`), `src/engine/validate.ts` (`checkRecipe`), `src/engine/share.ts` (only if a
test shows a `calendar` gets through), `src/calendar/settings.ts` (new: `cleanCalendar`,
`pruneWeekends`, `withSetting`), tests next to each, `README.md` (the recipe fields line, if it
lists them).

**Do:**

- `Recipe.calendar?: CalendarSettings`.
- `cleanCalendar(raw)`: keeps each well-formed field, drops each bad one on its own (§6.2: real
  dates, Saturdays as keys, ranges, at most 104 weekends, no prototype keys); returns
  `undefined` when nothing is left. Used by both `sanitizeRecipe` and `checkRecipe`. A bad calendar
  never refuses a build.
- `pruneWeekends(settings, today)` drops weekends before this one. `withSetting` writes a change
  and leaves defaults out.
- Share links: `shareHash` never writes `calendar`, and `decodeShare` ignores one in a payload,
  for v1 and v2.

**Tests:** a build with a calendar survives save and load and a build file round trip; each bad
field is dropped alone and the build still opens; a key that isn't a Saturday is dropped; the
105th weekend is dropped; `__proto__` is refused; `shareHash` of a build with a calendar has no
`calendar` in its payload; a hand-made link payload with a `calendar` decodes without it.

**Done when:** `npm test` and `typecheck` pass, and the app looks the same.

---

### BC-04: The Calendar page: weekends, settings, skip, target

Spec §7.1 (the page), §7.2 (without the buy lists and money), §7.3, §5.6, §9 (`calendar_changed`).
**Depends on:** BC-01, BC-03, MW-02 (#128), MW-03 (#129). **Who:** mergecrew.

**May touch:** `src/pages/CalendarPage.tsx` (new), `src/App.tsx` (the lazy page, `#calendar`,
the tab and the More row: `PAGES`, and `MORE` for the More sheet, which MW-02 left inline in
`App.tsx`), `src/styles.css`, `src/analytics.ts` (add `calendar` to its own `PAGES` list, so
`routeOf` and `cleanUrl` keep `#calendar`), `scripts/shots.sh` (the Calendar at both widths, with a start date and one
weekend off seeded), `README.md` (Analytics row; the pages list).

**Do:**

- `#calendar`, a `lazy()` page; in the More sheet on phones and a tab after Budget on desktop.
- The top lines, the estimate note with "Why?", "Done: N steps, H h".
- Settings fold: start date, hours a weekend (`−`/`+`), online days (`−`/`+`), Keep this finish
  date / Clear. Changes write `recipe.calendar` through `withSetting` and `pruneWeekends`, with
  the app's 10 s Undo.
- This weekend open; the next seven as one-line cards that open on tap; "Show all N weekends";
  month headings; phase starts; "Bring a helper"; "Ends early"; Skip / "Back to 8 h" and the
  weekend's own hours. Steps link to `#build/<step id>`.
- Target line: "Target Oct 2, 2027 · now 2 weekends later".
- All done; read-only for previews with the note of §6.3; `noEstimate` steps tagged.
- `calendar_changed` with `setting` and, for `hours`, the `hours` bucket.

**Tests:** extract pure helpers for the labels ("Jan 9–10", "Jan 30–Feb 1", "41 weekends · finish
about Oct 2027", the target line) and test them; a preview can't change settings; the event has
no dates or money.

**Done when:** at 390 × 844 the shot shows this weekend's steps, the settings fold opens with no
sideways scroll and 44 px controls, a skipped weekend reads "off"; at 1400 px the cards are at most
760 px wide; the Calendar chunk is separate in the size table; `npm test`, `typecheck` and `build`
pass.

---

### BC-05: Buy before each weekend and money by month on the page

Spec §5.4, §5.5, §7.2 (Order now, Buy this week, Order online, Tools you don't have, Money by
month). **Depends on:** BC-02, BC-04, PT-03 (#143). **Who:** mergecrew.

**May touch:** `src/pages/CalendarPage.tsx`, `src/components/CalendarMoney.tsx` (new, if the page
gets long), `src/App.tsx` (pass the active build's purchases to the page), `src/styles.css`,
`scripts/shots.sh` (seed a few purchases and an owned tool).

**Do:**

- Order now at the top, only when something is due.
- In each open weekend: Buy this week, Order online with dates, Tools you don't have; each line
  with name, quantity and unit, store and price, and its store link (`buy_link_clicked` with
  `page: 'calendar'`).
- The closed weekend line shows that weekend's money.
- Money by month: the four-column table, the bar under each row, the spare money line.
- Tools owned read from `camper-workbench.tools.owned`, as the Tools page does.

**Tests:** a helper for the bar widths (biggest month 100%, an empty month 0); the closed
weekend's money equals the sum of its open lists.

**Done when:** at 390 px the money table fits with no sideways scroll and no overlapping text, and
Order now shows the seeded online line; the shots show a bought line gone and a part-bought line
with what's left; `npm test`, `typecheck` and `build` pass.

---

### BC-06: Mark bought from the calendar

Spec §7.2 (the Bought button), §9 (`page`). **Depends on:** BC-05, PT-04 (#144). **Who:**
mergecrew.

**May touch:** `src/pages/CalendarPage.tsx`, `src/components/Purchase.tsx` (only to take the line
from a prop if it doesn't already), `src/analytics.ts`, `README.md` (the `page` param on
`purchase_recorded`).

**Do:**

- A **Bought** button on each line in Order now, Buy this week and Order online, opening the
  purchase tracker's form in place, with its defaults, Undo and "Saved · Undo".
- After Save, the line leaves the list or shows what's left; Order now and the money update.
- `purchase_recorded` gains `page`: `budget` (Budget) or `calendar`.
- Not for tools (the Tools page's "have it" box is how a tool is marked).

**Tests:** saving from the calendar records the same purchase Budget would; the event carries
`page: 'calendar'` and no money.

**Done when:** at 390 × 844 a line in this weekend can be marked bought with Bought, a store chip
and Save, and leaves the list; `npm test`, `typecheck` and `build` pass.

---

### BC-07: Steps say when they need a helper or a cure wait

Spec §5.3. **Depends on:** BC-01. **Who:** mergecrew (research for the waits).

**May touch:** `src/modules/*.ts` and `src/engine/finishes.ts` (`helper`, `wait` and the `helper`
tool on steps only), `src/engine/compose.test.ts` (the checks below), `src/pages/BuildPage.tsx` (one line under the hours: "Needs two people: …"),
`README.md` (the step fields in "How it is built").

**Do:**

- `helper` on the steps where one person can't safely do it, with the reason. Every step that
  already lists the `helper` tool gets a reason (8 family steps on 2026-12-09: `ac-hole`,
  `rack-feet`, `ceiling-panels`, `bench`, `posts`, `cabinets`, `solar-panels`, `tv`); add the tool
  and a reason where it is missing: at least the wall panels, the bunk and its lift, the tanks,
  and lifting a roof fan onto the roof. List every step tagged in the PR.
- `wait` only where a maker's data sheet or product page gives a cure time of a day or more
  before the next step loads or covers the work, with `ref` to that page. Look at least at the
  adhesives, sealants and finishes the build uses: Loctite PL Premium (`pl-premium`), the vinyl
  plank glue (`vinyl`), Dicor lap sealant (`dicor`), Sikaflex-252 (`flex-adhesive`), Titebond III
  (`screws-glue`) and the finish steps in `src/engine/finishes.ts` (`wall-finish`, `finish-parts`).
  No page found: no `wait`, and the PR says which were looked for.
- The Build page shows the helper line and, for a wait, "Let it cure N days before the next step
  (maker's data sheet)".

**Tests:** every `wait` in every module in every van has `days` of 1 or more, a `why`, and a `ref`
starting with `https://`; every `helper` is 3 to 80 characters; a step has `helper` text if and
only if its `tools` include `helper`; the family build's plan at 8 hours changes only where a wait ends a weekend (state the new weekend count in the PR).

**Done when:** `npm test` passes, and the build shot at the wall panels step shows the helper line
legibly at both widths.

---

### BC-08: Finish date on Setup, the weekend on Build

Spec §7.1. **Depends on:** BC-04, MW-05 (#131). **Who:** mergecrew.

**May touch:** `src/pages/SetupPage.tsx` (the totals `dl` only), `src/pages/BuildPage.tsx` (one
line in the step panel), `src/styles.css`.

**Do:**

- Setup totals: "Finish: about Oct 2027 (8 h a weekend)", a link to `#calendar`. "Every step is
  done" when nothing is left.
- Build step panel: "Weekend of Jan 16" (or "Done") under the hours line, a link to `#calendar`.
  Not shown for previews.
- The planner runs once per project and settings (memoised), not per step change.

**Tests:** none beyond BC-01's, unless a helper is extracted.

**Done when:** both lines show in the shots at both widths without wrapping into other text, and
the size table shows the shell grew by no more than the planner (spec §10).

---

### BC-09: Print one weekend

Spec §8. **Depends on:** BC-04, PB-07 (#162). **Who:** mergecrew.

**May touch:** the binder's page and steps section from PB-02 and PB-07 (`src/print/*`),
`src/pages/CalendarPage.tsx` (the Print button), `src/analytics.ts`, `README.md` (the `weekend`
value of `steps`).

**Do:**

- The binder's Steps choice gains "One weekend [pick]": the next eight weekends with work, from
  `plan()`. The choice is kept in `camper-workbench.binder` like the others.
- The printed steps are that weekend's, with their buy lists, under "Weekend of Jan 16, 2027 ·
  7 hours". A split step prints with "part 1 of 2".
- The Calendar's Print writes the choice and opens `#print/steps`. The hash holds no date.
- `binder_print_clicked` `steps` may be `weekend`.

**Tests:** the binder's step filter for a weekend returns exactly the plan's steps for it.

**Done when:** `npm run binder` (PB-03) passes with a weekend choice, and the PDF of one weekend of
the family build holds only its steps.

---

### BC-10: Plan a year on a real phone; GA4 dimensions (owner)

**Depends on:** BC-04 to BC-09 on dev. **Who:** owner.

**May touch:** GA4 only; bugs go in new issues.

**Do:**

- On dev.claudedvan.com, on a phone, with the family build: set a start date, skip two weekends,
  give one weekend 16 hours, and check the finish date moves the way you expect. Keep the finish
  date, change a module on Setup, and read how far it moved.
- Open this weekend's list in a store (or pretend to), mark one line bought, and see it leave.
- Print one weekend, or save it as a PDF on the phone.
- In GA4, register the event-scoped dimensions `setting` and `hours`.

**Done when:** each problem found is a `bug` issue in the milestone with a screenshot, and the
dimensions exist.
