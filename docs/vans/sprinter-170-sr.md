# Mercedes-Benz Sprinter 170" wheelbase, standard roof, cargo van (VS30): research note, no profile added

Planned profile: `src/vans/sprinter-170-sr.ts` (`sprinter-170-sr`). **It was not created.** Rules: ADR-0010,
`docs/MISSION.md`, `docs/vans/README.md`. Written 2026-12-01. Closest siblings: `docs/vans/sprinter-144-sr.md`
(same roof) and `docs/vans/sprinter-170-hr.md` (same wheelbase).

**Status: the van does not appear to exist in the US.** No opened source shows a 170" wheelbase cargo van with a
standard roof. The sources that were opened and read list the 170" only with a high roof. So **no profile was added,
no value table was written, and `src/vans/index.ts` was not touched.** The seed goal's premise looks wrong. The owner
should confirm it or point to a source (see "Open gaps").

## Scope asked for

**170" wheelbase, standard roof, cargo van, VS30 (2019 and later), US market.** Excluded: 144" (`sprinter-144-sr`,
`sprinter-144-hr`), 170" high roof (`sprinter-170-hr`), 170" extended (`sprinter-170ext-hr`), crew and passenger
vans, cab chassis.

## Read this first

- **No Mercedes-Benz document could be read.** The Body and Equipment Guideline PDF (M1) answered **403 Access
  Denied** again. The Upfitter Portal 2D drawings page (M4) returned 200, but the fetch was cut off in the page
  header, so no drawing list was seen. The Mercedes cargo van page (M5) returned 200, but the part that was returned
  was page header and navigation. The spec section was cut off. So nothing here is `spec`, and nothing here is a
  Mercedes statement about which roofs go with which wheelbase.
- **The one page opened and read for dimensions is Vanometry (V1).** It is a third-party site. It lists exactly four
  US cargo van sizes: 144" Std, 144" High, 170" High, 170" EXT High. There is no 170" Std row, in the table, in the
  per-size text or in the FAQ. It also says the Sprinter is sold with a standard or high roof, but its own list does
  not pair the standard roof with the 170".
- **Everything marked "excerpt" was seen only in a search-result snippet**, not by opening the page. Excerpts are
  evidence for the existence question only. They are never a source for a number.
- **This is absence of evidence, not proof.** Dealer pages are not Mercedes. Several independent sources agree, and
  none of them lists a 170" standard roof. Still, a Mercedes order guide or the BEG could settle it.
- **The README says ADR-0010 bans unsourced numbers.** Copying 144" standard-roof numbers and 170" high-roof numbers
  into a 170" standard-roof profile would invent a van. That is why no profile was written.

## Existence research: sources and what each says

"Opened" means the page was fetched in this session and the text used was in what the fetch returned. "Excerpt"
means a search snippet only.

