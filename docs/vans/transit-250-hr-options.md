# Ford Transit 250 High Roof: weights and factory options

Research for ADR-0010 / `docs/MISSION.md` step 1. US market. Written 2026-12-01. Dimensions
(height, widths, wheel tubs, door openings) are **not** in this file; they are still open (BACKLOG).

## The answer first

| Question | Answer | Confidence |
|---|---|---|
| Does Ford sell a Transit **250 passenger** van in the US? | **No, not in 2025.** Ford's passenger van (XL, XLT) is listed only as **T-350** and **T-350 HD**. The 250 is cargo van, chassis cab and cutaway. | Medium-high (S1, S2, S5, S6, S7 agree; Ford PDFs seen only as search excerpts) |
| What does that mean for the owner? | ADR-0012 and OWNER.md say "250 High Roof passenger van". That exact van is not a 2025 Ford product. A passenger van with a high roof is a 350 (or 350 HD). Payload is **lower** than a 250 cargo van because of the seats. | Medium-high |
| Which numbers should the profile use? | **The owner's answer, 2026-12-03: a T-250 High Roof, so a cargo van.** Use Ford's cargo-van rows below. The owner has no van yet, so there is no door-jamb label to read (#80). | n/a |
| What does a camper need from the factory list? | Nothing on the list is required for ADR-0012's 300 Ah bank with a 50 A alternator charger. Upfitter switches (67C) are nice to find on a used van. | Judgment (see Recommendation) |

## Scope and naming

- Ford calls the 148" wheelbase **"Long"**, the 130" wheelbase **"Regular"**, and the extended
  148" body **"Long-EL"** (S1). The repo profile `transit-148-hr` ("148" regular") is Ford's
  **Long, 148", high roof**. A high roof is not sold on the 130" Regular (S1: Regular is low roof
  only).
- Wheelbase is 147.6" in Ford's tables (S1), 148" in dealer and aggregator pages.
- Model years: the tables below are **2025** unless a row says otherwise. Option text comes from the
  **2024, 2025 and 2026** order guides (S2, S3, S4). Forum posts cover 2016 to 2023 and are marked
  lower confidence. Nothing here was checked for 2015 to 2019 weights, and a used van may be from
  those years.

### Evidence status (read this)

Ford's own pages and PDFs (`ford.com`, `fromtheroad.ford.com`, `fordservicecontent.com`) and
JD Power, Edmunds and the Ford forum all returned HTTP 403/409 to the research tool. Rows marked
**excerpt** were read from a search-result excerpt of the Ford PDF, not from the open file.
The whole page was not read for any source. Before the profile is written, open S1, S2 and S3 in a
browser and confirm the rows below. The status of each source is in the Sources table.

## Weights

### 250 cargo van, high roof, 2025: Ford's own rows (S1, excerpt)

Curb weight is not in these rows; the last column is **GVWR minus max payload**, my arithmetic, so
it is an estimate.

