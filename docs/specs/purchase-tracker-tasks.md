# Tasks: build tracker, purchases and real costs

The work for [purchase-tracker.md](purchase-tracker.md) and
[ADR-0020](../adrs/0020-purchase-tracker.md). Each task is one PR, mergeable on its own, and leaves
`main` working. Once the owner approves the plan, each task becomes a GitHub issue in a milestone
"Purchase tracker" with the label `purchase-tracker`, under one epic issue; status lives there
(ADR-0016).

**Who does what.** mergecrew branches may not touch `.github/`, `scripts/deploy.sh` or `.npmrc`
(ADR-0011), and never edit `docs/BACKLOG.md`. Tasks marked **owner** need a real phone, a store or
GA4.

**Rules for every task:**

- **Follow the spec.** If something in it is wrong, change the spec in the same PR and say why.
- **No new dependency.** CSV goes through `d3-dsv`, which is already one.
- **Pure logic in `src/purchases/`**, with tests, no React and no DOM, like `src/builds/`.
- **Phones first.** After a change to a page, run `npm run shots`, look at the 1400 px and the
  `-phone.png` (390 px) shots, and put the before and after of the pages you changed in the PR.
  No sideways scroll at 390 px; inputs 16 px and buttons 44 px on phones (MW-03).
- **No money in analytics.** Event params carry no prices, names, stores, dates, notes or ids.
  Each new event gets its row in the README Analytics table in the same PR.
- **Purchases never reach** share links, the gallery, "Copy as JSON" or Compare builds (spec §8).
- **Checks:** `npm test`, `npm run typecheck` and `npm run build` pass, locally and in CI.

