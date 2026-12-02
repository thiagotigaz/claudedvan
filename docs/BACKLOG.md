# Backlog

Open work, most important first. Pick from the top. When you finish an item, delete it here in
the same PR. When you find new work you won't do now, add it with enough context to start cold.

## Now

1. **Batteries don't fit the electrical bay.** The water tanks now reach past the wheel wells, so
   the bay is only about 16 3/4" long. Decide a battery location (inside the under-bed carcass,
   under the bench, a bigger bay) and model it. The power module's bay-fit check says how much
   room is missing (18" in the family build).
2. **One battery doesn't run the AC all night** in the family build (about 1.8 days off grid,
   6.9 of 8 hours of cooling). Depends on item 1.
3. **Catalog store links** (ADR-0008): finish re-sourcing so each part has preferred-store options
   with the best value as the default (extra options as `<id>-<store>` rows in the same Group).
   Stopped on 2026-12-01 when the session's web-search limit ran out. Still to do in
   `data/catalog.csv`: adhesive-90, mattress-full-4, rope, pins, wire-12-3, wire-speaker,
   usb-socket, socket-12v, ac-outlet, speakers, fresh-tank, grey-tank, petg, asa, inserts,
   magnets, havelock-wool, bolt-3-8, sealant, l-track, slides-26-accuride, fantastic-fan,
   rivnut-tool-pull, mattress-shortqueen, velit-2000r, dometic-rtx2000, dometic-brisk2,
   porta-potti-565e, natures-head, toilet-vent, subwoofer; shore-inlet still links a search page.
   `thinsulate` is priced per foot from Amazon's 30 ft piece; the real 65 ft costs about $632.
   Power catalog (`data/catalog-power.csv`) is done; check by hand: the Amazon options for
   panel-100, panel-200 and flex-100 are cheaper but their model and size weren't confirmed;
   Victron prices on Amazon come from small sellers (buy from an authorized dealer for the
   warranty); Battle Born rows and the Flatline, Aluminess and Leitner racks link dealers only.

## Next

