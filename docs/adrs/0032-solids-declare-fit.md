# ADR-0032: Solids say how they may overlap; one clash check runs after the whole build

**Status:** Accepted — 2026-12-16 (proposed 2026-12-14). Spec: [clash-check.md](../specs/clash-check.md). Builds on
ADR-0002 (modules per slot) and ADR-0028 (moving parts).

## Context

Modules check the overlaps their authors thought of, each with its own helper and its own list of
what doesn't count. Modules run in slot order and see only earlier modules' parts. A probe over the
8 samples and 512 module swaps (2026-12-14) found real clashes that pass every check: in the family
build, the rooftop AC overlaps the fan, the heater tank sits on the drain, and the battery tray pokes
through its cupboard. It also found 96 overlaps that are intended (power gear in its cupboard,
drains through the floor), and no field that tells the two apart: `kind` is a drawing colour. The
owner picked this plan on 2026-12-14.

## Decision

- **Solids carry intent:** an optional `fit` (`space`, `soft` or `pass`), `within` (must stay
  inside a part) and `cuts` (notches or replaces a part). Defaults come from today's fields, so most
  solids need no change.
- **One check runs after compose, over the whole build,** for parts from different modules and for
  parts through the van's skin or roof. Its tolerance is 1/4" of contact, and it skips pairs a
  module's own check already judges (`Check.parts`).
- **It starts as a warning,** with a ratchet test listing known clashes, so CI catches new ones
  before any screen does. A fail level comes later, with the owner's OK.
- **Reversed boxes on `h` or `d` are recorded,** not silently swapped away.

## Consequences

- Slot order stops hiding clashes, and the four lists of "what doesn't count" become one rule.
- Each new module must tag its containers and pass-through parts, or CI fails. That cost is the
  point.
- Bulky bought items need a solid, so they can be checked.
- About 0.06 ms per compose, which fits Setup's what-ifs.

## Alternatives considered

- **More pairwise checks in modules.** That's today: it misses what nobody thought of, and depends
  on slot order.
- **Use `kind` to decide.** It is a colour, used loosely (the heater tank is `'drawer'`), and
  changing it would change the 3D.
- **A physics or CSG library.** It brings a dependency and size for boxes we can sweep in 0.06 ms.
