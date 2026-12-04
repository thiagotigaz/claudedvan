# Spec: build tracker, purchases and real costs

**Status:** Approved by the owner — 2026-12-03. Issue #96. Decision record:
[ADR-0020](../adrs/0020-purchase-tracker.md). Tasks: [purchase-tracker-tasks.md](purchase-tracker-tasks.md).

**In short.** Every visitor can mark things bought on Budget, on a phone, in two or three taps:
how many, where, for how much, on what day. Purchases are kept per saved build in the browser,
next to the builds but in their own key. Budget shows planned, spent and left to buy, in total
and by phase, and My builds shows what each build has spent. Purchases download as a CSV for a
spreadsheet, can be imported back, and travel in build files. Share links and the gallery never
carry them. The dev-only `data/purchases.csv` goes away. No server.

## 1. Goals

- Record a purchase on the live site, on a phone held in one hand, in a store.
- Partial buys (2 of 5 sheets), another option than the plan's (ADR-0008 groups), and things
  that aren't on the list.
- Planned against real cost for the whole build and for each phase.
- Get the data out (CSV for a spreadsheet, build file as backup) and back in.
- The owner loses nothing: the old dev CSV flow is replaced, not left half working.

## 2. Non-goals

- No server, no login, no sync between devices (the build file is the way across, as in ADR-0014).
- No receipt photos, no tax calculation, no currencies other than US dollars.
- No returns ledger: a return is an edit or a delete of the purchase.
- Purchases don't change catalog prices. Keeping prices fresh is #100.
- No "Mark bought" on the Build page in this plan. Build shows a "bought" tag from the new data.

## 3. User stories

| # | As a… | I want to… | Done when |
|---|---|---|---|
| P1 | builder in a store | mark a line bought | On Budget, "Bought" on a line opens a small form with the quantity left to buy, the planned price for it and today's date filled in. Save records it. Three taps if the price is the same: Bought, (pick store), Save. |
| P2 | builder | buy part of a line | Quantity can be less than what's left. The line shows "2 of 5 sheets bought" and keeps its "Bought" button for the rest. |
| P3 | builder | say what I really paid | The paid field takes the total from the receipt (tax and shipping in). Spent uses what was paid, not the catalog price. |
| P4 | builder | buy another option | The form has the line's options (same `Group`, ADR-0008). Picking another one records it and swaps the plan to it, as the Budget dropdown does. |
| P5 | builder | add something that isn't on the list | "Add something not on the list" asks for a name, a phase, quantity, paid, store and date. It counts in Spent and in its phase. |
| P6 | builder | fix or undo | Save shows "Saved · Undo" for 10 s. Each line lists its purchases; tapping one opens the form to edit it or delete it (with Undo). |
| P7 | builder | find a line fast in the store | A find box and "To buy / Bought / All" chips at the top of Budget. The choice is remembered. |
| P8 | builder | see planned against real | Budget's totals show Planned, Spent, Left to buy and Expected (spent plus left), with over or under. "By phase" adds a row per phase. |
| P9 | builder with several builds | see what each has spent | My builds shows "spent $X" under the price of each build that has purchases. Setup's totals show "Spent so far". |
| P10 | builder | open it in a spreadsheet | "Download CSV" saves the purchases; "Download shopping list" saves every line with planned, bought and left. Both open in Excel, Numbers and Google Sheets. |
| P11 | builder | bring purchases back | "Import CSV" reads a purchases CSV (ours, or the old dev `data/purchases.csv`) into the open build. Importing the same file twice doesn't double anything. |
| P12 | builder | keep a backup / move to my laptop | Build files ("Download", "Download all") include purchases; "Open a file" brings them in with the build. |
| P13 | anyone I share with | not see what I paid | Share links, the gallery, Explore, "Copy as JSON" and analytics carry no purchases. |
| P14 | builder on an iPhone | not lose a year of receipts | When a build has purchases and hasn't been downloaded for 14 days, Budget shows one line: "Last backup: 16 days ago. Download". |

