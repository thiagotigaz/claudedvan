# ADR-0025: Hot water and propane are swappable options; propane lives in one sealed, floor-vented locker

**Status:** Proposed — 2026-12-04. Issue #168. Spec: [`specs/hot-water-and-propane.md`](../specs/hot-water-and-propane.md).
Tasks: [`specs/hot-water-and-propane-tasks.md`](../specs/hot-water-and-propane-tasks.md). Builds on
ADR-0002 (framework), ADR-0003 (phases), ADR-0007 (routing), ADR-0008 (catalog), ADR-0010 (sourced
numbers) and ADR-0021 (power cupboard).

## Context

The family build has no hot water and no propane in the van (decision D6 of the family build
fixes, 2026-12-03: "none now, plan it separately"). The app already has a 120V water heater, a
propane water heater, a diesel combi and a built-in propane cooktop, but:

- The propane appliances each buy their own cylinder, regulator and alarm, and only warn that the
  locker "is not drawn yet". Nothing models where propane is kept, how it vents or how it is
  tested, and two propane appliances buy everything twice.
- The 120V water heater always warns that it needs a 2,000 W inverter, and its energy isn't in the
  budget. No 120V load is checked against the inverter.
- NFPA 1192 (RVs) and NFPA 58 (cylinders in vehicles) have clear propane rules: a container
  compartment vented at the top and the bottom, a hold-down for 8 times the full cylinder, two-stage
  regulation, pressure and leak tests, a listed propane detector, direct-vent appliances. They
  are written for RV makers, not for a van someone builds at home.

## Decision

1. **Hot water and cooking stay swappable modules.** Hot water: none, 120V tank, propane on demand,
   or the diesel combi in Heat. Cooking: camp stove, induction plate, built-in propane cooktop, none.
2. **A 120V load says its 120V watts** (`Load.acW`). The power system leaves a load the inverter
   can't run out of the battery's daily energy and says which inverter would run it.
3. **Propane is its own slot.** When a build has propane, it has one supply: a sealed locker that
   stands on the floor, vented through the floor at the bottom and the top, bolted through the
   floor on steel backing plates for 8 times the full cylinder, with a two-stage regulator inside.
   Every propane appliance asks for gas with an `lp` fixture, as wires and water are asked for
   (ADR-0007).
4. **Propane lines** run as a fourth routed system, `lp`: one continuous line from the locker to
   each appliance, low, inside furniture. The only joints are in the locker and at the appliance.
   Never inside a closed wall, under the floor, through the electrical bay or power cupboard, or
   across the sliding door opening.
5. **The code's propane rules become checks and step text**, with the standard and section named,
   and one plain warning that a self-built van isn't certified and where it falls short (its
   locker opens inside the van). One propane and CO alarm per build, bought once, for any propane
   burned inside, the camp stove included.
6. **The family build stays free of installed propane.** Its recommended hot water is a 120V tank
   under the galley sink, heated from the batteries through a 2,000 W inverter, with a hot and cold
   shower at the rear doors. The camp stove's 1 lb cylinders ride under NFPA 58's vehicle rules and
   leave the van between trips. (Recommended; the owner's answers to spec §11 decide.)

## Consequences

- A new slot, `propane`, and a new run system, `lp`, with its colour in 3D. The README's slot list,
  run systems and shared step ids (`lp-holes`, `lp-test`) grow.
- Builds that have a propane appliance but no locker keep their purchases and get a warning, so no
  saved build changes total.
- Builds whose 120V loads are bigger than their inverter see those loads leave the energy budget
  and a new `inverter-size` warning.
- The family build: about +$322, a 2,000 W inverter instead of 1,200 VA, about 37 Ah per tank of
  hot water, and about 2.7 days off the grid on a day with the AC all night and a hot tank.
- When this ADR is accepted, ADR-0007 gets a one-line pointer for the `lp` system, and ADR-0012
  changes with the family recipe (HW-08).

## Alternatives considered

- **Propane water heater and cooktop in the family build.** Endless hot water off grid, but a
  locker, two floor vents, a wall cutout, a leak test and an RV technician, about $760 before the
  locker, in a van where two kids sleep. One swap away for other campers.
- **Diesel combi instead of the air heater.** One box for heat and hot water, on the fuel the
  heater already burns, but $1,350 to $2,870 more, about 21" x 19" of floor, and Truma sells it to
  makers only in the US.
- **A propane cylinder outside the van** (hitch carrier, rear door). NFPA 1192 bars containers on
  the rear wall and rear bumper. An underbody tank needs a Transit kit and Ford's frame rules;
  later.
- **Each appliance keeps its own supply.** Simple, but two appliances buy two cylinders,
  regulators and alarms, and nobody draws the locker.
- **No propane modules at all.** Other campers want them; ADR-0002 says the app is a framework.
