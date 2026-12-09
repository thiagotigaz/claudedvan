# Spec: hot water and propane

**Status:** Approved by the owner — 2026-12-04. Issue #168. Decisions: [ADR-0025](../adrs/0025-hot-water-and-propane.md).
Tasks: [hot-water-and-propane-tasks.md](hot-water-and-propane-tasks.md).

**In short.** Hot water and propane become options any camper can swap, and the family build gets
hot water without bringing propane into the van. The recommended pick is a 2.5 gal 120V tank under
the galley sink, heated from the batteries through a 2,000 W inverter, and a hot and cold shower at
the rear doors. That adds about $320. Propane gets its own slot: a sealed, floor-vented locker
that feeds a built-in cooktop or a through-the-wall water heater, with the code's install rules as
checks. A propane sample build shows how it works. The camp stove stays, with a propane and CO
alarm because it burns propane inside.

**Scope change, 2026-12-07 (owner).** The family build gets 120V hot water for the galley sink
only: the 2.5 gal 120V tank under the sink on a 2,000 W inverter (the 120V-2000 variant of §6.8).
No propane in the family build, no rear shower (a shower, if ever, would be a portable heater hung
outside the van), a Porta Potti 565E and no black tank (ADR-0012). The owner picked this directly,
so the side-by-side comparison (HW-10) and the pick (HW-11) are not needed. The camp stove stays,
and its CO alarm comes from the wiring-and-safety plan's safety kit (WS-08b) rather than HW-05. The
shower (HW-03), the Propane slot, locker and appliances (HW-04, HW-05), the induction plate (HW-06)
and the propane sample build (HW-07) stay in this spec as options for other campers; the family
build uses none of them.