## 4. Data and storage

### 4.1 Where purchases live

| Option | Leaks through share links / Copy as JSON? | Counts against 64 KB build limit? | Survives a rollback to the release before? | Verdict |
|---|---|---|---|---|
| On the recipe (`recipe.purchases`) | Yes, unless every path strips them | Yes | No: old `sanitizeRecipe` drops unknown fields on the next save | No |
| On `SavedBuild` | No | No | No: old `parseStore` rebuilds entries from known fields | No |
| **Own key, by build id** | **No, by construction** | **No** | **Yes: old code never reads it** | **Yes** |

So: one more localStorage key, `camper-workbench.purchases` (ADR-0020).

### 4.2 Types

```ts
// src/purchases/store.ts
type PurchasesStore = {
  v: 1;
  /** saved build id (SavedBuild.id) → its purchases, oldest first */
  builds: Record<string, Purchase[]>;
};

type Purchase = {
  id: string;        // 8 random base36 characters, unique within the build
  line?: string;     // the plan line it pays for: the catalog id the modules asked for (PricedLine.asked). Absent for an extra.
  item?: string;     // catalog id actually bought; may be another option of the line's group. Absent for an extra.
  name?: string;     // only for an extra: what it is, 1 to 80 characters
  phase: PhaseId;    // phase it counts toward: the line's phase when saved, or the one picked for an extra
  qty: number;       // in the catalog item's unit (sheet, roll, ft); > 0. Extras: any unit, default 1
  paid: number;      // US dollars for this purchase, tax and shipping in, 2 decimals, >= 0
  store?: string;    // free text, at most 40 characters ("Home Depot")
  date: string;      // YYYY-MM-DD, the buyer's local date
  note?: string;     // at most 140 characters
};
```

Plain JSON with readable keys, so a build file can be read in a text editor. No catalog price is
copied into a purchase; "planned" always comes from today's catalog (§5).

### 4.3 Rules

- **Pure code with tests.** `src/purchases/store.ts`: load, save, add, update, remove, and
  `forBuild`, `dropBuild`, `setBuild` over a `Storage`-like object, as `src/builds/store.ts` does.
  No React, no DOM. `App.tsx` calls them.
- **Checked on every load.** `checkPurchases(raw)` (same file) checks each entry: the types
  above, lengths, `qty` 0 < q ≤ 100,000, `paid` 0 ≤ p ≤ 1,000,000, a real calendar date, `phase`
  one of `PHASES`, `line` and `item` matching `^[a-z0-9-]{1,64}$`, an extra having a `name`, and
  no `__proto__`, `constructor` or `prototype` keys. A bad entry is dropped with a console warning;
  the others load. `line` and `item` don't have to be in today's catalog: a catalog row renamed
  later must not delete what someone paid.
- **Versions.** A store with `v` greater than 1 is read for display, never written: Budget says
  "Purchases were saved by a newer version of the site. Reload the page." A value that isn't JSON
  is copied once to `camper-workbench.purchases.bak` before the store starts empty, and Budget
  says so. A later format bumps `v` and migrates on load.
- **Limits.** 1,000 purchases per build; the whole key at most 1 MB of JSON. Past either, Save
  says "This build has too many purchases to keep in the browser. Download a CSV and delete old
  ones." (With 50 builds at their 64 KB worst, 3.2 MB, plus 1 MB of purchases, it stays under
  the roughly 5 MB browsers give a site.)
- **Storage full or blocked.** Same as builds: the app keeps working for the session and shows
  "This browser isn't saving builds. Download them to keep them." (spec saved-builds §4).
- **Two tabs.** A `storage` event for `camper-workbench.purchases` reloads it. Last write wins,
  as for builds; said in a code comment.
- **Shared previews.** While a shared or gallery build is previewed (`readOnly`), the tracker
  shows nothing and records nothing.

### 4.4 What build actions do with purchases

