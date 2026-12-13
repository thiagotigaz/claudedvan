# Spec: wiring diagram and safety checks

**Status:** Approved by the owner — 2026-12-04. Issues #98 and #99. Decisions:
[ADR-0023](../adrs/0023-wiring-and-safety.md). Tasks: [wiring-and-safety-tasks.md](wiring-and-safety-tasks.md).

**In short.** The engine already knows every wire: where it runs, how long it is and what it feeds.
This plan turns that into a one-line wiring diagram of the 12 V and 120 V system (battery, fuses,
busbars, every circuit with its wire size, fuse and voltage drop, Ford's CCP2, the shore inlet and
the transfer switch) on a new Wiring page that works on a phone. It adds electrical checks (fuse
sized to the wire, fuse sized to the load, voltage drop, the 120V side) and a Safety group of checks
(alarms, fire extinguisher, belted seats, ways out of the beds, propane, batteries, holes in the
floor). Safety rules attach to the steps they belong to, the way Ford's manual rules do today. Every
rule names its source, with a link.

The owner asked, in the issues:

> #98: "Draw the 12 V and 120 V system as a schematic from the runs the engine already has: wire
> gauges, fuse and breaker sizes, the CCP2 connection (Ford BEMM), the shore inlet and the
> inverter's transfer switch. Plan the checks: fuse sized to the wire, voltage drop, ABYC E-11 or
> NEC references for each rule, with sources."
>
> #99: "Smoke, CO and propane detectors, a fire extinguisher, belted seats and crash-tested benches,
> egress from the bunk, propane locker venting, battery ventilation and mounting. Plan a 'Safety'
> group of checks with a source for each rule, and which steps they attach to, the way Ford's BEMM
> rules attach to steps."

## 1. Goals

- See the whole electrical system of a build on one page, on a phone: what feeds what, through
  which fuse, on which wire.
- Know, before buying wire, that every fuse protects its wire, no fuse blows in normal use, and no
  long run starves its load.
- The 120V side is safe on shore power and on the inverter: breakers, GFCI, a transfer switch when
  two sources feed the same outlets, and a shore feeder sized for its inlet.
- One Safety group with every life-safety check of the build, each with its source.
- Safety rules show up on the step where they matter, with a link to where they come from.
- The shopping list buys what the diagram and the safety kit need, so nothing on paper is missing
  in the van.

## 2. Non-goals

- **Not an inspection or a certificate.** The app says what a published rule asks and whether the
  plan meets it. It never says a build "passes code" (§4.1).
- No automatic wire sizing: checks say which run needs a thicker wire; modules keep choosing wires
  (open question 2).
- No editing of fuse sizes or wires on the diagram. It is drawn from the build; change the build.
- No 24 V or 48 V systems, generators or battery heaters. Wire colours and
  terminal-by-terminal diagrams are in [build-how-to.md](build-how-to.md).
- No propane locker module and no new hot water options: that is #168. This plan only checks and
  states the rules when a build carries propane.
