# ADR-0010: Every van number has a source or stays an estimate

**Status:** Accepted — 2026-12-01. See `docs/MISSION.md`.

## Decision

- A van profile value is `spec` only with a published source URL in its `ref`; a builder's
  measurement is `estimate` with its URL; a guess is `estimate` with a note saying so. Only the
  owner sets `measured`.
- Adding a van starts with `docs/vans/<van-id>.md`: every dimension with value, source and
  confidence, model years, and which source the profile uses when they disagree.
- US vans only for now: Ford Transit first (the reference build is a Transit 250 High Roof), then
  Sprinter, then ProMaster.

## Consequences

- The current Transit 148 HR and ProMaster 159 HR profiles are mostly estimates and need their
  research docs. Those docs now live in `docs/vans/`; open van-data gaps are GitHub issues labelled `van-data`.
