# Ford Transit (US) lineup matrix

Research doc for ADR-0010 and `docs/MISSION.md` ("How a van gets added"). Written 2026-12-01.
This is the lineup map. The per-van dimension docs (for example `docs/vans/transit-148-hr.md`) are
still to be written. **No profile value in `src/vans/` may change because of this file** until a
number is re-checked against a Ford document.

## Read this first: how far to trust this file

- **Ford's own sites returned "403 Access Denied"** to the research tool: the 2025 and 2026 spec
  PDFs (S1, S2) and the model page (S6). Their text was seen only as **search-result excerpts**,
  not as whole documents. Excerpts can skip rows, so absence from an excerpt is not proof that a
  combination does not exist.
- Before any profile uses a number from here, someone must open the cited PDF in a browser and
  confirm the cell. That is the plan's "open each cited URL" step; it could not be done for Ford
  URLs in this session.
- **Re-check, 2026-12-13.** The matrix was tried again. Still not opened: S1, S2, S6 and S7 (Ford's
  hosts), S3 (the 2020 brochure; too large for the fetch tool). Ford's upfit publications page
  returned 403, and its Wayback copy is a script shell with no PDF links. A 2020 Transit Body
  Builders Layout Book on a Ford-linked document host (`madocumentupload.marketingassociates.com`,
  text seen in search results) was also too large for the fetch tool, so only its excerpts were seen
  (dimension labels, no table values). **No cell in this file was re-checked against a whole Ford
  document**, so no row's confidence changed.
- **Ford's Transit Body Builder Layout Book (MY2020 rev. 2020-12-28, and the MY2021 book) was read
  by the owner for PR #44** (`docs/vans/transit-130-lr.md`, `docs/vans/transit-ford-manuals.md`).
  It backs the four low roof cargo figures in the 130" and 148" low roof profiles (cargo height,
  gap between the wheelhouses, rear door width, sliding door width, p. 19). It was not checked
  against the matrix cells here. The matrix is still provisional for every other year and body.
- Confidence words follow ADR-0010: `spec` (published by Ford), `estimate` (dealer, trade press,
  builder or forum; the kind is named in brackets), `unverified` (no source found, no number given).
  `measured` is for the owner only and appears nowhere here.
- Model years: the Transit generation covered is 2015 and later (MISSION.md). Evidence for
  **2015–2019 is almost absent** in this file; those years are listed as gaps.

## Series, body and drive terms

