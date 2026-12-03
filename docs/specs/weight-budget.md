# Spec: weight and payload budget

**Status:** Proposed — 2026-12-03, for the owner's review. Decision record:
[ADR-0017](../adrs/0017-weight-budget.md). Tasks: [weight-budget-tasks.md](weight-budget-tasks.md).
Issue: #94. Feeds on #80 (the door-jamb label).

## 1. Goals

- Every build shows what it weighs, loaded for a trip, against what the van may carry.
- It warns before anything is bought, when a heavier part or more water would put the van over.
- Every weight says where it came from: a published spec, a measurement, or a guess.
- The front and rear axle each get their own check, from where each part sits in the 3D layout.

## 2. Non-goals

- No tongue weight or towing.
- No tire pressures (the tire placard has them; we only point to it).
- No handling or rollover model. The load center height is shown as a number, without a pass or
  fail (§5.5).
- No per-step weight on the Build page.
- No change to share links, build files or the recipe format (ADR-0017).

## 3. Stories

| # | As a… | I want to… | What they see |
|---|---|---|---|
| W1 | builder | see what my build weighs loaded | Setup > Checks has a **Payload** check: "2,480 of 2,662 lb (93%)". Its detail names the three heaviest groups. A **Weight** table under the checks lists every group, people, gear and water, with the front and rear axle share. |
| W2 | builder | be warned in time | The check is green under 90% of payload, amber from 90 to 100% ("close"), red over 100% ("over"), with how many pounds to take out and where most of it is. |
| W3 | builder | check each axle | **Front axle** and **Rear axle** checks compare each axle's load with its rating (GAWR), once the van's ratings and empty axle weights are known. |
| W4 | builder | use my own van's numbers | Setup > Your van > **Weight ratings** takes GVWR, payload, front and rear GAWR from the door-jamb labels, and the empty van's weight on each axle from a truck scale. Until then the profile's numbers are used and marked `estimate`, or the check says "unknown: read your door-jamb label". |
| W5 | builder | say who and what rides along | Under the Weight table: adults and their weight, kids and their weight, gear, how full the water tanks are, and factory parts taken out (seats, trim). Defaults: 2 adults, kids = beds' sleeps minus 2, tanks full. |
| W6 | builder | trust the number | Each group shows how much of its weight is a guess. Parts with no weight show "unknown" and are counted: "3 parts have no weight yet; the total is at least this much." |
| W7 | builder | compare choices by weight | On the Budget page each line has its weight. A swap (a lighter battery) changes it. Compare builds has a **Payload used** row. Each option on Setup shows its weight difference next to its price difference. |
| W8 | builder | weigh the real van | A finish-phase step, **Weigh the van**, says to weigh it at a truck scale, loaded for a trip, each axle on its own pad, and to compare with the checks. |

## 4. Data

All weights are pounds. Positions are inches, from ADR-0004 (`d` forward from the rear door
face, `h` above the finished floor).

### 4.1 Catalog: weight per unit

Three new columns in every `data/catalog*.csv`, after `Notes`, read by header like the others:

| Column | What | Example |
|---|---|---|
| `Weight Lb` | Weight of one `Unit` as sold: one sheet, one board, one box, one 100 ft spool | `55.1` |
| `Weight Source` | `spec`, `measured`, `estimate` or `off` | `spec` |
| `Weight Ref` | `spec`: the URL it was read on (the row's `Link` is fine; then write `link`). `estimate`: where it came from, or "guess". `measured`: who weighed it and when | `link` |

Rules (ADR-0010 applied to items):

- **`spec`** is a weight read on the maker's or a store's product page, with that page in
  `Weight Ref`. A weight in a search snippet only is an `estimate` that says so. Many rows already
  carry a weight in `Spec` or `Notes` (the battery's 55.1 lb, the inverter's 16.3 lb, the panel's
  14.1 lb, the NWC tank's 28 lb): those become `spec` with `link`.
- **`estimate`** for anything worked out or guessed. Sheet goods and boards are worked out from
  `data/materials.csv` (§4.2), and `Weight Ref` says how: `materials.csv pine-ply, 48 x 96 x 15/32`.
- **`measured`** only by the owner, on the real part.
- **`off`** for items that don't ride in the van: tools, the bunk's load-test sandbags. `Weight Lb`
  is blank. Rows in `catalog-tools-*.csv` are all `off`.
- A blank `Weight Source` is unknown (§7).
- Glue, sealant and finish count at their full weight. It's small, and erring heavy is safe.

### 4.2 `data/materials.csv`: densities

One small file, read by the engine for liquids and used by hand for sheet and board rows:

```
Id,Material,Lb Per Gal,Lb Per Cu Ft,Source,Ref,Note
```

Starting rows. Sources were checked on 2026-12-03; rows marked estimate need a better source
before they become `spec`.

| Id | Material | Density | Source | Where |
|---|---|---|---|---|
| `water` | Fresh water | 8.34 lb/gal | spec | USGS conversion table: 1 gal = 8.34 lb (https://pubs.usgs.gov/circ/2004/circ1268/htdocs/text-conversion.html) |
| `diesel` | No. 2 diesel | about 7.1 lb/gal | estimate | Third-party table, 7.09 lb/gal for 2-D (https://learnmetrics.com/?p=24305). No government page found that states it in lb/gal. |
| `pine-ply` | Softwood (pine) plywood | about 3 lb per sq ft per inch of thickness (36 lb/cu ft) | estimate | APA's rule of thumb, as relayed by a secondary source; APA's own table (Y510) wasn't read |
| `birch-ply` | Hardwood (birch) plywood | 1/2" 4x8 about 45 lb (34 lb/cu ft at 15/32") | spec for that sheet | Home Depot product page for the catalog's own `ply-birch-1-2` (https://www.homedepot.com/p/100020218), seen in a search excerpt: confirm on the page |
| `spf` | Kiln-dried whitewood / SPF lumber | to be sourced | estimate | USDA Forest Products Laboratory Wood Handbook, specific gravity tables: to read in task WB-03 |
| `steel` | Mild steel | 490 lb/cu ft | estimate | Textbook value; give it a source in WB-03 |
| `aluminum` | 6063 aluminum | 169 lb/cu ft | estimate | Textbook value; give it a source in WB-03 |

Propane is sold by weight (a 20 lb cylinder holds 20 lb), so it needs no density.

### 4.3 What modules add

Two optional fields in `src/engine/types.ts`. Neither changes anything for a module that leaves
them out.

```ts
interface BomLine {
  // …existing fields
  /** the part id this item builds or stands in, for its position in the weight check */
  part?: string;
}

/** Weight that isn't a catalog line: what is in a tank, and anything not bought. */
interface Mass {
  id: string;
  label: string;          // "Fresh water, driver tank (24 gal)"
  lb: number;
  step: string;           // like every solid (ADR-0003)
  /** a part id whose solids give the position, or a point */
  part?: string;
  at?: { x: number; h: number; d: number };
  source: 'spec' | 'measured' | 'estimate';
  note?: string;          // how it was worked out: "24 gal x 8.34 lb/gal"
}
interface Contribution {
  // …existing fields
  mass?: Mass[];
}
```

Who adds what (task WB-04):

| Module | `mass` | `part` on BOM lines |
|---|---|---|
| `water` | Fresh water: tank gallons x fill % x `water`. Grey tanks count empty: their water comes from the fresh tank. | each tank |
| `heat` | Diesel in the heater's tank, full, from `diesel` | heater, tank |
| `galley` (propane stove options) | Propane cylinder contents by its rating | cylinder |
| `bathroom` | The toilet's flush water, from the maker's spec | toilet |
| `power`, `climate`, `solar`, `vent`, `galley` | none | battery, inverter, AC, panels, fan, fridge |

### 4.4 The van's ratings

New optional block on `VanProfile`, so a van without numbers says "unknown" instead of
showing a guess dressed as data (ADR-0017):

```ts
type WeightKey =
  | 'gvwr' | 'payload' | 'gawrFront' | 'gawrRear'
  | 'curbFront' | 'curbRear'
  | 'frontSeats' | 'rowTwo';
interface VanProfile {
  // …existing fields
  weights?: Partial<Record<WeightKey, NumDef>>;
}
```

| Key | Label on Setup | Where the real number is |
|---|---|---|
| `gvwr` | Gross vehicle weight rating (GVWR) | Safety certification label, driver door or B-pillar |
| `payload` | Payload: "occupants and cargo should never exceed" | Tire and loading information placard, same place |
| `gawrFront`, `gawrRear` | Front and rear axle ratings (GAWR) | Safety certification label |
| `curbFront`, `curbRear` | Empty van on each axle, full fuel, no people | A truck scale (CAT scale), one axle per pad |
| `frontSeats` | Front seats, from the rear doors | Tape measure: rear door face to the seat's hip point |
| `rowTwo` | 2nd-row seats, from the rear doors | Same, for the factory bench |

How each is used and what happens when it's missing:

- **Payload** is the label's number when there is one. Without it, `gvwr − curbFront − curbRear`.
  Without either, the payload check is amber: "unknown: read your door-jamb label".
- Ford's manual: payload is "the combined weight of cargo and passengers", and "if you install
  any aftermarket … equipment … you must subtract the weight of the equipment from the payload
  listed on the Tire Label" (Ford 2015 Transit owner's manual, load carrying,
  https://www.manualsdir.com/manuals/601992/ford-2015-transit-v1.html?page=157). The driver counts.
  So this check is exactly what Ford asks for: build + people + cargo against the label.
- **Axle checks** need both GAWRs and both curb axle weights. Without them they aren't shown,
  and the Weight table still shows how the added load splits between the axles.
- **Positions:** the rear axle sits at the middle of the wheel tub
  (`wellStart + wellLength / 2`) and the front axle one wheelbase ahead (`van.wheelbase`). Both
  are already in every profile.

**Starting values** (task WB-05), from the research already in the repo:

| Van | gvwr | payload | Source status | From |
|---|---|---|---|---|
| `transit-148-hr` (profile) | 9,150 | 3,747 | `estimate`: Ford's 2025 tech specs, read in a search excerpt only | `docs/vans/transit-250-hr-options.md`, 250 cargo, high roof, 148", 3.5L PFDI RWD |
| `family-four-transit` (recipe values) | 9,250 | 2,662 | `estimate`, until #80 | Same doc: T-350 passenger, high roof, 148", AWD EcoBoost |
| Every other van | none | none | unknown | Follow-up research issues per make |

GAWRs and per-axle curb weights were not found for any van. They stay unknown until a label or a
scale gives them. `frontSeats` and `rowTwo` start as `estimate` guesses for the Transit 148 HR, and
say so.

### 4.5 The trip load

Recipe values under the owner `load`, defined as `ParamDefs` in `src/engine/weight.ts` (so Setup
can show them with `ParamInput`, and `valuesFor('load', LOAD_DEFS, recipe.values)` reads them):

| Key | Default | Source | Note |
|---|---|---|---|
| `load.adults` | 2 | design | |
| `load.adultLb` | 185 | estimate | Halfway between the US adult averages: men 199 lb on CDC FastStats (https://www.cdc.gov/nchs/fastats/body-measurements.htm), women 170.5 lb on the 2020 version of the same page. Type your own. |
| `load.kids` | beds' sleeps minus adults, at least 0 | design | |
| `load.kidLb` | 70 | estimate | A guess: type your own. |
| `load.gear` | 150 | estimate | Clothes, food, bedding, camp gear. A guess for a weekend. |
| `load.water` | 100 (%) | design | How full the fresh tanks are. Full is the worst case. |
| `load.removed` | 0 | estimate | Factory parts taken out: rear seat rows, trim, partitions. Weigh them on a bathroom scale when they come out. |

People sit in belted seats while driving, which is when the axles matter: the first two on
`frontSeats`, the rest on the seats module's bench, or on `rowTwo` with the factory bench. Gear and
removed parts sit at the middle of the build area.

No new recipe field. Share links, build files and the gallery carry these values like any other.

## 5. The check

### 5.1 What is counted

```
load    = Σ over priced lines (now and later):  qty × Weight Lb      // swaps applied
        + Σ mass                                                     // water, fuel, propane
        + adults × adultLb + kids × kidLb + gear − removed
payload check: load / payload
```

The van's own fuel is already in the label's curb weight, so it isn't added.

### 5.2 Axle split

Each weight `w` at depth `d`, with the rear axle at `dR` and the wheelbase `W`:

```
front share = w × (d − dR) / W
rear share  = w − front share
```

Anything behind the rear axle (`d < dR`: a battery by the rear doors, the rear slab) gives a
negative front share. It lifts the front and loads the rear by more than its own weight, which
is the point of the check. Axle load = empty van on that axle + its shares.

A weight's `d` is the volume center of its solids (ADR-0017): the line's `part`, else the parts
whose `info.items` list the item, else the module's solids, else the middle of the build area.

### 5.3 Thresholds and wording

| Status | Payload, and each axle | Value shown | Detail starts with |
|---|---|---|---|
| ok | under 90% | `1,950 of 2,662 lb` | "712 lb to spare." |
| warn | 90 to 100% | `2,480 of 2,662 lb` | "Close: 182 lb to spare. Weigh the van loaded before a long trip." |
| fail | over 100% | `3,060 of 2,662 lb` | "Over by 398 lb. The heaviest groups: water 400 lb, plywood 900 lb, people 510 lb. Carry less water, or pick lighter parts." |
| warn | rating unknown | `unknown` | "Read the payload on your door-jamb label and type it in Setup > Your van > Weight ratings." |

When some lines have no weight, the value reads "at least 2,480 of 2,662 lb" and the detail says
how many, by name, up to five.

### 5.4 Trust

The Weight table shows, per group and in total, the share of pounds that are `estimate`. While
the van's ratings are `estimate`, the check detail ends with "The van's ratings are estimates:
check them on the label."

### 5.5 Load center and roof load (information only)

Two cheap numbers under the Weight table, with no pass or fail:

- **Load center height:** Σ w·h / Σ w over the build and its contents, above the floor. It shows
  when a build puts a lot high up. The van's own center of gravity isn't known, so no threshold.
- **On the roof:** the pounds whose position is above the interior height (AC, fan, panels, rack).
  Ford's roof load limit isn't in the repo yet (follow-up issue), so no check.

## 6. Where it shows

| Where | What |
|---|---|
| Setup > Checks | Three checks: **Payload**, **Front axle**, **Rear axle**. Under them, next to "Power use per day", a folded **Weight** table: rows by slot group (Floor, Walls, Bed, …), then People, Gear, Water and fuel, Taken out; columns lb, front, rear, % estimate; then the total, the load center and the roof load. Under the table, the trip load inputs (§4.5). The fold's summary reads "Weight · 2,480 lb loaded". |
| Setup > Your van | A second `<details>` under Shell dimensions: **Weight ratings, from the door-jamb label**, with the §4.4 inputs and their source badges. |
| Setup > a slot's options | One more fact chip per option: "+45 lb" or "−120 lb" against the current pick, next to the price difference. |
| Budget | A **Weight** column (qty × each, or "?") and a **Weight** total in the totals bar. A "guess" tag on lines with an `estimate` weight, like the price status tag. |
| Compare builds | One row, **Payload used**: "2,480 lb, 93%". |
| Build | Only the new step **Weigh the van** (finish phase, in `BASE`), §3 W8. No weight on other steps. |
| Explore cards | Nothing for now (§10, question 6). |

Copy follows `docs/OWNER.md`: short, numbers, pounds with thousands separators.

## 7. Edge cases

- **Item with no weight.** Counted as 0, listed as unknown, and the total says "at least" (§5.3).
  A test keeps every catalog row that any module uses in any van from being unknown, so this only
  happens for a row added without one.
- **Swaps.** The swapped row's own weight is used. Its position stays the asked item's (sizes
  aren't redrawn for swaps yet, #74).
- **Later lines** (tanks, appliances bought later) count: they ride in the van in the end.
- **Lines merged from several modules** (plywood bought by four modules) are split back by module
  before weighing, so each module's share sits where its solids are.
- **Tools and test sandbags** are `off` and never count.
- **User-added parts.** The app has none today. If they come, they need a weight and a source like
  any catalog row.
- **Share links and files.** Nothing new: trip load and the van's ratings are recipe values. A
  share link opened by someone else shows the sharer's people and label numbers; they can change
  them on their copy.
- **Old builds.** Without `load.` values they get the defaults. No migration.
- **A van with no `weights`.** The payload check is amber "unknown"; the table still shows the
  build's weight and the axle split of the added load.
- **More people than belted seats.** The weight still counts them at the 2nd row. The existing
  belted-seats check is the one that complains.
- **Water moving to the grey tank or the cassette while camping.** Ignored: the total stays the
  same, and the axle shift is small next to the rating.

## 8. Analytics

One event:

| Event | When | Params |
|---|---|---|
| `weight_rating_entered` | A Weight ratings input on Setup changes, once per input per page load | `rating` (`gvwr`, `payload`, `gawr_front`, `gawr_rear`, `curb_front` or `curb_rear`) |

No weights, no build names, no statuses. It tells whether people read their labels, which is the
number that makes the check worth having.

## 9. The family build today, roughly

A hand count from the current `family-four-transit` shopping list (2026-12-03), with weights from
the catalog where it gives them and guesses elsewhere. It is rough: **about ±20% on the build's own
weight**, and the van's payload is itself an estimate until #80.

| Group | lb | Mostly |
|---|---|---|
| Floor | 260 | four 1/2" sheets, vinyl |
| Walls and ceiling | 320 | eight 1/4" sheets, 27 furring strips, deadener, Thinsulate |
| Beds and bunk | 480 | 2x4s, 3/4" and 1/2" plywood, mattresses, steel feet |
| Rear slab and drawers | 290 | four 3/4" birch sheets, slides |
| Water tanks, full | 470 | 48 gal = 400 lb of water, two 28 lb tanks |
| Galley, toilet, cabinets | 120 | butcher block, 37 lb fridge, cassette toilet |
| Roof: AC, fan, solar | 175 | 66 lb AC, three 14 lb panels, rails |
| Power, wiring, sound, plumbing, heater, TV | 230 | 55 lb battery, 16 lb inverter, wire, subwoofer |
| Folding bench, net of the factory bench | about 50 | guess: neither weight is known |
| **Build, with full water** | **about 2,400** | plywood alone is about 900 |
| Two adults (185) and two kids (70) | 510 | |
| Gear | 150 | |
| **Loaded** | **about 3,060** | **about 115% of 2,662 lb** |

What moves it most:

- **Factory rows 3 and 4 taken out** of a 12-passenger van give weight back. No figure was found
  (transit-250-hr-options.md); a guess of 200 to 300 lb brings it to about 106%.
- **Half-full water** takes off 200 lb.
- **Lighter sheet goods.** 1/2" instead of 3/4" birch for the slab carcass, or 1/4" for the
  overhead cabinets, takes off tens of pounds per sheet.

So the family build is **probably over with full water, and close with half**. That's the case
for building this before the wood is bought.

## 10. Open questions for the owner

| # | Question | Recommendation |
|---|---|---|
| 1 | Count sheet goods as whole sheets bought, or as the area actually cut? | **Whole sheets.** Simple, already in the shopping list, and errs heavy by the offcuts. Revisit if the family build lands within 50 lb of a line. |
| 2 | Where do your van's label numbers go: the `transit-148-hr` profile, or the family build's values? | **The family build's values.** Ratings depend on series (250 or 350), passenger or cargo, and drive, not on the body shell. The profile keeps Ford's published numbers for anyone else's 148 HR. |
| 3 | Thresholds: green under 90%, amber 90 to 100%, red over? | **Yes.** 10% covers a cooler and a full fuel can. Raise the amber line to 95% only if it nags on trips you've weighed. |
| 4 | Default people: 185 lb adults, 70 lb kids, 150 lb of gear, tanks full? | **Yes for samples; type your family's real numbers in your build.** Defaults must be the worst sensible case, so a new visitor isn't told "fine" by mistake. |
| 5 | Weigh the empty van per axle at a truck scale (about $15) once it's bought? | **Yes.** It's the only way to get the axle checks: no van's per-axle curb weight was found published. One trip, front and rear pads, full fuel, no people. Then again loaded, for step W8. |
| 6 | Show weight on Explore cards? | **Not now.** Cards stay short. Compare builds and Setup show it. Revisit if people ask. |
| 7 | When the family build is over, change the sample, or leave it red and say why in its blurb? | **Leave the numbers honest, and say in the blurb what it takes** (half water, rows taken out), as ADR-0012 asks for failing checks. Decide changes to the build after #80 gives the real payload. |
| 8 | Should "taken out" parts be a single number, or per part (row 3, row 4, partition)? | **A single number for now.** No module models factory seats beyond the 2nd row. |

## 11. Follow-ups this plan doesn't do

Filed as issues when the tasks are opened:

- Weight ratings research for the Sprinter and ProMaster profiles (`van-data`, `research`).
- Ford's roof load limit (BEMM), for a roof load check.
- Per-axle curb weights, if any maker publishes them.
- Seat weights for passenger-van rows that come out.
