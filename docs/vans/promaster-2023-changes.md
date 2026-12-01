# Ram ProMaster: what changed in the 2023 refresh (2014-2022 against 2023-2026)

Cross-van doc for the four ProMaster profiles: `promaster-136-lr`, `promaster-136-hr`,
`promaster-159-hr`, `promaster-159ext-hr`. Rules: ADR-0010, `docs/MISSION.md`, `docs/vans/README.md`.
Written 2026-12-01. Companion to `docs/vans/promaster-159-hr.md` ("What changed in the 2023 refresh"),
which was built from search excerpts only. This doc re-tests those leads.

**Status: unfinished research. No profile `value:` was changed because of this doc.**

## Read this first

- **No Ram document was read as text.** Every Ram and Stellantis page or PDF I tried was blocked
  (403), returned binary, was too large for the fetch tool, or came back with only the page header
  (table in "Sources"). The only things I read myself from a Ram-hosted page are the page titles and
  the structured-data list of 2025 configurations on the Stellantis Fleet page (RF25, below).
  Every figure in the tables is from a **search excerpt** unless the row says "read".
- **Do not promote anything to `spec` from this doc.** Under ADR-0010 and README section 4, `spec`
  needs a manufacturer page someone opened and read. Nothing here qualifies. All four profiles stay
  `estimate`.
- **Result for the four profiles: no dimension of the 136 LR, 136 HR, 159 HR or 159 EXT HR cargo van
  was found to have changed in the 2023 refresh.** The refresh changed the roof lineup (a new Super
  High Roof on the 159 extended body only), the front end, and some options. This is a "no change
  found" result, not a proof of no change, because the sources are excerpts.
- **One thing may have moved after 2023, in Ram's own tables:** the high roof cargo height reads
  77.1" in Ram's 2023 brochure (excerpt) and 77.6" in Ram's 2026 fleet brochure (excerpt), and the
  cargo floor lengths and volumes in the 2026 table are all slightly larger than the 2023 figures.
  That may be a re-measurement, not a van change. It is unconfirmed (see "Cargo height").
- **Payload is a weight, not a `VanKey`.** The profiles hold 17 geometric keys (`VanKey` in
  `src/engine/types.ts`), so payload belongs in this doc, not in a profile value. The max payload
  did not change from 2019 to 2023 (4,680 lb), as far as the excerpts show.
- **Scope.** Cargo vans only. The Super High Roof has no profile (it needs its own research doc and
  picker label). Window vans, crew vans and cutaways have a different interior.

## Sources

"Read" means I fetched the page and read the text in this session. "Head only" means the fetch
returned 200 but ran out of space in the page header and scripts before the content. "Excerpt" means
seen only in a search-result snippet.