- **Check the two low roof Transit profiles** (added 2026-12-01, `transit-130-lr` and
  `transit-148-lr`). They were written without a shell, so `npm test`, `npm run typecheck` and
  `npm run shots` have **not been run** on them. Run all three first. `npm test` composes every
  module in every van (it asserts only `problems == []`, so it will not show a module that quietly
  overflows a 57" roof). Then compose the family recipe (`RECIPES[0]`) with each low roof van and
  list the `checks` that are not `ok`: the bunk (`kids`, `topgap`, `rollover`, `situp`), overhead
  cabinets, roof AC, TV, fan, solar and the bathroom curtain must each report the misfit. Add a
  check (and a test) only where nothing does. No module was changed for a low roof, since none could
  be run. A reading of `storage.ts`, `walls.ts`, `route.ts` and `derive.ts` found no division by
  zero or throw for a 56.9" roof, but that is a reading, not a run.
- Low roof profile gaps (`docs/vans/transit-130-lr.md`, `docs/vans/transit-148-lr.md`): all 17
  values in each are `estimate`. Open: the Ford table PDF returned binary and thevansmith and
  Emery came back cut off, so every figure is a search excerpt; open them in a browser and promote
  `heightBare` and `wellsBare` to `spec` (the Cornerstone Ford `ref` is already in the profile).
  `curveStartBare` (36) and `widthTopBare` (64) are guesses for a roof shape nobody has measured.
  `slideRear` (72.3), `buildLength` (93.3) and `wellStart` (27) on the 130" are worked out from the
  17.7" wheelbase difference and assume the sliding door sits at the same place behind the cab on
  both lengths; not checked. Upfit Supply disagrees on several numbers (listed in each doc).
- The low roof sliding and rear doors are lower than the high roof (rear door opening 49.5", Jenkins
  & Wynne excerpt). The overhead cabinets' `doorTop` option defaults to 61.5" (a high roof figure).
  Fold this into the `slideHeight` item below.
- Swapped items don't change 3D sizes: fridges, batteries and tanks swapped on the Budget page
  keep the default item's size and bay-fit result. Read sizes per catalog id (`src/modules/hardware.ts`).
- **ProMaster `wellsBare` is probably wrong** (`src/vans/promaster-159-hr.ts`). The profile says
  49.6", but every source seen says 55.8" to 56" between the wheel wells (`docs/vans/promaster-159-hr.md`).
  Change it to about 55.8" in its own change: run `npm test`, and re-check the
  `family-four-promaster` recipe (`src/recipes/index.ts`), whose bunk heights were tuned against the
  current values, and the bay-fit checks, which use `wellsBare` (`betweenWells` in `src/engine/compose.ts`).
  The doc and profile edits that added `docs/vans/promaster-159-hr.md` were made without being able
  to run the tests (metadata and notes only, no value changed).
- Van profiles (ADR-0010): Ford's Transit layout book and BEMM were read on 2026-12-02
  (`docs/vans/transit-ford-manuals.md`). Six Transit profiles now have `heightBare`, `wellsBare`,
  `doorOpening` (61" became Ford's 61.7") and `slideWidth` as `spec`. Ford publishes no other
  profile value, so the rest wait for the owner's tape measure (`docs/vans/transit-148-hr.md`, "Open
  gaps" 4). Still open: the Sprinter (Mercedes Body/Equipment Guidelines, free registration) and the
  ProMaster (Ram's Body Builder Guide), read the same way: PDFs in `docs/vans/manuals/` (gitignored),
  numbers and page references in the docs.
- **Diesel heater over the fuel tank** (family Transit build): under the bench's driver half its
  holes land in Ford's precautionary floor zone (BEMM p. 148; the "Floor holes clear of the fuel
  tank" check warns). Options: the passenger half (but its exhaust must not exit under the sliding
  door), the passenger seat base, or drilling with Ford's care after looking underneath. Decide and
  set it in the recipe.
- **Folding bench: confirm the product.** `bench-fold` prices Northwest Overland's Transit bench bed
  ($2,500, search excerpt only, no crash test named). Get the maker's drawing for the folded length
  (`bench-fold.folded`, a guess at 72") and its test documents; in both family builds it can't fold
  fully flat today (galley, toilet cabinet in the way: see the "Room to fold the bench flat" check).
- **Sound system prices are search excerpts.** `dsp-amp*`, `head-unit-marine`, `sub-10-sealed`,
  `amp-kit-8awg`, `rca-cable`, `tv-12v-32*`, `tv-12v-40`, `tv-mount-large` and `bench-*` rows in
  `data/catalog.csv` are `estimate`: open each page, confirm price and size, and mark them verified.
  The amplifier also goes in the electrical bay, which is already too small in the family build.
- Van profiles: **ProMaster 159 HR** research is in `docs/vans/promaster-159-hr.md` (2026-12-01),
  but it is unfinished: no Ram document could be read (Ram's body builder guide was not found; the
  Ram spec PDFs came back binary or 404, dealer and upfit pages returned 403 or script only), so
  all 17 values are `estimate`. Only `heightBare`, `widthLowBare` and `wellsBare` carry a `ref`
  (vandimensions.com, a third-party database, read). Still open: read Ram's body builder / upfitter
  guide or spec sheet in a browser and promote `widthLowBare`, `wellsBare`, `doorOpening`,
  `slideWidth` (and `heightBare` if the definition matches) to `spec`; settle the cargo height
  (76.0 / 77.1 / 77.6" by source) and whether anything changed after the 2023 refresh (no
  dimensional change to the 159 HR was confirmed); the owner measures the structural values.
- Van profiles: the Transit lineup matrix now exists (`docs/vans/transit-lineup.md`, 2026-12-01),
  but it is provisional. Ford's spec PDFs and model page blocked the research tool (403), so their
  numbers were seen only as search excerpts, and the Ford body builders layout book was not found.
  Still open: open the Ford PDFs in a browser and confirm the cells; find the layout book; fill the
  gaps listed in the matrix (2015–2019, AWD floor/ride height, alternator by year, drive type per
  row). Then write the per-van dimension docs for the other Transit lengths and roofs, the
  Sprinter and the other ProMaster lengths (ADR-0010, `docs/MISSION.md`). No profile value changes
  until its source is documented.
- Van profiles (ADR-0010, `docs/MISSION.md`): the Transit 250 High Roof **options and weights**
  research is in `docs/vans/transit-250-hr-options.md` (2025 Ford rows, seen as search excerpts:
  Ford's own PDFs returned 403, so open them in a browser to confirm). Still open: the
  **dimensions research** (every profile field in `src/vans/transit-148-hr.ts`: height, widths,
  wheel tubs, door openings, with a URL each) and the profile itself, then the other Transit
  lengths and roofs, Sprinter, ProMaster. **Found along the way:** Ford sells passenger vans only
  as T-350 and T-350 HD, so "250 passenger van" in ADR-0012 and `docs/OWNER.md` needs the owner's
  check against the real van's door-jamb label. The 12-passenger 350 high roof has about 2,660 lb
  of payload (Ford), well under the 250 cargo van's 3,300 to 3,750 lb; check it against the
  family build's weight.
- Van profiles: research docs and sources for the Transit 250 High Roof first (ADR-0010,
  `docs/MISSION.md`), then the other Transit lengths and roofs, Sprinter, ProMaster. Done so far:
  Transit 148 extended high roof (`docs/vans/transit-148el-hr.md`), but only `heightBare` and
  `wellsBare` have a published source; the rest are estimates to confirm against Ford's Body
  Builders Layout Book or by measuring (the doc lists which). Also done: ProMaster 159 extended
  high roof, cargo van (`docs/vans/promaster-159ext-hr.md`, `src/vans/promaster-159ext-hr.ts`).
  Only `wellsBare` (56.0") and `slideWidth` (49.2") are `spec`, from Ram's Body Builder chart, and
  even those were seen only as a search excerpt (the PDF came back as binary). Still estimate or
  unconfirmed: `heightBare` (76.0, 77.1 and 77.6 all appear), `widthLowBare`, `wellLength`, `wellTub`
  (builder numbers), `doorOpening`, `floorAboveGround`; `slideRear`, `wellStart` and `buildLength`
  are worked out from the 14.4" the extended body adds, and the other five values are guesses
  copied from the regular 159. Model years supported are 2020 to 2026, not the "2014 and later" in
  the goal. Open: read the Ram chart PDF in a browser and find Ram's Body Builder guide for the
  pillar and wheelhouse positions. The Transit 148 HR and ProMaster 159 HR profiles still have no
  research docs and no `ref` URLs. **Found along the way:** the ProMaster 159 HR profile has
  `wellsBare` 49.6, but Ram lists 56.0 between the wheel wells; fix it when that profile gets its
  research doc.
  Builders Layout Book or by measuring (the doc lists which). The Transit 148 HR and ProMaster
  159 HR profiles still have no research docs and no `ref` URLs.
- **Ram ProMaster 136 high roof** is added (`docs/vans/promaster-136-hr.md`,
  `src/vans/promaster-136-hr.ts`, 2026-12-01), with open gaps. Every source was seen only as a
  search excerpt (Jack Powell and Scott Evans returned 403; Upfit Supply and Parked in Paradise
  returned only the page header; the Ranger Design PDF was binary; the Ram chart was not
  fetched). Only `heightBare` (77.1) is `spec`, and its Ram Body Builder column is identified from
  the wheelbase row of an excerpt, not from the chart. Open: open Ram's "ProMaster Views & Charts"
  and confirm the 136 high roof column (third of five), then read the labelled rows for the side
  door, the rear opening and width between wheelhousings to promote `wellsBare` (55.8) and
  `slideWidth` (49) to `spec`; find the model years (2017 to 2018 pages say 76.0" high, 2022 and the
  chart say 77.1", 2026 says 77.6"; nothing found for 2014 to 2016); confirm the Upfit Supply 17"
  wheel-well height (`wellTub`; the 159 profile's 11" has no source and may be wrong). Unsourced and
  still guesses: `widthTopBare`, `curveStartBare`, `wellStart`, `wellLength`, `doorOpening`,
  `floorAboveGround`, `floorRib`, `wallCavity`, `pillarFirst`, `pillarSpacing` (copied from the 159
  HR), and `slideRear` (68.8) and `buildLength` (90), which are the 159 values shifted by 23.2".
  `npm run typecheck` and `npm test` were not run for this change (no shell in the session); run
  them, and fix any module that throws on the shorter floor so it reports through `checks`.
  The ProMaster 159 HR profile still has no research doc and no `ref` URLs.
  Builders Layout Book or by measuring (the doc lists which). The Transit 148 HR
  (`docs/vans/transit-148-hr.md`) and ProMaster 159 HR (`docs/vans/promaster-159-hr.md`) have
  research docs, but no value in either profile is `spec` yet.
  Builders Layout Book or by measuring (the doc lists which). Also done (2026-12-01): Transit 130
  low roof and Transit 148 low roof (`docs/vans/transit-130-lr.md`, `docs/vans/transit-148-lr.md`),
  all values `estimate`; see the low roof items above. Still without a profile: the medium roof on
  130 and 148, the Sprinter. The Transit 148 HR and ProMaster 159 HR profiles still have no `ref`
  URLs, and the ProMaster has no research doc.
- Sliding door height into the van profiles (`slideHeight`); the cabinets module uses an estimate.
- Factory roof points drawn evenly spaced; use Ford's real positions.
- Share a build by link (recipe in the URL), open read-only with "make a copy" (`docs/MISSION.md`).
- Record voice clips for the new steps: `npm run voice -- --dry-run` shows the cost (423 files,
  63,288 characters as of 2026-12-01, now that every sample build is recorded on every van); tell
  the owner the count before recording. Until then those lines are silent: the browser voice is
  gone, so voices never mix.
- 2D drawings exist only for the lifting-bunk bed; the platform bed has none.
- Show a van value's `ref` link and its spec/estimate badge source on the Setup page. The `ref`
  field exists on `NumDef` but nothing displays it yet (needs `npm run shots` and visual review).

## Known rough edges

- Water tanks: the NW Conversions and TORVA 20 arch sizes are estimates (not published); the
  tank-fit check warns. Eight straps per tank at 20 times the full weight is a lot of straps:
  consider rated cam straps to proper anchor points, or end cleats plus fewer straps.
- Family galley: no stove and an upright fridge to fit a 42" counter between the driver tank and
  the bench.

- Family build galley: a 47" counter between the wheel well and the bench leaves one cupboard and
  only 9 1/4" between sink and stove.
- With the bathroom at the front, the bench USB lands above the toilet cabinet.
- The front-bathroom-on-the-passenger-side combination always fails the sliding door check on both
  vans (the door runs to the bench).
- Water heaters don't fit the family build's galley as drawn; propane fits in none of the samples.
- Panels "ahead of the build" on the roof are drawn past the end of the 3D shell.
- `public/voice/` keeps old clips forever; add a prune option.
