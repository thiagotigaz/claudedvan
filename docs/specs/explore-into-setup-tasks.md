# Tasks: Explore folds into Setup

The work for [explore-into-setup.md](explore-into-setup.md) (the spec, § numbers below) and
[ADR-0029](../adrs/0029-explore-into-setup.md). Each task is one PR, mergeable on its own, and leaves
`main` working. Once the owner approves the plan, each task becomes a GitHub issue in a milestone
"Explore into Setup" with the label `explore-into-setup`, under one epic issue; status lives there
(ADR-0016). A task whose dependencies are open is `blocked`; the PR that closes its last
dependency moves it to `agent-ready`.

**Who does what.** mergecrew branches may not touch `.github/`, `scripts/deploy.sh` or `.npmrc`
(ADR-0011). The task marked **owner** needs a real phone. No task needs a van.

**Rules for every task:**

- **Follow the spec.** If something in it is wrong, change the spec in the same PR and say why.
- **No new dependency.**
- **Pure logic in `src/gallery/` or `src/engine/`**, with tests written first, no React and no DOM.
- **Legibility is the acceptance test.** After a change to a page, run `npm run shots`, look at the
  1400 px and the `-phone.png` (390 px) shots, and put the before and after in the PR. No sideways
  scroll at 390 px; buttons 44 px on phones (MW-03).
- **Size** (ADR-0019, spec §7): paste the `npm run build` size table before and after. Never edit
  `scripts/budget.json`.
- **Analytics:** each changed event gets its README Analytics row in the same PR.
- **Checks:** `npm test`, `npm run typecheck` and `npm run build` pass, locally and in CI.
- Anything found and not done becomes a `follow-up` issue linked from the PR.

| Id | Title | Depends on | Who |
|---|---|---|---|
| EX-01 | Build cards in Setup's first fold: Look around, Start from this, van filter | — | mergecrew |
| EX-02 | Explore leaves the nav; `#explore` opens Setup's first fold; the freed phone tab | EX-01 | mergecrew |
| EX-03 | Try it on a real iPhone and Android | EX-02 | owner |

### EX-01: Build cards in Setup's first fold

Spec §4, §6, §7. Move Explore's `Card` and `useFacts` to `src/components/BuildCards.tsx`; Explore
uses the new component, so it looks the same. Setup's `sample` fold becomes "Start from a build":
the cards from `exploreCards()`, the van filter (shown only when the cards cover more than one
van, default per §4), and the two buttons per card (the card body is not a button, spec §11). "Look around" calls App's `openCard` (passed
down like `pickSample`); "Start from this" calls `pickSample` for a sample, and an `addGallery`
path for a gallery card. Remove `SamplePrice`. Tests: the default van filter (your van; All vans
when no card is on it); which cards show for each van; a gallery card's "Start from this" adds a
gallery build. Shots: Setup at 1400 and 390, Explore unchanged.

### EX-02: Explore leaves the nav

Spec §5, §6, §8. Remove `explore` from `PAGES`, `PHONE_TABS`, `MORE` and the analytics page list;
`#explore` opens Setup with the first fold open and in view, then the hash becomes `#setup`.
`openCard` stops writing `#explore`. The freed phone tab goes to Drawings (spec §8, §11).
The phone tabs become Build, Setup, Drawings, Budget; Drawings leaves `MORE`. Delete `ExplorePage.tsx` and its CSS; move the `.xcard` styles with the component.
Update My builds' guide text, README (Explore section, analytics rows, `src/pages/` and
`src/gallery/` lines) and `scripts/shots.sh` (drop `explore` and `explore-phone`). If CB-05 (#217)
has landed, move its "Compare with your build" link to the card's "Showing now" line. Tests:
`fromHash('#explore')` is `setup`; `routeOf('#explore').page` is `setup`.

### EX-03: Try it on a real iPhone and Android

**Owner.** On claudedvan.com, on a phone: open `claudedvan.com/#explore` and land on the builds;
filter by van; Look around a build and start from it; Start from a build directly; check the new
phone tab. Anything wrong becomes a `follow-up` issue.
