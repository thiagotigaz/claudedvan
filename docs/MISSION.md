# Mission

Camper Van Workbench (https://claudedvan.com) becomes a van-build planner anyone can use and share:
pick your own van, pick a module for each part of the build, change any dimension, and get the
build order, a 3D view of every step, a cut list and a priced shopping list. A build is a small
piece of JSON, so it can be shared with a link.

The reference build is a **Ford Transit 250 High Roof**, so that van comes first and has to be right.

## Scope for now

US market vans only:

1. **Ford Transit** (2015 and later), first: every wheelbase / length / roof combination sold in
   the US (130", 148", 148" extended; low, medium, high roof), and which of them come as 150,
   250, 350 and 350 HD. Start with the 250 High Roof.
2. **Mercedes-Benz Sprinter** (2019 and later, VS30): 144" and 170", standard and high roof, and
   170" extended.
3. **Ram ProMaster** (2014 and later): 136", 159" and 159" extended, standard and high roof.

No Brazil or Europe vans yet.

## How a van gets added

The contributor guide, with what each profile number means, where the body builder guides are and a PR checklist, is [`vans/README.md`](vans/README.md).

1. **Research.** Write `docs/vans/<van-id>.md`: every dimension the van profile needs (see
   `src/vans/transit-148-hr.ts` for the list), each with its value in inches, where it was found
   (a URL), and how sure it is. Prefer the manufacturer's body builder / upfitter guides and spec
   sheets; then dealer spec pages; then well-documented builder measurements. When sources
   disagree, list them all and say which one the profile uses and why. Note the model years each
   number applies to.
2. **Profile.** Add `src/vans/<van-id>.ts`; `src/vans/index.ts` picks it up on its own. A value backed by
   a published source is `source: 'spec'` with the URL in its `ref`; a builder's measurement is
   `estimate` with the URL; a guess stays `estimate` with a note saying so. Only the owner sets
   `measured`.
3. **Fit.** `src/engine/compose.test.ts` composes every module in every van; keep it passing. If
   a module cannot fit a van, the module should say so through `checks`, not crash.

## Sharing and configurability (after the Transits are in)

- Share a build with a link (the recipe encoded in the URL) and open a shared link read-only, with
  "make a copy".
- A van picker on Setup grouped by make, then wheelbase, then roof.
- Every module adapts to the shell it is given; nothing assumes a Transit.
- A gallery of sample builds for several vans.
- Several builds per browser, build files, and sample builds and a gallery of picked builds in
  Setup's first fold (ADR-0029); short links and accounts later, only if use asks for them (spec:
  [`specs/saved-builds-and-explore.md`](specs/saved-builds-and-explore.md), ADR-0014). The app
  keeps working with no server.