| Action | Purchases |
|---|---|
| Edit the build, swap parts, change modules, "Reset to the sample" | Kept. A purchase whose line left the plan shows under "No longer in the plan" (§6.1). |
| Delete a build | Kept through the 10 s Undo, then removed with the build. |
| Duplicate | Not copied. The copy starts with no purchases (open question 2). |
| Download / Download all | Included (§8). |
| Open a file | Added under the new build's id. |
| Pick a sample, "Use this build", "Start from this build", New build | The new build starts with none. |
| Broken builds store that falls back to a fresh build | The old build id is gone, so its purchases are orphaned. They are never pruned automatically; the backup file is the recovery. |

### 4.5 Size

Measured on 2026-12-03 with `compose` on every sample: the family build has **123** shopping
lines (most of any sample; the others 48 to 84). Line ids average 10 characters, the longest is
20. A typical purchase is **136 bytes** of JSON; one with every field at its longest is 527.

| Case | Purchases | Size |
|---|---|---|
| Family build, every line bought once | 123 | 17 KB |
| Same, half the lines bought in two trips, 40 extras, a note on a third | about 225 | about 36 KB |
| Limit per build | 1,000 | 136 KB typical, 527 KB worst |
| Limit for the key | | 1 MB |

The recipe itself stays at about 1 KB, and its 64 KB limit is untouched.

## 5. What the numbers mean

For each shopping line (a `PricedLine` from `compose`), in the build as it is now:

