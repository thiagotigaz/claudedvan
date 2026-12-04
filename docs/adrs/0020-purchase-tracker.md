# ADR-0020: Purchases live in the browser, per build, in their own key; never in links or the gallery

**Status:** Proposed — 2026-12-03. Amends ADR-0008 (where purchases live). Extends ADR-0014
stage 1 (what the browser keeps). Spec: [purchase-tracker.md](../specs/purchase-tracker.md).

## Context

Today "Mark bought" on Budget posts to a Vite dev-server plugin that rewrites
`data/purchases.csv`. It only works under `npm run dev`, so no visitor of claudedvan.com can use
it, and it is one list for the whole repo, not one per build. The file has held only its header
row since the first commit: nothing has been recorded with it.

Saved builds (ADR-0014 stage 1) now keep several builds per browser, with build files as the
backup and the way to another device. The owner wants to mark things bought on a phone, in the
store, and see planned against real cost by phase.

Purchases are different from the rest of a build:

- They are private: what someone paid, where and when. The build design is meant to be shared.
- They grow over a year (one row per purchase, a few hundred), while the design stays 1 to 3 KB.
- Losing them is worse than losing a design: a design can be rebuilt from a sample in minutes;
  a year of receipts can't.

## Decision

1. **Purchases are kept in the browser, per saved build, under their own localStorage key**
   `camper-workbench.purchases`, keyed by the saved build's id. They are not part of the
   `Recipe` and not part of `SavedBuild`.
2. **They travel only in build files and in the purchases CSV.** Share links, the gallery,
   Explore, "Copy as JSON", Compare builds and analytics never carry them. Because they are not on
   the recipe, none of those paths can leak them by accident.
3. **The dev-only CSV flow is retired.** The `/api/purchase` plugin in `vite.config.ts`,
   `data/purchases.csv` and the `PURCHASES` map in `src/engine/catalog.ts` are removed. Under
   `npm run dev`, Mark bought works the same way as on the live site. ADR-0008's sentence
   "Purchases live in `data/purchases.csv`" is replaced by this ADR; the rest of ADR-0008 stands.
4. **The plan is never changed by a purchase, except by choice.** Prices stay in the catalog
   (ADR-0008). A purchase records what was paid; buying another option of the same group sets the
   same swap the Budget dropdown sets, so the rest of the line is priced at what is really bought.
5. **The format is versioned on its own** (`v: 1`), and a version the app doesn't know is read
   but never written over.

## Consequences

- Rolling the site back to a release from before the tracker loses nothing: the old code never
  reads or writes `camper-workbench.purchases`. (Had purchases lived on the recipe,
  `sanitizeRecipe` in the old code would have dropped them on the next save.)
- The 64 KB limit per build (`MAX_BUILD_BYTES`) and the recipe format stay as they are. Share
  links, `checkRecipe` and stage 2's snapshot service need no change.
- Deleting, duplicating and opening builds must keep the two keys in step: the spec says what
  each action does with purchases.
- The browser is now holding money records for a year. Safari can clear a site's storage after
  seven days without a visit, so the spec adds a backup reminder and asks the owner about
  `navigator.storage.persist()`.
- If stage 3 (accounts) happens, purchases sync with the account like `done` does, as their own
  table, not inside the stored recipe.
- `CLAUDE.md`, the README and stage 2's S2-01 note about `/api/purchase` are updated by the task
  that retires the dev CSV.

## Alternatives considered

- **On the recipe (`recipe.purchases`), like `done` and `swaps`.** Files and Duplicate would
  carry them for free. Rejected: every path that copies a recipe (share links, "Copy as JSON",
  the gallery, stage 2 snapshots) would have to remember to strip them; they would eat into the
  64 KB build limit; and a rollback would drop them.
- **On `SavedBuild`.** Out of the recipe, but the store's `parseStore` rebuilds each entry from
  known fields, so a rollback drops them too, and build files would need a new format.
- **IndexedDB.** More room, but asynchronous, a new code path, and a few hundred rows of about
  140 bytes fit in localStorage many times over.
- **Keep the dev CSV for the owner and add the browser store for everyone.** Two places to record
  a purchase, and the owner buys on the phone, where the dev server isn't.
- **A server.** ADR-0014: not before its gates are met. Purchases would come with stage 3
  accounts if it happens.