| id | what | URL | opened? | what it says about a 170" standard roof |
|---|---|---|---|---|
| V1 | Vanometry, "Mercedes Sprinter cargo van interior dimensions (144" and 170")". Third-party planner site. | https://vanometry.com/dimensions/sprinter-van-dimensions | **Opened, read** (200). | Four sizes only: 144" Std, 144" High, 170" High, 170" EXT High. No 170" Std. Intro says "sold in the US on a 144-inch or 170-inch wheelbase, with a standard or high roof, plus an extended body on the 170", which is a general statement and not a size list. Its sources note says every figure is from Mercedes for 2026 and unchanged since 2022 (its claim). Its only source link is M5. |
| M1 | Mercedes-Benz Body and Equipment Guideline Sprinter BM907, Edition 2025-6 (PDF) | https://mbvans.com/content/dam/mb-vans/us/upfitter/06062025_BEG_Sprinter_907.pdf | **No.** 403 Access Denied (retried 2026-12-01). | Unknown. This is the document that would settle it. |
| M4 | Mercedes-Benz Upfitter Portal, 2D drawings | https://www.mbvans.com/en/upfitter/tech-info/drawings/2d | **Opened, head only.** 200, cut off in the page header. | Unknown. The drawing list was not reached. |
| M5 | Mercedes-Benz Vans US, Sprinter Cargo Van page (2026) | https://www.mbvans.com/en/sprinter/cargo-van | **Opened, head and navigation only.** 200, cut off before the specs. Nothing about roofs or wheelbases was read. | Unknown. The page's navigation lists a starting price for the cargo van; no size list was reached. |
| E1 | Edmunds, 2026 Mercedes-Benz Sprinter | https://www.edmunds.com/mercedes-benz/sprinter/ | **No.** Excerpt only. | **Mixed.** A general sentence says the van comes in 144" and 170" wheelbases, with a choice of standard or high roof. That sentence covers the Cargo, Passenger and Crew vans together and does not pair a 170" with a standard roof. The same excerpt's list of 170" cargo van trims names only high-roof ones (2500, 3500 DRW and 4500, regular and extended). This is the only found source that leans the other way, and it does not say a 170" standard roof exists. |
| W1 | Mercedes-Benz of Easton, Sprinter wheelbase guide (dealer) | https://www.mbvanseaston.com/mercedes-benz-sprinter-van-wheelbase-guide/ | **No.** Excerpt only. | Says the standard roof comes with the 144" wheelbase. Its comparison table columns are 144" SR, 144" HR, 170" HR, 170" extended HR. |
| W2 | Mercedes-Benz of Plano, 2026 Sprinter cargo van specs (dealer) | https://www.mbplano.com/2026-mercedes-benz-sprinter-cargo-van-specs-features-model-research/ | **No.** Excerpt only. | Lists four configurations: 144" SR, 144" HR, 170" HR, 170" extended HR. Says the 144" comes in standard and high roof; the 170" lengths are tied to the high roof. |
| W3 | Mercedes-Benz of Hoffman Estates, Sprinter van dimensions (dealer) | https://www.mercedeshoffman.com/model-research/mercedes-benz-sprinter-van/sprinter-van-dimensions/ | **No.** Excerpt only. | For 2026: four wheelbase and roof combinations, 144" SR, 144" HR, 170" HR, 170" extended HR. |
| W4 | Mercedes-Benz of Kansas City South, 2023 Sprinter dimensions (dealer) | https://www.mbkcsouth.com/2023-mercedes-benz-sprinter-dimensions/ | **No.** Excerpt only. | Cargo van exterior sections for 144" SR and 170" HR only. It also says the **Cab Chassis** is offered in 144" and 170" with standard roof as the only roof, which is a different vehicle and a likely source of the confusion. |
| W5 | Transport LI, Sprinter van dimensions | https://transportli.com/sprinter-van-dimensions/ | **No.** Excerpt only. | Chart and payload columns: 144" SR, 144" HR, 170" HR, 170" extended HR. Its cargo volume figures give four sizes, none a 170" SR. |
| W6 | Emery Custom Builds, Sprinter van dimensions (builder) | https://emerycustombuilds.com/sprinter-van-conversions/dimensions/ | **No.** Excerpt only. | Lists roof heights (standard, high) and wheelbases (144", 170", 170" extended) separately and does not pair them. Its interior table is headed high roof. |
| W7 | Mercedes-Benz of Marietta, 2025 Sprinter cargo van (dealer) | https://www.mbmarietta.com/research/mercedes-benz-sprinter-cargo-van.htm | **No.** Excerpt only. | Wheelbases 144" or 170"; overall heights "standard" 100" or taller 107"; its 170" trims are the high-roof ones. Does not list a 170" SR. |
| F1 | Flatline Van Co, "Sprinter 170" Standard Roof Rack" (accessory maker) | https://flatlinevanco.com/products/sprinter-170-standard-roof-rack | **No.** Excerpt only. | **Not evidence for the van.** "Standard" is the rack model name; the page says the rack fits the 170" **High Roof**. |
| B1 | Mercedes-Benz Sprinter Cargo Van brochure, **2016** (PDF) | https://assets.mbvans.com/Mercedes-Benz-Vans/Brochures/Mercedes-Benz-Sprinter-Cargo-Van.pdf | **No.** Excerpt only. | **Wrong generation** (NCV3, before 2019). It shows 170" and 170" extended with high roof and super high roof options, and standard roof with the 144". Not VS30, not used. |
| P1 | Existing repo profiles and docs | `src/vans/sprinter-*.ts`, `docs/vans/sprinter-144-sr.md`, `docs/vans/sprinter-170-hr.md` | **Opened** (repo). | The four Sprinter profiles are 144 HR, 144 SR, 170 HR, 170 EXT HR. The 170 HR doc scopes the 170" as high roof only. Both were written from the same kind of sources, so they are not independent evidence. |