| Id | Title | Depends on | Who |
|---|---|---|---|
| PT-01 | Purchases store and its checks | — | mergecrew |
| PT-02 | Planned against real: `summarize` | PT-01 | mergecrew |
| PT-03 | App wiring: purchases follow the active build | PT-01 | mergecrew |
| PT-04 | Budget: mark bought on a phone | PT-02, PT-03, MW-03 (#129), MW-07 (#133) | mergecrew |
| PT-05 | Planned, spent and left: Budget totals, phases, My builds, Setup, Build | PT-04 | mergecrew |
| PT-06 | Build files carry purchases; backup reminder | PT-05 | mergecrew |
| PT-07 | CSV download and import | PT-05 | mergecrew |
| PT-08 | Retire the dev purchase CSV | PT-07 | mergecrew |
| PT-09 | Try it in a store; GA4 dimensions | PT-04 to PT-08 on dev | owner |

PT-02 and PT-03 can run in parallel after PT-01. PT-06 and PT-07 can run in parallel after PT-05;
both touch `BudgetPage.tsx`, so the later one rebases. The UI tasks wait for MW-03 and MW-07
because those change the same Budget markup and CSS.

---

### PT-01: Purchases store and its checks

Spec §4.

**May touch:** `src/purchases/store.ts` (new), `src/purchases/store.test.ts` (new).

**Do:**

- The types `PurchasesStore` and `Purchase` of spec §4.2, and `PURCHASES_KEY =
  'camper-workbench.purchases'`.
- `checkPurchases(raw: unknown): { ok: true; purchases: Purchase[]; dropped: number } | { ok:
  false; error: string }` with the checks in §4.3. Two modes: `drop` (for loading; bad entries
  dropped and counted) and `refuse` (for files and CSV; the first bad entry refuses, naming its
  position).
- Pure functions over a `Storage`-like object, as `src/builds/store.ts` does:
  `loadPurchases(storage)`, `savePurchases(storage, store)` (returns `false` instead of throwing),
  `forBuild(store, buildId)`, `addPurchase`, `updatePurchase`, `removePurchase`,
  `setBuildPurchases(store, buildId, list)` (for files and import), `dropBuild(store, buildId)`.
  Edits return a new store.
- Ids: 8 base36 characters from `crypto.getRandomValues`, unique within the build, injectable for
  tests.
- Versions: `v` above 1 loads read-only (a `readOnly: true` flag on the result, and
  `savePurchases` refuses to write it). Text that isn't JSON is copied once to
  `camper-workbench.purchases.bak` and the store starts empty, with a `recovered: true` flag.
- Limits: 1,000 purchases per build and 1 MB for the key, refused with a typed error and the
  message of §4.3.

**Tests:** round trip through a fake storage; add, update and remove keep order; a corrupt entry
is dropped and the rest load; each check of §4.3 fails on its own bad value; a `__proto__` key is
refused; `v: 2` is read but never written; broken JSON is copied to `.bak`; the 1,001st purchase
and a store over 1 MB are refused; `setItem` that throws returns `false`.

**Done when:** `npm test` passes with these tests, and nothing outside `src/purchases/` changed.

---

### PT-02: Planned against real: `summarize`

Spec §5.

**May touch:** `src/purchases/summary.ts` (new), `src/purchases/summary.test.ts` (new).

**Do:**

- `summarize(project: Project, purchases: Purchase[])` returns:
  - per line (keyed by the line's `item`): bought qty, spent, left to buy, status
    (`to-buy`, `part`, `bought`) and its purchases;
  - extras, and purchases no longer in the plan;
  - per phase and for the whole build: planned, spent, left, expected, over/under, separately for
    "this build" and "bought later" lines.
- Matching as §5 says: `asked`, then current `item`, then "no longer in the plan". A line's
  phase is its step's phase (`project.steps[project.stepIndex.get(line.step)]`).
- Money rounded to cents at the end, not per step.

**Tests** on the family sample (`RECIPES[0]`): nothing bought gives spent 0 and left = planned;
one full purchase marks a line `bought`; 2 of 5 is `part` with left = 3 × price; a purchase of
another option of the group still matches its line; after a swap the purchase still matches; a
purchase whose line was removed by changing a module lands in "no longer in the plan" and in its
phase's spent; extras count in their phase; buying more than planned gives left 0, not negative;
phase totals add up to the whole.

**Done when:** `npm test` passes, and `summarize` reads nothing but its two arguments.

---

### PT-03: App wiring: purchases follow the active build

Spec §4.3, §4.4.

**May touch:** `src/App.tsx`, `src/components/MyBuilds.tsx` (only the not-saving message if it
needs the purchases save result), `src/purchases/store.ts` (helpers only).

**Do:**

- `App` loads the purchases store next to the builds store and passes the active build's list
  and `setPurchases(list)` down (Budget uses them in PT-04). Nothing shows yet.
- A `storage` event for `camper-workbench.purchases` reloads it.
- Delete: a build's purchases are removed only when its 10 s Undo closes (where `build_deleted`
  is sent today). Undo brings both back.
- Duplicate, samples, "Use this build", "Start from this build" and New build: the new build has
  no purchases.
- While previewing a shared or gallery build, the purchases passed down are empty and
  `setPurchases` does nothing.
- A failed save shows the existing "isn't saving" message.

**Tests:** extract pure helpers if `App` is hard to test. Delete then Undo keeps the purchases;
delete after the window removes them; a duplicate starts empty; a preview never writes.

**Done when:** `npm test`, `typecheck` and `build` pass; by hand, with purchases put in
localStorage through devtools, deleting a build and waiting 10 s removes its entry and Undo
keeps it.

---

### PT-04: Budget: mark bought on a phone

Spec §6.1 (the line cards, the Bought form, extras, find and chips, no longer in the plan, page
text). Waits for MW-03 (#129) and MW-07 (#133).

**May touch:** `src/components/Purchase.tsx` (new: the form and the purchase rows),
`src/pages/BudgetPage.tsx`, `src/components/Buy.tsx` (stop using `PurchaseControl` on Budget),
`src/styles.css`, `src/analytics.ts`, `scripts/shots.sh` (seed purchases), `README.md` (Analytics).

**Do:**

- The Bought button, the in-card form (Option, Qty, Store chips, Paid with Save, date and note
  folded) and the defaults of §6.1. Partial buys; buying more than left.
- Another option: saving records `item` and applies `swapItem` to the recipe, as the dropdown does.
- Purchases listed under each line; tap to edit or delete; "Saved · Undo" and "Deleted · Undo" for
  10 s.
- "Add something not on the list" with Name and Phase; extras in their phase's section, tagged.
- "No longer in the plan" section.
- Find box and To buy / Bought / All chips, remembered in `camper-workbench.budget-view`.
- The new page text of §6.1; `PurchaseControl` (the dev CSV button) no longer shows on Budget.
- Desktop: the form as a full-width row under the line.
- If the owner answered yes to open question 3: `navigator.storage.persist()` once, on the first
  saved purchase in this browser.
- Analytics: `purchase_recorded` with `kind` and `partial` (§10).
- `scripts/shots.sh` seeds the family build with a few purchases (one full, one partial, one
  other option, one extra) and shoots Budget at both widths, plus one shot at 390 px with the
  form open.

**Tests:** the form's defaults (left qty, `qty × price`, today, the link's store first);
another option sets the swap and keeps `line`; Undo restores; the event has no money params.

**Done when:** at 390 × 844 in the phone shot, a line can be marked bought with Bought, a store
chip and Save, and the card then shows its status; a partial buy shows "2 of 5"; the open form
has Save visible with no sideways scroll; at 1400 px the table layout is unchanged apart from the
new status and button; `npm test`, `typecheck` and `build` pass.

---

### PT-05: Planned, spent and left: Budget totals, phases, My builds, Setup, Build

Spec §5, §6.1 (top of the page), §6.2, §6.3.

**May touch:** `src/pages/BudgetPage.tsx`, `src/components/MyBuilds.tsx`,
`src/pages/SetupPage.tsx` (the totals `dl` only), `src/components/Buy.tsx` (`LineRow`'s tag),
`src/pages/BuildPage.tsx` (pass the line's status to `LineRow`), `src/App.tsx` (pass purchases per
build to My builds), `src/styles.css`.

**Do:**

- Budget totals: Planned, the spare money line, Spent, Left to buy, Expected with over/under.
  Section headers show "spent $X of $Y".
- The phase table (Phase | Planned | Spent | Left) when grouped by phase.
- My builds: "spent $X" for each build with purchases. Setup totals: "Spent so far".
- Build: `LineRow` shows "bought" or "2 of 5" from `summarize`; the old `line.purchase` is no
  longer read.

**Tests:** the phase table rows add up to the totals; a build with no purchases shows no "spent"
in My builds.

**Done when:** in the shots at 390 px and 1400 px the phase table fits with no sideways scroll and
no overlapping text, My builds shows spent for the seeded build only, and over/under reads right
for a seeded build that paid more than planned.

---

### PT-06: Build files carry purchases; backup reminder

Spec §8.

**May touch:** `src/builds/file.ts`, `src/builds/file.test.ts`, `src/components/MyBuilds.tsx`,
`src/App.tsx` (`addFromFile` passes purchases on), `src/pages/BudgetPage.tsx` (the reminder line),
`README.md` (the build files line).

**Do:**

- `oneBuildFile` and `allBuildsFile` take the purchases and write the optional `purchases` field
  (§8); the format stays `v: 1`. `readBuildFile` returns them, checked with `checkPurchases` in
  `refuse` mode; a bad list refuses the file with its build's position.
- Opening a file stores each build's purchases under its new id.
- `MAX_FILE_BYTES` to 4 MB.
- "Includes purchases" on Download when the build has some.
- `camper-workbench.backup-at` set on Download and Download all; the 14-day reminder line on
  Budget with its own Download button.

**Tests:** round trip keeps purchases for one build and for all builds; a v1 file without
`purchases` still opens (old files); an all-builds file whose `purchases` length doesn't match
`builds` is refused; a bad purchase refuses the file and adds nothing; the reminder shows at 14
days and not at 13, and never for a build with no purchases.

**Done when:** a build downloaded in Chrome and opened in a private window shows the same
purchases and the same Spent on Budget; `npm test` passes.

---

### PT-07: CSV download and import

Spec §7.

**May touch:** `src/purchases/csv.ts` (new), `src/purchases/csv.test.ts` (new),
`src/pages/BudgetPage.tsx` (the buttons, the "CSV ▾" menu on phones, the import confirm),
`src/analytics.ts`, `README.md` (Analytics, a line on the CSV).

**Do:**

- `purchasesCsv(project, purchases)` and `shoppingListCsv(project, summary)`: the columns of
  §7.1 and §7.2, the rules of §7.3 (BOM, CRLF, formula escape).
- `readPurchasesCsv(text, project, existing)`: our format and the old
  `Id,Status,Actual USD,Notes` format (§7.4); returns the purchases to set, how many replace
  existing ones, or the first bad row.
- Buttons and the one-question confirm, then Undo for 10 s.
- Analytics: `purchases_file` with `action` and `valid` (§10).

**Tests:** download then import gives the same purchases (round trip); importing twice doesn't
double; a cell `=SUM(A1)` is written as `'=SUM(A1)`; the file starts with a BOM; the old dev
format imports a `bought` row and skips a `planned` one; a bad Paid refuses the file naming the
row; columns in another order still read.

**Done when:** a downloaded CSV opens with the right columns and numbers in Google Sheets (or
Numbers) by hand, and `npm test` passes.

---

### PT-08: Retire the dev purchase CSV

Spec §9, ADR-0020.

**May touch:** `vite.config.ts` (remove the `purchases()` plugin and its imports),
`data/purchases.csv` (delete), `src/engine/catalog.ts` (remove `PURCHASES`, `Purchase` and the
`?raw` import), `src/engine/compose.ts` (remove `PricedLine.purchase`), `src/components/Buy.tsx`
(remove `PurchaseControl`), `src/styles.css` (its rules), `README.md` ("Run it", "Tracking
purchases", the `data/` line), `CLAUDE.md` (the prices line), `docs/specs/saved-builds-and-explore-tasks.md`
(the S2-01 note about `/api/purchase`).

**Do:** remove the above. The README's "Tracking purchases" says how Budget, the CSV and build
files work, and that an old `data/purchases.csv` imports with "Import CSV".

**Done when:** `grep -rn "purchases.csv\|/api/purchase\|PURCHASES" src vite.config.ts` finds
nothing; `npm run dev` starts and Mark bought works on localhost; `npm test`, `typecheck` and
`build` pass. Status lines of ADR-0008 and ADR-0020 are not changed here (ADR-0016).

---

### PT-09: Try it in a store; GA4 dimensions (owner)

**May touch:** GA4 only; bugs go in new issues.

**Do:**

- On dev.claudedvan.com, on the phone, one hand: mark three real things bought in a store (one
  partial, one at a different price, one not on the list). Download the CSV and open it in a
  spreadsheet. Download all, open the file on the laptop, and check Spent matches.
- In GA4, register the event-scoped dimensions `partial` and `action` (`kind` and `valid` exist
  from saved builds).

**Done when:** each problem found is a `bug` issue in the milestone with a screenshot, and the
dimensions exist.
