# Family build fixes: the open design problems, one decision each

**Status:** Approved by the owner — 2026-12-03. Tasks: [`family-build-fixes-tasks.md`](family-build-fixes-tasks.md).
Architecture: [ADR-0021](../adrs/0021-family-build-fixes.md) (Proposed).

The owner's build (`family-four-transit`, [ADR-0012](../adrs/0012-owner-family-build.md)) composes
with no failed check, but it carries warnings that are real design problems, and two bugs. This
plan finds the cause of each in the code, gives the options with numbers, and turns every choice
into a one-line pick for the owner ([§8](#8-decisions-for-the-owner)).

Covers #67, #68, #82, #89, #90, #91 and #92. #74, #83, #84 and #87 were checked and don't block
any of them ([§9](#9-related-issues-not-in-this-plan)).

All numbers are inches (ADR-0004): heights from the finished floor, depths forward from the inside
face of the closed rear doors, widths from the center line, driver side negative. They come from
composing the family build on `main` (2026-12-03) with the Transit 148 high roof profile. Van
values marked *estimate* are guesses in `src/vans/transit-148-hr.ts` until someone measures them
(ADR-0010).

## Summary

| # | Problem | Kind | Cause in one line | Recommended |
|---|---|---|---|---|
| 67 | Batteries don't fit the electrical bay | owner decision | The driver tank starts at 22 3/4", so the bay is 16 3/4" long; its parts need 35 1/4" | A power cupboard in the driver-side aisle drawer space under the bed |
| 68 | One battery doesn't run the AC all night | owner decision | 8 h at 30 A is 240 Ah, plus 72 Ah of other loads, against 270 Ah usable | Two 300 Ah batteries in that cupboard (+$812, +55 lb) |
| 82 | Diesel heater over the fuel tank | owner decision | Under the bench only the driver-most 13 3/4" is outside Ford's zone; the heater sits across the van with its intake 3 1/2" inside it | Turn the heater along the van under the bench's driver end: all three holes about 6" outside the zone |
| 89 | Tank sizes are estimates; too many straps | owner decision + research | 16 straps end in floor plywood that is only glued to foam, so more straps add no strength; the arch sizes aren't published | Box the tank in (wall, under-bed side, ledger, end cleats on pillar rivnuts) and use the maker's 2 straps; get the arch drawings |
| 90 | Galley is cramped | owner decision | 42" between the driver tank (ends 67 1/4") and the bench (110"); no room for a stove | Let the counter reach back over the tank to the bed: about 56" |
| 91 | Front bathroom misfits | bug | Front on the passenger side always lands in the sliding door opening; the bench USB is a fixed spot the galley module owns | Front on the passenger side stops at the door; the bench USB moves to the bench; a check catches fixtures inside furniture |
| 92 | Roof panels past the 3D shell | bug | The 3D outline stops at the build length (111"); solar may use 24" more roof, and the bench and heater sit ahead of 111" too | Draw the van ahead of the build area as a faint outline |

The family build today: **$16,760** bought now (`compose(family).totals.now`, 2026-12-03).

---

## 1. Batteries don't fit the electrical bay (#67)

### What's wrong

The `bay-fit` check warns: *"The 300 Ah battery and 10 other parts need 18 1/2" more length
(needs 35 1/4", the bay is 16 3/4")."*

### Cause

`bayOf()` in `src/modules/electrical.ts` puts the bay against the driver wall, behind the wheel well:

| Edge | Value | From |
|---|---|---|
| Across | 34 3/4" to 26 1/2" driver side: **8 1/4" wide** | `widthLow / 2` to `betweenWells / 2` (wheel tubs 54.8" apart: *spec*, Ford layout book) |
| Rear | 5 1/2" | front face of the rear bunk post (5") + 1/2" |
| Front | 22 1/4" | the driver water tank starts at 22 3/4" (ADR-0009), less 1/2". Before the tanks it was the wheel tub at 27" (*estimate*) |
| Top | 16 1/4" | bottom of the bed ledger (17 1/4") less 1" |

What has to go in (`packBay` in `src/modules/power.ts`):

| Part | Along the van | Size (L x H x D) | Source |
|---|---|---|---|
| Renogy Core Mini 300 Ah | 15 1/8" | 15.12 x 9.96 x 7.64, 55.1 lb | catalog `lifepo4-300`, [Amazon B0DL9X32HD](https://www.amazon.com/dp/B0DL9X32HD) (verified 2026-12-01) |
| Victron Phoenix 12/1200 inverter | 14.2" | 14.2 x 9.1 x 4.6 | catalog `inverter-1000`, [Amazon B0BZF7FQ1Q](https://www.amazon.com/dp/B0BZF7FQ1Q) |
| DSP amplifier (sound system) | 10" | 10 x 2.25 x 7 | **guess**: `AMP` in `electrical.ts`; the catalog row `dsp-amp` says "check its size against the bay" |
| Victron Orion XS 50 A DC-DC | 5.4" | 5.4 x 4.85 x 1.86 | catalog `dcdc-50`, [Amazon B0FRNCTJK2](https://www.amazon.com/dp/B0FRNCTJK2) |
| Class T fuse, switch, shunt, 2 busbars, fuse block | small | `SIZE` in `power.ts` | catalog rows |

The bay is too short by more than its own length. Nothing in the module options fixes it: no
inverter still needs 26 3/4"; two 100 Ah need 41 1/4"; moving the bay to the passenger side gives
the same 16 3/4" (that tank starts at 22 3/4" too); dropping the driver tank gives 21", still 14"
short.

### Options

| | Option | Changes elsewhere | Cost |
|---|---|---|---|
| **A** | **Power cupboard under the bed** (recommended). The driver-side aisle drawer of the under-bed (space 20 5/8" wide, 23" long, 20 1/4" tall: 3/8" to 21" driver side, 29 3/4" to 52 3/4") becomes a cupboard with a vented door. Batteries, class T fuse, switch, shunt, busbars and inverter go in it: the heavy-current parts, close together. The wall bay keeps the fuse block, DC-DC charger and amplifier, and stays where every home run starts (ADR-0007). One fused 2/0 pair, about 5 ft, joins them under the bed deck, between the beams, never under the floor. | One drawer fewer (the owner doesn't like the drawers, ADR-0012). The batteries sit about 15" closer to the center line. Needs ADR-0021 (amends ADR-0007's "one bay"). Room for two batteries side by side (15 3/4" x 15 1/8" x 10 3/4" on a tray). | about $0: one pair of 22" slides (−$55.74) for a door, hinges and a tray |
| B | **Second board on the passenger side.** The space behind the passenger tank (same 8 1/4" x 16 3/4") takes the inverter and amplifier; the battery stays in the driver bay. | The 2/0 cable to the inverter crosses the van: about 8 ft each way under the bed, or far longer over the ceiling (ADR-0007). Long, heavy cable at full inverter current (about 93 A), and the parts are split across two walls. | about $40 more cable |
| C | **Shorter or offset driver tank** to lengthen the bay. | Every ready-made Transit tank is 44 1/2" or longer. The offset NW Conversions TR-L-24 sits mostly toward the rear on the driver side (catalog note), which shortens the bay. No tank fixes it. | — |

**Recommended: A.** It is the only option that fits one or two batteries with short cables, and it
uses space the owner doesn't value.

## 2. One battery doesn't run the AC all night (#68)

### What's wrong

`ac-battery`: *6.6 of 8 h*. `energy-day`: *312 of 270 Ah*. `energy-days`: *1.7 days*.

### Cause

`roof-ac-12v` asks for 8 h at 30 A (both `estimate`/`design` options in `climate.ts`). The
energy budget (`src/engine/energy.ts`) counts 90% of the battery as usable.

| | Ah a day | Source |
|---|---|---|
| Air conditioner, 30 A x 8 h | 240 | module estimate. Velit 2000R: rated 650 W; eco mode 250 to 300 W, turbo 400 to 650 W; 20 to 60 A at 12 V ([etrailer VE77QV](https://www.etrailer.com/HVC/Velit/ve77qv.html), read 2026-12-03). 30 A is 384 W, between eco and turbo. |
| Fridge, 45 W x 10 h | 35 | module estimate, not from Dometic's sheet |
| Sound 13, fan 11, lights, USB, pump, TV, inverter idle (7 W, Victron) | 37 | module estimates |
| **Total** | **312** | |
| One 300 Ah at 90% | 270 usable | Renogy Core Mini 300 Ah, 3,840 Wh, 200 A BMS ([Amazon B0DL9X32HD](https://www.amazon.com/dp/B0DL9X32HD)) |
| Back in each day | 154 | solar 300 W x 4.5 sun h x 0.75 = 79; 50 A DC-DC x 1.5 h driving = 75 |

Hours of AC from a full battery, after the other 72 Ah:

| AC average draw | One 300 Ah (270 Ah usable) | Two 300 Ah (540 Ah usable) |
|---|---|---|
| Eco, 300 W (23 A) | 8.5 h | 20 h |
| Module default, 30 A | 6.6 h | 15.6 h |
| Turbo, 650 W (51 A) | 3.9 h | 9.2 h |

The real overnight average is unknown: a compressor cycles, and it depends on the night, the
insulation and the setting. Only a battery monitor on a real night gives it.

### Options

| | Option | Changes elsewhere | Cost |
|---|---|---|---|
| **A** | **Two 300 Ah batteries** (recommended) | Needs §1 option A (there's no room in the bay). +55.1 lb. 3.4 days off grid; 9.2 h of AC even at full turbo. Both batteries the same model, in parallel (the module's rule). | **+$812** (+$799.99 battery, +$12 straps) |
| B | One battery, AC set to 6 h or eco | No space or weight change. Energy checks pass on paper (6.6 of 6 h; 252 of 270 Ah) but nothing is left for a hot night. | $0 |
| C | One now, the second later | Build the cupboard for two; measure a real hot night with the shunt (`smartshunt` is already in the kit), then buy. | $0 now, $812 later |

**Recommended: A.** B keeps failing the moment the night is hot; C is A with a delay and the same
cupboard. #74 doesn't block this: battery sizes are a module option with their own 3D size, not a
Budget-page swap.

## 3. Diesel heater over the fuel tank (#82)

### What's wrong

`no-drill-floor` warns: *"Inside Ford BEMM 12/2020's precautionary drill zone (p. 148): Diesel heater
holes (122" from the doors, 16 1/2" driver side)."*

### Cause

`diesel-heater` with `where: bench` puts the heater across the van at 30% of the bench width
(`heat.ts`, `cx = bench.x0 + 0.3 * width`):

| | Across | Along |
|---|---|---|
| Bench (`seats.ts`) | 33 3/4" driver to 8 1/4" passenger | 113" to 131" |
| Bench legs (model) | 31 3/4"–30 3/4" driver; 5 1/4"–6 1/4" passenger | 114" to 130" |
| Heater body, 15 1/2" x 5 1/2" across the van | 28 7/8" to 13 3/8" driver | 119 1/4" to 124 3/4" |
| Holes: exhaust, fuel, intake | 25 3/4", 21 1/8", **16 1/2"** driver | 122" |
| Ford fuel tank zone (BEMM p. 148, in `fordTransitManual.ts`) | **20" driver to 5" passenger** | 63" behind the B pillar to 40" ahead of it: here 78 1/4" to 181 1/4" |

The zone is placed from the B pillar, which the model puts at the front edge of the sliding door
opening: `slideRear` (90", *estimate*) + `slideWidth` (51.2", *spec*). The across-the-van limits
are what matter here, and they come from Ford.

The issue suggests the passenger half of the bench. It is worse: from 12 3/4" driver to 8 1/4"
passenger, all but the last 3 1/4" is inside the zone. Under the bench, only the strip from 33 3/4"
to 20" driver is outside it, and the leg takes 30 3/4"–31 3/4" of that.

### Options

| | Option | Changes elsewhere | Cost |
|---|---|---|---|
| **A** | **Turn the heater along the van under the bench's driver end** (recommended): body 23 3/4" to 29 1/4" driver, 114 1/2" to 130"; all three holes on one line about 26 1/2" driver, **6 1/2" outside the zone**; the warm-air end faces the rear and blows out under the bench back. | New orientation in `heat.ts`. The exhaust still exits on the driver side, away from the sliding door. The real bench's legs decide the last inch: check them before drilling (#83 names the product). | $0 |
| B | Passenger seat base in the cab (`where: seat`, exists today) | Holes about 18 3/4" passenger, clear of the zone (check passes today). Heats the cab first, needs a duct back past the bench, rules out a swivel seat. | +$20 duct (estimate) |
| C | Keep it, look underneath, drill with Ford's care | Ford calls the zone precautionary, not forbidden. One hole 3 1/2" inside, above the fuel tank of a family van. | $0 |

**Recommended: A.** Same warmth where the family sleeps, no hole over the tank.

## 4. Water tanks: estimated sizes and too many straps (#89)

### What's wrong

`tank-fit-driver` and `tank-fit-passenger` warn that the arch is not published. `tank-straps`
plans 8 straps per tank, 16 in all.

### Cause

**Straps.** `water.ts` sizes the straps for 20 times the full tank (24 gal x 8.34 + 25 lb empty =
225 lb, so 4,500 lb) at 600 lb a strap (three #10 screws a side, "about 300 lb in shear"): 8 straps.
Each strap ends inboard in the **floor plywood** and outboard in the wall furring. The floor
plywood is glued to foam that is glued to the steel (`floor-foam-ply`: "Do not screw into the
steel"). So the load path for a hard stop ends in a glue line on foam, and adding straps adds no
strength. The model also ignores what already holds the tank:

| Neighbor | Gap to the tank |
|---|---|
| Wall, outboard | 1/4" |
| Under-bed carcass side, inboard (21 3/4") | 1/4" (tank inboard face at 22") |
| Bed ledger, above (bottom at 17 1/4") | 3/4" (tank top 16 1/2") |
| Pillars nearest the tank ends | 22" and 70" (*estimate*: `pillarFirst`, `pillarSpacing`); tank 22 3/4" to 67 1/4" |

The NW Conversions tank ships with **2 straps and 4 brackets** (catalog `tank-transit-nwc-c24`,
[Vanlife Outfitters](https://www.vanlifeoutfitters.com/products/nw-conversions-25-gallon-ford-transit-wheel-well-water-tank-center-tr-c-24)).

**Arch.** `TANK_MODELS` models each arch as a box: NW Conversions 37" x 12" x 9", TORVA 20 38" x
12" x 9", both `estimate: true`. The catalog's own note for the NWC tank says the pocket is "about
37in long at the floor, narrowing to 17in at about 10.5in high (scaled from the GoCode drawing;
depth not given)". So the model's 12" contradicts the 10 1/2" it was scaled from, and a box can't
show a pocket that narrows. The tub it is compared with is a guess too: 36" long from 27"
(`wellLength`, `wellStart`, *estimate*), 11" tall above the pad (`wellTub` 12 5/8" bare, *estimate*;
a dealer page says 11").

### Options for the restraint

| | Option | Changes elsewhere | Cost |
|---|---|---|---|
| **A** | **Box it in** (recommended): the wall and the carcass side hold it sideways, the ledger holds it down (shim the 3/4" gap with foam), a 2x4 end cleat at each end bolted to an M8 rivnut in the pillar takes a hard stop. The maker's 2 straps and 4 brackets keep it seated. | Needs ADR-0021 (amends ADR-0009's "strapped for 20 times its full weight"). Two more M8 rivnuts per tank. Step text and parts change; the strap check becomes a restraint check that names each stop. | about −$130 (no strap coil, −$141.81; cleats and rivnuts about +$10) |
| B | Rated straps to floor anchors through the steel | Four floor holes per tank with steel backing plates, checked from underneath like the post feet (CLAUDE.md). Tie-down rows need research and catalog rows first. | about +$100 (estimate) |
| C | Keep 8 coil straps per tank | Looks strong, isn't: the anchors are glued plywood. | $0 |

**Recommended: A.** It uses parts that are already anchored to steel through rivnuts in pillars,
the only fixing the build allows besides the post feet (ADR-0005).

### The arch: research and measurement, not a decision

Get the maker's drawings (NW Conversions TR-C-24 and TORVA 20 gal) with the pocket profile, and
measure the real tubs (§7a). Then model the arch as a profile (length at the floor, height, length at
the top, depth) and compare it with the measured tub. Until then the warning stays: it is honest.

## 5. Galley is cramped (#90)

### What's wrong

To fit, the family build sets the galley to 42", no stove, upright fridge (recipe values). A 47"
counter runs into the driver tank; with a portable stove the `galley-stove` check fails (7/8" of
counter between sink and stove at 42"). A water heater fits nowhere (`wh-fit` fails for both
`water-heater-120v` and `water-heater-propane`), and no sample has a propane locker.

### Cause

The driver side between the bed and the bench:

| | From | To |
|---|---|---|
| Lower bed and bunk, front posts | 1 1/2" | 53 1/2" |
| Driver tank (16 1/2" tall, 12 1/2" from the wall) | 22 3/4" | 67 1/4" |
| Galley today | 68" | 110" (42") |
| Bench back | 113" | |

The tank is 44 1/2" long, centered on a 36" tub (both 27" and 36" *estimate*), so it reaches 4 1/4"
past each end of the tub. The galley module treats the whole tank as a floor obstacle. But from the
bed's front posts (53 1/2") to the tank's front end (67 1/4"), the space above the tank's 16 1/2" top
is empty: 13 3/4" along the van, 18" up to a 36" counter.

### Options

| | Option | Changes elsewhere | Cost |
|---|---|---|---|
| **A** | **Counter reaches back over the driver tank to the bed** (recommended): about 56" (54" to 110"). The rear 13" is a cupboard over the tank: a shelf 1/2" above it, carried by an inboard end panel on the floor (at 21 3/4", like the under-bed side) and a wall cleat; nothing rests on the tank. The tank's fill, outlet and level sensor (all on its front end) end up inside the galley, behind a door. | New galley option in `galley.ts` (start over a tank). The aisle there stays 34 3/4" (to the passenger tank). The lower bed is still reached from the center aisle. The same camp stove from the rear slab can be used on the counter; whether there's 12" between sink and stove is decided by the `galley-stove` check (it gives 7/8" at 42" and 9 1/4" at 47", so about 56" should clear 12"). ADR-0012's galley row changes. | about +$60 plywood and countertop (estimate) |
| B | Keep 42", cook outside (today) | Nothing. ADR-0012 already says the family cooks on the slab. | $0 |
| C | One tank, on the passenger side | Galley gets 47" (63" to 110"), bay 21". Fresh water drops from 48 to 24 gal (6 to 3 days for four), and `tank-balance` warns: 225 lb on one side. | −$254 |

**Recommended: A.** It adds 14" of counter without losing water or the slab.

**The folded bench.** With every option the bench can't fold fully flat (`bench-fold-room`: folded,
it reaches back to 59", over the galley). That is #83 (the bench product and its real folded
length), not this plan.

### Hot water and propane

Separate decision. A 120V water heater (13 3/4" x 10 3/4" x 16 3/4" tall) could stand in option A's
cupboard over the tank, but it draws 1,440 W: the 1,000 W inverter can't run it (`wh-power` wants
2,000 W or more), so it heats on shore power only. Propane needs a sealed locker vented through the
floor, which no module draws yet. **Recommended:** no hot water and no propane now; shower outside
(the toilet cabinet module already says so), and file a `needs-plan` issue for a water heater.

## 6. Front bathroom misfits (#91)

Two bugs, no decision needed.

**Passenger side, front.** `place()` in `bathroom.ts` puts a front bathroom at
`shell.length − 1 − length`: with the 21" cabinet, 89" to 110". The sliding door opening is 90" to
141 1/4" (`slideRear` 90", *estimate*; `slideWidth` 51.2", *spec*). The build area ends at 111", so
on this van any front bathroom on the passenger side overlaps the opening and fails `bath-slider`
and `slider-clear`. The option's own note already says "the front goes with the driver side".
**Fix:** on the passenger side, `front` ends 1/2" short of the sliding door opening (here 68 1/2"
to 89 1/2", the spot right behind the door), and the label says so. Driver side unchanged.

**Bench USB.** The galley modules publish `usb-bench` at a fixed spot: driver wall, 30" high, 109"
(`shell.length − 2`). In `family-bath-front-transit` the toilet cabinet stands on the driver side
from 86" to 110", 19" tall, so the USB lands on the wall 11" above the toilet lid, inside the
curtain. **Fix:** the seats module, when there is one, owns the bench USB and places it where a
belted child reaches it (beside the seat, clear of every other solid); the galley keeps it only
when there's no seats module. A new build-wide check fails when a wall fixture lands inside or
directly over another module's furniture, so this class of bug shows up in every van.

## 7. Roof panels past the end of the 3D shell (#92)

**Cause.** `ShellLines` in `src/scene/Scene.tsx` draws the van outline from 0 to `g.shell.length`
(111", `buildLength`, *estimate*). `solar()` in `solar.ts` lays panels up to `shell.length + ahead`,
where `ahead` is 24" of roof over the bench and cab (*estimate*). In the family build the third
panel lands at 99 3/4" to 120 3/4", and the rack rails reach 121 3/4". The bench (113" to 131") and
the heater (119" to 125") are drawn ahead of 111" too.

| | Option | Changes elsewhere |
|---|---|---|
| **A** | **Draw the van ahead of the build area** (recommended): continue the outline, fainter and dashed, to the furthest solid in the build (here 131"). | None. Panels stay where the roof really is. |
| B | Clip the panels at 111" | The family build drops to 2 panels: solar 300 W to 200 W, 79 to 53 Ah a day, worse energy checks. The real roof does go on over the bench. |
| C | Stop drawing them | The 3D no longer shows what's bought. |

**Recommended: A.** It is a drawing fix; check it with `npm run shots`.

## 7a. Values to find in Ford's published drawings

These values decide where the fixes land and are still guesses. The owner has no van yet
(2026-12-03), so FB-04 looks for each one in Ford's published documents (the BEMM and the body
builder layout book) and sets `spec` with the URL. A value Ford doesn't publish stays `estimate`
with its note. Measuring waits until a van is bought (#81); only the owner sets `measured`
(ADR-0010).

| Value | Today | Used by |
|---|---|---|
| Sliding door opening, rear edge (`slideRear`) | 90", estimate | §3 zone position, §6 |
| Wheel tub start, length, height (`wellStart`, `wellLength`, `wellTub`) | 27", 36", 12 5/8", estimate | §1 bay, §4 arch, §5 |
| Pillar positions (`pillarFirst`, `pillarSpacing`) | 22", 24", estimate | §4 end cleats |
| Between the wheel tubs on a **passenger** van | 54.8" is the cargo-van column; the layout book gives 53.7" for the wagon (`docs/vans/transit-148-hr.md`) | §1 bay width |
| The fuel tank's outboard edge, seen from underneath | Ford's zone, 20" driver | §3 |
| The real bench's legs and folded length | model guess; #83 | §3, §5 |

## 8. Decisions for the owner

**Owner's answers, 2026-12-03:** all recommended.

One line each. The recommended pick is first.

| # | Question | Options | Recommended |
|---|---|---|---|
| D1 (#67) | Where do the batteries go? | **A** power cupboard in the driver aisle drawer space under the bed · B second board behind the passenger tank · C leave it (bay-fit keeps warning) | A |
| D2 (#68) | How many 300 Ah batteries? | **A** two now (+$812, +55 lb) · B one, AC at 6 h or eco · C one now, second after a measured hot night | A |
| D3 (#82) | Where does the diesel heater go? | **A** under the bench, turned along the van at the driver end · B passenger seat base (+$20) · C keep it and drill with care | A |
| D4 (#89) | How is each water tank held? | **A** boxed in: wall, carcass, ledger, end cleats on pillar rivnuts, maker's 2 straps (−$130) · B rated straps to new floor anchors (+$100) · C keep 8 coil straps | A |
| D5 (#90) | Galley layout? | **A** counter reaches back over the driver tank, about 56" (+$60) · B keep 42", cook outside · C one tank, 47" galley | A |
| D6 (#90) | Hot water and propane? | **A** none now, file a `needs-plan` issue · B 120V heater over the tank, shore power only · C plan a propane locker now | A |

Answering "all recommended" is enough to start every task.

## 9. Related issues, not in this plan

| Issue | Why it doesn't block |
|---|---|
| #74 Swapped parts don't change their 3D size | D1 and D2 use the battery `size` option, which has its own 3D size. It matters only if the owner swaps to another battery on the Budget page. |
| #83 Folding bench product and folded length | Decides whether the bench folds flat over the galley and where its legs are. D3's step text already says to check the bench before drilling. |
| #84 Factory roof points | Moves the rack feet, not the outline in #92. |
| #87 2D drawings for the platform bed | Unrelated: the family build uses the bunk bed. |

## 10. Overlap with other plans

- **Mobile web** (`docs/specs/mobile-web.md`, epic #136). Only FB-01 (#92) touches
  `src/scene/Scene.tsx`, which MW-04 also edits (touch controls). Different functions; whichever
  lands second rebases. Nothing here touches page layout or `styles.css`.
- **Purchases plan** (PR #137) may touch `data/purchases.csv`; these tasks change catalog use only
  through module BOMs.
- Several tasks edit the `family-four-transit` recipe and ADR-0012 (which must change in the same PR
  as the recipe). Keep each recipe edit to its own lines and rebase.
