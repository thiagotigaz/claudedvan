# ADR-0029: Explore folds into Setup until the gallery has builds of its own

**Status:** Accepted — 2026-12-08. Amends ADR-0014 (the Explore page). Spec: [explore-into-setup.md](../specs/explore-into-setup.md).

## Context

The owner, on 2026-12-08: "explore and setup pages seems redundant, do we need explore at all?"

Explore was planned as a library of builds people submit (spec
[saved-builds-and-explore.md](../specs/saved-builds-and-explore.md) §7, decision 6: "its own page,
`#explore`, in the nav"). That decision was made for the owner on 2026-12-02, before anyone had
submitted a build. Today the gallery is empty (`GALLERY = []`), so Explore lists the same eight
samples that Setup's "Start from a sample" fold lists. It adds a van filter, seats and beds on each
card, and a read-only look before you start. It also takes one of the four phone tabs, the scarcest
space in the app (mobile web first, epic #136).

## Decision

- **One place to pick a build to start from: Setup's first fold**, renamed "Start from a build".
  It shows Explore's cards (gallery builds first, then the samples) with the price, seats and beds,
  and the van filter when the cards cover more than one van.
- **A card does two things:** "Look around" opens it read-only, the way Explore does today (the
  banner then offers "Start from this build"), and "Start from this" adds it to your builds at once,
  the way a sample button does today.
- **Explore leaves the nav** on desktop and phone. `#explore` keeps working: it opens Setup with
  that fold open, so links already posted still land on the builds.
- **The page comes back when the gallery outgrows a fold,** or when stage 3 (accounts, public
  builds, #63) opens. The owner decides when; this ADR is then superseded.
- Analytics keep their event names (`gallery_build_opened`, `explore_filtered`, `sample_selected`),
  so GA4 history stays comparable; only where they are sent from changes.

This supersedes decision 6 of the saved-builds spec. Nothing else in that spec changes: the gallery,
"Submit to the gallery" and the gallery checks stay.

## Consequences

- A phone tab is freed; Drawings takes it (owner, 2026-12-08, spec §8).
- Setup's first fold gets heavier: each card composes its build for its numbers. It already
  composes every sample for its price, so the work is the same; it stays lazy, one card at a time.
- The Explore page's chunk goes away; the card code moves into the shell (about 1 KB gzip, spec §7).
- Compare's "way in from Explore" (CB-05, #217) becomes a way in from a build card on Setup.

## Alternatives considered

- **Keep Explore and drop the samples from Setup.** Setup's fold is where a first visit and every
  "start over" begin; sending people to another page to pick a build adds a step.
- **Keep both as they are.** Two lists of the same eight builds that act differently when tapped
  (one previews, one starts a build) is the confusion the owner noticed.
- **Hide the Explore tab only while the gallery is empty.** The nav would change by itself the
  day one build is added, and the two lists would still overlap.
