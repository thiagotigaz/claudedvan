# The owner

What the person this is built for needs, and how they like to work. Read before changing the
family build, the step text, or anything they will see.

## The family and the van

- The reference build: a family of four, two adults and two kids. Weekend trips. Everyone sleeps inside.
- A used **Ford Transit T-250 High Roof** cargo van (owner, 2026-12-03); target about $40,000 all
  in, van included. Ford sells the passenger van only as a T-350, so the 250 is a cargo van, and the
  belted 2nd row is the folding bench bed (`bench-fold`), not a factory bench. It bolts through the
  floor with new holes and steel backing plates (owner, 2026-12-03).
- **The van isn't bought yet** (owner, 2026-12-03). Until it is, van numbers come from Ford's
  published documents (`spec`, with the URL) or stay `estimate`. No task asks the owner to measure
  the van, read its labels or give its colour.
- Assumes a garage, a handy builder and a 3D printer (parts in PETG, ASA or PA-CF; never PLA, never
  load-bearing).
- The project will run for over a year, and the design will change many times.

## What they asked for, in their words when it matters

- "Build this as a framework that is easy to tweak and reconfigure", "a tool I will share with
  other campers", "pick and choose whatever parts and compare price".
- See every step in order, in 3D, hover and click parts for the price; "everything needs to be
  built in order": insulation, wires, plumbing, then close the walls, then the bed.
- Steps you can expand and play "with animations", labels on what you're looking at, more detail
  where it matters (they found the layout step confusing at first).
- Click a part to open the store in a new tab.
- A woman's voice reading the steps (ElevenLabs, voice Alice).
- Options for solar, batteries, storage, drawers, galley, heat, hot water, air conditioning,
  bathroom, TV, subwoofer, and different layouts.
- Buying: several options per part, best value first; prefer Amazon, Home Depot, Lowe's,
  Grainger, AliExpress, eTrailer; avoid unknown websites (ADR-0008).
- Water tanks over the wheel wells, ready-made only (ADR-0009). Heater: VEVOR.
- Sound deadener on the floor and the wheel wells, not just the walls (ADR-0013).
- Doesn't like the under-bed drawers (alternatives exist).

## How they like answers and text

- Short. Lead with the outcome. Numbers in tables.
- Plain language in step text, measurements as inches with shop fractions (1 1/2").
- They often send new requests mid-task; capture each one as a GitHub issue if it can't be done now (ADR-0016).

## Where things are

- Live: https://claudedvan.com. Code: github.com/thiagotigaz/claudedvan.
- Built and run day to day by [mergecrew](https://mergecrew.dev); PRs from `mergecrew/` branches
  auto-merge when CI passes.
