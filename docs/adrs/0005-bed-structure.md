# ADR-0005: Bed on wall ledgers and beams; rear post feet through the floor on steel plates

**Status:** Accepted — 2026-11-30. Front posts amended by ADR-0009. "Nothing else is screwed into the van's steel" amended by ADR-0012 (the folding bench bolts through the floor on steel plates) and ADR-0025 (the propane locker bolts through the floor).

## Context

The family layout is a fixed lower bed across the rear for two adults and a bunk above it for two
kids. An early design anchored the bed with T-nuts in the floor plywood; the owner doubted they
would hold, found the design overcomplicated, and pointed out that wood already spans wall to
wall. Later the owner asked for the posts to go through the floor with a steel plate under the van.

## Decision

- Two 2x4 ledgers bolt on edge to the wall pillars, one M8 rivnut and bolt at every pillar they
  cross. Three (or more) 2x4 beams span wall to wall on the ledgers; the middle one is held up by
  whatever is under the bed (partition, legs or drawer dividers). A 3/4" plywood deck sits on the
  beams, notched around the pillars it reaches.
- Four plumb 2x4 posts guide the bunk. Rear post feet: a 2 x 2 x 3/16" steel angle bolted
  through the floor with two 3/8" grade 5 bolts into a 3 x 6 x 3/16" steel plate under the van,
  sealed, with a plywood pad replacing the floor foam under the foot. The holes are drilled in the
  floor phase after checking underneath for frame rails, brake, fuel and EVAP lines.
- Nothing else is screwed into the van's steel except rivnuts in pillars and bows.

## Consequences

- The bed geometry lives in `src/model/derive.ts`; the 2D drawings exist only for this bed.
- Bed and floor steps carry the underneath-check wording; keep it when editing.

## Alternatives considered

- **T-nuts in the floor plywood.** Rejected by the owner: not trusted to hold.
- **Nothing through the floor.** Was the design for a day; the owner asked for through-bolted
  feet with plates, which is stronger and still avoids the steel elsewhere.