The family build fixes plan left this open (decision D6, answered 2026-12-03: "none now, plan it
separately"; [family-build-fixes.md §5](family-build-fixes.md#5-galley-is-cramped-90)). FB-10
(#90) gives the galley about 56" of counter, reaching back over the driver tank, and no water
heater.

All numbers are inches (ADR-0004): heights from the finished floor, depths forward from the rear
door face, widths from the center line, driver side negative. Every price, size and rule below has
a source URL, read on 2026-12-04 unless the catalog row gives another date. A value with no source
says *estimate*.

## 1. Goals

- Hot water as a slot with real options: none, 120V tank, propane on demand, diesel combi (in
  Heat). Each is a module that fits any van, checks its own fit, and buys from the catalog.
- 120V loads that know the inverter: a load bigger than the inverter isn't counted as running on
  the battery, and a check says so.
- Propane as its own slot: one locker, one regulator, one alarm and one leak test, shared by every
  propane appliance. The propane-specific install rules from NFPA 1192 and the makers' manuals
  become checks and step text.
- Electric cooking as a galley option: an induction plate on the counter.
- Hot water at the rear doors: a hot and cold shower valve in the panel.
- The family build's pick, as open questions with a recommended answer (§11).
- Every new step, check and shopping line reads well on a phone at 390 px (§9).

## 2. Non-goals

- No new page and no new UI component. Everything shows on Setup, Build, Budget and Parts as it
  does today.
- No general safety checks group and no wiring diagram. Those are the wiring and safety plan
  (#98, #99). Here only the propane-specific rules (§7) are planned, as ordinary module checks with
  ids starting `lp-`, so that plan can group them later.
- No weight budget. Weights are written here for the weight and payload plan (#94).
- No propane furnace, generator, fridge on propane or outdoor gas grill.
- No underbody propane tank and no hitch carrier (§5.4).
- No engine-coolant water heater (§5.2, later).
- No measuring anything on a real van. The owner has no van yet (2026-12-03).

## 3. What exists today

| Area | Today | File |
|---|---|---|
| Hot water slot | `hotwater`, optional, after `heat` | `src/engine/types.ts` `SLOTS` |
| 120V heater | `water-heater-120v`: Bosch Tronic 3000 T ES2.5 (`BOSCH` 13 3/4 x 10 3/4 x 16 3/4 with pipes), `where` auto / galley / bed, relief line through the floor, its own 120V outlet. `wh-power` is a fixed warning ("needs a 2,000 W inverter"). No `loads`. | `src/modules/hotwater.ts` |
| Propane heater | `water-heater-propane`: Camplux RS264 through the wall, between pillars, not by the sliding door. Buys its own cylinder, regulator, line and propane/CO alarm. `propane-locker` is a fixed warning: "not drawn yet". | `src/modules/hotwater.ts` |
| Diesel combi | `diesel-combi` in the Heat slot: Truma Combi D, heats the van and 2.64 gal of water. A Hot water module next to it fails `wh-fit` ("two water heaters"). | `src/modules/heat.ts` |
| Shared appliance helpers | `places`, `findSpot`, `fallback`, `exhaustCheck`, `coAlarm` (buys the CO alarm once), `CHECK_UNDER` | `src/modules/heat.ts` |
| Stove | Galley `stove`: portable (camp stove on the counter), built-in (RecPro propane cooktop, buys the propane/CO alarm, `galley-gas` warns about the missing locker), none | `src/modules/galley.ts` |
| Rear slab stove | The slab carries the camp stove to cook outside | `src/modules/underbed.ts` |
| Hot lines | Plumbing starts every hot line at the `water-heater` fixture, else at the tank, capped. Galley sink and shower publish `sink-hot`, `shower-hot`. Faucets in the catalog are single-handle mixers. | `src/modules/plumbing.ts` |
| Rinse at the rear | `pex-roughin.rinse`: yes or no, cold only | `src/modules/plumbing.ts` |
| Inverter | `lifepo4-12v.inverter` 0 / 1,000 / 2,000 / 3,000 W; with shore power and 2,000 W or more, an inverter-charger. With a 1,000 W inverter, 120V outlets are fed only by the inverter. | `src/modules/power.ts` |
| Energy budget | `Load` (watts at the battery, hours a day), summed in the power module's `settle`; checks `energy-day`, `energy-days`, `ac-battery` | `src/engine/energy.ts`, `types.ts` |
| Run systems | `dc`, `main`, `ac`, `spk`, `cold`, `hot`, `fill`, each with a colour and a label in 3D | `src/engine/types.ts` `RunSystem`, `src/scene/Scene.tsx`, `src/styles.css` |
| Catalog | `bosch-es25`, `camplux-rs264`, `propane-cylinder`, `propane-regulator`, `propane-line` (estimate), `wh-bypass` (estimate), `wh-relief-line` (estimate), `lp-co-alarm`, `co-alarm`, `cooktop-2*` (two induction rows: Sunmaki and Duxtop doubles), `truma-combi-d`, `combi-diesel-china*`, `inverter-*`, `invcharger-*` | `data/catalog*.csv` |
| Family build | `family-four-transit`: no hot water, galley stove `none`, 1,000 W inverter, no shore power, camp stove on the slab | `src/recipes/index.ts`, ADR-0012 |

No sample recipe uses a Hot water module today, so `wh-fit`, `wh-power` and `propane-locker` are
only tested through "every module in every van" (`compose.test.ts`).

## 4. The family build's numbers

After the family build fixes (two 300 Ah batteries, FB-07 #68; galley over the driver tank,
FB-10 #90), from [family-build-fixes.md §2](family-build-fixes.md#2-one-battery-doesnt-run-the-ac-all-night-68):

| | Ah a day | Source |
|---|---|---|
| Today's loads with the AC 8 h | 312 | family-build-fixes §2 |
| 2,000 W inverter idle instead of 1,200 VA: 24 W instead of 7 W, 4 h | +5 | catalog `inverter-2000` ("no-load under 2A (about 24W)"), `inverter-1000` (7 W) |
| One tank of hot water a day, 50 to 120 °F | +37 | 2.5 gal x 8.34 lb x 70 °F = 1,460 BTU = 0.43 kWh ([Engineering Toolbox, water](https://www.engineeringtoolbox.com/water-properties-d_1508.html); [EIA, 3,412 BTU/kWh](https://www.eia.gov/energyexplained/units-and-calculators/)); through the inverter at about 90% (*estimate*), 475 Wh, 37 Ah at 12.8 V |
| **With hot water** | **354** | |
| Usable, two 300 Ah at 90% | 540 | FB-07 |
| Back in each day | 154 | family-build-fixes §2 |

| | Days off the grid | `energy-days` |
|---|---|---|
| Two batteries, AC 8 h, no hot water | 3.3 | ok |
| Two batteries, AC 8 h, a tank of hot water a day | **2.7** | warn (under 3) |
| No AC, a tank a day (spring and fall) | no limit: 154 in, 114 out | ok |

The heater pulls about 125 A from the batteries for about 20 minutes (1,440 W ÷ 0.9 ÷ 12.8 V).
Two Renogy Core Mini batteries give 400 A before their BMS cuts out (catalog `lifepo4-300`).

## 5. The options compared

### 5.1 Hot water

| Option | Module | Cost (catalog or source) | Energy or fuel | Weight | Space | Install steps (phase, order) | Safety and code |
|---|---|---|---|---|---|---|---|
| **None** | Hot water empty | $0 | none | 0 | none | none | none |
| **120V tank, 2.5 gal** (Bosch Tronic 3000 T ES2.5) | `water-heater-120v` | $149.99 Walmart (`bosch-es25`, listing); $230.99 Amazon. Plus bypass $30 and relief line $15 (both *estimate*), expansion tank $55.96 ([Home Depot 182-200](https://homedepot.com/p/Shurflo-Pre-Pressurized-Accumulator-Tank-24-oz-182-200/309690764), listing) | 1,440 W, 12 A; about 20 min and 0.43 kWh a tank from cold; about 37 Ah through an inverter | 15.5 lb empty ([Bosch manual](https://www.bosch-homecomfort.com/us/media/country_pool/documents/installation-manuals/tronic3000t_es2.5-4-8_iom_en_sp_07.2025.pdf)); about 38 lb full (*estimate*: the manual's 2.7 gal actual capacity x 8.34 lb) | 13 3/4 wide x 10 3/4 deep x 13 3/4 tall ([Amazon](https://www.amazon.com/dp/B0148O658Y)), plus about 3" for the pipes on top (module) | `wh-relief-hole` (floor, 13), `hot-water` (finish, 52) | Bosch manual: T&P valve to ANSI Z21.22, its discharge must "exit within 6 inches above, or at any distance below, the structural floor"; vertical installation only; "designed to be installed under the sink"; no surge protector or power strip; an expansion tank (0.5 gal or more) on a closed system. Needs an inverter of 2,000 W or shore power wired to its outlet |
| **120V tank, 4 gal** (Bosch ES4) | `water-heater-120v` size option (later, §12) | $259.00 [Amazon](https://www.amazon.com/dp/B0148O65IE) | 1,440 W | 17.3 lb empty (manual) | 13 3/4 x 13 1/2 x 13 3/4 (Amazon) | same | same |
| **Propane on demand, through the wall** (Camplux RS264B) | `water-heater-propane` | $529.99 Home Depot (`camplux-rs264`, listing). Plus the propane supply (§5.3) | 65,000 BTU/h at full flame; 12V under 3 A ([Camplux manual](https://cdn.shopify.com/s/files/1/0620/2834/9613/files/RV.pdf)) | 29.8 lb shipping (manual) | 12 3/4 x 12 3/4 wall cutout, at least 20" deep (manual) | `wh-wall-hole` (prep, 38), `hot-water` (finish, 52), plus the locker's steps | Manual: outside wall only, not on a swing door; door at least 1 ft from windows and openings, 6 ft from a mechanical air intake, 3 ft from gas tank connections or vents; 4" to combustibles at the sides and top; leak test at no more than 40" water column; a working CO detector. NFPA 1192 needs a direct-vent appliance listed for RVs (§7); the manual names no RV listing, so the task says so |
| Propane on demand (Girard GSWH-2) | catalog option of `water-heater-propane` (HW-05) | $526.73 [Home Depot](https://homedepot.com/p/GIRARD-On-Demand-GSWH-2-Tankless-RV-Water-Heater-2GWHAM/311254594) (listing, not verified) | 42,000 BTU/h; 12V under 3 A | 22 lb shipping | 13 x 13 rough opening, 15 1/2 deep ([Girard manual](https://forestriverinc.com/files/Component-Manuals/Appliance/Girard%20-%20Water%20Heater%20Model%20GSWH-2%20Owner's%20Manual.pdf)) | same | Manual: "Install ONLY in recreational vehicles"; 0.80 gpm per hot faucet to light |
| Propane and 120V tank, 6 gal (Suburban SW6DE) | later (§12) | $567.56 [Camping World](https://www.campingworld.com/suburban-direct-spark-ignition-with-electric-element-de-gas-water-heater-6-gallons-101558.html) | 12,000 BTU/h or 1,440 W | 37.4 lb empty, 82.6 lb full ([Suburban manual](https://forestriverinc.com/files/Component-Manuals/Appliance/Suburban%20-%20Water%20Heaters%20ALL%20MODELS%20Operation%20Manual.pdf)) | 12 3/4 square cutout, 19 3/16 deep | as above | as above |
| **Diesel combi** (Truma Combi D, or a Chinese copy) | `diesel-combi` in Heat, replaces the air heater | Truma: "Available for: OEM", no US price ([Truma US](https://www.truma.com/us/products/heating-systems-us/combi-us/truma-combi-d-comfort/)); catalog `truma-combi-d` $3,000 *estimate*. JP Heater CR12 $1,472.50 AliExpress (`combi-diesel-china`, listing). The family build would drop the $125.99 VEVOR | diesel; 12V | Truma 34.2 lb (Truma US) | 20 5/8 x 18 3/8 x 11 3/4 plus fittings (module: 22 5/8 x 18 3/8 x 13) | `combi-cowl` (prep, 38), `combi-holes` (floor, 14), `combi` (furniture, 62), `combi-test` (finish, 46) | Exhaust through a wall cowl; frost drain and fuel line through the floor, checked from underneath; CO alarm. Exists today |
| Engine coolant and 120V tank (Kuuma 6 gal marine) | later (§12) | $443.66 [Amazon](https://www.amazon.com/dp/B00EJXQ6Q6) | free while driving; 1,500 W element | 21 lb empty | 16 x 13.6 x 20 | tees into both engine heater hoses ([Far Out Ride](https://faroutride.com/water-install/), written for a ProMaster) | No Ford source found for where the tees go on a Transit |
| Portable outdoor propane (Camplux AY132) | not a module | $143.99 [Amazon](https://www.amazon.com/dp/B08Z8D2XZQ) | 34,000 BTU/h | 10 lb | rides in the van | none | Its manual: "DO NOT USE IN CARAVANS, TENTS, MARINE CRAFT, CARS, MOBILE HOMES" ([manual](https://images.thdstatic.com/catalog/pdfImages/05/0544561a-747d-4778-a979-11b965579745.pdf)). A CPSC recall is reported for a regulator leak ([CPSC](https://www.cpsc.gov/Recalls/2024/The-Home-Appliances-Recalls-Camplux-Brand-Portable-Tankless-Water-Heaters-Due-to-Fire-Hazard), page not readable). Not planned |

### 5.2 Cooking

| Option | Where | Cost | Energy or fuel | Size | Safety and code |
|---|---|---|---|---|---|
| **Camp stove, portable** (Coleman Classic, today) | Galley `stove: portable`; the rear slab | $97.49 (`stove-portable`) | 1 lb propane cylinders | 22 1/2 x 14 1/4 x 4 1/2 | Burns propane in the cabin: roof fan on, window cracked, propane and CO alarm (§7.3). The cylinders ride under NFPA 58's vehicle rules (§7.2) |
| **Induction plate, single** (Duxtop 8100MC) | Galley `stove: induction` (new) | $70.99 [Amazon](https://www.amazon.com/dp/B0045QEPYM) | 200 to 1,800 W in 15 levels | 11 1/2 x 13 x 2 1/2 | 120V outlet on its own circuit. Over a 1,600 W inverter limit at full power |
| Induction plate, 100 W steps (Duxtop 9600LS) | same, catalog option | $116.99 [Amazon](https://www.amazon.com/dp/B01FLR0ET8) | 100 to 1,800 W in 20 steps; level 7 is 1,200 W ([manual](https://m.media-amazon.com/images/I/91sjn4dHu8L.pdf)) | 11.4 x 14 x 2.5 | same |
| Induction plate, capped (NuWave Flex) | same, catalog option | $62.99 [Amazon](https://www.amazon.com/dp/B08YJ6ZPFJ) | caps of 600, 900 or 1,300 W | 10 x 12 x 2 | Runs on a smaller inverter |
| Induction, double (already in the catalog) | same | $128.99 (`cooktop-2-induction`) | 1,800 W total | 23 5/8 x 13 1/3 | as above |
| Built-in propane cooktop (RecPro 2-burner, today) | Galley `stove: built-in` | $189.95 (`cooktop-2`) plus the propane supply | 2 x 6,500 BTU/h | cutout 10 5/8 x 19 5/8 | NFPA 1192 lets ranges skip direct venting (§7.1), but the locker, regulator, leak test and propane alarm all apply |
| Butane single burner (Iwatani 35FW) | not a module | $129.99 [Amazon](https://www.amazon.com/dp/B00522F2R2) | butane canisters | 13.3 x 11.9 x 3.7 | Its manual: "Never use this appliance in an enclosed space such as a camper" ([manual](https://m.media-amazon.com/images/I/B1ut1f0S6xL.pdf)). Not planned |

Energy for induction: Victron measured a pasta meal for two at "about 25Ah", mostly under
1,200 W, on a MultiPlus 12/2000 ([Victron blog](https://www.victronenergy.com/blog/2021/9/17/van-life-with-induction-hob)).
The induction load in HW-06 is 1,200 W for 30 minutes a meal, about 47 Ah through the inverter:
an *estimate* for a meal for four, about twice Victron's meal for two. A metered portable plate
was about 79% efficient ([Cambridge Clarion](https://www.cambridgeclarion.org/85.html)); a kettle
uses 0.10 to 0.13 kWh to boil 1 L ([Tænk test](https://taenk.dk/test-og-forbrugerliv/koekkenudstyr/elkedler/elkedel-kog-vand-hurtigt-og-effektivt)).

### 5.3 Propane supply

| Option | Cost | Size | Holds | Notes |
|---|---|---|---|---|
| **Built sealed locker** (default of the new module) | *estimate*, priced in HW-04 from sourced parts (gasketed box, two vent fittings, hold-down) | outside about 15 x 15 1/2 x 17 3/4 (the Trident below, as the size to plan for) | one 11 lb cylinder | Vented through the floor at the bottom and the top (§7.1). Bolted through the floor on steel backing plates, holes checked from underneath (CLAUDE.md) |
| Trident 1601-0011 marine locker | $933.82 [Fisheries Supply](https://www.fisheriessupply.com/trident-marine-roto-molded-single-tank-lpg-locker-fully-rigged-for-11-lb-tank/1601-0011) | 17.68 H x 15 W x 15.5 D outside | one 11 lb vertical composite cylinder | Comes with a regulator, leak gauge, solenoid valve, vent fitting and lid seal. None of the preferred stores sells a propane locker (ADR-0008 allows a maker or dealer when none does) |
| Trident 1602-1011 dual | $966.60 [Fisheries Supply](https://www.fisheriessupply.com/trident-marine-short-roto-molded-dual-tank-lpg-locker-fully-rigged-for-10-or-11-lb-tanks/1602-1011), special order | 18.44 H x 27 W x 14.75 D | two 11 lb or one 20 lb horizontal | later |
| Cylinder, 11 lb squatty (Flame King YSN11SQT) | $72.68 Home Depot (`propane-cylinder`, listing) | about 12 diameter x 13 tall (listings) | about 10 lb of propane (catalog note) | 13.2 to 14 lb empty in listings: no single verified figure, *estimate* 14 lb |
| Cylinder, 20 lb | in HW-04 | 12.3 diameter x 17.8 tall, about 17.8 lb empty ([U-Haul](https://www.uhaul.com/MovingSupplies/Propane-Tanks-Heaters/20Lb-Propane-Tank/?id=13318)) | about 4.7 gal | Option of the locker |
| Underbody tank (Manchester 6813) | $898.29, sold out ([Campervan HQ](https://campervan-hq.com/products/rv-propane-tank-5-5-gallon-manchester-model-6813), from search snippets) | 10 x 23 | 25 lb | No Transit kit found. Later (§12) |
| Hitch carrier with a tank holder | $78.11 + $156.59 ([eTrailer 37220BL](https://www.etrailer.com/p-37220BL.html), [eTrailer answer](https://www.etrailer.com/question-495456.html)) | | | NFPA 1192 bars containers on the rear wall or rear bumper (§7.1). Rejected |

Propane holds 91,452 BTU a gallon ([EIA](https://www.eia.gov/energyexplained/units-and-calculators/british-thermal-units.php)).
A 5-minute shower at the Camplux's full 65,000 BTU/h is about 5,400 BTU, 0.06 gal.

## 6. The design

### 6.1 120V loads know the inverter (HW-01)

- `Load` gains `acW?: number`: the watts it draws at 120V while it runs. A load with `acW` runs
  through the inverter.
- The power modules' `settle` compares each `acW` with the inverter's continuous watts (a table
  next to `IDLE` in `power.ts`, each value from the catalog row's spec: 1,000 for the Victron
  Phoenix 12/1200 is *estimate* until its datasheet is read; 1,600 for the MultiPlus 12/2000 at
  25 °C, [Victron datasheet](https://www.victronenergy.com.au/upload/documents/Datasheet-Multiplus-inverter-charger_2kVA-and-3kVA-120V-US-EN.pdf);
  2,000 for the Renogy 2,000 W, its listing). The portable power station module does the same
  with its own output rating.
- A load the inverter can't run (or any `acW` load with no inverter) is left out of the daily
  energy, and a new check `inverter-size` says which loads run on shore power only and what
  inverter would run them. `wh-power`, today a fixed warning, goes; the heater's line in
  `inverter-size` replaces it.
- `water-heater-120v` publishes its load: 1,440 W ÷ 0.9 at the battery, for `tanks` tank-fulls a
  day x 0.3 h (20 minutes, Bosch manual), `acW` 1,440. `tanks` is a new option (design, default 1).

### 6.2 The 120V water heater, as its manual says (HW-02)

- `where` gains `sink`, first in `auto`: inside the galley's sink cabinet, beside the pump and
  trap ("designed to be installed under the sink", Bosch manual). Then the galley's other door
  bays, the galley's cupboard over a tank (FB-10, #90, when merged), then under the bed.
- It stands upright only: `findSpot` gets an `upright` option so the box is never turned on its
  side (it already never is: sizes keep `h` up; the option makes it explicit and tested).
- The relief line leaves through the floor (today's `wh-relief-hole`). The step text says the
  manual's rule: it ends within 6" above or anywhere below the structural floor, never capped,
  never near a live part.
- An expansion tank (catalog `accumulator-24oz`, new) on the cold side, because a van pump with
  a check valve makes a closed system (Bosch manual, 0.5 gal or more: the 24 oz accumulator is
  smaller, so the task reads Shurflo's sheet and says which size meets the manual, or adds a
  0.5 gal row).
- The `hot-water` step: strapped to the cabinet frame, not the floor plywood (ADR-0021 holds for
  tanks; the same reason applies: 38 lb full); fill before plugging in; plug straight into its
  own outlet, no power strip (manual).
- `wh-fit` reports the spot, and the weight full for the weight plan (#94).
- `wh-freeze` (warn, new for this module): drain it through the bypass when the van sits below
  freezing; the manual's warranty excludes frost damage.

### 6.3 A shower at the rear doors (HW-03)

- `pex-roughin.rinse` gains `shower`: a hot and cold shower valve with a hand shower, in a recessed
  box in the wall panel at the rear doors, 34" up (today's rinse spot), used with the doors open.
  `yes` stays as "cold rinse valve" (same id, so saved builds keep working).
- It publishes `rinse` (cold) and `rinse-hot` (hot) fixtures. Plumbing starts the hot line at the
  water heater; with none, the hot stub is capped and `rinse-hot` warns "no water heater yet".
- Catalog `shower-box-ext` (new group): D&W Spray-Away hookup with shower valve $50.80
  ([eTrailer PF247201](https://www.etrailer.com/RV-Fresh-Water/D%20and%20W/PF247201.html), listing);
  Empire Brass exterior shower box $54.79 ([Home Depot](https://www.homedepot.com/p/Empire-Brass-RV-Single-Lever-Exterior-Shower-Box-Kit-White-SHWRBOX-1-WHT/312294758), listing).
  The task checks each page and the cutout size, and that the box fits in the wall build-up
  (`wallBuild`, `cavity`); if not, it surface-mounts on the slab carcass side and says so.

### 6.4 The propane slot and its locker (HW-04)

A new slot `propane` ("Propane", optional), after `hotwater` in `SLOTS`, so it sees every
propane appliance's fixtures. One module now: **`propane-locker`**.

| Option | Choices | Default |
|---|---|---|
| `where` | First place it fits; under the bed at the rear doors; inside the galley base | first place it fits |
| `cylinder` | 11 lb; 20 lb | 11 lb |
| `locker` | Build it; Trident marine locker | build it |

What it adds:

- **The locker**, placed with `findSpot` like the heaters (it never overlaps the electrical bay,
  power cupboard, tanks or furniture), standing on the floor. Size from the Trident's outside
  dimensions for the 11 lb cylinder, and from the 20 lb cylinder plus the same margins for 20 lb.
- **Two vents through the floor**, inside the locker: the low one flush with the locker floor,
  the high one a tube from within 12" of the locker ceiling down through the floor. Each has a free
  area of at least 0.5 in² per 7 lb of cylinder (NFPA 1192, §7.1): 0.79 in² for 11 lb, 1.43 in²
  for 20 lb, so the module picks the hole size from the cylinder. They are `holes`, so the fuel
  tank zone check (`src/engine/manual.ts`) covers them.
- **A hold-down for 8 times the full cylinder** (NFPA 1192, §7.1): 11 lb cylinder about 24 lb full
  (14 lb *estimate* + 10 lb), 192 lb. The cylinder straps to a bracket on the locker floor; the
  locker bolts through the van floor with steel backing plates, holes checked from underneath
  (CLAUDE.md, like the post feet and the bench).
- **The regulator in the locker**: two-stage, listed to UL 144, its vent pointing down (§7.1).
  The catalog note on `propane-regulator` gets its UL 144 listing checked, or a listed row is added.
- **Lines**: a new run system `lp` (yellow in 3D, label "Propane"). One continuous line from a
  manifold in the locker to each propane fixture, run low inside furniture. The only joints are in
  the locker and at the appliance, where the soap test reaches them. Never inside a closed wall or
  under the floor, never through the electrical bay or power cupboard, never across the sliding
  door opening (ADR-0007's rule).
- **The propane alarm**, through a shared helper `lpAlarm(ctx, step)` next to `coAlarm` that buys
  it once (`lp-co-alarm`, MTI 12V, UL 1484 per its catalog note), low on the wall by the bed:
  propane is heavier than air. The height comes from the MTI manual (HW-04 reads it; the module's
  18" today is an *estimate*).
- **Steps:**

  | Step id | Phase, order | Needs | What |
  |---|---|---|---|
  | `lp-holes` | floor, 15 | `layout` | Vent and bolt holes through the floor, checked from underneath (`CHECK_UNDER`), primed |
  | `lp-locker` | furniture, 64 | `lp-holes`, `floor-vinyl` | Set the locker, vents and gasket; bolt it down on the backing plates; cylinder bracket and strap |
  | `lp-lines` | finish, 54 | `lp-locker` and each propane appliance's install step (`hot-water`, `galley-top`) | Regulator, manifold, one line to each appliance, clipped every 16" |
  | `lp-test` | finish, 56 | `lp-lines` | NFPA 1192's two tests (§7.1), then the soap test at every joint; the propane alarm's test button; first lighting of each appliance; an RV technician checks it |

  HW-05 moves the propane hookup out of the appliances' own steps into these two. Shared step ids
  `lp-holes`, `lp-test` go in the README.
- **Checks:**

  | Id | Says | Status |
  |---|---|---|
  | `lp-locker-fit` | where it fits, or what is in the way | ok / fail |
  | `lp-vents` | both vents at least 36" from every heater or combi intake and exhaust, and from a propane appliance's outside door (Camplux manual: 3 ft from gas vents; NFPA 1192 relief discharge: 3 ft) | ok / fail |
  | `lp-hold` | the design load (8 x full) and what it bolts to | ok |
  | `lp-demand` | the appliances' BTU/h against the regulator's rating | ok / warn |
  | `lp-days` | days a cylinder lasts at each appliance's assumed use (sourced BTU per gallon, density from a source the task cites, else *estimate*) | ok / warn |
  | `lp-alarm` | propane and CO alarm in the build | ok |
  | `lp-diy` | "A van you build yourself isn't certified to NFPA 1192. This locker follows its rules where a van allows; its lid opens inside the van, which the standard's sealed compartment doesn't. Have an RV technician test the system." | warn |
- **No appliances, no locker:** with no `lp` fixture in the build, the module adds nothing but
  `lp-none` (warn: "Nothing in this build burns propane").

### 6.5 Propane appliances use the slot (HW-05)

- The built-in cooktop (`galley.ts`) and `water-heater-propane` publish an `lp` fixture with their
  BTU/h (`btu` on `Fixture`, new, optional) and an assumed use (hours a day).
- With a propane module in the build, they stop buying the cylinder, regulator, line and alarm
  (the propane module buys them once) and their `propane-locker` / `galley-gas` warnings go.
- With none, they keep today's purchases and warn "No propane supply drawn: pick the propane locker
  under Propane", so any saved build keeps its total.
- `water-heater-propane` gains the Camplux manual's clearances as checks: door at least 12" from
  the sliding door opening and any window, 36" from the locker's vents, not on a swing door; and a
  `wh-listing` warn: "Camplux's manual names no RV listing; NFPA 1192 wants an appliance listed for
  RVs. The Girard GSWH-2 says RV only." The Girard GSWH-2 becomes a catalog option in the same group.
- The portable camp stove on the counter (`stove: portable`) also asks for the propane and CO
  alarm through `lpAlarm`, because it burns propane in the cabin. The `galley-gas` check text gains
  the cylinder rules of §7.2.

### 6.6 Induction on the counter (HW-06)

- Galley `stove` gains `induction`: a single plate on the counter at the end away from the sink
  (where the camp stove goes today), stowed in a drawer for driving.
- Its own 120V outlet (`galley-induction`, `ac`, `wire-12-3`, fitting `ac-outlet`).
- A load: 1,200 W ÷ 0.9 at the battery, 0.5 h a meal x `meals` (new option, default 1), `acW`
  1,800 (the plate's maximum; the step text says to cook at level 7, 1,200 W, on a smaller inverter).
- Catalog group `induction-1`: Duxtop 8100MC (default, best value), Duxtop 9600LS, NuWave Flex,
  each with a second store where one exists.
- `galley-stove` (counter space beside the stove) works as it does for the portable stove.

### 6.7 A propane sample build (HW-07)

A new sample recipe, "Couple with propane, Transit 148": platform bed, open garage, galley with
the built-in cooktop, `water-heater-propane`, `propane-locker` under the bed at the rear, the
VEVOR diesel heater. It must pass every check (`compose.test.ts` "passes every check"): the
`lp-*` checks are real, not just composed. It shows other campers how to swap to propane. No
gallery entry (that is the owner's, README "Adding a gallery build").

### 6.8 The family build (HW-08, after HW-10 and HW-11)

*Superseded on 2026-12-07 by the scope change at the top: the owner picked 120V-2000 without the
comparison, so HW-08 sets it with no HW-10 or HW-11. The text below is the plan as approved.*

The owner wants hot water but hasn't chosen between 120V and propane, or between a 2,000 and a
3,000 W inverter (§11). So the family build changes in three steps:

1. **HW-10 compares** (mergecrew). It composes the family build four ways, in memory or as
   throwaway recipes in a test, and posts one table on its issue:

   | Variant | Hot water | Inverter |
   |---|---|---|
   | 120V-2000 | `water-heater-120v` under the sink | 2,000 W |
   | 120V-3000 | `water-heater-120v` under the sink | 3,000 W |
   | LP-2000 | propane on demand through the wall, with the HW-04 locker | 2,000 W |
   | LP-3000 | propane on demand through the wall, with the HW-04 locker | 3,000 W |

   Rows: cost (line by line against today), weight, days off the grid (with the AC all night and
   a hot tank or showers every day), propane use a weekend, where each part fits (`bay-fit` and
   the power cupboard of FB-06), holes in the body, install steps and hours, the checks that warn
   or fail, and the safety items each needs (locker, vents, alarm, leak test). Numbers come from
   the composed builds, not by hand.
2. **HW-11, the owner picks** one variant on the issue.
3. **HW-08 sets it** in the recipe and ADR-0012, with the camp stove and its propane and CO alarm.
   No rear shower for now (§11, question 4).

If the picked inverter doesn't fit the power cupboard (FB-06, #67) next to two batteries, HW-08
stops and comments the `bay-fit` numbers on its issue for the owner.

## 7. Propane install rules (sources and sections)

Only the propane-specific rules. CO and smoke alarms in general, fuses and the wiring diagram are
the wiring and safety plan (#98, #99).

### 7.1 NFPA 1192, Standard on Recreational Vehicles

The current edition is 2026 ([RVIA adopted standards](https://www.rvia.org/standards-regulations/association-and-ansi-adopted-standards));
it was reorganized and its text wasn't readable for this plan. Section numbers below are the
**2021 edition's**, read in NFPA's public input report for the 2025 cycle, which maps old to new
numbers ([NFPA PI report, PI 73 / FR-70](https://docinfofiles.nfpa.org/files/AboutTheCodes/1192/1192_A2025_REC_AAA_PIResponses.pdf)).
Before a task quotes a number in step text, it checks it against the 2026 edition if available.

| Rule | 2021 section | How the plan uses it |
|---|---|---|
| No propane container installed or stored inside the RV, except in a compartment vapor resistant to the inside | 5.2.3.1, 5.2.3.3 | The locker; `lp-diy` says where a van falls short |
| No container on the outside of the rear wall or the rear bumper | 5.2.3.4 | Hitch carrier rejected |
| No container in a compartment with flame- or spark-producing equipment | 5.2.6 | Nothing that sparks goes in the locker; the alarm and its wire stay outside it |
| Compartment vents at or near the top and at the bottom; at least two; each at least 0.5 in² per 7 lb of cylinder; lower vent flush with the floor; top vent within 12" of the ceiling; discharging outside | 5.2.6.1 to 5.2.6.6 | Two floor vents, sized from the cylinder |
| Relief valve discharge at least 3 ft from openings into the RV, appliance intakes and exhausts, and engine exhausts below it; for a compartment, measured at its vents | 5.2.13 (draft numbering) | `lp-vents`; the step says to look for the van's exhaust pipe underneath |
| Container held against 8 times its full weight in any direction | 5.2.4.1 | `lp-hold` |
| Two-stage regulation; regulator listed to UL 144; relief vent pointing down within 45° | 5.3.1.4, 5.2.15.2, 5.2.15.4 | Regulator in the locker |
| Fuel-burning appliances other than ranges and ovens are direct vent (sealed combustion); appliances listed for RVs | 5.4.6, 5.5.1.1 | Through-wall water heater; `wh-listing` |
| Pressure test before appliances: 3 psi or more for 10 minutes, no drop | 5.3.19 | `lp-test` |
| Test after appliances: 8 to 14" water column, a 3-minute drop test or soapy water | 5.3.20 | `lp-test` |
| A CO alarm listed for RVs (UL 2034 or CSA 6.19) | 6.1.2 | `coAlarm`, today |
| A propane detector listed for RVs (UL 1484) with a propane appliance and an electrical system | 6.1.3.1 | `lpAlarm` |

**Does it apply?** RVIA members build to it ([RVIA](https://www.rvia.org/standards-regulations/association-and-ansi-adopted-standards)).
Nothing read for this plan makes it binding on a private builder. Washington's RV rules cover RVs
built for sale or lease ([WAC 296-150R-0010](https://lawfilesext.leg.wa.gov/Law/WACArchive/2024/htm/WAC%20296%20-150R%20CHAPTER/WAC%20296%20-150R-0010.htm)),
but a 2019 L&I note says a personal-use RV "should" be inspected and labelled ([L&I note](https://lni.wa.gov/licensing-permits/_docs/tiny%20homes%20regulation%20clarification.pdf)).
The plan follows the standard as the design rule anyway: it is the best published rule for propane
in a vehicle people sleep in.

### 7.2 NFPA 58, cylinders carried in a vehicle

From a state study guide citing the 2017 edition ([Texas RRC](https://www.rrc.texas.gov/media/gwpjmpkv/sg-lpg-emp-dot-cylinder-01-2021.pdf)):
a closed vehicle such as a van may carry at most 90 lb of propane, 45 lb per cylinder (9.3.2.5);
cylinders leak-free before loading (9.3.2.6), secured so they can't move (9.3.2.8), valves closed
(8.2.2.2).

For the camp stove's 1 lb cylinders this means: a few at a time, upright, strapped in the slab's
stove bay, valves closed, never connected to the stove while driving, and out of the van between
trips (NFPA 1192 5.2.3.1 bars storing them in an RV). That goes into the slab's and the galley's
step text (HW-05).

### 7.3 Makers' manuals

| Item | Rule | Source |
|---|---|---|
| Camplux RS264B | §5.1 row | [manual](https://cdn.shopify.com/s/files/1/0620/2834/9613/files/RV.pdf) |
| Girard GSWH-2 | RV only; 13 x 13 opening; 1" clearance on top | [manual](https://forestriverinc.com/files/Component-Manuals/Appliance/Girard%20-%20Water%20Heater%20Model%20GSWH-2%20Owner's%20Manual.pdf) |
| Bosch ES2.5 | §5.1 row | [manual](https://www.bosch-homecomfort.com/us/media/country_pool/documents/installation-manuals/tronic3000t_es2.5-4-8_iom_en_sp_07.2025.pdf) |
| MTI 35-742 propane/CO alarm | mounting height and distances: read in HW-04 (the copies found were not readable as text) | [Forest River copy](https://forestriverinc.com/files/Component-Manuals/Safety/Safe%20T%20Alert%20-%20LPCO%20Alarm%20Model%2035-741,%2035-742%20User's%20Manual.pdf) |

### 7.4 ABYC A-1, for reference

Marine propane lockers: vapor-tight to the boat's inside, open only to the outside, a bottom vent
of at least 1/2" inside diameter running down to below the locker (sections 1.8.1.1 to 1.8.6 in an
older edition quoted on [a forum](https://forums.sailboatowners.com/goto/post?id=629333); the
2023 edition wasn't read). Not a rule for vans; it backs the bottom vent.

## 8. Overlap with other plans

| Plan | Where it touches | What we do |
|---|---|---|
| Family build fixes, epic #155 | FB-06 (#67) and FB-07 (#68) edit `power.ts` and the recipe; FB-10 (#90) edits `galley.ts` and the recipe | HW-01 and HW-06 rebase on them; HW-08 waits for all three |
| Wiring and safety (#98, #99) | Alarms, a Safety checks group, the wiring diagram | Here: only `lp-*` checks and `lpAlarm`. That plan may group them and draw the `lp` runs |
| Finishes, epic #193 | FS-04 (#184) tags every visible part with a finish group | The built locker is `cabinet-boxes`; the Trident locker, water heaters, plate and alarms go on FS-04's allow-list. Whichever lands second tags them |
| Mobile web, epic #136 | Phone screenshots (MW-01, #127), tap targets (MW-03, #129) | No new UI. Tasks check the phone shots once MW-01 is merged, else Chrome's 390 px emulation |
| Print binder, epic #167 | Steps and the shopping list print | New steps and lines print with no extra work (PB-04 #159, PB-07 #162); PB-06 (#161) prints runs: the `lp` system needs its label there if PB-06 lands after HW-04 |
| Phone performance, epic #178 | Size budget (PF-02, #170) | The whole plan adds at most 5 KB gzip to the shell; each task pastes the size table if PF-02 is merged |
| Weight and payload (#94) | Weights | §5 gives them; `wh-fit` and `lp-hold` report full weights |
| Voice (#85) | New steps have no clip | Listed in each task's PR |

## 9. On a phone (390 px)

The owner's top priority is the site working well in a phone browser. Nothing here adds a page or
a component, so the risk is long text, not layout.

- **Setup.** One more slot, "Propane", in the module list, with a select like the other slots.
  New options are selects (`where`, `cylinder`, `locker`, `rinse`, `stove`) or number fields
  (`tanks`, `meals`), which MW-03 (#129) already sizes to 16 px and 44 px. Choice labels stay
  under 40 characters, so a select doesn't overflow at 390 px.
- **Checks.** Labels stay under 36 characters and values under 24, so a check row is two lines
  at most on a phone; the detail text wraps below. Each `lp-*` check names the fix in its first
  sentence.
- **Build.** Step titles stay under 40 characters ("Propane vent holes through the floor",
  "Set the propane locker", "Propane lines to each appliance", "Leak-test the propane"). Each `how`
  line is one action, with a `show` token, so the 3D highlights it on a small screen.
- **Budget.** New lines group under their step, as every line does.
- **Check:** every task that changes what a page shows runs `npm run shots` and looks at Setup,
  Budget and the Build steps it adds, at 1400 px and 390 px (the `-phone.png` shots once MW-01 is
  merged). No sideways scroll; no label over another.

## 10. Risks

| Risk | What we do |
|---|---|
| A propane rule quoted with a wrong section number | Numbers are the 2021 edition's, named as such; tasks check them against the 2026 edition if available, and step text names the rule in plain words |
| A DIY locker presented as code-compliant | `lp-diy` says plainly it isn't certified and where it falls short |
| The 2,000 W inverter doesn't fit the power cupboard | HW-08 stops and asks (§6.8) |
| A new energy warning in the family build | It is real: the AC all night and a hot tank every day; the blurb and ADR-0012 say it (open question 3) |
| `inverter-size` changes other builds' energy numbers | Only builds with a 120V load bigger than their inverter; HW-01 lists every sample's `energy-day` before and after |
| Prices from listings go stale | `Price Status` and `Checked` on every row (ADR-0008); #100 keeps them fresh |

## 11. Open questions for the owner

**Owner's answers, 2026-12-04:**

1. **Yes, hot water, but 120V or propane is still open.** HW-10 builds both versions of the
   family build and compares them; the owner picks in HW-11.
2. **A 2,000 or a 3,000 W inverter.** Also compared in HW-10 (fit in the power cupboard, cost,
   idle draw, cable and fuse), picked in HW-11.
3. **A:** 2.7 days off the grid is good.
4. **Not sure yet.** The rear shower (HW-03) is built as an option for every build, but the
   family build doesn't get it for now.
5. **A:** the camp stove, with the propane and CO alarm.
6. **A**, 7. **A** (self-built locker), 8. **A**.

Answering "all recommended" is enough to start every task. Costs are the family build's change.

| # | Question | Options | Recommended |
|---|---|---|---|
| 1 | Hot water in the family build? | **A** 120V 2.5 gal tank under the galley sink, heated from the batteries (about +$250 with its valves and expansion tank) · B none, as today · C propane on demand through the wall, with a locker (about +$760 before the locker) · D diesel combi instead of the VEVOR (+$1,350 to +$2,870) | **A.** No flame, no wall hole, no propane in the van; the two batteries (D2) have the energy. Propane and diesel stay one swap away |
| 2 | Which inverter? | **A** Renogy 2,000 W, runs the heater (−$42, +17 W idle) · B keep the 1,000 W: the heater can't run, hot water only on shore power once an outlet is wired to it · C Victron MultiPlus 12/2000 inverter-charger: runs the heater up to about 40 °C and charges from shore power (+$467) | **A.** Cheaper than today and it runs the heater. Shore charging can come later with the wiring plan |
| 3 | With the AC all night and a hot tank every day, the family build has about 2.7 days off the grid, and `energy-days` warns (under 3). | **A** accept it; the blurb says so · B count a tank every other day (`tanks: 0.5`) · C heat water only on shore power | **A.** It is the worst day, and honest. On AC nights skip the hot tank or plug in |
| 4 | Shower at the rear doors? | **A** hot and cold shower valve in the panel (+$51) · B cold rinse only · C none | **A.** It is what the hot water is for: kids rinsed at the back door, no wet bath inside |
| 5 | Cooking? | **A** the camp stove, as FB-10 sets it, plus a propane and CO alarm because it burns propane inside (+$63) · B add an induction plate (+$71, about 47 Ah a meal) · C built-in propane cooktop with a locker | **A.** Cheapest and safe; induction is one option away, after a summer of battery numbers |
| 6 | The camp stove's 1 lb cylinders? | **A** carry only a trip's worth, upright and strapped in the slab's stove bay, valves closed, out of the van between trips · B build them a vented locker · C a 20 lb cylinder for the outdoor kitchen | **A.** NFPA 58's vehicle rules, at no cost. B is the locker of question 1 C for a stove that isn't plumbed |
| 7 | The propane locker's default, for other campers? | **A** a built, sealed locker for one 11 lb cylinder, two floor vents, bolted through the floor · B the Trident marine locker ($934) · C 20 lb | **A.** Cheapest that meets the vent and hold-down rules; the Trident and 20 lb stay options |
| 8 | A propane sample build? | **A** yes, "Couple with propane, Transit 148", passing every check · B no | **A.** It proves the locker in a whole build and shows campers the propane route |

## 12. Later, not in this plan

- Bosch ES4 (4 gal) as a size option of the 120V heater: a catalog row and a `size` option.
- The Suburban or Dometic 6 gal propane and 120V tank: another `hotwater` module with the same
  cutout as the Camplux.
- Engine-coolant water heater: needs a Ford source for the heater hose tees.
- Underbody propane tank: needs a Transit kit with a source, and Ford's frame rules (BEMM).
- Propane furnace or fridge: new appliances on the same `lp` system.