| Body | Engine, drive | GVWR (lb) | Max payload (lb) | Curb, derived (lb) |
|---|---|---|---|---|
| High roof, Long (148") | 3.5L EcoBoost, RWD | 9,150 | 3,680 | 5,470 |
| High roof, Long (148") | 3.5L PFDI, RWD | 9,150 | 3,747 | 5,403 |
| High roof, Long (148") | 3.5L PFDI, AWD | 9,150 | 3,537 | 5,613 |
| High roof, Long-EL | 3.5L EcoBoost, RWD | 9,070 | 3,452 | 5,618 |
| High roof, Long-EL | 3.5L PFDI, AWD | 9,070 | 3,310 | 5,760 |

Model year 2025. Confidence: medium-high (Ford source, excerpt only). AWD adds about 150 to 200 lb
in these rows. Engine, axle ratio and options move the numbers.

### Where sources disagree (250 cargo, high roof)

**GVWR**

| Value (lb) | Source | Note |
|---|---|---|
| 9,150 | S1 Ford (Long, high roof); S12 KBB (high roof LWB); S10 JD Power | Matches Ford for the Long body |
| 9,070 | S1 Ford (Long-EL); S14 dealer feed (148" high roof RWD "9070 GVWR"); S10 title | Ford sells the 250 at **9,070 or 9,150** (S18 relays Ford Pro's table) |
| about 9,000 | S20 dealer blog | Rounded; low confidence |
| 9,500 | S19 dealer blog | That is the **T-350** figure in the same blog, not the 250 |

**Use:** the row for the actual body and drivetrain in the Ford table above; the sticker overrides it.

**Curb weight, 148" Long high roof**

| Value (lb) | Source | Note |
|---|---|---|
| 5,403 to 5,613 | Ford S1, derived above | By engine and drive |
| 5,413 (engine code 99G) or 5,330 | S14 dealer feed, RWD | Agrees with Ford derived 5,403 |
| 5,537 | S11, S12 KBB | The S12 page also shows 5,330 in its table; same page contradicts itself |
| 5,533 | S10 JD Power page titled "EL" | Does not match KBB's 5,740 for the extended body; the page may be mislabeled |
| 4,985 | S15 dealer feed | Its own GVWR (8,800) and payload (3,815) do not fit a 250 high roof. **Rejected** |

**Use:** about 5,400 lb for RWD and 5,600 lb for AWD (Ford-derived). Confidence: medium.

**Curb weight, Long-EL**

| Value (lb) | Source |
|---|---|
| 5,740 | S11 KBB; S13 (as spec'd, AWD; this site looks Canadian, low confidence) |
| 5,618 (RWD) and 5,760 (AWD) | Ford S1, derived |

**Use:** Ford-derived rows. Confidence: medium.

**Payload:** Ford's rows (3,310 to 3,747) are the only ones used. Dealer feeds gave 3,617 (S10, which
is not consistent with its own EL label), 3,739 (S14) and 3,330 (S13). Ford's 3,310 and 3,537 match
two figures in the plan's leads (an AWD extended and an AWD Long). The plan's other leads (Fette
Auto, Fairway Ford, a 9,500 lb FAQ on kevinsautos.com, a 4,085 lb payload) did not turn up in my
searches; none are used.

### What the owner's van probably is: passenger van, T-350, 2025

| Body | Seats | Drive | GVWR (lb) | Max payload (lb) | Source and confidence |
|---|---|---|---|---|---|
| T-350, high roof, Long | 12 | AWD, EcoBoost | 9,250 | 2,662 | S1 excerpt; medium-high |
| T-350, high roof, Long, XL | 12 | AWD | not seen | 3,044 "as spec'd" | S16 dealer feed; conflicts with Ford, **not used** |
| T-350 HD DRW, high roof, Long-EL | 15 | RWD, PFDI | 10,100 | 3,146 | S1 excerpt; medium-high |
| T-350 HD DRW, high roof, Long-EL | 15 | RWD, EcoBoost | 10,100 | 3,079 | S1 excerpt; medium-high |
| T-350 HD DRW XL, Long-EL | 15 | RWD | 10,100 | 3,235, curb 6,865 | S9 JD Power; 3,235 is 10,100 minus 6,865; conflicts with Ford's 3,146; low-medium |

Curb-weight row in S1 (label not visible in the excerpt, so **low** confidence): passenger van,
EcoBoost, RWD/AWD, high roof Long **6,384 / 6,558 lb**; Long-EL 6,951 / 7,178 lb. It is consistent with
Ford's 9,250 lb GVWR and 2,662 lb payload for the AWD row (30 lb apart), so it is probably a curb
weight.

**Mismatch with the plan:** a 12-passenger 350 high roof has about **2,660 lb** of payload (Ford),
against about **3,300 to 3,750 lb** for the 250 cargo van. That is roughly 700 to 1,100 lb less.
The factory seats are part of that curb weight. Taking out rows 3 and 4 raises payload, but no
figure for the seat weight was found.

**Used-van years:** none of the above was checked for 2015 to 2023 passenger vans (which GVWRs and
which series, including whether a 150 wagon existed). Not found; do not assume.

## Factory options

Codes and prerequisites from Ford's order guides (S2 2025, S3 2026, S4 2024, all excerpts) unless
noted. "Forum" is the Ford Transit USA forum (owner posts, 2016 to 2023); it is lower confidence.

| Option | Code | Prerequisites and what it includes | What a camper gets | Years | Source | Confidence |
|---|---|---|---|---|---|---|
| Upfitter package (High-Capacity Upfitter Switches) | **67C** | Includes the switches, large center console (67E), auxiliary fuse panel with high-spec interface connector (87E) and dual AGM batteries (63E). Not on E-Transit. 2024 guide: not with 3-passenger seating (213) | Four extra dash switches; auxiliary fuse panel with an upfitter connector for tapping signals. See the switch rows below | 2024 to 2026 (guides) | S3, S4, S2 | Medium-high (excerpt) |
| Switch outputs, early version | 67C | **Requires** 63C and 63E (an older rule; the 2024+ guides say 67C includes 63E) | Four switches, 12 V, 20 A max each, live only with the ignition on; output connector under the driver seat (reached by lifting the seat and battery box lid) | 2015 to 2016 | S21, S26 | Low-medium (blog, forum) |
| Switch outputs, revised | 67C | Orderable without the heavy-duty alternator and dual batteries according to a forum quote of Ford's revision notice. Revised set: two higher-amp outputs, two battery-hot outputs and two unswitched outputs; connector moved behind the glove box; read-only CAN signals | Hot and unswitched outputs would let a relay feed the house bank without the ignition on | 2017 on (forum quote) | S27 | Low (forum quote, not Ford's page) |
| Dual AGM batteries | **63E** | Included in 67C and 87E. Included with 63C on vans without push-down parking brake (90G), at 11,000 lb GVWR or 3-passenger seating (213) | Second starter battery. Capacity: **not found** | 2024 to 2026 | S4, S2, S3 | Medium (excerpt) |
| Dual alternator | **63C** | "250 amps each"; the dual-battery rule is above | More charging for a house bank. The claim "over 150 A at idle" was **not found**; not used | 2024 to 2026 | S4, S3 | Medium for the code and 250 A; none for idle output |
| Standard alternator | none | Two dealer feeds list **250 A** as the alternator capacity on the 2025 250. A forum post says the base was 150 A until the early 2020s | A 50 A DC-DC charger is a small share of either | 2025 (feeds); early 2020s (forum) | S13, S14, S29 | Low-medium |
| Modified Vehicle Wiring System | **53K** | Included with 61A, 47D, 47B and 87E; with 67C when 63C and 63E are ordered | Prep wiring for upfitters | 2016 to 2017 (forum), still named in 2024 to 2026 guides | S28, S4 | Low-medium |
| Customer Connection Points | CCP1, CCP2 | A forum owner with one battery and one alternator on a 250 reports both: CCP1 60 A, CCP2 175 A, and another poster says all new Transits have both | Fused battery connection points for upfitters | about 2020 on (forum) | S29 | **Low** (forum only; BEMM not reached) |
| Factory swivel seats (front) | **21T and 218** | 4-way manual driver and passenger seats; not with the 9,950 lb DRW GVWR. Forum reading of the 2021 and 2022 guides: cargo van and cutaway **only**, not with 10-way power seats | Front seats that turn to face the living area | 2020 to 2025 | S2, S30, S31 | Medium for the code; **low** for passenger-van availability (matrix columns not visible) |
| Swivel caveats | n/a | Not offset, so the seat has to be moved to clear the wheel, console and door; the engine will not start unless the seat is locked facing forward | Factory swivel sits lower than aftermarket | recent | S24, S25 | Low-medium (blog) |
| Aftermarket swivel with 10-way power seat | n/a | Needs the lower outer trim cut and spacers; some brands do not work with the power seat | Keeps power and heated seats | recent | S24, S33 | Low-medium (blog) |
| Swivel on the 2nd-row bench | none seen | **Not found** in any source. No Ford option seen | Not an option as far as this research goes | n/a | n/a | n/a |
| Mirror blocked by swivel | n/a | **Not found** | n/a | n/a | n/a | n/a |
| Privacy glass | **92E** (named in a 2025 guide excerpt) | Not worked out for which body | Dark rear glass | 2025 | S2 | Low |
| Cargo-van windows | n/a | One 2019 owner's cargo build lists fixed rear-door glass and flip-open passenger-side cargo-door glass; a forum signature mentions "windows all around" | Windows in a cargo conversion | 2019 to 2021 | S23, S30 | Low |

### Passenger-van seating (148" Long, high roof)

| Item | Finding | Source | Confidence |
|---|---|---|---|
| Seat counts offered | 2 (cargo), **12** and **15** on Long and Long-EL | S5 excerpt | Medium |
| 12-passenger layout | Row counts not seen. Second row is a three-seat bench; the 15-passenger lists 2 + 3 + 3 + 3 + 4 | S16 (dealer feed) | Low-medium |
| Second-row room | Head 65.2", leg 33.7", shoulder 71.4", hip 69.6" | S7 JD Power | Medium |
| Other counts in the plan's leads (5, 8, 10, 14) | **Not found** in 2025 sources | n/a | n/a |
| Which seats are removable | **Not found.** The Ford guides name a "rear seat delete" (96K, 2026) and a "2-passenger seats with rear attachment points" package (2025 feed), so a factory delete exists | S3, S16 | Low |
| Passenger-van side windows | **Not found** | n/a | n/a |

## Recommendation (for four belted seats, a used van, 300 Ah lithium, 50 A charger)

1. **Treat the van as a T-350 passenger van until proven otherwise.** Read the door-jamb label and
   the VIN before the profile is made. Plan on about 2,660 lb of payload for a 12-passenger
   high-roof Long (Ford), not the 250's 3,300 to 3,750 lb.
2. **Weight check for ADR-0012.** 48 gal of fresh water is about 400 lb (8.34 lb per gal, my
   arithmetic, not van data). Add the bank, the bunk, the family and gear, and check it against the
   label's payload. Removing seat rows frees payload, but that figure was not found.
3. **Nothing to buy from the factory list.** The 50 A charger needs no factory option. When
   shopping used, **67C** (switches, aux fuse panel) is a plus, **63C/63E** only if the price is the
   same. Do not pay extra for them.
4. **Skip factory swivels.** They look unavailable on a passenger van, and the 2nd-row bench must
   stay for four belted seats. Aftermarket front swivels can come later.
5. **Windows:** no sourced guidance; inspect the actual van.

## Open questions and flags

- **Cargo versus passenger (above).** ADR-0012 / OWNER.md say "250 passenger van". If the owner
  confirms the van is a 350, update the ADR and the profile's name in a later task. This doc does
  not change either.
- **Ford primary sources not opened.** S1, S2, S3, S5 returned 403. Everything labeled "excerpt" must
  be confirmed in a browser. The Ford Body Builders Layout Book and the Body and Equipment Mounting
  Manual (BEMM, Q-325 bulletin) were **not reached**, so CCP details, connector pin counts (the 6-pin
  versus 43-pin question) and alternator idle output are **not found**.
- **Years.** Which weights and options apply to a 2015 to 2023 used van is not researched.
- **Dimensions.** Still open: see BACKLOG.
- `src/vans/transit-148-hr.ts` is unchanged. Its blurb says "Passenger or cargo", which is
  consistent with the findings; its weights are not in the profile.

## Sources

Status: **open** = HTTP 200 and page confirmed to exist (content read from a search excerpt unless
noted); **403** = fetch refused, content seen only in a search excerpt; **excerpt** = not opened.

| ID | URL | Kind | Status |
|---|---|---|---|
| S1 | https://www.fromtheroad.ford.com/content/dam/fordmediasite/us/en/library/2025/specs/2025%20Ford%20Transit%20Technical%20Specifications.pdf | Ford, 2025 tech specs | 403, excerpt |
| S2 | https://www.fromtheroad.ford.com/content/dam/fordmediasite/us/en/library/2025/order-guides/2025_Ford_Transit_Order_Guide.pdf | Ford, 2025 order guide | 403, excerpt |
| S3 | https://www.fromtheroad.ford.com/content/dam/fordmediasite/us/en/library/2026/order-guides/2026_Ford_Transit_Order_Guide.pdf | Ford, 2026 order guide | excerpt |
| S4 | https://dealerimages.dealereprocess.com/image/upload/v1700241126/2024_Transit_s772z5.pdf | 2024 order guide, dealer-hosted copy | excerpt |
| S5 | https://www.ford.com/commercial-trucks/transit-cargo-van/2025/models/transit-xlt-passenger-van/ | Ford, passenger van XLT | excerpt (sibling Ford pages 403) |
| S6 | https://www.edmunds.com/ford/transit-passenger-van/2025/ | Edmunds, model list | 403, excerpt |
| S7 | https://www.jdpower.com/cars/2025/ford/transit-passenger/t-350-148-high-roof-xl-rwd/specs | JD Power | excerpt |
| S9 | https://www.jdpower.com/cars/2025/ford/transit-passenger/t-350-hd-148-el-high-roof-xl-drw-rwd/specs | JD Power | excerpt |
| S10 | https://www.jdpower.com/cars/2025/ford/transit-cargo/t-250-148-el-hi-rf-9070-gvwr-rwd/specs | JD Power | excerpt |
| S11 | https://www.kbb.com/ford/transit-250-cargo-van/2025/specs/ | KBB | excerpt |
| S12 | https://www.kbb.com/ford/transit-250-cargo-van/2025/high-roof-w-lwb/ | KBB | excerpt |
| S13 | https://www.auto123.com/en/specs/ford/transit-cargo-van/ford-transit-cargo-van-2025-t-250-148-el-hi-rf-9070-gvwr-awd-467180/ | Auto123 (looks Canadian) | excerpt |
| S14 | https://www.wapakonetaford.net/models/2025/Ford/Transit_Cargo_Van/T-250_148%22_Hi_Rf_9070_GVWR_RWD/ | US dealer feed | excerpt |
| S15 | https://www.northeastfordmillerton.com/models/2025/Ford/Transit_Cargo_Van/T-250_148_Hi_Rf_9070_GVWR_AWD/ | US dealer feed | excerpt |
| S16 | https://www.northeastfordmillerton.com/models/2025/Ford/Transit_Passenger_Wagon/T-350_148%22_High_Roof_XL_AWD/ | US dealer feed | excerpt |
| S18 | https://thedailyautomotive.com/ford-transit-150-vs-250-vs-350/ | Blog relaying Ford Pro's 2026 table (250: 9,070 or 9,150 lb) | open (page head only read) |
| S19 | https://www.palmettoford.com/blogs/5028/ford-transit-150-vs-250-vs-350 | Dealer blog | excerpt |
| S20 | https://www.sarasotaford.com/blog/2025-ford-transit-cargo-van-dimensions | Dealer blog | excerpt |
| S21 | https://moreysintransit.com/ford-transit-upfitter-switches/ | Owner blog | open (page head only read) |
| S23 | https://faroutride.com/ford-transit-van-ordered/ | Builder blog, 2019 order | excerpt |
| S24 | https://faroutride.com/swivels-review/ | Builder blog | open (page head only read) |
| S25 | https://faroutride.com/swivel-transit/ | Builder blog | excerpt |
| S26 | https://fordtransitusaforum.com/interior/3297-modified-vehicle-wiring-system-wagon-option.html | Forum | excerpt |
| S27 | https://www.fordtransitusaforum.com/threads/2017-67c-high-capacity-upfitter-switches-with-high-spec-interface.27794/ | Forum, 2017 | excerpt |
| S28 | https://www.fordtransitusaforum.com/threads/yet-another-modified-vehicle-wiring-system-53k-question.42698/ | Forum | excerpt |
| S29 | https://www.fordtransitusaforum.com/threads/ccp2.97065/ | Forum | 409, excerpt |
| S30 | https://www.fordtransitusaforum.com/threads/swivel-seats-not-available.83993/ | Forum, 2021 | excerpt |
| S31 | https://www.fordtransitusaforum.com/threads/dual-swivels-without-rv-package.89105/ | Forum, 2022 | excerpt |
| S33 | https://engineerswhovanlife.com/camper-van-swivel-seat-guide/ | Builder blog | excerpt |

Dropped as unusable: the Ford passenger-van page, the Ford fleet pages, the guessed Ford BBLM URL
(403, and the URL was a guess), `faroutride.com/ford-transit-upfitter-auxiliary-switches` (opened, but
only the page head came back), and the vanlifeoutfitters.com CCP guide (not reached).
