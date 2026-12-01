# 3D Printed Parts List - Transit Family Camper

## Rules before printing anything

1. **No PLA anywhere in the van.** Interior hits 60-70 C (140-160 F) parked in sun. PLA softens at ~55 C. Use PETG as the default, ASA near glass or roof, PA-CF (nylon carbon fiber) for anything that slides or carries sustained load.
2. **Nothing that holds a person or a 500 lb drawer is printed.** Bunk pins, bunk ledgers, pulleys, cam cleat, drawer slides, seat hardware, ladder hooks that take body weight: all metal. Printed parts can creep under constant load and fail without warning in heat.
3. **Metal threads, not printed threads.** Heat-set inserts for anything that gets screwed more than twice.
4. **Orient layers against the load.** Hooks and clips print lying on their side so the layer lines are not the shear plane.
5. **Walls 4+ perimeters, 30-50% infill** for anything structural-ish. Thin decorative bezels can be 2 perimeters, 15%.

## Tier A: print these, pure win (replaces bought hardware)

| Part | Qty | Material | Notes |
|---|---|---|---|
| Upper bunk corner glide blocks (ride in 1in aluminum angle) | 4 | PA-CF or PETG | Replaces UHMW sheet. Slight chamfer; 0.5 mm clearance per side; print spares |
| Rope fairleads / line guides on bunk frame and ceiling | 6-8 | PA-CF | Smooth radius 10 mm+; rope must not rub a sharp edge |
| Wire pass-through grommets for every rib and panel hole | 20 | PETG | Two-piece snap; sized to each hole. Replaces rubber grommets |
| Wire clips / cable saddles that bolt to plusnuts or screw to furring | 40 | PETG | M6 slot for plusnut mounting |
| PEX clips 1/2in, snap on | 30 | PETG | Red and blue filament to match hot/cold |
| Split loom end caps and junction boxes | 10 | PETG | |
| Drawer pulls (flush, for 3/4in fronts) | 2 | PETG | Through-bolt with M5 inserts; do not glue only |
| Drawer bump stops and anti-rattle pads | 8 | TPU | Flexible filament, 95A |
| Speaker enclosures / rings for 6.5in marine coaxials | 2 | PETG or ASA | Sealed back box; print in two halves and glue; add foam |
| Blue Sea USB and 12V socket bezels / mounting plates | 6 | PETG | Match wall panel thickness |
| 120V outlet surface boxes and covers | 3 | ASA | Only if inverter is 2000 W or less; keep 5 mm walls; flame-retardant ASA preferred |
| Switch plates for lights and fan | 4 | PETG | |
| LED light bezels and mounts | 6 | PETG | |
| Bunk rail brackets (hold a wood or fabric rail; rail itself takes the load) | 4 | PETG | Bracket is a guide, not the structure |
| Ladder hangers that locate the ladder (not carry weight) | 2 | PETG | Weight goes into steel hooks on the frame |
| Cabinet magnetic catches | 10 | PETG + 10x3 magnets | Phase 2 galley doors |
| Trim corners and edge caps for wall and ceiling panels | 20 | PETG | Hides plywood edges and gaps |
| Flare trim for bed bump-outs | 4 | PETG | Match curve of rib cavity |
| Window shade / curtain track clips | 20 | PETG | |
| Fan remote and key holder | 1 | PETG | |
| Cup holders, phone cradles, toothbrush and spice racks | as wanted | PETG | |
| Shoe bin dividers and drawer organizers | as wanted | PETG | |
| Tank sender and sensor brackets (Phase 2) | 2 | PETG | Tanks themselves strap with steel |

## Tier B: jigs and templates (print, use, recycle)

| Jig | Purpose |
|---|---|
| Rib contour templates | Trace Transit rib profile once, print it, cut insulation and panels to fit |
| Plusnut hole spacing template | Consistent 16in spacing on ribs |
| Fan hole corner radius template | 14in x 14in cut with correct corners |
| Pocket hole spacers for 1x3 and 3/4 ply | Repeatable Kreg setup |
| Drawer slide spacer blocks | Set both slides parallel at identical height |
| Panel edge scribe tool | Transfer wall curve to plywood |
| Wire label tags | Print letters; zip-tie on; survives heat better than tape |

## Tier C: do NOT print

- Bunk lock pins and sleeves (steel)
- Bunk ledgers or any bunk support (hardwood/steel)
- Pulleys, blocks, cam cleat (marine hardware)
- Drawer slides or slide mounts (steel)
- Seat or seatbelt hardware, anything (never)
- Bed slats or frame joints
- Ladder hooks that carry a kid
- Water tank straps or mounts (250 lb of water in a crash)
- Fuel or propane fittings, heater ducting near exhaust
- Battery hold-downs

## Design tips for the van

- Measure Transit rib hole spacing and sizes first; they repeat, so one grommet design covers most holes.
- Add 0.3-0.5 mm clearance for snap fits in PETG; it is less springy than PLA.
- Anything touching the steel body gets a thin TPU gasket or a rubber washer to stop rattles.
- Print 20% more clips than counted. They break, you lose them, and you find new wire runs.
- Keep STLs in this folder under /3d-parts so the build is reproducible.