- Series: T-150, T-250, T-350, T-350 HD (SRW = single rear wheel, DRW = dual). GVWR in lb by
  series, 2026 cargo van: T-150 8,670 or 8,800; T-250 9,070 or 9,150; T-350 9,500; T-350 HD 9,950
  (11,000 on some DRW). Source: [S10], [S9] (`estimate`, dealer/trade summaries of Ford's table).
- Length names: Regular, Long, Extended ("Long-EL" in Ford's 2026 tables). Extended is the 148"
  wheelbase with about 28" more body behind the rear axle ([S13] `estimate`, builder).
- Wheelbase in Ford's tables is 129.9" and 147.6" (rounded to 130" and 148").
- RWD is standard. AWD ("Intelligent AWD") is optional, from MY2020 (see changes below).

## Matrix: cargo van (US gas, RWD or AWD)

"Not offered" means Ford's own table, as seen in the excerpt, or a dealer copy of it, lists
the series and body without that combination. Rows that can't be settled for a year range say
`unverified`.

| # | Series | Body | Wheelbase | Length | Roof | RWD / AWD | Model years | Source | Confidence |
|---|---|---|---|---|---|---|---|---|---|
| C1 | T-150 | Cargo van | 130" | Regular | Low | RWD seen; AWD unverified | 2020 (brochure column "T-150 SRW, 130"); 2026 T-150 body list unverified | [S3](https://cdn.dealereprocess.org/cdn/brochures/ford/2020-transit.pdf) | `spec` for 2020 (Ford brochure, dealer-hosted copy, read in excerpt); other years `unverified` |
| C2 | T-250 | Cargo van | 130" | Regular | Low | unverified | 2026 offered | [S10](https://thedailyautomotive.com/ford-transit-150-vs-250-vs-350/) | `estimate` (trade, quotes Ford Pro table) |
| C3 | T-350 | Cargo van | 130" | Regular | Low | RWD (9,500 lb) and AWD (9,500 lb) | 2026 | [S2](https://www.fromtheroad.ford.com/content/dam/fordmediasite/us/en/library/2026/specs/2026_Ford_Transit_Specs.pdf) | `spec` (excerpt only) |
| C4 | T-350 HD | Cargo van | 130" | Regular | any | not offered | 2026 | [S10](https://thedailyautomotive.com/ford-transit-150-vs-250-vs-350/) (T-350 HD SRW bodies: low, medium, high roof long, high roof long-EL) | `estimate` |
| C5 | all | Cargo van | 130" | Regular | Medium | not offered in 2026; earlier years `unverified` | 2026 not offered; 2015–2025 `unverified` | [S9](https://www.dorianford.com/2026-ford-transit-cargo-van-overview), [S11](https://www.fordhuntley.com/ford/transit/) (Regular appears only as low roof). Contra: [S13](https://www.eurocampers.com/ford-transit-roof-height-wheelbase-guide) says 130" comes in low and medium | `estimate`. **Sources disagree**, see conflicts |
| C6 | all | Cargo van | 130" | Regular | High | not offered in 2026; no source seen shows it in any year. 2015 Ford dimension table (excerpt) has no high-roof 130" column. 2016–2019 `unverified` | 2026 not offered; 2015 not seen; 2016–2019 `unverified` | [S11](https://www.fordhuntley.com/ford/transit/), [S13](https://www.eurocampers.com/ford-transit-roof-height-wheelbase-guide) (high roof only on 148"), [S24](https://emerycustombuilds.com/transit-van-conversions/dimensions/), [S26](https://faroutride.com/wp-content/uploads/2016/02/2015-Transit-dimensions-and-capacities.pdf). Contra: [S14](https://thevansmith.com/blogs/beginners-guide-to-the-vanlife/ford-transit-van-dimensions) lists Regular / High Roof; [S27](https://everywherewithclaire.com/ford-transit-dimensions/) has a High Roof column for 130" Regular. See "130" high roof finding" below | `spec` (excerpt) for the Ford 2015 row, `estimate` for the rest. **Sources disagree**; the finding goes against the two generic tables |
| C7 | T-250, T-350, T-350 HD SRW | Cargo van | 148" | Long | Low | T-250: RWD and AWD (2025); others unverified | T-250 2025 (RWD and AWD rows), 2026 (all three series) | [S1](https://www.fromtheroad.ford.com/content/dam/fordmediasite/us/en/library/2025/specs/2025%20Ford%20Transit%20Technical%20Specifications.pdf) (T-250 only), [S10](https://thedailyautomotive.com/ford-transit-150-vs-250-vs-350/) | `spec` (excerpt) for T-250 2025; `estimate` for the rest |
| C8 | T-250, T-350, T-350 HD SRW | Cargo van | 148" | Long | Medium | T-250: RWD and AWD (2025, 2026); others unverified | 2025, 2026 | [S1](https://www.fromtheroad.ford.com/content/dam/fordmediasite/us/en/library/2025/specs/2025%20Ford%20Transit%20Technical%20Specifications.pdf), [S2](https://www.fromtheroad.ford.com/content/dam/fordmediasite/us/en/library/2026/specs/2026_Ford_Transit_Specs.pdf), [S9](https://www.dorianford.com/2026-ford-transit-cargo-van-overview) | `spec` (excerpt) for T-250; `estimate` for T-350 and HD |
| C9 | T-250 | Cargo van | 148" | Long | High | RWD (9,150 lb) and AWD (9,150 lb) | 2025 | [S1](https://www.fromtheroad.ford.com/content/dam/fordmediasite/us/en/library/2025/specs/2025%20Ford%20Transit%20Technical%20Specifications.pdf) | `spec` (excerpt). **The owner's van.** 2015–2024 and 2026–2027 `unverified` for drive type |
| C10 | T-350 | Cargo van | 148" | Long | High | unverified | 2026 offered | [S9](https://www.dorianford.com/2026-ford-transit-cargo-van-overview) | `estimate` |
| C11 | T-350 HD SRW | Cargo van | 148" | Long | High | AWD (9,950 lb) | 2025, 2026 | [S1](https://www.fromtheroad.ford.com/content/dam/fordmediasite/us/en/library/2025/specs/2025%20Ford%20Transit%20Technical%20Specifications.pdf), [S2](https://www.fromtheroad.ford.com/content/dam/fordmediasite/us/en/library/2026/specs/2026_Ford_Transit_Specs.pdf) | `spec` (excerpt). RWD for this row `unverified` |
| C12 | T-250 | Cargo van | 148" | Extended | High | AWD (9,070 and 9,150 lb) in 2026; RWD and AWD order codes in 2025 | 2025, 2026 | [S2](https://www.fromtheroad.ford.com/content/dam/fordmediasite/us/en/library/2026/specs/2026_Ford_Transit_Specs.pdf), [S7](https://www.fromtheroad.ford.com/content/dam/fordmediasite/us/en/library/2025/order-guides/2025_Ford_Transit_Order_Guide.pdf) | `spec` (excerpt) |
| C13 | T-350 | Cargo van | 148" | Extended | High | unverified | 2026 offered | [S9](https://www.dorianford.com/2026-ford-transit-cargo-van-overview) | `estimate` |
| C14 | T-350 HD SRW | Cargo van | 148" | Extended | High | unverified | 2026 offered | [S10](https://thedailyautomotive.com/ford-transit-150-vs-250-vs-350/) | `estimate` |
| C15 | T-350 HD DRW | Cargo van | 148" | Extended | High | RWD (11,000 lb, EcoBoost, 2026); 2025 order guide lists RWD and AWD codes (F4X, U8X, U8U) | 2025, 2026 | [S2](https://www.fromtheroad.ford.com/content/dam/fordmediasite/us/en/library/2026/specs/2026_Ford_Transit_Specs.pdf), [S7](https://www.fromtheroad.ford.com/content/dam/fordmediasite/us/en/library/2025/order-guides/2025_Ford_Transit_Order_Guide.pdf) | `spec` (excerpt) |
| C16 | all | Cargo van | 148" | Extended | Low or Medium | not offered in 2026; earlier years `unverified` | 2026 not offered | [S9](https://www.dorianford.com/2026-ford-transit-cargo-van-overview), [S11](https://www.fordhuntley.com/ford/transit/) (Extended appears only as high roof). Contra: [S14](https://thevansmith.com/blogs/beginners-guide-to-the-vanlife/ford-transit-van-dimensions) lists Long-EL Low and Medium rows without numbers | `estimate`. **Sources disagree** |

## Matrix: passenger van (XL / XLT)

| # | Series | Body | Wheelbase | Length | Roof | RWD / AWD | Model years | Source | Confidence |
|---|---|---|---|---|---|---|---|---|---|
| P1 | T-350 | Passenger van | 148" only | Long | Medium | AWD (9,550 lb) | 2025 | [S1](https://www.fromtheroad.ford.com/content/dam/fordmediasite/us/en/library/2025/specs/2025%20Ford%20Transit%20Technical%20Specifications.pdf) | `spec` (excerpt). The excerpt row shows "15" (seats, inferred) and 9,550 lb, in line with the dealer passenger GVWR range 9,250–9,550 [S12] |
| P2 | T-350 | Passenger van | 148" | Long | High | AWD (9,250 lb) | 2025 | [S1](https://www.fromtheroad.ford.com/content/dam/fordmediasite/us/en/library/2025/specs/2025%20Ford%20Transit%20Technical%20Specifications.pdf) | `spec` (excerpt). Edmunds says a "shorter high-roof body" is gone for 2026 [S20](https://www.edmunds.com/ford/transit-passenger-van/); whether that means this row is `unverified` |
| P3 | T-350 | Passenger van | 148" | Long | Low | unverified | model years `unverified` | [S6](https://www.ford.com/trucks/transit-passenger-van-wagon/) (three heights, 82.3"–108.4", two lengths) | `spec` that three roofs exist for the van overall; the roof/length pairing is `unverified` |
| P4 | T-350 HD DRW | Passenger van | 148" | Extended | `unverified` (Ford's excerpt does not name the roof) | RWD (code U4X) and AWD (code U5X), 10,100 lb | 2025 | [S7](https://www.fromtheroad.ford.com/content/dam/fordmediasite/us/en/library/2025/order-guides/2025_Ford_Transit_Order_Guide.pdf) | `spec` (excerpt) |
| P5 | T-150 / T-250 | Passenger van | any | any | any | not found | `unverified` | none | `unverified`: no source seen for these series in passenger form |
| P6 | all | Passenger van | 130" | any | any | not offered | 2027 page (current) | [S6](https://www.ford.com/trucks/transit-passenger-van-wagon/) (wheelbase 148" only). Contra: [S12](https://www.jaymaloneford.com/blog/2026/may/11/2026-ford-transit-body-styles-explained.htm) says 130" or 148" for the XL | `spec` for 2027. **Sources disagree**; Ford's page wins. Earlier years `unverified` |

## Out of scope rows

- **Chassis cab and cutaway:** out of scope for the camper matrix (different bodies; no cargo
  floor). Ford's 2026 excerpt lists 138", 156" and 178" wheelbases [S2]; a dealer says 130", 148"
  and 156" with the 156"/178" SRW cutaways deleted for 2026 [S12]. Those disagree; not resolved.
- **E-Transit:** excluded; not mixed into the gas matrix. Ford's page lists it at 148" wheelbase,
  two lengths (235.5"–263.9"), three heights (83.0"–109.2") [S6].
- **Diesel:** the plan assumed a diesel for 2015–2019. A 2.0L EcoBlue diesel was announced for
  MY2020 [S15]; whether it was sold in the US, and when the earlier diesel ended, is
  `unverified`. No diesel rows are given.

## Combination rules (what the sources say does not exist)

| Question | Answer | Source | Confidence |
|---|---|---|---|
| Is 130" only Regular length? | 2026: yes. Ford lists 130" with Regular only, and every Long/Extended body on 148". | [S2](https://www.fromtheroad.ford.com/content/dam/fordmediasite/us/en/library/2026/specs/2026_Ford_Transit_Specs.pdf), [S11](https://www.fordhuntley.com/ford/transit/) | `spec` (excerpt) for 2026; 2015–2025 `unverified` |
| Is Extended only on 148"? | Yes, in every source. | [S1](https://www.fromtheroad.ford.com/content/dam/fordmediasite/us/en/library/2025/specs/2025%20Ford%20Transit%20Technical%20Specifications.pdf), [S6](https://www.ford.com/trucks/transit-passenger-van-wagon/) | `spec` |
| Is Extended only high roof? | 2026: appears so (every Extended body listed is high roof). Not confirmed for earlier years. | [S9](https://www.dorianford.com/2026-ford-transit-cargo-van-overview), [S11](https://www.fordhuntley.com/ford/transit/) | `estimate` |
| Passenger van wheelbase | 148" only (2027 page); a dealer disagrees. | [S6](https://www.ford.com/trucks/transit-passenger-van-wagon/) | `spec` for 2027; other years `unverified` |
| High roof on 130" | Not found in any source seen. Ford's 2025 spec excerpt, the 2026 dealer copy and the 2015 Ford dimension table (excerpt) show no 130" high roof. Two third-party tables show one (S14, S27). 2016–2019 are not covered by any readable table. See "130" high roof finding". | [S1](https://www.fromtheroad.ford.com/content/dam/fordmediasite/us/en/library/2025/specs/2025%20Ford%20Transit%20Technical%20Specifications.pdf), [S11](https://www.fordhuntley.com/ford/transit/), [S26](https://faroutride.com/wp-content/uploads/2016/02/2015-Transit-dimensions-and-capacities.pdf) | `spec` (excerpt) for 2015 and 2025; `estimate`, disputed, for the rest |
| 350 HD Regular length | Not in 2026 (only Long and Extended listed). | [S10](https://thedailyautomotive.com/ford-transit-150-vs-250-vs-350/) | `estimate` |
| Dual rear wheels | Only on the 350 HD, Extended, high roof (2026). | [S10](https://thedailyautomotive.com/ford-transit-150-vs-250-vs-350/) | `estimate` |

The plan said to confirm these for each model year. That was **not possible**: no year other
than 2025, 2026 and the 2020 brochure had a readable lineup table. Every year not named is a gap.

## Model-year changes that affect a camper build

| Year | Change | Camper relevance | Source | Confidence |
|---|---|---|---|---|
| **2020** | Refresh: available AWD, new 3.5L PFDi V6 as the standard gas engine, 3.5L EcoBoost with auto start-stop, new 10-speed automatic, new interior and seating options. Chassis cab/cutaway max GVWR rose from 10,360 to 11,000 lb. | Engines, start-stop (affects idle charging), AWD. | [S15](https://www.ccjdigital.com/business/article/14938045/ford-to-add-awd-new-engines-to-commercial-van-lineup), [S18](https://www.jdpower.com/cars/history/ford/transit-passenger) | `estimate` (trade press and used-car site, not Ford's release) |
| **2020** | AWD models include a heavy-duty front axle. | Hardware under the front floor. | [S3](https://cdn.dealereprocess.org/cdn/brochures/ford/2020-transit.pdf) | `spec` (Ford brochure, read in excerpt) |
| **2020** | Ford brochure body dimensions: wheelbase 129.9 / 147.6; length 219.9, 217.8, 237.6, 235.5, 235.5, 263.9; footnoted 81.5" (likely the high-roof interior height). | Where the profile's 81.5" `heightBare` note comes from. | [S3](https://cdn.dealereprocess.org/cdn/brochures/ford/2020-transit.pdf), [S4](https://www.auto-brochures.com/makes/Ford/Transit/Ford_US%20Transit_2020.pdf) | `spec`. Which cell the 81.5" belongs to is `unverified` from the excerpt |
| **AWD, floor and ride height** | The seed goal's "AWD floor" is ambiguous. Meaning researched: *does AWD change cargo floor height or ride height?* **No source found.** The other meaning (floor dimension or layout) has no source either. | Decides `floorAboveGround` and floor-rib height for AWD vans. | none | `unverified`. Do not copy the RWD profile numbers to an AWD van |
| **High-output alternator, 2020** | Both gas engines "can be ordered with dual 250-amp alternators" at the 2020 launch. A van-life guide says a 250 A alternator is standard in 2020 and later. | Charging a house battery while driving. These two sources disagree (optional dual vs standard single). | [S15](https://www.ccjdigital.com/business/article/14938045/ford-to-add-awd-new-engines-to-commercial-van-lineup) (dual option), [S16](https://www.vanlifeoutfitters.com/blogs/blog/ford-transit-ccp1-ccp2-and-dual-alternator-guide-for-camper-vans) (standard 250 A) | `estimate`, disputed. Re-check in Ford's order guide |
| **High-output alternator, 2015–2019** | Forum owners report a 150 A base alternator with a 210–220 A heavy-duty option; one owner reports a first-generation 250 A in 2019 and a different second-generation unit from 2020. | Which years can get an OEM high-output alternator. | [S17](https://www.fordtransitusaforum.com/threads/250-amp-alternator-upgrade.88266/) | `estimate` (forum posts, unconfirmed). Engines for each: `unverified` |
| **2023–2025** | "Minimal changes" each year. | None found. | [S18](https://www.jdpower.com/cars/history/ford/transit-passenger) | `estimate` |
| **2024** | Halogen headlights standard on gas models; rear doors open to 253 degrees; cruise control and a 12 V outlet standard; power sliding doors removed as an option. | Rear-door swing and sliding door hardware. The profile's `slideWidth` and `slideRear` do not change in the excerpt. | [S19](https://carbuzz.com/cars/ford/transit-passenger-van/2024/) | `estimate` (review site, passenger van page) |
| **2026** | New 8" cluster, 12" SYNC 4 screen, more standard driver aids, new taillights and badging; an extra 3.5L EcoBoost option on the passenger wagon. Edmunds says a shorter high-roof passenger body is no longer available. | Dash and wiring changes; the passenger body note matters for P2 above. | [S18](https://www.jdpower.com/cars/history/ford/transit-passenger), [S20](https://www.edmunds.com/ford/transit-passenger-van/), [S22](https://www.worktruckonline.com/articles/ford-transit-fleet-guide) | `estimate` |
| **2027** | Standard daytime running lamps; Perimeter Alarm standard; Security Package optional; tire inflator and seal kit deleted on the cargo van, with spare-tire availability changed; exterior lighting optional on medium and high roof; connected navigation hardware optional; new Iconic Silver replaces Ingot Silver. The Ford order guide copy notes Extended Length for gas engines only. | Spare tire and inflator change what sits under the van; DRL and alarm wiring. | [S21](https://fordauthority.com/2026/07/2027-ford-transit-cargo-van-ditches-tire-inflator-kit/), [S8](https://faroutride.com/wp-content/uploads/2026/05/2027-Ford-Transit-Order-Guide.pdf) | `estimate` (trade press) for the list; `spec` for the Extended-gas-only line (Ford order guide, hosted copy, excerpt unclear) |

## Dimensions that disagree (overall length and roof height)

The profile for any van uses **Ford's own table first** (spec PDF, order guide, body builders layout
book). When none can be opened, the profile keeps `estimate` and cites the source it used.

| Thing | Values seen | Sources | Which the profile should use |
|---|---|---|---|
| Regular overall length | 219.9" (brochure, Vansmith, Eurocampers) vs 217.8" (2020 brochure second column) vs 217.6" (Ford 2027 page, cargo van range) | [S3](https://cdn.dealereprocess.org/cdn/brochures/ford/2020-transit.pdf), [S14](https://thevansmith.com/blogs/beginners-guide-to-the-vanlife/ford-transit-van-dimensions), [S6](https://www.ford.com/trucks/transit-passenger-van-wagon/) | Ford's page for 2027 (217.6"); Ford brochure values for 2020. The 217.8"/219.9" split is probably low vs medium roof or bumper options; `unverified` |
| Long overall length | 237.6" (low roof) and 235.5" (medium, high) in the 2020 brochure and Vansmith; 235.5" on Ford's 2027 page | [S3](https://cdn.dealereprocess.org/cdn/brochures/ford/2020-transit.pdf), [S14](https://thevansmith.com/blogs/beginners-guide-to-the-vanlife/ford-transit-van-dimensions), [S6](https://www.ford.com/trucks/transit-passenger-van-wagon/) | Ford sources: 237.6" low, 235.5" medium and high |
| Extended overall length | 263.9" everywhere seen | [S3](https://cdn.dealereprocess.org/cdn/brochures/ford/2020-transit.pdf), [S13](https://www.eurocampers.com/ford-transit-roof-height-wheelbase-guide), [S6](https://www.ford.com/trucks/transit-passenger-van-wagon/) | 263.9" (all agree) |
| Roof (exterior) heights | 2020 packaging guide: 82.9" / 100.3" / 110.2". Vansmith and Eurocampers: 82.2" / 101.3" / 109.6" (110.4" on Extended). Ford 2027 page, cargo: 82.7"–110.0"; passenger: 82.3"–108.4"; E-Transit: 83.0"–109.2". | [S5](https://pictures.dealer.com/kellehermotorfordfd/6aded4a60a0e09a772ab9b791056a797.pdf), [S14](https://thevansmith.com/blogs/beginners-guide-to-the-vanlife/ford-transit-van-dimensions), [S13](https://www.eurocampers.com/ford-transit-roof-height-wheelbase-guide), [S6](https://www.ford.com/trucks/transit-passenger-van-wagon/) | Ford's own page for the body type being profiled (cargo van 2027: range only; per-roof values not seen). Ford's 2020 packaging guide for 2020. Third-party figures are cross-checks only |
| High-roof interior height | 81.5" in the Ford 2020 brochure excerpt, Vansmith and Eurocampers | [S3](https://cdn.dealereprocess.org/cdn/brochures/ford/2020-transit.pdf), [S14](https://thevansmith.com/blogs/beginners-guide-to-the-vanlife/ford-transit-van-dimensions), [S13](https://www.eurocampers.com/ford-transit-roof-height-wheelbase-guide) | 81.5", consistent with the current profile's note. Still `estimate` in the profile until a Ford table is read |
| Low and medium roof interior height | 56.9" low, 72.0" medium | [S14](https://thevansmith.com/blogs/beginners-guide-to-the-vanlife/ford-transit-van-dimensions) | `estimate` (third party). Only for later profiles |

The plan mentioned a builder guide that gives 82.2" and 101.3" for low and medium roofs; those are
the Vansmith/Eurocampers figures above.

## 130" high roof finding (2026-12-01)

**Question.** Did Ford sell a US Transit cargo van with a 130" wheelbase (Regular length) and a
high roof, model year 2015 or later?

**Answer.** **Not found in any source seen.** Several Ford tables show 130" only with low and
medium roofs, and none shows a 130" high roof. This is an excerpt-level finding. It is **not** "never
sold 2015–2026": model years 2016–2019 and 2021–2024 have no readable Ford lineup table here.

**Supporting sources** (all search excerpts; no page or PDF was opened):

- Ford 2025 technical specs [S1], `spec` (excerpt): the cargo-van roof/length columns run Low
  (Regular), Low (Long), Medium (Long), High (Long), High (Extended). Regular appears only with
  Low roof. The excerpt may skip rows.
- Ford 2015 dimensions and capacities [S26], `spec` (excerpt, third-party host): the 130" columns
  have heights 82.2" and 98.7", and only the 148" columns reach 108.6" and 107.7". Which body each
  column is for is inferred. Ford 2015 Product Information Book [S25], `spec` (excerpt): its Regular/130"
  rows are low roof only.
- Ford 2027 model page [S6], `spec` (excerpt): Regular length and the 130" wheelbase appear, and
  the cargo roof heights run 82.7"–110.0". The page gives only a range, so it does not pair a
  roof with a length. It is context, not proof.
- Dealer 2026 copy [S11], `estimate`: Regular appears only with low roof.
- Builder and dealer pages [S24] (Emery), [S28] (Lasco Ford), [S13] (Eurocampers), `estimate`: 130"
  comes in low or medium roof; high roof is on 148" and 148" Extended. These pages do not cite a Ford
  table. A Bell Ford page was named in the plan but its URL was not found again, so it is not cited.

**Dissenting sources.**

- Vansmith [S14], `estimate`: its configuration table has a "Regular / High Roof" row at 130",
  219.9" long, 109.6" tall. It looks mislabeled: 109.6" is the high-roof height, and 219.9" is the
  low-roof Regular length. The 81.5" interior height beside it is the high-roof figure. A van
  of that length and height is not in any Ford table seen. The same page also says the
  "Regular Transit" is 130" and gives the high roof as a roof option, without pairing them.
- Everywhere with Claire [S27], `estimate`: the grid has a High Roof column for "130″ Regular". It
  is a wheelbase-by-roof grid that does not say each cell was sold. (The plan said this source
  lists 130" as low or medium only. The excerpt seen does not match that, so it is listed here as a
  dissent.)
- A third-party table is not a Ford document. The two dissents are weighed below the Ford excerpts.

**Model-year coverage.** Covered by a Ford excerpt: 2015 (S25, S26), 2025 (S1), 2027 (S6, context
only). Partial: 2020 (S3 brochure: its excerpted columns are "T-150 SRW, 130"" and Regular lengths
219.9" and 217.8"; no 130" high roof seen). 2019 has one upfitter blog [S29] whose truncated excerpt
shows only low-roof 130" codes. **2016–2018, 2021–2024: no readable table.** The 2020 and 2021 Ford
body builders layout books were read for PR #44 (low roof cargo figures; see the profiles); their
lineup columns were not re-checked against this finding, and no 130" high roof column is recorded
from them here.

**Result.** No profile, research doc or `src/vans/` change was made. The id `transit-130-hr` is
intentionally unused. If a Ford document later shows a US 130" high roof for a 2015 or later model
year, add it from `docs/vans/transit-130-mr.md` as the layout and leave `src/vans/index.ts` alone,
since it auto-discovers profiles.

## Sources

Ford documents first, as MISSION.md asks. All Ford URLs gave "403" to the tool; excerpts only.

| ID | Source | Kind |
|---|---|---|
| S1 | https://www.fromtheroad.ford.com/content/dam/fordmediasite/us/en/library/2025/specs/2025%20Ford%20Transit%20Technical%20Specifications.pdf | Ford spec PDF, 2025 |
| S2 | https://www.fromtheroad.ford.com/content/dam/fordmediasite/us/en/library/2026/specs/2026_Ford_Transit_Specs.pdf | Ford spec PDF, 2026 |
| S3 | https://cdn.dealereprocess.org/cdn/brochures/ford/2020-transit.pdf | Ford 2020 brochure, dealer-hosted (too large for the fetch tool; excerpt only) |
| S4 | https://www.auto-brochures.com/makes/Ford/Transit/Ford_US%20Transit_2020.pdf | Ford 2020 brochure, third-party host |
| S5 | https://pictures.dealer.com/kellehermotorfordfd/6aded4a60a0e09a772ab9b791056a797.pdf | Ford 2020 packaging guide, dealer-hosted |
| S6 | https://www.ford.com/trucks/transit-passenger-van-wagon/ | Ford model page (2027) |
| S7 | https://www.fromtheroad.ford.com/content/dam/fordmediasite/us/en/library/2025/order-guides/2025_Ford_Transit_Order_Guide.pdf | Ford order guide, 2025 |
| S8 | https://faroutride.com/wp-content/uploads/2026/05/2027-Ford-Transit-Order-Guide.pdf | Ford order guide 2027, third-party host |
| S9 | https://www.dorianford.com/2026-ford-transit-cargo-van-overview | Dealer page |
| S10 | https://thedailyautomotive.com/ford-transit-150-vs-250-vs-350/ | Trade site (quotes Ford Pro table) |
| S11 | https://www.fordhuntley.com/ford/transit/ | Dealer page (2027; cargo volumes from Ford's 2026 spec) |
| S12 | https://www.jaymaloneford.com/blog/2026/may/11/2026-ford-transit-body-styles-explained.htm | Dealer blog |
| S13 | https://www.eurocampers.com/ford-transit-roof-height-wheelbase-guide | Builder / third party, cross-check only |
| S14 | https://thevansmith.com/blogs/beginners-guide-to-the-vanlife/ford-transit-van-dimensions | Builder / third party, cross-check only |
| S15 | https://www.ccjdigital.com/business/article/14938045/ford-to-add-awd-new-engines-to-commercial-van-lineup | Trade press, 2020 launch |
| S16 | https://www.vanlifeoutfitters.com/blogs/blog/ford-transit-ccp1-ccp2-and-dual-alternator-guide-for-camper-vans | Builder blog |
| S17 | https://www.fordtransitusaforum.com/threads/250-amp-alternator-upgrade.88266/ | Owner forum |
| S18 | https://www.jdpower.com/cars/history/ford/transit-passenger | Used-car site |
| S19 | https://carbuzz.com/cars/ford/transit-passenger-van/2024/ | Review site |
| S20 | https://www.edmunds.com/ford/transit-passenger-van/ | Review site |
| S21 | https://fordauthority.com/2026/07/2027-ford-transit-cargo-van-ditches-tire-inflator-kit/ | Trade press |
| S22 | https://www.worktruckonline.com/articles/ford-transit-fleet-guide | Trade press |
| S23 | https://images.worktrucksolutions.com/img/pdf/vehicledocuments/a616c4fc-f237-4c9b-9315-8222dce6f086.pdf | Upfitter layout guide (FTL-19), year unknown; headings show 130" Medium Roof, 130" or 148" Low Roof and Long 148" Extended layouts; not usable for dimensions from the excerpt |
| S24 | https://emerycustombuilds.com/transit-van-conversions/dimensions/ | Builder / third party (`estimate`). Search excerpt only, page not opened. Says 130" comes in low or medium roof and Extended is high roof only |
| S25 | https://pictures.dealer.com/germaincolumbusfordfd/79d1db750a0e0acc61dd701ff6c5ec0c.pdf | Ford 2015 Transit Product Information Book, dealer-hosted. Search excerpt only, not opened. Gives max heights 83.6" / 100.8" / 110.1" for the three roofs; its excerpted rows pair Regular/130" only with Low Roof (150 SRW) |
| S26 | https://faroutride.com/wp-content/uploads/2016/02/2015-Transit-dimensions-and-capacities.pdf | Ford 2015 Transit dimensions and capacities, third-party host. Search excerpt only, not opened. Wheelbase row 130, 130, 148, 148, 148, 148 over height row 82.2, 98.7, 82.4, 99.2, 108.6, 107.7. The column-to-body mapping is inferred (the excerpt's heading says cutaway) |
| S27 | https://everywherewithclaire.com/ford-transit-dimensions/ | Blogger / third party (`estimate`). Search excerpt only. A wheelbase-by-roof grid with Low, Med and High columns for "130″ Regular". It does not say Ford sold that pairing |
| S28 | https://www.lascoford.com/ford-transit-features.htm | Dealer page (`estimate`), year unknown. Search excerpt only. Says 130" has low (83") and medium (100") roofs and the high roof is on 148" |
| S29 | http://transitonthego.com/2019-ford-transit-body-styles/ | Upfitter blog (`estimate`), 2019. Search excerpt only, truncated. Lists 130" order codes under Low Roof; shows no 130" high roof, but the excerpt stops early, so not conclusive |

## Gaps (all `unverified`)

- Every model year from 2015 to 2019, and 2021–2024, apart from the "minimal changes" notes above.
- Drive type (RWD or AWD) for most T-150, T-350 and T-350 HD rows.
- Whether Regular Medium and Extended Low/Medium existed in any year. Regular High: no source seen
  shows it, but 2016–2019 and 2021–2024 have no readable Ford table (see the finding below).
- AWD ride height and floor height difference.
- Alternator output and engine pairing, by year (sources disagree).
- Exact exterior roof height per roof and body type in Ford's current tables.
- The Ford body builders layout book for model years other than 2020 and 2021. Searched on
  2026-12-13: Ford's publications page (403, no PDF links in the Wayback copy) and a document host
  that carries Ford BBAS PDFs (search excerpts only; files too large to open). Earlier years'
  Transit books (2016–2019) appear on that host as search results but were not opened.
- AWD floor height, alternator by year and drive type per row: searched again with no Ford
  document opened. Still not found.
- Which Ford passenger-van roof and length pairs exist (P2, P3) in 2026 and 2027.

## Differences from the plan

- The plan's confidence words (`spec`, dealer, builder) were mapped to ADR-0010's `spec` /
  `estimate` / `measured`, with the source kind in brackets or in the source table.
- Ford spec rows are `spec` but "excerpt only": the whole documents were not opened.