| Number | Meaning |
|---|---|
| Planned | `qty × price` of the option the plan uses (today's catalog), as Budget shows today |
| Bought qty | sum of `qty` of the line's purchases |
| Spent | sum of `paid` of the line's purchases |
| Left to buy | `max(0, qty − bought qty) × price` |
| Status | to buy (nothing bought), part bought (`0 < bought < qty`), bought (`bought ≥ qty`) |

**Matching a purchase to a line:** the line whose `asked` is the purchase's `line`; if none, the
line whose current item is the purchase's `item`; if none, it is "no longer in the plan". Keying
on `asked` (the id before any swap) means swapping an option never loses a purchase.

**Totals** (whole build, each phase, each Budget section):

- Planned: as today, with the spare money (`contingency`) line under it.
- Spent: every purchase, extras and no-longer-in-the-plan ones included, each in its `phase`.
- Left to buy: the sum over lines.
- Expected: Spent + Left to buy. Over or under = Expected − Planned, shown as "$420 over" or
  "$130 under". Tax is in Spent and not in Planned, so a few percent over is normal; the spare
  money is there for it.
- "Bought later" lines (`later`) keep their own toggle, as today; the totals are for the lines shown.

All of it is computed in a pure `summarize(project, purchases)` in `src/purchases/summary.ts`.
`compose` stays free of purchases.

## 6. Screens

Phones first (390 px), after the mobile web work: MW-03 (#129, 16 px inputs and 44 px tap
targets) and MW-07 (#133, Budget's lines as stacked cards below 640 px). Desktop keeps the table.
Labels are short and plain (`docs/OWNER.md`). Run `npm run shots` and check both widths.

### 6.1 Budget

**Top of the page** (phone, top to bottom):

1. Totals: Planned · Spent · Left to buy · Expected (with "$420 over" / "$130 under"), as the
   existing `dl.totals`.
2. "Last backup" line, only when P14 applies.
3. Find box (16 px, `type="search"`), then chips **To buy · Bought · All**, then the existing
   "This build / Bought later" and "By phase / By category" toggles. The chips filter lines;
   the totals don't change with them. The find box and chip are kept in
   `camper-workbench.budget-view`.
4. When grouped by phase: a phase table, Phase | Planned | Spent | Left, one row per phase with
   short names (Prep, Floor, Rough-in, Close, Furniture, Finish), and the over/under in the row's
   color. Four columns of up to `$99,999` fit 390 px at 14 px.
5. Buttons: "Add something not on the list", "Download CSV", "Download shopping list",
   "Import CSV". On phones the last three sit in one "CSV ▾" menu.

**Each line card** (after MW-07) gains:

- Its status: nothing, "2 of 5 sheets · $139.98", or "Bought · $139.98" with the row in the
  existing `done` style.
- A **Bought** button, 44 px tall, at the right of the name row (where the thumb is). When the
  line is fully bought it reads "Add" (a second purchase) and is quieter.
- Under it, the line's purchases, one short row each ("Dec 3 · Home Depot · 2 · $139.98"); tap
  to edit.

**The Bought form** opens **in the card**, not as an overlay: iOS moves fixed overlays around when
the keyboard opens, and an in-place form is scrolled to the top of the screen instead, with Save
always above the keyboard.

```
┌──────────────────────────────────────┐
│ Kilmat 80 mil deadener        Bought │
│ ┌──────────────────────────────────┐ │
│ │ Option  [$70 · Kilmat 80 mil  ▾] │ │  only if the group has more than one
│ │ Qty     [ − ]   3 rolls   [ + ]  │ │  starts at what's left to buy
│ │ Store   (Amazon) (Home Depot) …  │ │  chips: the link's store first, then the last 3 used
│ │ Paid $  [ 210.00     ] [ Save ]  │ │  starts at qty × price; decimal keypad
│ │ Today ▾ · Add a note             │ │  open to change the date or add a note
│ └──────────────────────────────────┘ │
└──────────────────────────────────────┘
```

- **Defaults** mean a purchase at the planned price is Bought → store chip → Save. Paid is
  `inputmode="decimal"`, `enterkeyhint="done"`, selected on focus so typing replaces it. Enter
  saves.
- **Qty** `−`/`+` are 44 px; the number can be typed too. More than what's left is allowed (a
  spare), and the line shows "6 of 5".
- **Store chips:** the store of the option's link (`store()` in `Buy.tsx`), then the last three
  stores used in this build, then "Other" (a text field, 40 characters). Nothing picked is allowed.
- **Option:** the line's group, cheapest first, as `SwapSelect` lists them, price first ("$70 ·
  Kilmat 80 mil…", as MW-07 does). Picking another option and saving records `item` and applies
  the same swap as the dropdown (`swapItem`), so what's left is priced at the new option. The
  plan line stays the same line (`line` is the `asked` id).
- **After Save:** the form closes, the card updates, and a one-line "Saved · Undo" shows for 10 s.
- **Edit:** tapping a purchase opens the same form filled in, with "Delete" (and Undo for 10 s).
  Editing doesn't swap the plan again.

**Add something not on the list** opens the same form at the top of the page with a Name field
(required) and a Phase select instead of Option. The phase starts at the first phase that still
has steps not done (from `recipe.done`), or Prep. Extras show in their phase's section under the
lines, with a "not on the list" tag.

**No longer in the plan:** purchases whose line isn't in the build now (a module was changed)
show in a last section with that name, editable and deletable, and count in Spent.

**The page text** loses the `data/purchases.csv` and `npm run dev` sentences (MW-03 hides them on
the live site already) and says: "Mark what you buy. Purchases stay in this browser, with this
build; download a CSV or the build file to keep a copy."

**Desktop** gets the same: the status and Bought button in the Store column, the form as a full
width row under the line (`<tr><td colspan=6>`), the purchases list under the item name.

### 6.2 Setup

- **My builds:** each build with purchases shows "spent $1,240" under its price (desktop: in the
  same cell). Spent is the sum of `paid`; no compose needed.
- **Totals** (`dl` on Setup, next to "Bought later"): "Spent so far", only when the active build
  has purchases.

### 6.3 Build page

`LineRow`'s "bought" tag reads the new data: "bought" when the line is fully bought, "2 of 5" when
part bought. Nothing else changes on Build.

## 7. Export and import

### 7.1 Purchases CSV ("Download CSV")

One row per purchase, oldest first. File name `<build name, slugged>-purchases-<YYYY-MM-DD>.csv`
(the `slug` in `src/builds/file.ts`).

| Column | Example | Note |
|---|---|---|
| Date | 2026-12-03 | |
| Phase | Floor | the phase's name |
| Item | Kilmat 80 mil sound deadener | catalog name, or the extra's name |
| Option id | kilmat-80 | catalog id bought; empty for an extra |
| Plan line | kilmat-80 | the line's `asked` id; empty for an extra |
| Qty | 3 | |
| Unit | roll | catalog unit; empty for an extra |
| Paid USD | 210.00 | two decimals, no `$` |
| Planned USD | 209.97 | `qty ×` today's catalog price of the option; empty for an extra |
| Store | Amazon | |
| Note | | |
| Purchase id | k3f9a2c1 | so a re-import replaces instead of doubling |

### 7.2 Shopping list CSV ("Download shopping list")

One row per line of the build (export only): Phase, Item, Option id, Qty, Unit, Each USD,
Planned USD, Bought qty, Spent USD, Left USD, Status, Link. Then one row per extra and per
no-longer-in-the-plan purchase with Planned and Left empty. A spreadsheet can total it by phase.

### 7.3 Spreadsheet rules (both files)

- UTF-8 with a byte-order mark (so Excel reads accents), comma separated, CRLF line ends, written
  with `d3-dsv`'s `csvFormat` (already a dependency).
- Numbers as plain `1234.50`; dates `YYYY-MM-DD`.
- A cell that starts with `=`, `+`, `-`, `@`, a tab or a carriage return gets a leading `'`, so a
  name or note can't run as a formula in a spreadsheet (CSV injection).
- Download through a `Blob` and `<a download>`, as build files do.

### 7.4 Import CSV

- Into the **active** build. Files up to 1 MB and 1,000 rows. Read by header name; column order
  and extra columns don't matter.
- **Our purchases CSV:** each row becomes a purchase. A row whose Purchase id is already in the
  build replaces it; others are added with a new id. An Option id that isn't in today's catalog
  becomes an extra named by its Item. A Plan line that isn't in this build makes a
  "no longer in the plan" purchase. Phase is read by name or id.
- **The old dev file** (`Id,Status,Actual USD,Notes`): each `bought` row becomes a purchase of
  that line's whole planned quantity in this build (1 if the line isn't in it), paid `Actual USD`
  or the planned total when empty, dated the import day, the note from `Notes`. Other rows are
  skipped.
