# ADR-0008: Prices from shared catalog files; several options per part, best value first

**Status:** Accepted — 2026-12-01. Where purchases live amended by ADR-0020.

## Context

The owner wants to click any part and buy it, compare prices, and swap parts. Early links went to
store search pages and many small or unknown websites.

## Decision

- Items live in `data/catalog*.csv` (one file per area so parallel work doesn't collide; ids
  unique across files, tested). Modules compute quantities from geometry; they never hard-code a
  price. Purchases live in `data/purchases.csv` (written by the Budget page under `npm run dev`).
- **Give several buying options per part and make the best value the default.** The preferred
  stores are Amazon, Home Depot, Lowe's, Grainger, AliExpress and eTrailer (`PREFERRED_STORES`
  in `src/engine/stores.ts`). Reputable specialty or maker sites stay as alternatives. Avoid
  unknown or sketchy websites. Options for the same part share a `Group`; the row a module uses
  by default is the best cost-benefit, and the others are one click away on the Budget page.
- Every row has `Price Status`: `verified` (read on the product page), `listing` (store listing or
  search snippet) or `estimate`, and the `Checked` date. Never invent a URL or a price.
- Rows sharing a `Group` can be swapped for each other on the Budget and Build pages; a recipe
  stores swaps.

## Consequences

- The owner first said "only these five stores", then corrected it the same day: keep other
  sites as options, add eTrailer, favor cost-benefit. This ADR records the corrected rule.
- 3D sizes for swappable appliances (fridges, batteries) come from the default item today; a
  swapped item of a different size isn't redrawn yet (#74).