- No weight or payload checks (#94), no seat crash testing (it stays "ask the maker").
- No rules for Sprinter or ProMaster vans beyond the general ones: their makers' manuals aren't read
  yet (#76).

## 3. What exists today

| Area | Today | File |
|---|---|---|
| Runs | Every powered fixture with a `cable` gets a home run from the electrical bay (ADR-0007): `Run` with `system` (`dc`, `main`, `ac`, `spk`), catalog `item` (the wire), path and `ft` (path plus tails). Plus `run-main`, the 2 AWG pair to the driver seat base. The family build has 18 `dc` (the PV pair among them), 2 `main`, 3 `ac` and 6 speaker runs. | `src/modules/electrical.ts`, `src/modules/route.ts`, `src/engine/compose.ts` |
| Fixtures | `Fixture` has `system`, `cable`, `fitting`. No current and no fuse; some notes say "Fuse 15 A at the bay". | `src/engine/types.ts`, every module |
| Loads | `Load` (`watts`, `hoursPerDay`) for the energy budget: average watts, not the current a fuse must carry. Ids only sometimes match fixture ids. | `src/engine/energy.ts`, modules |
| Bay kit | Battery bank, 300 A class T fuse, battery switch, shunt, two busbars, a 12-circuit blade fuse block, DC-DC charger, inverter or inverter-charger, 30 A shore charger. 2/0 cable. | `src/modules/power.ts` |
| Solar | Panels, PV pair in 10 AWG, a PV breaker (60 A Blue Sea, or a 250 V DIN breaker above 48 V), MPPT controller, "a 40/60/100 A fuse" on its output in the step text. | `src/modules/solar.ts` |
| Air conditioner | 12V: 4 AWG pair and an 80 A ANL fuse. 120V: a 12/3 run and a shore inlet. | `src/modules/climate.ts` |
| Fuse sizes | Only in step text: "15 A on 14 AWG, 30 A on 10 AWG" (`power-connect`). | `src/modules/power.ts` |
| Electrical checks | `inverter-current` (BMS amps against the inverter), `inverter-outlets` (120V outlets with no inverter), `bay-fit`, `solar-controller`, `station-*`, energy checks. Nothing about wire, fuses or voltage drop. | `power.ts`, `solar.ts`, `energy.ts` |
| Ford's rules | `VanManual.rules` (step, text, page) are added to their steps as an instruction ending "(Ford BEMM 12/2020, p. 78.)"; no-drill zones over the fuel tank; check `no-drill-floor`. CCP2 is in rule text only. | `src/vans/fordTransitManual.ts`, `src/engine/manual.ts`, `docs/vans/transit-ford-manuals.md` |
| Safety today | A CO alarm when a fuel burner is in (`heat.ts` `coAlarm`, check `co-<step>`); a propane and CO alarm with a propane water heater or a built-in cooktop; `propane-locker` warns "not drawn yet"; `belted-seats` and `bench-crash` (warns, names FMVSS 207, 209, 210) on the folding bench; `heater-exhaust`; `tank-straps` (20 g); battery straps in `power-mount`; post feet and bench holes "checked from underneath". | `heat.ts`, `hotwater.ts`, `galley.ts`, `seats.ts`, `water.ts`, `power.ts`, `bunk.ts` |
| Not in any build | Smoke alarm, fire extinguisher, a guard on the upper bunk, a 120V breaker panel, GFCI outlets, a transfer switch, the inverter's DC fuse, the fuse block's feed fuse. | |
| How checks show | `Check` (`id`, `label`, `value`, `status`, `detail`), no group, no source. Setup's Checks fold (problems first, passing ones folded), the Drawings page's side panel, the print binder's "Read first" (PB-02, #157). | `src/pages/SetupPage.tsx`, `src/pages/DrawingsPage.tsx` |
| Runs elsewhere | The Build page draws runs in 3D by system; the binder prints them as tables (PB-06, #161). No diagram anywhere. | `src/pages/BuildPage.tsx`, `docs/specs/print-binder.md` §3.3 |

Found while reading, and planned here (§11):

| Finding | Where |
|---|---|
| The 120V outlets run from the inverter with no breaker panel and no GFCI. | `power.ts`, `wire-12-3` fixtures in `bunk.ts`, `galley.ts`, `underbed.ts` |
| With shore power and a separate inverter, nothing keeps the two sources apart: no transfer switch. | `power.ts` (`shore` and `inverter`, not combined) |
| The 30 A shore inlet is wired with 12/3, which is 20 A wire. | `power.ts`, `climate.ts` `shore` fixtures |
| The inverter's DC fuse and cable, the fuse block's feed fuse and the MPPT's output fuse are in the step text but not on the shopping list. | `power.ts`, `solar.ts` |
| A 60 A PV breaker on 10 AWG PV wire: fine for a current-limited panel string (§4.3), but nothing says why. | `solar.ts` |
| The upper bunk has no rail on its open side. | `bunk.ts` |

Found and not planned here: the bunk's 120V outlet `ac-bed` is counted in the energy budget as a 3 W
reading light (`bunk.ts` maps every fixture that isn't USB to "Reading lights"). Filed as
#212.

## 4. The rules and their sources

### 4.1 Which source for what

| Part of the build | Judged by | Why |
|---|---|---|
| 12 V wiring (house battery, fuses, branches, charging) | ABYC E-11, *AC and DC Electrical Systems on Boats*, through the makers' public guides that apply it (Blue Sea Systems, Ancor, Victron) | The standard van builders and the DC parts' makers (Blue Sea, Victron, Ancor) design to. NEC has no 12 V branch-circuit tables. |
| 120 V wiring (inverter, shore, outlets) | NFPA 70 (NEC), Article 551 *Recreational Vehicles* and the general rules it points to | The code for 120 V in an RV. |
| PV wiring | NEC Article 690 | The only published rule for PV conductors. |
| Life safety (alarms, extinguisher, ways out, propane) | NFPA 1192, *Standard on Recreational Vehicles* | What RV makers build to. A van conversion isn't certified to it, but it is the closest published rule. |
| Seats and belts | FMVSS 207, 208, 209, 210, 225 (49 CFR 571) | Federal rules for vehicle seats, belts and anchors. |
| Upper bunk guard | 16 CFR 1513 (CPSC, bunk beds) | The federal rule for home bunk beds; no RV rule covers bunks (NFPA 1192 leaves bunks out of its loft rules). |
| The van itself | Ford BEMM (already in the app) | The maker's own rules. |
| A product | Its maker's manual | Fuse sizes, mounting, alarm heights, replacement intervals. |

Standards are copyrighted. The app cites them by name and section and says in its own words what
they ask; it never copies their text or tables. Where a number comes from a standard's table, the
`ref` points at a public page that reproduces or applies it (a maker's guide), as ADR-0010 asks.
Every message is worded as "ABYC E-11 asks for…", never "this passes".

### 4.2 Sources found

Read between 2026-12-02 and 2026-12-04. "Read" means the number was read on the fetched page;
"snippet" means it was only seen in a search result, and its task reads it before using it.

**Electrical.** The current editions (ABYC E-11 2025, E-13 2025, A-31 2025, NEC 2023) are behind
paywalls. The full public texts are older: ABYC E-11 of 2003 (Public.Resource.Org) and the NEC of
2017 (Public.Resource.Org). Section numbers below are from the edition named; they move between
editions. Each cite in the app names its edition.

| Id | Source | Section | What it asks | URL | Read |
|---|---|---|---|---|---|
| A-FUSE7 | ABYC E-11 (2003) | 11.12.1.2 and exceptions 2, 3 (2008 ed.: 11.10.1.1.1) | A fuse within 7" of where a conductor connects to its source; up to 72" if the conductor starts at a battery terminal and is sheathed all the way; 40" if sheathed from another source | https://law.resource.org/pub/us/cfr/ibr/inc/ansi/abyc.e-11.2003.pdf, https://www.paneltronics.com/images/technical/E11Excerpts.pdf | read |
| A-OCP | ABYC E-11 (2003) | 11.12.1.4, 11.12.1.5.2 | A DC fuse at most 150% of its wire's ampacity (Table IV) | same | read |
| V-FUSE | Victron, *Wiring Unlimited* (rev 04) | p. 34, §4.6 | A fuse matches the load's rating or the cable's, whichever is lower | https://www.victronenergy.com/upload/documents/Wiring-Unlimited.pdf | read |
| A-AMP | ABYC E-11 (2003 Table IV; 2008 Tables VI-A, VI-B); 33 CFR 183.425 Table 5 | tables | Ampacity by gauge and insulation temperature; up to three conductors bundled, sheathed or in conduit take 70% of the free-air value. 105 °C insulation, outside engine spaces, free air: 16 AWG 25 A, 14 AWG 35 A, 12 AWG 45 A, 10 AWG 60 A, 8 AWG 80 A, 6 AWG 120 A, 4 AWG 160 A, 2 AWG 210 A, 1/0 285 A, 2/0 330 A | same as A-FUSE7; https://www.law.cornell.edu/cfr/text/33/183.425 | read |
| A-DROP | ABYC E-11 (2003) | 11.16.1.2.7–11.16.1.2.9, Tables X and XI (2008 ed.: 11.14.2.6, 11.14.2.7.1) | 3% drop for main feeders, electronics, blowers and navigation lights; 10% for other lighting and circuits where drop isn't critical; length is the round trip; when ampacity and drop disagree, the larger wire | same as A-FUSE7; https://abycinc.org/what-is-voltage-drop | read |
| V-DROP | Victron, *Wiring Unlimited* | pp. 9–10, 23 | Count both cables; Victron aims for at most 2.5% | as V-FUSE | read |
| N-RES | NFPA 70 (2017) | Chapter 9, Table 8 | DC resistance at 75 °C, ohms per 1,000 ft, stranded copper, coated (tinned): 16 AWG 5.29, 14 AWG 3.26, 12 AWG 2.05, 10 AWG 1.29, 8 AWG 0.809, 6 AWG 0.510, 4 AWG 0.321, 2 AWG 0.201, 1/0 0.127, 2/0 0.101 | https://archive.org/details/gov.law.nfpa.nec.2017 | read (scanned text: WS-02 proof-reads each cell on the page image) |
| N-SMALL | NFPA 70 (2017) | 240.4(D) | Copper 14 AWG at most 15 A, 12 AWG 20 A, 10 AWG 30 A | same | read |
| N-125 | NFPA 70 (2017) | 210.20(A), 210.19(A)(1) | Breaker or fuse at least the non-continuous load plus 125% of the continuous load | same | read |
| N-VD | NFPA 70 (2017) | 210.19(A) Informational Note 4 | Advice: at most 3% drop on a branch circuit, 5% with the feeder | same | read |
| N-551 | NFPA 70 (2017) | 551.32, 551.33, 551.30(C), 551.41(C), 551.42(C), 551.44(C), 551.46 | Inverters listed for RV use; shore power and another 120 V source never connected to the van's circuits at the same time; batteries secured against vibration and road shock; GFCI on 15 and 20 A receptacles near a sink, in the bathroom and outside; two to five branch circuits take a 30 A supply; the inlet within 15 ft of the rear on the left (road) side | same | read |
| A-XFER | ABYC E-11 (2003) | 11.5.3.7, 11.5.3.7.1, 11.5.3.7.2 | No circuit fed by two sources at once; the switch opens every conductor, neutral too, before closing the other source; one place to disconnect all sources | as A-FUSE7 | read |
| A-31 | ABYC A-31, as quoted by Panbo | 31.6.7.1.3 | An inverter-charger bonds neutral to ground only while it is the source | https://panbo.com/gfci-and-elci-breakers-can-be-confounding-but-heed-their-warning/ | read (a quote) |
| A-SW | ABYC E-11 (2003) | 11.7.1.2.1–11.7.1.2.3 | A battery switch in the positive conductor, readily reached, close to the battery, rated for the main fuse or cable | as A-FUSE7 | read |
| A-BATT | ABYC E-10 7.4 and E-13 (as described by ABYC staff); 33 CFR 183.420(a) | as named | A battery moves at most 1" under a pull (33 CFR: 90 lb or twice its weight, whichever is less); E-13 adds the maker's instructions and a BMS | https://tradeonlytoday.com/industry-news/lithium-ion-batteries-are-coming-of-age, https://www.law.cornell.edu/cfr/text/33/183.420, https://panbo.com/abyc-ratifies-e-13-their-first-lithium-battery-standard/ | read (secondary for E-10 and E-13) |
| V-AIC | Victron, *Wiring Unlimited* | p. 36, §4.6.1 | At least one fuse on the battery has an interrupt rating at or above the bank's short-circuit current: why the main fuse is class T | as V-FUSE | read |
| N-PV | NFPA 70, 690.8 (via IAEI) | 690.8(A), (B) | PV conductors carry 125% of the panels' short-circuit current, then 125% again for continuous duty: 156% | https://iaeimagazine.org/columns/photovoltaic/dealing-with-currents-in-pv-systems-just-a-little-more-math/ | snippet |
| L-ATO | Littelfuse ATO 287 series | datasheet | Blade fuses from 1 A to 40 A; the exact list of sizes is read from the datasheet in WS-02 | https://littelfuse.com/products/fuses/automotive-aftermarket-products/blade-fuses/ato.aspx | snippet |
| B-5026 | Blue Sea 5026 fuse block | catalog `Spec` | 30 A per circuit, 100 A per block | the `fuse-block` row in `data/catalog.csv` | read (catalog) |
| F-CCP | Ford BEMM 12/2020 | pp. 73, 78–79, 130–131 | CCP2, 175 A, on the driver's seat pedestal; a house battery charges through CCP2; the van stays above 13.0 V | already in `docs/vans/transit-ford-manuals.md` | read |

**Safety.** NFPA 1192 section numbers are from the 2021 edition, as reprinted in NFPA's own
public-input report for the next edition (read). That report shows chapter 6 being renumbered (6.2
escape, 6.3 detection, 6.4 extinguishers); the 2026 edition is current (ANSI webstore, snippet).
WS-08 checks the numbers against NFPA's free online access and cites the edition it read.

| Id | Source | Section | What it asks | URL | Read |
|---|---|---|---|---|---|
| N-SMOKE | NFPA 1192 (2021) | 6.1.1.1, 6.1.1.3, 6.1.1.4 | At least one battery-operated smoke alarm, listed for RVs (UL 217), installed per its listing, not in a separate sleeping area | https://docinfofiles.nfpa.org/files/AboutTheCodes/1192/1192_A2025_REC_AAA_PIResponses.pdf | read |
| N-CO | NFPA 1192 (2021) | 6.1.2 | Every RV has a CO alarm listed for RVs (UL 2034 or CSA 6.19) | same | read |
| N-LP | NFPA 1192 (2021) | 6.1.3.1 | An RV with a propane appliance and an electrical system has a propane detector (UL 1484) | same | read |
| N-EXT | NFPA 1192 (2021) | 6.2.1.1–6.2.1.3 | A listed extinguisher within 24" of the main door; at least 1-A:10-B:C when there is fuel-burning equipment other than the engine, or a 120 V system | same | read |
| N-ESC | NFPA 1192 (2021) | 6.4.1.1–6.4.1.4, 6.4.2, 6.4.4, 6.4.5 | A main way out (a door) and a second one; each sleeping area has two ways out; a clear path at least 13" wide; the second way out is a door, window or roof hatch, its bottom at most 36" above the floor or a surface that holds 300 lb, opened with no key or tool and at most 20 lb of force; a window or hatch passes a 24" x 17" ellipse, a door is at least 18" wide and 48" tall | same | read |
| N-LOFT | NFPA 1192 (2021) | 3.3.36 | The loft rules (guardrails) exclude bunk beds | same | read |
| N-LPC | NFPA 1192 (2021) | 5.2.5.1, 5.2.5.3, 5.2.6.2, 5.2.7.1, 5.2.9 | No propane cylinder inside the living space; cylinders in a compartment sealed from the inside, not on the roof; vents at the top and flush with the floor of the compartment, each at least 0.5 sq in per 7 lb of propane; cylinders held against 8 times their full weight | same | read |
| N-EXH | NFPA 1192 (2021) | 6.6.2.4, 6.6.3.2 | No opening into the living area within 6" of a combustion exhaust outlet; every hole through the floor for pipes or wires is filled or sealed | same | read |
| F-207 | FMVSS 207 | S4.2 | Seats and their anchors hold 20 times the seat's weight, forward and back | https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.207 | read (Cornell copy) |
| F-208 | FMVSS 208 | S4.2.3 | Occupant crash protection for vehicles of 8,501 to 10,000 lb GVWR | https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.208 | read (Cornell copy) |
| F-209 | FMVSS 209 | S1 | Requirements for seat belt assemblies | https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.209 | read (Cornell copy) |
| F-210 | FMVSS 210 | S4.2.2 | Lap-and-shoulder belt anchors hold 3,000 lb on the lap part and 3,000 lb on the shoulder part at once | https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.210 | read (Cornell copy) |
| F-225 | FMVSS 225 | S2 | Child seat anchors (LATCH), for trucks and MPVs of 8,500 lb GVWR or less | https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.225 | read (Cornell copy) |
| F-302 | FMVSS 302 | S4 | Burn rate of interior materials at most 102 mm (4") a minute | https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.302 | read (Cornell copy) |
| US-30122 | 49 U.S.C. 30122(b) | (b) | A business may not make a federally required safety device inoperative; an owner working on their own vehicle isn't covered by this ban (NHTSA letter) | https://www.law.cornell.edu/uscode/text/49/30122, https://www.nhtsa.gov/interpretations/23064rbm | read; NHTSA letter snippet |
| C-1513 | 16 CFR 1513.3 | 1513.3 | A bunk bed's upper bunk has guardrails whose top is at least 5" above the mattress | https://www.ecfr.gov/current/title-16/chapter-II/subchapter-C/part-1513/section-1513.3, https://www.cpsc.gov/Business--Manufacturing/Business-Education/Business-Guidance/Bunk-Beds | snippet |
| M-SMOKE | BRK/First Alert FG250RV manual | install | RV-approved (UL 217); on the ceiling at least 4" from a wall, or on a wall 4" to 12" below the ceiling; as far from fuel burners as possible; replace at 10 years | https://forestriverinc.com/files/Component-Manuals/Safety/BRK%20-%20Smoke%20Detector%20Model%20FG250RV%20User's%20Manual.pdf | read |
| M-CO | Atwood (Kidde) 900-0143-LPM manual | install | In an RV, mount on a wall (recommended) or ceiling; not within 5 ft of heating or cooking appliances; replace at 10 years | https://forestriverinc.com/files/Component-Manuals/Safety/Atwood%20-%20Carbon%20Monoxide%20Alarm%20Model%20900-0143-LPM,%20900-0140-LPM%20User%20Guide.pdf | read |
| M-LP | MTI Safe-T-Alert 35-741/742 manual | install | 12 V; 4" to 20" above the floor; not within 12" of opening windows, doors or vents; replace within 5 years; UL 1484 and UL 2034 | https://forestriverinc.com/files/Component-Manuals/Safety/Safe%20T%20Alert%20-%20LPCO%20Alarm%20Model%2035-741,%2035-742%20User's%20Manual.pdf | read |
| M-EXT | Kidde product pages | rating | Auto 10 is 10-B:C (made for vehicles); Basic 110 is 1-A:10-B:C | https://www.kidde.com/products/fire-extinguishers/auto-10-fire-extinguisher, https://kidde.com/home-safety/en/us/products/fire-safety/fire-extinguishers/for-home/fa110 | read |
| M-HEAT | Webasto Air Top 2000 STC installation manual (dealer copy) | 2.4.1, 2.5.1, 4 | Exhaust must not reach the inside through vents or windows; combustion air never from the cabin; floor openings sealed with the supplied seal | https://cdn.shopify.com/s/files/1/0713/6359/2382/files/webasto-airtop-2000-stc-installation-manual.pdf | read |
| M-LFP1 | Victron Lithium Smart battery manual | 4.4, 4.5.1, 4.7.3 | The battery can become a projectile in a crash: fix it down; 20 mm (3/4") of air on all four sides; fuse every connection; no charging below 5 °C | https://www.victronenergy.com/media/pg/Lithium_Battery_Smart/en/installation.html | read |
| M-LFP2 | LiTime LiFePO4 manual | install | Charge from 32 °F to 122 °F; secure in a tray or with straps; no sealed box without air; fuse close to the positive post | https://au.litime.com/pages/litime-12v-50ah-lifepo4-battery-use-manual | read |
| F-BEMM | Ford BEMM 12/2020 | pp. 51, 73, 78, 130–131, 141, 148, 162 | Already in the app (`docs/vans/transit-ford-manuals.md`) | https://www.fordpro.com/en-us/upfit/publications/ | read 2026-12-02 |

### 4.3 How the numbers are used

| Rule in the app | How | From |
|---|---|---|
| Ampacity of a wire | The A-AMP value for its gauge and its insulation's temperature (read from the catalog item's product page); a cable with two or three conductors in one jacket takes the bundled 70%; a single cable takes free air. Inside the van counts as "outside engine spaces". | A-AMP |
| Largest DC fuse on a wire (`maxFuse`, `use: 'dc'`) | The lower of its ampacity and, for 14, 12 and 10 AWG, 15, 20 and 30 A. ABYC allows up to 150% of ampacity; the app holds to 100%, as Victron advises, and the small-wire limits match today's step text. | A-OCP, V-FUSE, N-SMALL |
| Largest 120 V breaker on a wire (`use: 'ac'`) | 240.4(D): 12 AWG 20 A, 10 AWG 30 A. | N-SMALL |
| PV wire (`use: 'pv'`) | It must carry 156% of the panels' total short-circuit current. A breaker larger than the wire is a disconnect, not protection: the panels can't push more than their short-circuit current. | N-PV |
| Fuse for a load | The maker's fuse if its manual names one; else the smallest standard size at or above 125% of the draw. | N-125, V-FUSE, L-ATO |
| Voltage drop | Round trip, `2 × run.ft`, at the draw, with N-RES resistance (coated, 75 °C), against 12.8 V or 120 V. Limit 10% for lights only; 3% for everything else (feeders, motors, compressors, electronics, sockets, sensors). | A-DROP, N-RES |
| Main fuse | Class T (interrupt rating), on the battery's positive post or within 7" of it; up to 72" only if the cable is sheathed all the way. At most the 2/0 cable's `maxFuse`. | A-FUSE7, V-AIC |
| 120 V | A breaker per branch; GFCI where 551.41(C) asks (and the app makes every outlet GFCI, which covers it); never two sources on the outlets at once; the inlet's feeder sized for the inlet, the inlet on the driver side within 15 ft of the rear. | N-551, A-XFER |

### 4.4 Not found, so not used as fact

- The current editions' section numbers (ABYC E-11, E-13 and A-31 of 2025; NEC 2023). Cites name
  the edition that was read.
- ABYC A-31's own transfer-switch clause; E-11's rule (11.5.3.7) is used instead.
- The ampacity of the catalog's 2/0 welding cable: its insulation temperature isn't in the catalog
  row. WS-02 reads it on the product page; until then its ampacity is an `estimate` with a note.
- The fuse each inverter, DC-DC charger and solar controller asks for: read from each manual in
  WS-03 and WS-06, never guessed here.
- No public rule says whether anyone may ride in a bunk while driving; the RVIA state chart (2017,
  https://www.rvia.org/media/143) shows several states exempt RV living quarters from belt laws. The
  plan doesn't add a legal check; the belted-seats check counts belted seats against people who
  sleep in the van (§7.3).
- No height or distance for a diesel heater's exhaust from doors and windows in a maker's manual;
  NFPA 1192's 6" rule (N-EXH) and Webasto's "fumes can't get in" are what the check uses.
- No manual found that says a child seat must go only in a forward-facing vehicle seat.
- The 2026 text of NFPA 1192 (see the note above the safety table).

## 5. Circuits: the model

### 5.1 What a powered fixture says

```ts
// src/engine/types.ts
export interface Draw {
  /** current the circuit carries while the load runs flat out, amps at 12 V (or at 120 V for `ac`) */
  amps: number;
  source: 'spec' | 'estimate';
  /** manual or spec sheet page for a `spec` draw */
  ref?: string;
  note?: string;
  /** the fuse or breaker the maker names, if it names one */
  fuse?: number;
  /** voltage drop allowed, percent: 10 for lights, 3 for everything else (§4.3) */
  drop: 3 | 10;
}
export interface Fixture { /* … */ draw?: Draw }
```

- The module that adds a fixture knows what it powers, so it sets the draw (WS-03). Peak running
  current, not the daily average that `Load` holds for the energy budget.
- **Spare outlets.** A 120V outlet or a 12V socket with no appliance chosen (the `spare` draw) is
  judged at its socket's rating from its catalog row (`spec`, the row's link), or at the fuse the
  module picks for it when that is smaller. So a spare outlet never makes a thin wire look fine.
- A fixture with no draw is a bug: a test fails (WS-03).

### 5.2 Wires and fuses

`src/electrical/wire.ts` (WS-02) holds one row per catalog wire item:

| Item | Gauge | Conductors | Use | Today on |
|---|---|---|---|---|
| `wire-14-2` | 14 AWG | 2 | dc | lights, USB, fan, TV, sensors, head unit |
| `wire-10-2` | 10 AWG | 2 | dc | fridge, pump, 12V socket, heater, subwoofer |
| `wire-12-3` | 12 AWG | 3 | ac | 120V outlets, 120V air conditioner, shore inlet (to change, §11) |
| `wire-10-3` (new, WS-06) | 10 AWG | 3 | ac | the shore inlet run |
| `wire-2awg` | 2 AWG | 2 | dc | the charging pair to CCP2 |
| `cable-4awg` | 4 AWG | 2 | dc | the 12V air conditioner |
| `cable-2-0` | 2/0 | 2 | dc | battery, main fuse, switch, busbars, inverter |
| `amp-kit-8awg` | 8 AWG | 2 | dc | the amplifier |
| `wire-pv-10` | 10 AWG | 2 | pv | panels to the controller |

Each row carries resistance per 1,000 ft and ampacity as sourced values (§4.2), and `maxFuse` by the
rule for its use (§4.3). `src/electrical/fuses.ts` holds the standard sizes of each fuse family
(ATO/ATC blade, ANL, MRBF, class T) and of the breakers.

### 5.3 `circuits(project)`

A pure function in `src/electrical/circuits.ts` (WS-04), run by `compose` after every module's
`settle`. `Project.circuits` holds its result:

```ts
interface Branch {
  id: string;                 // the run id: what is written on both ends of the wire
  label: string;              // the fixture's label
  system: 'dc' | 'ac' | 'main' | 'pv';
  from: 'fuse-block' | 'busbar' | 'ac-panel' | 'ccp' | 'pv';
  wire: string;               // catalog item
  gauge: string;              // "14 AWG"
  oneWayFt: number;           // run.ft
  amps: number;               // the fixture's draw
  ampsSource: 'spec' | 'estimate';
  fuse: number;               // the maker's, or fuseFor(amps × 1.25)
  fuseFrom: 'maker' | 'sized';
  maxFuse: number;            // what the wire allows
  dropPct: number;            // at `amps`, round trip
  dropLimit: 3 | 10;
  step: string;               // the step that pulls it
}
interface OneLine {
  charging: { alternator?: Feed; solar?: Feed; shore?: Feed };   // CCP2 or the starter battery; MPPT; inlet
  battery?: { label: string; ah: number; bmsAmps: number; mainFuse: number; switch: boolean; shunt: boolean };
  feeders: Branch[];          // busbar to fuse block, inverter, DC-DC, MPPT, 12V air conditioner, amplifier
  dc: Branch[];               // the fuse block's circuits, in fuse block order
  ac?: { source: 'inverter' | 'inverter-charger' | 'shore' | 'none'; transfer: 'internal' | 'separate' | 'none'; panel: boolean; branches: Branch[] };
  notes: string[];            // "No battery picked yet: fuses are what to buy later."
}
```

- One-way length is `run.ft` (path plus 3 ft tails). Voltage drop uses the round trip, `2 × ft`, at
  the branch's `amps`, against 12.8 V (`VOLTS`) or 120 V.
- **Feeders** come from what the power, solar, climate and sound modules publish as `power` parts
  (WS-04): each with its rating, the fuse it has, its wire and length (the bay cables' lengths are
  the bay's own, `estimate` until a module draws them).
- **CCP2.** `VanManual.upfit` (new) holds the van maker's connection point: for the Transit, CCP2,
  175 A, on the driver's seat pedestal (BEMM pp. 130–131). The charging pair's branch starts there.
  A van with no `upfit` shows "the starter battery".

### 5.4 Nodes on the diagram

| Node | From | Shown with |
|---|---|---|
| CCP2 (or starter battery) | `VanManual.upfit` | 175 A, BEMM page, the input fuse at that end |
| DC-DC charger | power | its amps; input and output fuses |
| Solar | solar | panel watts, PV breaker, controller and its output fuse |
| Shore inlet | power or climate | inlet amps, the feeder wire, the charger or inverter-charger it feeds |
| Battery bank | power | Ah, BMS amps |
| Main fuse, switch, shunt | power | 300 A class T within the distance of §4.3 |
| Positive and negative busbars | power | what lands on each |
| Fuse block | power or station | block rating, feed fuse, every circuit |
| Inverter or inverter-charger | power | watts, DC fuse and cable; internal transfer switch for an inverter-charger |
| Transfer switch | §6 E-AC3 | only when shore and a separate inverter feed the same outlets |
| AC panel | §11 | main breaker and one breaker per 120V branch |

## 6. Electrical checks

All in group `electrical` (WS-05). One check per rule; its detail names the circuits that miss it.

| Id | Check | When | Ok / warn / fail | Sources |
|---|---|---|---|---|
| E-DC1 `fuse-protects-wire` | Every DC fuse at or under its wire's `maxFuse` | any DC branch or feeder | fail if any is over | A-OCP, A-AMP, V-FUSE, N-SMALL |
| E-DC2 `fuse-holds-load` | Every fuse at least 125% of its branch's draw | any branch | warn if any is under | N-125, V-FUSE |
| E-DC3 `voltage-drop` | Every branch within its drop limit | any branch | warn over the limit; the detail gives the wire that would fit | A-DROP, N-RES, V-DROP |
| E-DC4 `main-fuse` | The main fuse protects the battery cable and carries the inverter plus the fuse block | a battery bank | fail if the fuse is over the cable's `maxFuse`; warn if under the load | A-FUSE7, A-AMP, V-AIC |
| E-DC5 `fuse-block-total` | The circuits' draws together within the fuse block's rating, and the block's feed fuse within it | a fuse block | warn | B-5026 |
| E-DC6 `inverter-current` (existing id, widened) | BMS continuous amps cover the inverter at full power plus the DC draws | a battery bank | warn | battery maker (`BATTERY` in `power.ts`) |
| E-DC7 `charging-feed` | The DC-DC charger's input current within CCP2's 175 A; its input fuse within the 2 AWG pair's `maxFuse` and above its input current; the pair's drop within 3% | a DC-DC charger on a van with `upfit` | warn | F-CCP, A-OCP, A-DROP |
| E-PV1 `pv-wire` | PV wire carries 156% of the panels' short-circuit current; the PV breaker is a disconnect, and the detail says so when it is larger than the wire | solar | warn if the wire is too thin | N-PV |
| E-AC1 `ac-breakers` | Every 120V branch has a breaker at or under its wire's rating | any `ac` branch with a source | fail if no panel; fail if over | N-SMALL, N-551 |
| E-AC2 `gfci` | Every 120V receptacle near the sink, in the bathroom or for use outside is GFCI protected (the app buys GFCI for every outlet, which covers it) | any 120V outlet | warn | N-551 (551.41(C)) |
| E-AC3 `transfer-switch` | Shore power and an inverter never feed the outlets at once: an inverter-charger (internal transfer) or a separate transfer switch | shore power and an inverter | fail if neither | N-551 (551.33), A-XFER, A-31; the MultiPlus catalog `Spec` ("50A transfer switch") |
| E-AC4 `shore-inlet` | The inlet's run is sized for the inlet (a 30 A inlet on 10 AWG, protected by the panel's main breaker), and the inlet is on the driver (road) side within 15 ft of the rear | a shore inlet | fail if the wire is thinner; warn on the place | N-SMALL, N-551 (551.42(C), 551.44(C), 551.46) |
| E-AC5 `inverter-load` | The 120V loads that can run together fit the inverter's continuous watts | an inverter and `ac` draws | warn | the inverter's catalog `Spec` |

The existing `inverter-outlets` stays and moves to group `electrical`.

## 7. Safety

### 7.1 How safety rules attach to steps

Like Ford's rules. A `SafetyRule` (`src/safety/rules.ts`, WS-08) has a `step`, a `when` (a test on
what the build has: "carries propane", "has a lifting bunk", "drills the floor"), its text and its
cites:

```ts
interface SafetyRule {
  id: string;
  step: string;
  when: (b: BuildFacts) => boolean;   // facts read from the composed build, never module ids alone
  text: string;                       // plain words, the app's own
  cite: Cite[];
  show?: string[];
}
```

`applySafety` runs in `compose` right after `applyManual` and adds each rule whose step is in the
build and whose `when` holds, as an instruction with `cite` set. Unlike Ford's rules, the source
isn't in the text: the Build page shows it as a link after the text, and the voice doesn't read it
(§8.4). Ford's rules keep their text as it is (their voice clips are recorded).

### 7.2 The safety kit

Every build gets, from the engine (not a slot, so no build can leave it out):

| Part | Where | Step | Catalog (WS-06) |
|---|---|---|---|
| `smoke-alarm` | On the ceiling over the aisle, at least 4" from a wall (M-SMOKE), as far from the galley and the heater as the van allows | `safety-kit` | 10-year sealed, RV-approved (UL 217) |
| `co-alarm` | On the wall in the sleeping area (M-CO), as `coAlarm` places it today, at least 5 ft from the heater and the galley where the van allows | `safety-kit`, or the heater's step if there is one (no change for heater builds) | the existing `co-alarm` row |
| `extinguisher` | Within 24" of the sliding door opening, on a bracket (N-EXT) | `safety-kit` | 1-A:10-B:C |
| `lp-alarm` | Only with propane; 4" to 20" above the floor (M-LP), as today | as today | the existing `lp-co-alarm` row |

- `safety-kit`: finish phase, order 85, after the load tests and before `shakedown` (90). "Fit the
  alarms and the extinguisher; test each alarm; show everyone the two ways out of each bed."
- The CO alarm moves from `heat.ts` to `src/safety/` and is bought once, whatever burns fuel (as
  today). With no fuel burner it is still bought: NFPA 1192 asks for one in every RV (N-CO), and
  the van has an engine. Open question 1.

### 7.3 Safety checks

Group `safety`. Existing checks keep their ids.

| Id | Check | When | Ok / warn / fail | Sources |
|---|---|---|---|---|
| `smoke-alarm` (new) | A smoke alarm, in the kit | always | ok (always bought) | N-SMOKE, M-SMOKE |
| `co-alarm` (replaces `co-<step>`) | A CO alarm, at least 5 ft from the heater and the galley where the van allows | always (open question 1) | ok; warn if it can't be 5 ft away | N-CO, M-CO |
| `lp-alarm` (from `lp-co-alarm`) | A propane detector, low on the wall | the build carries propane | ok when bought, fail if propane and none | N-LP, M-LP |
| `extinguisher` (new) | A 1-A:10-B:C extinguisher within 24" of the sliding door | always | ok | N-EXT, M-EXT |
| `belted-seats` (existing) | Belted seats at least as many as the people who sleep in it | a bed module | fail if fewer. Seats come from `ModuleDef.seats` and people from `sleeps`; with no bench module the count is the two front seats, and the detail says to count a factory bench's belts if the van has one (#113) | F-207, F-208, F-209, F-210 |
| `bench-crash` (existing) | The bench's maker documents its crash tests | a bench module that doesn't name them | warn (as today) | F-207, F-209, F-210, F-225 |
| `bed-exits` (new) | Each bed has two ways out: the sliding door, and the rear doors or a window or roof hatch; the aisle from the bed to the sliding door at least 13" wide, measured on the composed solids | a bed | warn if a bed has one way out or the aisle is narrower. The rear doors count as a way out; the detail asks to confirm on the van that they open from inside, because no Ford document read says so | N-ESC |
| `bunk-guard` (new) | The upper bunk's open side has a guard whose top is at least 5" above the mattress | a bunk | warn if none (today: none; open question 3) | C-1513 (home bunk beds; N-LOFT says RV rules don't cover bunks) |
| `propane-locker` (existing) | Propane outside the living space, in a compartment sealed from the inside and vented top and bottom to outside | the build carries propane | warn until a locker module exists (#168) | N-LPC |
| `heater-exhaust` (existing, moves group) | The exhaust ends away from doors, windows and the heater's own intake | a fuel heater | as today, plus the 6" rule in the detail | N-EXH, M-HEAT |
| `battery-secured` (new) | Batteries strapped in a tray fixed to the floor, with air around them, and fused at the positive post | a battery bank | ok when the tray, straps and main fuse are in the build; warn otherwise | M-LFP1, M-LFP2, A-BATT, N-551 (551.30(C)) |
| `no-drill-floor` (existing, moves group) | Floor holes clear of the fuel tank, or drilled with Ford's care | holes | as today | F-BEMM p. 148 |
| `floor-holes-sealed` (new) | Every hole through the floor is sealed and, for bolts, has a steel plate underneath | holes | ok when every hole's step buys sealant and plates; warn otherwise | N-EXH 6.6.3.2, F-BEMM p. 162 |
| `tank-restraint` (replaces `tank-straps`, moves group) | Water tanks held for a hard stop | tanks | as today | as today |

### 7.4 Safety rules on steps

| Rule | Step | When | What it says (in short) | Cites |
|---|---|---|---|---|
| `lfp-mount` | `power-mount` | a battery bank | Strap each battery in its tray so it can't move in a crash; leave 3/4" of air on every side; no sealed box. | M-LFP1, M-LFP2 |
| `lfp-cold` | `power-connect` | a battery bank | LiFePO4 must not charge below freezing; check the BMS cuts charging in the cold, or keep the bay warm. | M-LFP1, M-LFP2 |
| `main-fuse-close` | `power-connect` | a battery bank | The main fuse goes on the battery's positive post, within 7" (72" only if the cable is sheathed all the way); the battery switch next to it, where you can reach it. | A-FUSE7, A-SW, V-AIC |
| `ac-panel` | `power-connect` | 120V branches | Each 120V run lands on its own breaker; outlets are GFCI; the inverter is one listed for RV use. | N-SMALL, N-551 |
| `transfer` | `power-connect` | shore and an inverter | Shore power and the inverter meet only in the transfer switch or the inverter-charger, which switches neutral too; neutral and ground are bonded only at the source in use. | N-551 (551.33), A-XFER, A-31 |
| `alarm-test` | `safety-kit` | always | Press test every alarm monthly; write the replace-by date on each (smoke 10 years, CO 10 years, propane 5 years). | M-SMOKE, M-CO, M-LP |
| `two-ways-out` | `safety-kit` | a bed | Show everyone, the kids too, how to open the sliding door and the rear doors from inside in the dark; keep the aisle clear at night. | N-ESC |
| `lp-low` | the propane appliance's step | propane | The propane detector goes 4" to 20" off the floor, near the appliance, not within 12" of a door or window. | M-LP |
| `lp-locker` | the propane appliance's step | propane | The cylinder never rides inside the living space; it goes in a locker sealed from the inside and vented at its floor to the outside. | N-LPC |
| `exhaust-6in` | `heater-holes`, `combi-holes` | a fuel heater | Nothing that opens into the van within 6" of the exhaust outlet; seal every hole through the floor. | N-EXH, M-HEAT |
| `bench-docs` | `bench` | a bench module | Keep the bench maker's test documents for the seat, belts and anchors with the van's papers. | F-207, F-209, F-210 |
| `holes-from-below` | every step that drills through the floor (`holeSteps`) | the step exists | Look underneath before opening any hole; seal every hole and put a steel plate under every bolt. (The steps already say the first part; this adds the source.) | F-BEMM pp. 148, 162; N-EXH |

## 8. Check groups and sources on screen

### 8.1 Types

```ts
// src/engine/types.ts
export interface Cite {
  /** "NFPA 1192", "ABYC E-11", "Ford BEMM 12/2020", "MTI 35-741 manual" */
  name: string;
  /** "6.1.2", "p. 148" */
  section?: string;
  url: string;
}
export const CHECK_GROUPS = [
  { id: 'safety', name: 'Safety' },
  { id: 'electrical', name: 'Electrical' },
  { id: 'fit', name: 'Fit and comfort' },
] as const;
export type CheckGroupId = (typeof CHECK_GROUPS)[number]['id'];
export interface Check { /* … */ group?: CheckGroupId; sources?: Cite[] }
export interface HowStep { /* … */ cite?: Cite[] }
```

A check with no group is `fit`. Energy checks (`energy-day`, `energy-days`, `ac-battery`) are `fit`:
they are about comfort, not danger.

### 8.2 Existing checks that change group (WS-01)

| Group | Check ids |
|---|---|
| `safety` | `belted-seats`, `bench-crash`, `co-*`, `lp-co-alarm`, `propane-locker`, `heater-exhaust`, `no-drill-floor`, `tank-restraint` |
| `electrical` | `inverter-current`, `inverter-outlets`, `solar-controller`, `solar-battery`, `station-solar`, `station-ac`, `heater-amps`, `sound-source`, `bay-fit` |

### 8.3 Setup and Drawings

The Checks fold on Setup and the Drawings page's side panel use one component:

```
┌──────────────────────────────────────┐
│ Checks                            ▾  │
│ Checked against the rules named on   │
│ each line. Not an inspection.        │
│ Safety · 2 warnings                  │
│ ● Upper bunk guard       none        │
│   The bunk's open side has no rail…  │
│   16 CFR 1513.3 ↗                    │  44 px tap area
│ ● Bench crash test     ask the maker │
│   …  FMVSS 207 ↗  FMVSS 210 ↗        │
│ ▸ 9 safety checks pass               │
│ Electrical · all pass                │
│ ▸ 12 electrical checks pass          │
│ Fit and comfort · 3 warnings         │
│ …                                    │
└──────────────────────────────────────┘
```

- Groups in `CHECK_GROUPS` order; inside a group, fail then warn, then the passing ones folded.
- Each source is a link that opens in a new tab: name and section ("NFPA 1192 6.1.2 ↗"), 44 px tall
  on phones.
- The fold's summary line gives each group's worst status ("Safety: 2 warnings · Electrical: all
  pass · Fit: 3 warnings"). The top bar's failing-count badge is unchanged.

### 8.4 The Build page

- An instruction with `cite` shows a small tag ("Safety" for `src/safety/` rules) and its sources as
  links after the text, on their own line on phones.
- The voice reads `text` only. New rule texts need clips (#85); until then they show without a
  voice, as new steps do today.
- Clicking a source doesn't change the step or the 3D.

## 9. The Wiring page

A new page, `#wiring`, "Wiring". On desktop it is a tab after Drawings; on phones it is in More
(MW-02, #128). It is its own lazy chunk (ADR-0019) and never loads three.js.

**The diagram is HTML and CSS, not a picture** (ADR-0023): boxes for parts, CSS borders for the
wires, text at the page's normal size. It reflows to any width, stays readable on a phone, prints,
and a screen reader reads it as nested lists. It is not a scale drawing, so the `src/draw/`
primitives and inches don't apply.

### 9.1 On a phone, 390 px

```
┌──────────────────────────────────────┐
│ Wiring                               │
│ Family of four, Transit 148          │
│ [ 12 V ][ Charging ][ 120 V ]        │  44 px segments; all three sections stack below
│ Electrical checks: all pass ›        │  links to Setup's Checks fold
│ Checked against the rules named on   │
│ each line. Not an inspection.        │
│                                      │
│ 12 V                                 │
│ ┌ 300 Ah LiFePO4 · BMS 200 A ──────┐ │
│ │ Class T 300 A · switch · shunt   │ │
│ └ Positive busbar ─────────────────┘ │
│  │                                   │
│  ├─[80 A]─ Air conditioner        ✓  │  feeders first
│  │   4 AWG · 2 × 21 ft · 30 A · 2.1% │  (numbers on this mock are made up)
│  ├─[125 A]─ Inverter 1,000 W      ✓  │
│  ├─[60 A]─ Fuse block             ✓  │
│  │   ├─[15 A]─ Roof fan           ✓  │
│  │   │   14 AWG · 2 × 20 ft · 1.5 A  │
│  │   │   0.9% of 3%                  │
│  │   ├─[20 A]─ Fridge             ✓  │
│  │   │   10 AWG · 2 × 18 ft · 5 A …  │
│  │   └─ … 15 more                    │
│                                      │
│ Charging                             │
│  CCP2 175 A (Ford BEMM p. 130)       │
│   ─[80 A]─ 2 AWG · 2 × 21 ft ─       │
│   DC-DC 50 A → positive busbar       │
│  Solar 300 W → 60 A breaker → MPPT   │
│   → [40 A] → busbar                  │
│                                      │
│ 120 V                                │
│  Inverter → panel, 15 A main         │
│   ├─[20 A GFCI]─ Outlet, galley   ✓  │
│   ├─[20 A GFCI]─ Outlet, bed      ✓  │
│   └─[20 A GFCI]─ Outlet, rear     ✓  │
└──────────────────────────────────────┘
```

- One column. The tree's lines are a left border; each branch is a row with the fuse first, the
  name, the status pip, and a second line with wire, length (`2 × 20 ft` is the round trip), amps
  and drop against its limit. No row is wider than the screen; long names wrap.
- Tap a row to open it: what to write on both ends (the run id and label), from and to, the step
  that pulls it (link to `#build/<step>`), the draw's source (or "estimate"), and the limits used,
  with their sources.
- A row that misses a rule shows the pip and the reason in its second line ("10% drop: use 10 AWG").
- The segments jump to a section; all three are on the page, so it scrolls and prints whole.

### 9.2 On a desktop

Two columns: 12 V on the left, Charging above 120 V on the right. The same rows and the same
open/close. No horizontal scroll at 1,024 px.

### 9.3 Builds without parts of it

- No electrical rough-in: "No wiring in this build. Pick Electrical rough-in on Setup."
- Rough-in but no power system: the 12 V branches with the fuses to buy later, and "No battery
  picked yet" where the battery goes.
- A power station: the station in the battery's place, its 12 V port feeding the fuse block.
- No 120 V branches: no 120 V section. 120 V branches and no inverter or shore: the branches,
  marked "spare until an inverter or shore power is added" (the `inverter-outlets` check).

### 9.4 Read-only and shared builds

Shared and gallery builds show their diagram like every other page. Nothing on the page edits the
build.

## 10. Print binder

After the binder lands (epic #167): a "Wiring diagram" section after "Wiring and plumbing runs"
(PB-06, #161), printing the page's HTML with a ☐ per circuit for "fuse fitted", and a "Safety"
section with the kit, the Safety checks and every safety rule with its step number and source.
The cover's "Read first" groups its checks like Setup. Cited instructions print their sources as
text (WS-11).

## 11. What it changes in the builds

### 11.1 Parts the modules start buying (WS-07)

| Part | When | Module |
|---|---|---|
| 120V AC panel, a main breaker and one branch breaker per 120V run | 120V branches and an inverter or shore power | power |
| GFCI receptacle in place of the plain `ac-outlet` | every 120V outlet | the outlet's module |
| 30 A automatic transfer switch | shore power and a separate inverter | power |
| Inverter DC fuse and holder, and its cable, sized from the inverter's manual | an inverter or inverter-charger | power |
| Fuse block feed fuse and holder | a fuse block on a battery bank | power |
| MPPT output fuse and holder, the size the step names today | solar with a controller | solar |
| `wire-10-3` for the shore inlet run | a shore inlet | power, climate |
| Smoke alarm, extinguisher | always | safety kit (WS-08) |

Every price comes from a catalog row researched in WS-06 (ADR-0008); none is written here. WS-07
and WS-08 state the family build's total before and after.

### 11.2 The family build, expected

From the composed family build on 2026-12-04: 17 DC branches on the fuse block (13 on 14 AWG,
including the two tank sensors; 4 on 10 AWG: fridge, pump, heater, rear 12V socket), the PV pair on
10 AWG, 3 120V branches on 12/3 from a 1,000 W inverter with no shore power,
the 12V air conditioner on 4 AWG, and the charging pair on 2 AWG to CCP2. Expected after WS-07 and
WS-08: an AC panel and three GFCI outlets added; no transfer switch (no shore); the smoke alarm and
extinguisher added; `bunk-guard` warns until the owner answers open question 3. Voltage drop and
fuse results are stated in WS-05's PR from real draws, not guessed here.

## 12. Budgets

- **Size (ADR-0019).** The whole plan adds at most 6 KB gzip to the shell (types, `src/electrical/`
  and `src/safety/` logic, catalog rows, the check list component). The Wiring page is a lazy
  chunk of at most 15 KB gzip. Each task pastes the size table before and after; a task that would
  pass its line asks the owner in its PR.
- **Compose time.** `circuits` and `applySafety` are linear in runs and steps; `compose` of the
  family build stays within 10% of today's time (measured in WS-04 and WS-08, numbers in the PR).
  Setup composes about one build per option (`whatIf`), so this matters on phones.
- **Phones.** Every UI change is checked at 390 px (`npm run shots`, the `-phone.png` shots).

## 13. Analytics and privacy

- No build contents: no wire sizes, fuse sizes, circuit names, check details or URLs.
- `source_opened` with `group` (a `CHECK_GROUPS` id), sent when a source link is opened from
  Setup, Drawings or the Wiring page.
- `wiring_viewed` with `section` (`dc`, `charging`, `ac`), sent once per page view for the
  section the user opened first.
- Each event's row goes in the README Analytics table in the same PR.

## 14. Risks

| Risk | What we do |
|---|---|
| A number from a standard is wrong or out of date | Every number has a `ref`; reviewers open it; §4.4 lists what wasn't found; edition named on every NFPA cite |
| People read "ok" as "passes code" | Wording rule (§4.1); the Wiring page and the Safety group open with one line: "Checked against the published rules named on each line. Not an inspection." |
| Draws invented by an agent | `Draw.source`; `spec` needs a `ref`; the PR lists every estimate |
| Many new warnings on old builds | One check per rule, not per circuit; WS-07 fixes the samples; the detail says how to fix it |
| Retagging checks breaks screenshots or the binder | WS-01 changes no text; ids stay; tests pin ids, values and statuses |
| Many modules touched at once (WS-03, WS-07) | Fixture-only edits in WS-03; WS-07 waits for FB-06 (#67); later PR rebases |
| The diagram is unreadable on a phone (the owner rejected an unreadable drawing before) | HTML, not a scaled picture; one column; the shots at 390 px are the acceptance test |
| Compose gets slower on phones | Linear passes, measured |
| Copyright | Section numbers and our own words only; no tables copied |

## 15. Later, not in this plan

- Automatic wire sizing (open question 2), and a wire option per run on Setup.
- Propane locker module and propane routing (#168).
- Weight and payload, axle loads (#94).
- Sprinter and ProMaster makers' rules (#76).
- → `docs/specs/build-how-to.md` (wire-colour and terminal diagrams for the bay).
- #212: the bunk's 120V outlet counted as a reading light in the energy budget (§3).
- The bunk's guard rail itself (open question 3): a task in the family build epic (#155) once the
  owner answers.

## 16. Open questions for the owner

**Owner's answers, 2026-12-04:** all recommended.

| # | Question | Options | Recommended |
|---|---|---|---|
| 1 | Buy a CO alarm for every build, even with no heater or propane? | A. Every build (NFPA 1192 asks every RV for one; the van has an engine, campgrounds have generators). B. Only with a fuel burner, as today. | **A.** About the price of one alarm; one fewer thing to remember. |
| 2 | Should the app pick wire sizes on its own? | A. Not now: checks say which run needs a thicker wire and which one; modules keep their wires; WS-07 fixes the samples. B. Yes: pick the thinnest wire that meets the rules for each run, adding catalog rows for every gauge. | **A.** Keeps the shopping list stable and the plan small. Revisit if many builds warn. |
| 3 | The upper bunk has no rail on its open side. What should the check do, and who adds a rail? | A. `bunk-guard` warns now; a new issue in the family build epic adds a rail or net option to the bunk, 5" above the mattress (16 CFR 1513 for home bunk beds). B. No check: kids are old enough. C. Fail until a rail exists. | **A.** A warning with a source, and the rail planned as its own task, so this plan doesn't redesign the bunk. |
| 4 | Where does the diagram live? | A. A Wiring page (`#wiring`, in More on phones). B. A tab on Drawings. C. A fold on the Build page's `wires` step. | **A.** Drawings are scale drawings in inches; the diagram isn't. A page can be linked, printed and opened from the steps. |
| 5 | Add a 120V panel and GFCI outlets to builds with an inverter, even the family build with no shore power? | A. Yes: a breaker per 120V run, and every outlet GFCI, in every build with 120V outlets and a source. B. Only with shore power. C. A breaker per run, GFCI only where NEC 551.41(C) asks (near the sink, the bathroom, outside). | **A.** A breaker per branch protects the 12/3 whatever feeds it; GFCI on every outlet covers 551.41(C) without the app judging which outlet counts as "near the sink". WS-07's PR states the cost before it lands. |
| 6 | Treat NFPA 1192 as the safety reference even though a self-built van isn't certified to it? | A. Yes, cited as "what RV makers build to". B. Only federal rules (FMVSS) and makers' manuals. | **A.** It is the only published rule for alarms, extinguishers and ways out in an RV; the wording never claims compliance. |