- **Check first, then ask.** Every row goes through `checkPurchases`. One bad row refuses the
  file and says which ("Row 7: Paid USD is not a number."). A good file asks once: "Add 23
  purchases to “Family build”? 5 of them replace ones already here." Then Undo for 10 s.

## 8. Files, links and the gallery

| Path | Purchases | How |
|---|---|---|
| Build file, one build | yes | optional `purchases: Purchase[]` next to `build`; the format stays `v: 1` |
| Build file, all builds | yes | optional `purchases: Purchase[][]`, same order and length as `builds` (`[]` for none) |
| Open a file | yes | checked with `checkPurchases`; a bad list refuses the whole file, as a bad build does |
| An older release opening a new file | dropped | it ignores the unknown field; the build itself opens |
| Share link | no | `shareHash` picks fields from the recipe; purchases aren't on it |
| Gallery and Explore | no | built from share links |
| Copy as JSON / Load pasted JSON | no | the recipe only |
| Compare builds | no | |
| Stage 2 snapshots (if built) | no | they store a recipe |

`MAX_FILE_BYTES` goes from 1 MB to 4 MB: a file of all builds, indented, with a few hundred
purchases per build is still far under it, and 4 MB still guards against reading something that
isn't a build file. The Download row in My builds says "Includes purchases" when the build has
some.

**Backup reminder (P14).** The date of the last "Download" or "Download all" that included the
active build is kept in `camper-workbench.backup-at` (`{ [buildId]: "YYYY-MM-DD" }`). Budget
shows the reminder line when the build has purchases and the date is missing or 14 or more days
old. "Download" in that line saves the build file.

