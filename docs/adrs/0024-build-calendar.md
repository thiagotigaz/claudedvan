# ADR-0024: The weekend calendar is worked out from the build every time; its settings ride on the recipe

**Status:** Accepted — 2026-12-04. Plan: [`specs/build-calendar.md`](../specs/build-calendar.md).

## Context

The owner wants the build as a weekend-by-weekend plan for the year: what to build each weekend,
what to buy before it, and the money per month (2026-12-04). The build runs over a year, on
weekends, by one handy owner with a garage, and the design will change many times (`docs/OWNER.md`).

What exists:

- Steps sit in fixed phases and are sorted into one build order that keeps every `needs`
  (ADR-0003). Each step has `hours`, an estimate written by its module. The family build has 60
  steps and 266 hours.
- Finished steps are `recipe.done`: kept in the browser and in build files, never in share links
  (ADR-0014, ADR-0015).
- Every shopping line names the earliest step that needs it.
- Purchases live per build in their own key (ADR-0020). The print binder prints steps by choice
  (ADR-0022).

## Decision

1. **The plan is computed, never stored.** A pure function packs the steps that aren't done, in
   build order, into weekends from the start date and the hours a weekend. Nothing per step or per
   weekend is saved except the user's own settings. Adding, removing or reordering steps, changing
   hours, or marking steps done changes the plan the next time it renders.
2. **Steps are never reordered to fill a weekend.** A step that doesn't fit what's left of a
   weekend starts the next one; a step bigger than a whole weekend is split over weekends. The
   calendar, the Build page, the voice and the binder show the same order.
3. **Two optional step fields:** `helper` (why a second person is needed, words only, no effect
   on the plan) and `wait` (days the steps that need it must wait, with `ref` to the maker's data
   sheet). A `wait` without a source is not written (ADR-0010). A waiting step ends its weekend.
4. **The settings ride on the recipe**, as `recipe.calendar`: start date, hours a weekend, hours
   of particular weekends (0 = off), days an online order takes, and a kept finish date. Like
   `done`, they are kept in the browser and in build files, and never written into share links,
   the gallery, stage 2 snapshots or analytics. A bad field is dropped, never refuses a build.
5. **Buying dates come from the line's step and its store.** Lines from Home Depot and Lowe's are
   bought the week of the weekend; every other line is ordered a set number of days before (14
   unless changed). Lines already bought (purchase tracker) and lines of finished steps are left
   out. Money by month is a table with CSS bars; no chart library.
6. **A Calendar page** (`#calendar`), its own lazy chunk, in the phone's More sheet; a finish line
   on Setup and the weekend on the Build page link to it.

## Consequences

- Design changes need no migration of the plan: there is no plan to migrate. The cost is that
  the calendar can't say "you planned this for last weekend". The kept finish date is the one
  piece of history, and it shows how far the finish moved.
- Rolling back to a release from before the calendar drops `recipe.calendar` the next time that
  release saves the build. Build files keep it. The cost is a few seconds of setting it again.
- `sanitizeRecipe` and `checkRecipe` learn one more optional field, after FS-07 adds `finishes`.
- Modules may add `helper` and `wait` to their steps; a test checks that every `wait` has an
  `https://` ref.
- The plan is only as good as the module hours. The page says so, and the hours a weekend is the
  knob for a slower pace.

## Alternatives considered

- **Store the plan** (steps per weekend). Rejected: every design change would leave it stale, and
  the owner changes the design often.
- **Settings in their own key per build, like purchases (ADR-0020).** Survives a rollback, but
  needs its own store, App wiring, file code and delete-with-Undo handling, for a few hundred bytes
  that are neither money nor a year of records.
- **Fill gaps with later steps whose needs are done.** Packs tighter, but the weekend's order would
  differ from the Build page and the binder, and a missing `needs` in a module would put a step
  before work it really depends on.
- **Shipping time per store.** No published number covers a store's whole catalog; one setting the
  user can change is honest.
- **A chart library for money by month.** A new dependency for one bar per row.
