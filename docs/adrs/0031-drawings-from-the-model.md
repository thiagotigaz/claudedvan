# ADR-0031: Drawings come from one registry; every module's are generated from its solids unless curated; phone labels are numbered markers in screen pixels

**Status:** Accepted — 2026-12-16 (proposed 2026-12-14). Spec: [drawings-everywhere.md](../specs/drawings-everywhere.md).
Amends the CLAUDE.md rule "Text in drawings is sized in inches", for phone markers only.

## Context

The Drawings page draws one bed, hand-made in five React views that read `g` from `derive()`.
Four of eight sample builds, every couple build among them, get no drawings at all, and no module
other than the bunk bed has any. On a 390 px phone the existing views can't be read: inch-sized
text needs about 7.3 px per inch to reach 11 px, so a phone shows about 53" at a time, while labels
sit in a margin 40" or more from their parts. The project review of 2026-12-14 found both problems,
and the owner picked this plan the same day.

## Decision

- **One registry.** `drawingsFor(project)` lists a build's sheets and their views. The page, the
  phone tab and the print binder read it; nothing checks module ids by hand.
- **Curated or generated.** The bed's hand-made views stay as the curated bed sheet, split so the
  platform bed shares the lower-bed layers. Every other furniture module gets views generated from
  its solids: orthographic boxes, dimension chains, a height ladder, numbered labels. A module may
  add named dimensions and notes as data. A new module gets drawings without a new view file.
- **Labels and the cut list share part ids,** so a drawing can't name a size the cut list doesn't.
- **On phones, labels are numbered markers in screen pixels,** with an HTML list under the drawing
  and tap-to-zoom. Linework and dimension text stay in inches and scale with zoom.
- **A legibility test** composes every module on every van and fails on overlapping text, text
  under 11 px at the opening zoom on a 390 px screen, or a negative box.

## Consequences

- Every build has at least an overview sheet, so the Drawings tab means something for every van.
- Generated views will look plainer than the hand-made bed views. The test and the 8-dimension cap
  keep them readable; curated data adds what matters.
- Some modules need better solids first (overhead cabinets, bathroom).
- The print binder (PB-10) prints the registry, so it covers every build.
- The CLAUDE.md rule on text in inches gets one exception: phone markers.

## Alternatives considered

- **Hand-drawn views for every module.** Best quality, but about 7 modules × 3 views now, and every
  new module (and every community module) needs its own. It doesn't fit "the app is a framework".
- **Generated only, retiring the bed views.** Loses the bed's meaningful dimensions ("kids
  headroom") and its two cuts.
- **Every label at a fixed pixel size.** It reads on phones, but labels then overlap linework when
  you zoom out, and it breaks the inch rule everywhere instead of in one place.
- **Keep inches and open zoomed in** (today). Measured: 0 of 33 labels on screen in the Rear view.
