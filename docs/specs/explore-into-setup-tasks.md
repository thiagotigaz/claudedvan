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

Spec §4, §6, §7. Explore stays in the nav in this task and must look and work as before.

1. **Helpers first, tests first.** In `src/gallery/explore.ts` add `vansOf(cards)` and
   `defaultVan(cards, van)`; test them in `src/gallery/gallery.test.ts`: the distinct vans in
   card order; your van when a card is on it; `ALL_VANS` when none is.
2. **`src/components/BuildCards.tsx`**: move `Card`, `useFacts`, `FACTS` and `keyOf` out of
   `ExplorePage.tsx`. The card becomes a `<div>` with two buttons, "Look around" and "Start from
   this", instead of one `xopen` button (spec §4). `ExplorePage` uses it with only "Look around"
   (a prop hides "Start from this"), so Explore is unchanged on screen.
3. **App.** Add `startCard(card)` (sample: as `pickSample`; gallery: `addGallery(…)`, `source:
   gallery`; both `settle()`). Move the `#explore` hash write out of `openCard` into
   `ExplorePage`'s `open`. Pass SetupPage `cards: { open: openCard, start: startCard, keep:
   keepShared, viewing: fromCard }`.
4. **SetupPage.** The `sample` fold becomes "Start from a build": the van filter (only when
   `vansOf(exploreCards(ALL_VANS)).length > 1`; first value `defaultVan(…, recipe.van)`), the
   cards, the empty line, then "Reset to the sample". Read-only rules as spec §4. Remove
   `SamplePrice` and `samplePrices`; keep the `samples` `PickOption` list (Compare uses it).
   `sample_selected` on "Start from this" for a sample; `explore_filtered` on filter change.
5. **README** Analytics rows for `gallery_build_opened`, `explore_filtered`, `sample_selected` and
   `build_created` say Setup too.

**Done when:**
- [ ] On Setup at 1400 and 390 px, the first fold shows cards with price, seats and sleeps, the
  van filter set to the open build's van, and two 44 px buttons per card on phones.
- [ ] "Start from this" on a sample adds it and opens it; on a gallery card (add one in a test,
  not in `GALLERY`) it adds a gallery build.
- [ ] "Look around" shows the build read-only; the address stays `#setup`; a reload stays on
  Setup; only that card's "Start from this" is enabled, and it keeps the build like the banner.
- [ ] Explore looks and works as before.
- [ ] `npm test`, `npm run typecheck`, `npm run build` pass; size table before and after; shots
  of Setup and Explore before and after in the PR.

### EX-02: Explore leaves the nav

Spec §5, §6, §8. Needs EX-01 merged.

1. **Nav.** `explore` leaves `PAGES`, `PHONE_TABS` and `MORE`. The phone tabs become Build,
   Setup, Drawings, Budget; `MORE` becomes Wiring, Cut list, Tools, Parts, Sources, About.
   Update the comment above `PHONE_TABS`.
2. **Redirect.** `#explore` → Setup with the `sample` fold open and in view, the hash replaced
   with `#setup`, and on a first visit the intro hidden without `settle()` (spec §5, steps 1–3).
   Works on first load and on `hashchange`.
3. **Delete** `src/pages/ExplorePage.tsx`, its import, `.page.explore` and `.xempty`. `openCard`
   no longer touches the hash. Keep the card styles for `BuildCards`.
4. **Analytics.** `explore` leaves `PAGES` in `src/analytics.ts`; `routeOf('#explore')` is
   `{ page: 'setup' }`; change the two `#explore` expectations in `src/analytics.test.ts` to
   `#setup`. README Analytics: `gallery_build_opened` and `explore_filtered` are sent from Setup.
5. **Text.** My builds' guide says "the gallery", not "the Explore gallery". README: drop the
   Explore bullet (fold one line about the cards into the Setup bullet), fix the `src/pages/` and
   `src/gallery/` layout lines.
6. **Shots.** Drop `explore` and `explore-phone` from `scripts/shots.sh`.
7. **Compare.** If CB-05 (#217) has landed, move its "Compare with your build" link from the
   Explore card into the card's "Showing now" line, keeping `compare_opened` source `explore`.

**Done when:**
- [ ] No Explore link on desktop or phone; the phone tabs read Build, Setup, Drawings, Budget,
  More.
- [ ] `/#explore` in a fresh browser (no storage) shows Setup's cards, not "Pick your van", and the
  address reads `#setup`; starting a build from a card replaces the untouched first sample
  (one build in My builds, not two).
- [ ] `/#explore` in a browser with builds opens Setup on the cards; typing `#explore` in the
  address while on Build does the same.
- [ ] Tests: `fromHash` / the redirect (`#explore` → `setup`), `routeOf('#explore').page` is
  `setup`.
- [ ] `npm test`, `npm run typecheck`, `npm run build` pass; size table before and after (the
  shell should shrink); Setup and phone-nav shots before and after in the PR.

### EX-03: Try it on a real iPhone and Android

**Owner.** On claudedvan.com, on a phone: open `claudedvan.com/#explore` and land on the builds;
filter by van; Look around a build and start from it; Start from a build directly; check the new
phone tab. Anything wrong becomes a `follow-up` issue.