## 9. The dev CSV and the owner's data

- **What changes for the owner:** "Mark bought" works on claudedvan.com and on `npm run dev` the
  same way, saved in that browser. The dev server no longer writes `data/purchases.csv`, and the
  file, the `/api/purchase` plugin, `PURCHASES` in `catalog.ts`, `Purchase` and
  `PricedLine.purchase` are removed (ADR-0020).
- **Migration.** `data/purchases.csv` has held only its header row since the first commit, so
  there is nothing to move. A copy with rows from before the change imports with "Import CSV"
  (§7.4), which reads the old columns.
- **Which browser holds the real data.** Each site address has its own storage: purchases saved on
  `localhost:5173` don't show on claudedvan.com. The owner's real build should live on the phone
  at claudedvan.com, backed up with "Download all"; the laptop opens that file when needed.
- `CLAUDE.md` (Rules, the prices line), the README ("Tracking purchases", "Run it", the `data/`
  line) and the S2-01 note in `saved-builds-and-explore-tasks.md` are updated in the same PR.

## 10. Analytics

Through `track()`. No prices, names, stores, dates, notes or ids. Each row goes into the README
Analytics table in the PR that adds the event.

| Event | When | Params |
|---|---|---|
| `purchase_recorded` | Save on a new purchase (not on an edit, delete or import) | `kind`: `plan` (the plan's option), `other` (another option of the group), `extra` (not on the list); `partial`: `yes` / `no` |
| `purchases_file` | Download CSV, Download shopping list, or Import CSV | `action`: `export`, `list` or `import`; `valid`: `yes` / `no` (import only) |

These answer: does anyone record purchases on the live site, from which device (the `viewport`
user property from mobile web), and do they take the data out.

## 11. Risks

| Risk | What the plan does |
|---|---|
| Safari clears the site's storage after 7 days without a visit | Backup reminder (§8), "Includes purchases" in files, open question 3 on `persist()` |
| The keyboard hides Save on iOS | The form is in the card, not a fixed overlay, and Save sits next to Paid |
| Catalog prices change (#100), so "planned" for things already bought moves | Accepted: planned is always today's catalog. The CSV keeps what was paid. |
| A build's modules change after buying | Purchases stay, under "No longer in the plan", still in Spent |
| Two tabs edit purchases | Last write wins, as for builds |
| A name or note runs as a formula in a spreadsheet | Cells are escaped (§7.3) |

## 12. Open questions for the owner

**Owner's answers, 2026-12-03:** all recommended.

| # | Question | Recommended |
|---|---|---|
| 1 | Is "Paid" the receipt total with tax and shipping, or the price before tax? | **Receipt total.** It's the number on the receipt and in the bank. Tax shows up as a few percent over; the spare money covers it. |
| 2 | Does Duplicate copy the purchases? | **No.** A copy is for trying another design; two builds claiming the same receipts would double-count in My builds. "Download" then "Open a file" still copies everything if wanted. |
| 3 | Ask the browser to keep storage (`navigator.storage.persist()`) the first time a purchase is saved? ADR-0014 avoided it because Firefox shows a prompt. | **Yes, once, on the first saved purchase.** By then there is money data worth keeping, so a prompt makes sense; Chrome and Safari decide silently. Plus the 14-day backup reminder either way. |
| 4 | Buying another option: swap the plan to it (as the dropdown does), or only record it? | **Swap.** What's left is then priced at what you're really buying, and Build and the 3D follow the part you have. |
| 5 | Retire `data/purchases.csv` and the dev plugin? | **Yes.** It has never held a purchase, it can't be used from a phone, and two ways to record a purchase would disagree. |
| 6 | Backup reminder after how many days? | **14.** Safari's limit is 7 days without a visit; while building, the owner visits more often than that, and a weekly nag is too much. |
| 7 | Files include purchases always, or with a checkbox? | **Always, with "Includes purchases" on the button.** The file is the backup. Sharing a design is what share links are for. |
