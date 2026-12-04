# ADR-0015: Finishes are coatings and colours in the recipe, priced and scheduled, and they travel with the build

**Status:** Accepted — 2026-12-03. Replaces the draft ADR-0015 in PR #47
(`0015-finishes-finished-van-and-share-v2.md`), which also covered a Van page and an exterior
model; those wait for a later ADR (#179). Builds on ADR-0002 (framework), ADR-0003 (phases),
ADR-0008 (catalog), ADR-0010 (sourced numbers), ADR-0014 (saved builds) and ADR-0020 (purchases).
Spec: [`specs/finishes.md`](../specs/finishes.md). Tasks:
[`specs/finishes-tasks.md`](../specs/finishes-tasks.md).

## Context

The owner asked to "paint cabinets and things like that" and to share a build "with all the
colors, everything painted, all the items selected". On 2026-12-03, reviewing PR #47, the owner
decided: links carry finishes and swapped parts, never progress; no Van page now; product finishes
stay swaps; the first finishes are paint, stain and clear on cabinets and walls plus the van's
colour; the owner's van colour comes from the owner, never a guess. Amended 2026-12-03: the owner
has no van yet, so the family sample starts in Ford's standard Oxford White, as a sample choice.

Today a part's colour comes only from its `kind` and follows dark mode. The only finish in the
shopping list is one fixed `finish` lot that three modules ask for. A share link (v1) carries
name, van, modules, values and spare money, and drops swaps and progress. Builds are kept in the
browser and in build files, both versioned, and every outside build goes through `checkRecipe`.
Purchases (ADR-0020) are keyed by the plan line's `asked` id.

## Decision

1. **A finish is a coating or a colour, kept in the recipe.** `Recipe.finishes?: Record<string,
   string>`, keyed by a finish group id or a part id (the part wins), values like `paint/#2f4f4f`,
   `stain/walnut`, `clear`, `natural`, `factory/YZ`. Products (floor, hardware, countertop wood)
   are not finishes; they stay swaps.
2. **Modules only tag.** A fixed list of groups (`FINISH_GROUPS`: walls, ceiling, cabinet boxes,
   cabinet fronts, counters, bed frame, exterior) lives in `src/engine/types.ts`. Modules tag their
   solids and surfaces with a group; materials, colours and buying data live in `src/finishes/`. A
   test fails on a visible part with no group that isn't on an explicit allow-list. Invalid
   entries are ignored and counted, never fatal.
3. **A finish is priced and scheduled.** A compose stage, `applyFinishes`, measures area per
   material and colour from the tagged parts, turns it into quarts and gallons with sourced
   coverage (ADR-0010), prices it from `data/catalog-finish.csv` (ADR-0008), and adds the steps
   `wall-finish` (close), `finish-parts` (furniture, first) and `finish-touchup` (finish, before
   the mattresses) only when needed. It replaces the fixed lot. The `finish` catalog id stays, as
   the clear coat, so purchases recorded against it keep matching; finish lines are ordinary lines
   for swaps and purchases.
4. **The exterior colour comes from the maker's list only.** Each model line has a paint list
   (name, code, model years, source URL). A colour without a code from a source isn't listed; the
   display hex is marked approximate unless a published swatch is cited. No free exterior colour.
   Unset, the van's steel keeps today's grey. The family sample starts in Oxford White (YZ), Ford's
   standard colour, until the owner has a van and gives its colour.
5. **Finishes and swaps travel with the build; progress doesn't leave the browser except in
   files.** `sanitizeRecipe` keeps `finishes`; `checkRecipe` checks their shape and drops unknown
   entries with a count, like `droppedSwaps`. The builds store and build files keep their `v: 1`.
   Share links move to `v: 2`, which adds `swaps` and `finishes` and never `done`; v1 links decode
   forever, pinned by frozen fixtures. Swaps in a v2 link are dropped, not refused, when the
   catalog no longer has them. The gallery (submitted as share links) and stage 2 short links keep
   both. This amends the saved-builds spec's "no change to share links".
6. **Real colours show in the Build page's 3D.** Painted and stained parts show their colour from
   their finish step on; the van's steel shows its paint; everything else keeps its kind colour,
   so a build with default finishes looks as today. No new page, no new meshes; the phone budgets
   of ADR-0019 apply.
7. **Analytics never see build contents.** One new event, `finish_changed`, with the group and
   material ids only.

## Consequences

- Every module that adds a visible part tags it, including the family build fixes' new cupboards.
- The README lists the finish group ids next to the shared step ids.
- Changing a build's look is a recipe change, not a code change.
- The budget changes slightly when the fixed lot becomes a measured clear coat; the task documents
  it.
- New steps appear on Budget, Tools, Parts and in the print binder (ADR-0022) without extra work.
- A release from before this change drops `finishes` on the next save of a build; build files
  keep them.
- An older release opening a v2 link says it was made by a different version.
- `src/engine/share.ts` can never drop v1 decoding without a new ADR.

## Alternatives considered

- **A separate Van page with a body model, viewpoints and walk mode** (the PR #47 draft). Parked by
  the owner (#179); it needs its own plan and ADR.
- **Product finishes as finishes** (vinyl plank, hardware finish, countertop species). Rejected by
  the owner: two ways to change the same item. They stay swaps.
- **Finishes inside `values` (`galley-build.frontColor`).** Rejected: every module would need its
  own colour options, "all fronts navy" would repeat per module, and a new module would have none.
- **Finishes per catalog item.** Rejected: one sheet of plywood becomes a navy door and a clear
  shelf; colour belongs to the part, not the purchase.
- **Progress in share links, behind a checkbox.** Rejected by the owner: build files carry
  progress, and a link is for showing the design.
- **A new recipe migration module.** Not needed: `sanitizeRecipe` and `checkRecipe` already read
  every older recipe, and the store and files carry their own version.
- **Compressed share links.** Not needed: a link with 11 finishes and 10 swaps measured 1,887
  characters against a 16,000 cap. Revisit if payloads near the cap.
- **A new catalog id for the clear coat.** Rejected: purchases keyed on `finish` would fall out of
  the plan and be counted twice in Expected.
