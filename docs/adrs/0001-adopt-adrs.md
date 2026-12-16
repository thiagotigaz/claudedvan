# ADR-0001: Record decisions as ADRs

**Status:** Accepted — 2026-12-01. Where open work goes amended by ADR-0016 (GitHub issues).

## Context

The owner is handing day-to-day building of this app to [mergecrew](https://mergecrew.dev), an
agentic team that plans, codes, reviews and deploys on its own. The design so far was decided in
long conversations: van layout, structure, safety rules, how prices are found, what the owner
picked for their own van. None of that is visible in the code alone, so an agent could undo a
deliberate choice without knowing.

## Decision

Every decision that shapes the product, the build advice or the code goes in `docs/adrs/` in the
same format mergecrew uses for itself: Context, Decision, Consequences, Alternatives considered.
Open work goes in `docs/BACKLOG.md` (since ADR-0016: in GitHub issues). The owner's needs and preferences live in `docs/OWNER.md`.
`CLAUDE.md` points agents at all three.

## Consequences

- A PR that changes a recorded decision includes a new ADR that supersedes the old one.
- Agents look here before asking the owner the same question twice.

## Alternatives considered

- **One long decisions file.** Harder to link to, and edits blur what changed when.
- **Code comments only.** They explain how, not why, and don't cover product or safety choices.
