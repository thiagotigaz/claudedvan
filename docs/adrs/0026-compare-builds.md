# ADR-0026: Compare builds is a read-only view over composed builds, numbers come from modules, and a comparison shares as a list of share links

**Status:** Proposed — 2026-12-04. Builds on ADR-0002 (framework), ADR-0014 (saved builds),
ADR-0015 (finishes travel with a build), ADR-0019 (phone budgets) and ADR-0020 (purchases).
Spec: [`specs/compare-builds.md`](../specs/compare-builds.md). Tasks:
[`specs/compare-builds-tasks.md`](../specs/compare-builds-tasks.md).

## Context

Setup has had a "Compare builds" mode since before saved builds: two pickers, a table of totals,
checks and modules, and both floor plans at one scale (`src/components/CompareBuilds.tsx`). The
owner picked the next step (2026-12-04): two or three builds side by side, with cost, seats and
beds, water and power days, and what each has that the other doesn't, to decide between layouts
or vans.

Three things stand in the way:

- **Water and power days exist only as check text** (`tank-fresh`, `energy-days`). A comparison
  that reads `"1.7 days"` back out of a string breaks when someone rewords the check.
- **The rows are worked out inside the component**, so nothing about them is tested, and adding a
  third column or a "differences only" switch means more logic in JSX.
- **Setup composes every sample and every saved build** for the compare list on each visit, even
  when Compare isn't open. Phones are the first target (mobile web, ADR-0019).

## Decision

1. **Compare is a read-only view.** It composes the two or three shown builds and lays out what
   `compose` returns. It never edits a build and stores only which builds are shown
   (`camper-workbench.compare`: ids, a van per column, the switch), never recipes.
2. **Modules report the numbers Compare needs** through a small `facts` object on their
   contribution (fresh and grey gallons, days off the grid, usable battery), merged by `compose`
   into `Project.facts`. Checks keep their text; nothing parses it.
3. **Rows are pure, tested functions** in `src/compare/`: `buildFacts` and `glance` for the
   deciding numbers, `compareBuilds` for parts, options, store parts, shopping lines, checks and
   "only in this build". The component draws them.
4. **Up to three builds.** Three columns of about 115 px still fit a 390 px phone with each row's
   label on its own line.
5. **It lives in Setup's Compare mode, with the address `#compare`.** No new tab: the phone
   navigation keeps four tabs (MW-02).
6. **Only the shown builds compose, and only in Compare mode.** Compare loads as its own lazy
   chunk, within the 15 KB gzip limit the phone-performance budget sets for one (ADR-0019).
7. **A build can be shown on another van** by composing `{ ...recipe, van }` in memory. Nothing is
   saved unless "Save as a new build" is pressed.
8. **A comparison shares as a link made of share links:** `#compare/<p1>~<p2>[~<p3>]`, each part
   exactly a share link's payload, checked the same way. It carries what share links carry (the
   build, and after FS-08 its swaps and colours) and never progress or purchases. It opens
   read-only; each build can be saved.
9. **Purchases never reach Compare** (ADR-0020 stands).

## Consequences

- `Project` gains `facts`; `Contribution` and `settle` may return it. A new module that has a
  number worth comparing reports it there. `compose.test.ts` keeps every module composing in
  every van.
- `share.ts` exports its payload helpers so comparison links can't drift from share links. When
  share links move to v2 (FS-08), comparison links follow with no change.
- Comparison links are long: three family-size builds make about 3,000 characters today and about
  5,700 with swaps and colours. Stage 2 short links (#58) would shorten them with share links.
- Analytics gains `compare_opened`, `compare_changed` and `compare_link`; `cleanUrl` cuts
  `#compare/…` to `#compare`, so no build reaches GA4.
- A weight row waits for #94; seats for builds that keep the van's bench wait for #113.

## Alternatives considered

- **Parse the numbers from check text.** No engine change, but any rewording of a check would
  silently break Compare.
- **Swipe one build at a time on phones.** Simpler to lay out, but it hides the other build, which
  is the point of comparing.
- **Its own page in the menu.** One more entry where phones have room for four tabs; Setup is
  where builds are picked anyway.
- **Four builds.** Columns under 90 px at 390 px cut prices and names.
- **A comparison link that names samples and gallery builds by id.** Shorter, but two formats to
  check, and a saved build has no public id; every build travels as its share payload instead.
- **Show "spent" per build.** ADR-0020 keeps purchases out of every shared or compared view.