## Result

- **Opened sources that show a 170" standard roof: none.** (Validation gate in the plan: at least one opened source
  for a US 170" standard-roof cargo van. Not met.)
- **Opened source that lists the US sizes: V1.** Four sizes, no 170" SR.
- **Excerpts: six dealer and reference pages (W1, W2, W3, W4, W5, W7) agree** that the cargo van sizes are 144" SR,
  144" HR, 170" HR and 170" extended HR. W6 lists roofs and wheelbases separately without pairing them. E1 says
  "standard or high roof" in a general sentence without pairing it with the 170".
- **The likely confusions:** the Cab Chassis has a standard roof on both wheelbases (W4); the 2016 and earlier
  generation had other roof options (B1); accessory names use "standard" for the rack (F1).

## Decision

No 17-key value table, no `sprinter-170-sr.ts`. The plan's rule is that the table and profile are written only if a
standard-roof 170" is confirmed. Writing one would mean copying or scaling numbers for a van nobody has shown exists.
ADR-0010 and the README both ban that.

If the owner confirms the van exists (for example a Mercedes order guide or a BEG page), the value table should be
seeded from `docs/vans/sprinter-144-sr.md` and `docs/vans/sprinter-170-hr.md`. V1 is the one page already read for
both: it has 144" standard-roof figures (68" tall, 70" wide, 53" between wheel wells, 51" side door) and 170" figures
(174" floor). Anything copied or scaled stays `estimate`, with a note saying so. `buildLength` stays a design choice
labeled `estimate`. Nothing is `measured` until the owner measures it.

## What was not changed

- `src/vans/index.ts`: untouched. It finds van files through `import.meta.glob`, so no registration is needed, and the
  README says not to edit it. The seed goal's instruction to list the van there conflicts with that rule.
- `src/vans/sprinter-170-sr.ts`: not created.
- `docs/BACKLOG.md`, `docs/vans/open-questions.md`, `docs/MISSION.md`, `docs/vans/README.md`: untouched.
- Tests: nothing in `src/` changed, so `npm test`, `npm run typecheck` and `npm run build` were not run for this
  change. The family-recipe check listing does not apply, because there is no van to compose.

## Open gaps

1. **Owner decision.** Does the owner have evidence for a US 170" standard-roof cargo van (an order guide, a window
   sticker, a VIN decode, a dealer inventory listing)? If so, share the source and a profile can follow. If not, close
   the goal as "the van does not exist".
2. Open the Mercedes BEG (M1) in a browser and read its list of body types, wheelbases and roof heights for the
   Sprinter 907 (VS30). It is the best source for this question and for every row of a future table.
3. Open the Upfitter Portal 2D drawings page (M4) in a browser and check whether the drawing list has a "170 SR"
   cargo entry. The earlier research saw a search excerpt listing MY19 Cargo 144 HR and other PDFs and DXFs.
4. Open the Mercedes cargo van page (M5) and its spec or "Build" tool in a browser, and check the roof options offered
   with the 170" wheelbase.
5. Open E1 in a browser and see whether its trim list or spec table has a 170" standard roof, since its general
   sentence is the only thing that leans the other way.
6. Follow-ups belong in the PR description, not in `docs/BACKLOG.md` (`CLAUDE.md`). If the van is later confirmed:
   add a `docs/vans/open-questions.md` section for it, in a separate pass.