| id | what | URL | status |
|---|---|---|---|
| N1 | Stellantis press kit, "2023 Ram ProMaster Unveiled at the Work Truck Week Trade Show" (Ram's own release) | https://media.stellantisnorthamerica.com/newsrelease.do?id=23598&mid= | **403. Excerpt only.** |
| N2 | Stellantis press kit, "Ram Updates New 2019 Ram ProMaster Vans With Significant Capability Increases" | https://media.stellantisnorthamerica.com/newsrelease.do?id=20296&mid= | **403. Excerpt only.** |
| H1 | Hardworking Trucks, "2023 Ram ProMaster gets a facelift, more storage and additional safety features" (trade press, quotes Ram's head of commercial marketing) | https://hardworkingtrucks.com/vans/article/15289787/2023-ram-promaster-gets-a-facelift-more-storage-and-additional-safety-features | **403 (Cloudflare). Excerpt only.** |
| C1 | Carvana, "2023 Ram ProMaster: What's New, Specs & Features" (used-car retailer) | https://www.carvana.com/buy/2023-ram-promaster | **403. Excerpt only.** |
| A1 | Aventura Chrysler Jeep Dodge Ram, "2023 Ram ProMaster" (dealer page, not Ram) | https://www.aventurachryslerjeepdodgeram.com/2023-ram-promaster/ | **403. Excerpt only.** |
| FCP | forconstructionpros.com, "2023 Ram ProMaster Unveiled With New Super-High Roof" | https://www.forconstructionpros.com/trucks/trucks-accessories/pickup-trucks-vans/article/22106196/2023-ram-promaster-unveiled-with-new-superhigh-roof | **403. Excerpt only.** |
| RB23 | Ram 2023 ProMaster brochure (dealer-hosted copy) | https://cdn.dealereprocess.org/cdn/brochures/ram/2023-promaster.pdf | **Too large for the fetch tool. Excerpt only.** |
| RB22 | Ram 2022 ProMaster brochure (dealer-hosted copy) | https://cdn.dealereprocess.org/cdn/brochures/ram/2022-promaster.pdf | **Too large for the fetch tool. Excerpt only.** |
| RB15 | Ram 2015 ProMaster brochure | https://www.ramtrucks.com/assets/pdf/brochures/2015_ram_promaster.pdf | **200, but binary PDF, not readable. Excerpt only.** |
| RF26 | Stellantis Fleet, 2026 Ram ProMaster brochure (Ram's spec table) | https://www.stellantisfleet.com/content/dam/fca-fleet/na/fleet/en_us/brochures-literature/2026/2026-RAM-PROMASTER.pdf | **200, but binary PDF, not readable. Excerpt only.** |
| RF25 | Stellantis Fleet, 2025 Ram ProMaster cargo van page | https://www.stellantisfleet.com/ramtrucks/2025/promaster.html | **Head only (200).** The page header and its structured data were read; the body text was cut off. The 56", 49", 21" and 66/77" figures are from a search excerpt. **Read from the header:** the 2025 configuration list has "3500 Cargo Van Super High Roof 159 Wb Ext" and no Super High Roof on the plain 159 or the 136. |
| RT26 | ramtrucks.com, 2026 ProMaster Design page | https://www.ramtrucks.com/ram-promaster/design.html | **Head only (200).** Title and meta read; the cargo figures are from a search excerpt. |
| RT27 | ramtrucks.com, 2027 ProMaster Design page | https://www.ramtrucks.com/2027/ram-promaster/design.html | **Excerpt only. Not fetched.** |
| RC23 | ram.com 2023 ProMaster Cargo page (Bolivia site shell, canonical points to the US page) | https://www.ram.com/bo/ram-promaster/cargo.html | **Head only (200).** Title read ("2023 Ram ProMaster Cargo"); the 66/77/86" figures are from a search excerpt. |
| JP | Jack Powell, RAM ProMaster dimensions by year (dealer) | https://www.jackpowell.com/manufacturer-information/ram-promaster-dimensions/ | **Excerpt only** (403 in the earlier docs). |
| V1 | vandimensions.com, "Dimensions of RAM ProMaster (2013-on)" (third-party database) | https://vandimensions.com/database/ram/promaster | **Read** in an earlier session (`docs/vans/promaster-159-hr.md`, V1); not re-opened here. |
| MO | motales.com, ProMaster memory card (third-party, payload by year) | https://www.motales.com/memory-cards/promaster.php | **403. Excerpt only.** |
| EWC | Everywhere with Claire, Ram ProMaster dimensions (blog) | https://everywherewithclaire.com/ram-promaster-dimensions/ | **Excerpt only.** |
| TC | Thomas CDJR, 2023 ProMaster 1500 review (dealer) | https://www.thomascdj.com/research-ram-promaster-1500.html | **Excerpt only.** |
| AF | Automotive Fleet, "Ram ProMaster Super High Roof Cargo Van Hits New Heights" | https://www.automotive-fleet.com/10210860/promaster-reveals-2023-ram-super-high-roof-cargo-van | **Excerpt only.** |
| VS | The Vansmith, "Ram Camper Van" (builder blog, 2024) | https://thevansmith.com/blogs/conversion-van/ram-camper-van | **Excerpt only.** |
| RV | Riverfront Chrysler Jeep, ProMaster specs (dealer, undated) | https://www.riverfrontchryslerjeep.net/promaster-specs/ | **Excerpt only.** |
| BB | Bluebonnet CDJR, "2026 Ram ProMaster Cargo Space & Configurations" (dealer) | https://www.bluebonnetchryslerdodge.net/2026-ram-promaster-cargo-configurations/ | **Excerpt only. Low trust:** it gives 70.1" between wheel wells, against 56" in every Ram source. Not used. |
| X1 | Other excerpts cited by name above: Carscoops 2023 unveil (https://www.carscoops.com/2022/03/2023-ram-promaster-unveiled-with-redesigned-face-new-super-high-roof-option/); KBB 2023 review (https://www.kbb.com/ram/promaster-/2023); East Hills CDJR 2023 (https://www.easthillsjeep.com/2023-ram-promaster.htm); ram.com 2024 cargo page (https://www.ram.com/eu-shared/2024/ram-promaster/cargo.html); Salerno Duane 2019 dealer copy of N2 (https://www.salernoduanesummit.com/blog/2019/may/20/enhanced-capabilities-2019-ram-promaster-promaster-city.htm); Chrysler of Culpeper 2019 (https://www.chryslerofculpeper.net/2019-promaster-line-increases-capability.html) | | **Excerpts only. None was fetched.** |
| 159 | `docs/vans/promaster-159-hr.md` (earlier excerpts: U1 Upfit Supply, P1 Parked in Paradise, R2 MY24 buyer's guide, R3 and R4 spec sheets) | repo | Carried over as written there. Not re-checked. |

## The 2022 and 2023 split

| Model year | Change | Source | Status |
|---|---|---|---|
| **2022** | Powertrain, interior and safety changes (the "2022 refresh"). The 2023 van carries them over. | FCP, C1, jdpower and kbb excerpts (see `docs/vans/promaster-159-hr.md`); a Carscoops excerpt says the 2023 van "carries over last year's technological updates" | Excerpt only |
| **2023** | New front fascia and grille; optional LED headlights; Black Appearance Package; park assist; fleet telematics; **new Super High Roof**; new rear roll-up door | N1, H1, FCP, C1, A1 | Excerpt only |
| **2023** | Roll-up door is tied to the Super High Roof: dealer excerpts say it is available on the new Super High Roof van. The plan's lead that Ram's marketing head limited it to the 13.5 ft Super High Roof van was **not seen** in any excerpt I got; `docs/vans/promaster-159-hr.md` records the same limit from an FCP excerpt | A1, X1 (East Hills) | Excerpt only. Not a regular high roof option as far as seen |
| 2023 | Super High Roof described as "late availability" in Ram's brochure | RB23 | Excerpt only |
| 2024 and 2025 | No change to the 136 or 159 cargo box found | none | `unverified` |
| 2026 | Ram's own table shows slightly larger floor lengths, volumes and high roof height (see below) | RF26, JP | Excerpt only; may be a re-measurement |

## Cargo height, by roof and year (inches)

Profile key: `heightBare` ("floor rib tops to roof bows"). Published figures are Ram's "cargo height
(max)" or a retail copy of it, which may not be the same thing.

| Roof | Year | Figure | Source | Status |
|---|---|---|---|---|
| Standard (66"), 136 | 2017-2023 | 65.4 | JP (2020-2023 rows), TC (2023 "low roof") | Excerpt |
| Standard, 136 | 2021, 2022, 2023, 2026 | 66.9 | RB23 ("66.9-inch standard cargo height", cargo van with standard roof); RF26 cargo height row; JP (2021, 2022, 2026 pages per `docs/vans/promaster-136-lr.md`) | Excerpt |
| Standard, 136 | 2023, 2025, 2026 | "66-inch" / 5' 6" (rounded) | RC23, RF25, RT26; H1 (5 ft 6 in) | Excerpt |
| Standard, 136 | year not shown | 66.3 | Ram Body Builder chart (profile `ref`), per `docs/vans/promaster-136-lr.md` | Excerpt, never opened |
| High, 136 | 2023 | 76.0 | JP | Excerpt |
| High, 136 | 2023 | 77.1 | RB23 ("available High Roof has a 77.1-inch cargo height") | Excerpt |
| High, 136 | 2026 | 77.6 | RF26 cargo height row; JP | Excerpt |
| High, 159 / 159 EXT | 2019, 2024 | 77.1 | Ram sheets R2, R3, R4, P1 table (`docs/vans/promaster-159-hr.md`) | Excerpt |
| High, 159 / 159 EXT | 2023 | 76.0 | JP | Excerpt |
| High, 159 / 159 EXT | 2023 | 6 ft 4 in (76") | H1 (Ram's head of commercial marketing); EWC | Excerpt |
| High, 159 / 159 EXT | 2026 | 77.6; 6 ft 5 in | RF26, JP; RT26 | Excerpt |
| High, any | 2023-2025 | "77-inch" (rounded) | RC23, RF25, A1 | Excerpt |
| High, 159 | not year-split | 76 (1930 mm) | V1 | **Read**, third-party |
| High, 159 EXT | 2020-2022 | 77.1 | Parked in Paradise (`docs/vans/promaster-159ext-hr.md`) | Excerpt |
| **Super High** (159 EXT only) | 2023 | 86.4 max | C1 | Excerpt |
| Super High | 2026 | 86.4 | RF26; JP | Excerpt |
| Super High | 2023, 2024, 2026 | "86-inch" (rounded) | RC23, ram.com 2024 page excerpt, RT26 | Excerpt |
| Super High | 2023, 2026 | 7 ft 2 in | H1, AF; RT26 | Excerpt |

**Disagreeing sources for the high roof: 76.0 / 77.1 / 77.6.** What the new excerpts add:

- 76.0 and 6 ft 4 in come from retail pages and from Ram's marketing head's 2023 words.
- 77.1 comes from Ram's own tables in 2019, 2023 and 2024.
- 77.6 comes from Ram's 2026 fleet brochure and a dealer copy of it.
- **It is not a clean model-year change.** In 2023, Ram's own brochure says 77.1 while the same
  year's trade press quotes 6 ft 4 in. So the 76.0 / 77.1 spread already exists inside 2023, and a
  year split cannot explain it. It looks like a source or definition split.
- **There may be a small step from 2024 (77.1) to 2026 (77.6).** The 2026 table also shows longer
  floors (see next table) and larger volumes (261.9 / 307.5 / 468.9 / 524 cu ft against 2023's 304 /
  463 / 520 on Ram's marketing pages). The 2026 design page still prints 304 and 463 for the
  standard and high roofs (RT26 excerpt). So the 2026 brochure and the 2026 web page disagree with each
  other. I cannot tell a re-measurement from a real change. Unresolved.
- Standard roof is the same 66.9 in RB23 and RF26, so it did not move.

**Effect:** no `heightBare` is changed. Where each profile stands:

| Profile | `heightBare` now | Ram-side figure in this doc | Change? |
|---|---|---|---|
| `promaster-136-lr` | 66.3 | 66.9 in RB23 and RF26 (excerpts); chart 66.3 (excerpt) | No. The undated chart figure and Ram's dated 66.9 differ by 0.6". Open the chart or a brochure before choosing. |
| `promaster-136-hr` | 77.1 | 77.1 (RB23, 2023); 77.6 (RF26, 2026); 76.0 (JP, 2023) | No. 77.1 is Ram's own 2023 figure (excerpt). |
| `promaster-159-hr` | 76.1 | 76.0 / 77.1 / 77.6 as above | No. Still unresolved. Needs a measurement. |
| `promaster-159ext-hr` | 77.1 | 77.1 (RB23 high roof, 2023; Parked in Paradise 2020-2022); 77.6 (2026) | No. |

## Cargo length, width and wheel-well gap, by body and year (inches)

Profile keys: `buildLength` (a design number, not these), `widthLowBare`, `wellsBare`.

| Measure | Body | Year | Figure | Source | Status |
|---|---|---|---|---|---|
| Cargo width, max | all | 2023 | 75.6 | RB23 ("75.6-inch maximum cargo width") | Excerpt |
| Cargo width, max | all | 2025, 2026 | 75 / 6 ft 3 in (rounded) | RF25, RT26 | Excerpt |
| Cargo width, max | all | not year-split | 75.6 | V1 | **Read** |
| Width between wheel wells | all | 2023 | 56 | A1 (dealer copy of Ram's text) | Excerpt |
| Width between wheel wells | all | 2025 | 56 | RF25 | Excerpt |
| Width between wheel wells | all | 2026 | 56 | RF26 | Excerpt |
| Width between wheel wells | all | 2027 | 4 ft 8 in (56") | RT27 | Excerpt |
| Width between wheel wells | all | 2021, 2023, 2026 | 55.8 ("minimum cargo width") | JP | Excerpt |
| Width between wheel wells | 159 | not year-split | 55.8 | V1 | **Read** |
| Cargo length | 136 | 2023 | 122.8 | JP | Excerpt |
| Cargo length | 136 | 2026 | 124.1 | RF26 load floor row | Excerpt |
| Cargo length | 159 | 2023 | 145.9 | JP; V1 (read, not year-split) | Excerpt / **Read** |
| Cargo length | 159 | 2026 | 147.1 | RF26, JP | Excerpt |
| Cargo length | 159 EXT | 2020-2023 | 160.2 (Ram chart, per `docs/vans/promaster-159ext-hr.md`) | Ram chart | Excerpt |
| Cargo length | 159 EXT | 2026 | 161.5 | RF26, JP | Excerpt |

**Effect:** width and wheel-well gap show no change from 2014 to 2027. The 2026 Ram table's floor
lengths are 1.2" to 1.3" longer than the 2023 ones on every body: a uniform step that looks like a
re-measurement, not a body change. No profile uses cargo length (`buildLength` is a design number),
so no value is affected.

**`wellsBare` note, not acted on.** `promaster-159-hr` has 49.6 (`wellsBare`). Every source here
says 55.8" or 56". This doc does not change it: `docs/vans/open-questions.md` line 54 says it
needs its own change with `npm test` and a check of the `family-four-promaster` recipe. The wheel-well
gap did not change in 2023, so 2023 is not the reason for it.

## Sliding door opening, by year (inches)

Profile keys: `slideWidth`, `slideRear`.

| Year | Figure | Source | Status |
|---|---|---|---|
| 2016 | 49.2 (1250 mm) | 2016 Ram brochure (`docs/vans/promaster-159ext-hr.md`) | Excerpt |
| Ram chart, year not shown | 49.2 | Ram Body Builder chart (same doc) | Excerpt |
| 2023 | 49 | A1 (dealer; the page repeats Ram text, "opens up to 49 inches") | Excerpt |
| 2024 | 49 | VS | Excerpt |
| 2025 | 49 | RF25 (Ram) | Excerpt |
| 2027 | 49 | RT27 (Ram) | Excerpt |
| any | 48.5 | Upfit Supply (a shop's own measurement, `docs/vans/promaster-159-hr.md` U1) | Excerpt |
| 2026 | 49.8 | BB | Excerpt. Low trust, see Sources |
| any | 42-49 | Parked in Paradise | Excerpt. Range, probably includes other bodies |

**Effect:** the sliding door width is about 49" in every Ram source from 2016 to 2027. Nothing found
shows a 2023 change. `slideWidth` (49 in `promaster-136-lr`, `promaster-136-hr`, `promaster-159-hr`;
49.2 in `promaster-159ext-hr`) is unchanged. `slideRear` is a position, and no source gave one for
any year, so it is unchanged and still a guess or a derived value.

## Payload, by year and trim (pounds)

Not a profile key. Max payload depends on the series (1500, 2500, 3500), the body and the engine.

| Year | Figure | Source | Status |
|---|---|---|---|
| 2014 | 3500: 4,420 and 4,340 (two columns; the column labels are not visible) | MO (table, 2014 row) | Excerpt, third-party |
| 2015 | Cargo van gas, max: 3,990 / 3,920 / 3,810 / 4,130 / 4,010 / 4,440 / 4,330 and 3,930 (window van); a banner says "cargo van payload 4,440 lb". Column-to-body mapping is not visible. Diesel figures are lower. | RB15 | Excerpt |
| 2016 | 3500 columns: 3,930 and 4,740 | MO | Excerpt, third-party. The 4,740 may be a chassis or a different body. Not used |
| 2018 to 2019 | Max payload rose by up to 240 lb, to **4,680**. So 2018 was about 4,440 | N2 (Ram's own release), chrysler of culpeper dealer copy | Excerpt |
| 2019 | 1500: 4,000; 2500: 4,230; 3500: 4,680 | MO; Salerno Duane dealer copy of N2 | Excerpt |
| 2022 | "4,680-lb maximum projected payload" | RB22 | Excerpt |
| 2023 | **4,680** max, on the "3500 Cargo Van, 136-inch wheelbase, Standard Roof" | RB23; N1; RC23 | Excerpt |
| 2023 | Crew van: over 4,000 | A1 | Excerpt |
| 2023 | 1500: 4,000 | TC | Excerpt |
| undated | 1500: 4,010; 2500: 4,480; 3500: 4,680 | RV | Excerpt, dealer |
| 2026 | Cargo van, "varies by model": **3,871 to 4,746** | RF26 | Excerpt. The 4,746 top end is above the 4,680 of 2019-2023. Unexplained; not confirmed |

**Finding:** the maximum payload did **not** change from 2019 to 2023 (4,680 lb). The 2023
refresh added a headline "best-in-class 4,680 lb payload", which is the 2019 figure (N1, N2). The
2014-2018 maximum was lower (about 4,440 lb for 2015 and 2018). The only hint of a later change is
the 2026 brochure's top figure of 4,746 lb (excerpt). **Not found:** a year-by-year, trim-by-trim
table for the 136 LR, 136 HR, 159 HR and 159 EXT HR. The 4,680 is stated for the 136 standard roof (the
`promaster-136-lr` body); nothing seen gives the payload of the 159 HR or 159 EXT HR in 2023. A
build adds weight: payload is what is left after the build (curb weight plus a conversion).
The owner should read the door-jamb sticker.

## Super High Roof (introduced 2023)

| Fact | Figure or finding | Source | Status |
|---|---|---|---|
| Introduced | Model year 2023 (new for 2023) | N1, C1, H1, KBB excerpt | Excerpt |
| Cargo height | 86.4 max (about 86; 7 ft 2 in), 10" more than the next roof | C1; RF26; N1 ("adds 10 inches of headroom") | Excerpt |
| Body | **159 extended only**, the 3500 with the 13-13.5 ft cargo floor | RB23 ("159-inch extended wheelbase Cargo Van"); RF26 ("3500 159-inch wheelbase, extended load floor only"); N1 ("13-foot cargo van"); C1 | Excerpt |
| Body, 2025 | The 2025 Fleet configuration list names only "3500 Cargo Van Super High Roof 159 Wb Ext" | RF25 header | **Read** (header data, Ram's own site) |
| Body, contrary | The Vansmith says it is on both the 159 and the 159 Extended; `docs/vans/promaster-159-hr.md` (U1 excerpt) says the plain 159 gets it "beginning in 2024". Both are against Ram's own lists above. | VS; U1 | Excerpt. **Resolved against them** for 2025 by RF25 |
| Volume | 520 cu ft (2023); 524 (2026 brochure) | RC23; RF26 | Excerpt |
| Roll-up door | New for 2023, on the Super High Roof | A1, FCP | Excerpt |
| Cargo width, wheel-well gap, door | Same as the high roof (75.6, 56, 49) | RB23, RF25 | Excerpt |

**Effect:** `promaster-159ext-hr` is the **regular high roof** on the extended body (77.1"), not the
86.4" Super High Roof. Anyone with a Super High Roof van should not use this profile for headroom.
No Super High Roof profile exists; it is a follow-up (see below).

## Effect on the four profiles

| Profile id | Roof and body | Years the sources cover | What this doc found | `value:` change |
|---|---|---|---|---|
| `promaster-136-lr` | Standard roof, 136 | 2017-2026 (excerpts); nothing for 2014-2016 | Height 65.4 / 66.3 / 66.9 by source; Ram's own 2023 and 2026 tables both say 66.9. Width, wheel gap and door unchanged. Not a 2023 change. | None |
| `promaster-136-hr` | High roof, 136 | 2017-2026 | Height 76.0 / 77.1 / 77.6 as above. Nothing changed in 2023. | None |
| `promaster-159-hr` | High roof, 159 standard body | about 2014-2026, not year-checked | Same spread. No change in 2023. `wellsBare` is still wrong (separate change). | None |
| `promaster-159ext-hr` | High roof, 159 extended | 2020-2026 | Not the Super High Roof. Height 77.1 (2020-2023) and 77.6 (2026). No change in 2023. | None |

So no `ref` or `note` was edited either: the rule is that a value changes only if an opened source
shows it differs (ADR-0010, `CLAUDE.md`), and none did.

## Open gaps

1. **Open Ram's own documents in a browser.** Priority: the 2023 brochure (RB23), the 2026 fleet
   brochure (RF26) and the Stellantis 2023 press kit (N1). Record the page, the table and the year.
   Then settle high roof 77.1 / 77.6, standard roof 66.3 / 66.9, the floor lengths, and the 2026
   payload top end of 4,746 lb. Only then consider `source: 'spec'`.
2. **Find out if the 2026 step is real.** The 2026 table has +0.5" high roof height, +1.2" floor
   length and larger volumes than 2023, while the 2026 design page still prints the old volumes. Check
   whether Ram re-measured or changed the body. Check the 2024 and 2025 brochures to date the step.
3. **Payload by year and trim for the four bodies.** The 2014-2022 baseline has only the max (about
   4,440 up to 2018, 4,680 from 2019). Get Ram's payload table by body for 2014-2022 and 2023-2026.
4. **2014-2016 evidence** for the 136 LR and 159 HR heights is still missing. The 159 EXT cargo van
   is not found before 2020.
5. **Rear door opening** (`doorOpening`): 60 (2025-2027 Ram pages, excerpt), 61, 61.6, 63.4 by
   source. Not part of this comparison; not changed.
6. **Super High Roof profile** (see follow-ups) and its `heightBare`.
7. **The owner measures the real van.** Only the owner sets `measured`. Also check the van's own
   year, roof and body.

## Follow-ups (for the PR description, not `docs/BACKLOG.md`)

- Add a Super High Roof 159 EXT profile with its own research doc and a picker label (`roof` must be
  one of the `ROOF_ORDER` labels in `src/vans/index.ts`, or it sorts last). It needs a new roof label
  decision.
- Change `wellsBare` on `promaster-159-hr` from 49.6 to about 55.8, with `npm test` and a check of
  the `family-four-promaster` recipe in `src/recipes/index.ts`.
- Open RB23, RF26 and the Ram body builder chart, then re-check `heightBare` on all four profiles.

## How this was researched

On 2026-12-01 I searched for the leads in the plan and fetched them. Results: N1, N2, H1, C1, A1,
FCP, MO returned 403; RB15 and RF26 returned binary PDF data; RB22 and RB23 were too large for the
fetch tool; RF25, RT26 and RC23 returned 200 but the content was cut off after the page header.
Everything marked excerpt is from search results. The one thing read from a Ram-hosted page is the
2025 configuration list in RF25's header data.
