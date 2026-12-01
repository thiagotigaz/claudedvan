# Backlog

Open work, most important first. Pick from the top. When you finish an item, delete it here in
the same PR. When you find new work you won't do now, add it with enough context to start cold.

## Now

1. **Water tanks: ready-made only (ADR-0009).** Rewrite `src/modules/water.ts` from the custom
   tank shape to ready-made tank models (dimensions in `data/catalog-water.csv` Notes; Agile
   Offroad Transit wheel-well tank about 44 1/2" x 12 1/2" x 16", 20 to 25 gal, about 4" inboard
   of the tub). The module should set `frontPostsOnBed: 1` in its `resolve`. Adapt neighbors to
   the footprint: narrow the under-bed carcass if the tank reaches inboard of it, keep the galley,
   toilet cabinet and electrical bay clear of the tank's ends (it runs past the tub at both ends),
   and keep checks for beams, balance and straps.
2. **Batteries don't fit the electrical bay.** With tanks behind the wheel wells too, decide a
   battery location (under the bed in the carcass, under the bench, a bigger bay) and model it.
   The power module's bay-fit check says how much room is missing.
3. **One battery doesn't run the AC all night** in the family build (about 1.8 days off grid,
   6.9 of 8 hours of cooling). Depends on item 2.
4. **Catalog store links** (ADR-0008): finish re-sourcing so each part has preferred-store options
   with the best value as the default (extra options as `<id>-<store>` rows in the same Group).
   Stopped on 2026-12-01 when the session's web-search limit ran out. Still to do in
   `data/catalog.csv`: adhesive-90, mattress-full-4, rope, pins, wire-12-3, wire-speaker,
   usb-socket, socket-12v, ac-outlet, speakers, fresh-tank, grey-tank, petg, asa, inserts,
   magnets, havelock-wool, bolt-3-8, sealant, l-track, slides-26-accuride, fantastic-fan,
   rivnut-tool-pull, mattress-shortqueen, velit-2000r, dometic-rtx2000, dometic-brisk2,
   porta-potti-565e, natures-head, toilet-vent, subwoofer; shore-inlet still links a search page.
   `thinsulate` is priced per foot from Amazon's 30 ft piece; the real 65 ft costs about $632.

## Next

- Swapped items don't change 3D sizes: fridges, batteries and tanks swapped on the Budget page
  keep the default item's size and bay-fit result. Read sizes per catalog id (`src/modules/hardware.ts`).
- Van profiles: research docs and sources for the Transit 250 High Roof first (ADR-0010,
  `docs/MISSION.md`), then the other Transit lengths and roofs, Sprinter, ProMaster.
- Sliding door height into the van profiles (`slideHeight`); the cabinets module uses an estimate.
- Factory roof points drawn evenly spaced; use Ford's real positions.
- Share a build by link (recipe in the URL), open read-only with "make a copy" (`docs/MISSION.md`).
- Record voice clips for the new steps: `npm run voice -- --dry-run` shows the cost (about 15,000
  characters as of 2026-12-01); tell the owner the count before recording.
- 2D drawings exist only for the lifting-bunk bed; the platform bed has none.

## Known rough edges

- Family build galley: a 47" counter between the wheel well and the bench leaves one cupboard and
  only 9 1/4" between sink and stove.
- With the bathroom at the front, the bench USB lands above the toilet cabinet.
- The front-bathroom-on-the-passenger-side combination always fails the sliding door check on both
  vans (the door runs to the bench).
- Water heaters don't fit the family build's galley as drawn; propane fits in none of the samples.
- Panels "ahead of the build" on the roof are drawn past the end of the 3D shell.
- `public/voice/` keeps old clips forever; add a prune option.
