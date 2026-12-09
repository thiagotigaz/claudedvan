# Spec: Explore folds into Setup

**Status:** Approved by the owner — 2026-12-08 (all recommendations). Decision record:
[ADR-0029](../adrs/0029-explore-into-setup.md). Tasks: [explore-into-setup-tasks.md](explore-into-setup-tasks.md).

**In short.** Explore and Setup's "Start from a sample" fold list the same eight builds, because
the gallery is still empty. This plan moves what Explore does better into that fold (cards with
price, seats and beds, a van filter, a read-only look before you start), removes Explore from the
nav, and frees a phone tab. `#explore` keeps working. Nothing new is downloaded, and there's no new
dependency.

The owner asked on 2026-12-08:

> "explore and setup pages seems redundant, do we need explore at all?"

## 1. Goals

- One list of builds to start from, on Setup, that does everything Explore does today.
- Tapping a build never adds it to your builds by surprise: you can look first or start at once.
- One fewer page in the nav; a phone tab freed for a page people use more.
- Links to `#explore` already posted still show the builds.

## 2. Non-goals

- Stage 3's public Explore (accounts, public builds, #63). When it is planned, the page comes back
  (ADR-0029).
- Changing the gallery itself, its checks (`galleryErrors`) or "Submit to the gallery".
- The seat count on cards for builds with no seats module (#113). It stays its own issue and applies
  to the cards wherever they are.
- The first-visit "Pick your van" step (`SetupIntro`). It stays as it is.

## 3. What exists today

| Thing | Today | Where |
|---|---|---|
| Explore page | `#explore`, in `PAGES` after Setup and in the four phone tabs. Van filter, then cards: gallery builds first, then samples. A card shows name, van, blurb, price, seats, sleeps, credit. Tapping opens the build read-only through App's `shared` state; the banner says "Start from this build". | `src/pages/ExplorePage.tsx`, `src/gallery/explore.ts`, `src/App.tsx` (`openCard`, `fromCard`, `keepShared`) |
| Setup's first fold | "Start from a sample": a button per sample with name, blurb and price. Tapping adds the sample as a new build and opens it. "Reset to the sample" when the build differs. | `src/pages/SetupPage.tsx` (`folds`, id `sample`; `SamplePrice`) |
| Gallery | Empty (`GALLERY = []`). "Submit to the gallery" in Setup's My builds fold opens a GitHub issue. | `src/gallery/index.ts`, `src/gallery/submit.ts` |
| Analytics | `gallery_build_opened`, `explore_filtered` from Explore; `sample_selected` from Setup; `explore` is a page value. | `src/analytics.ts`, README "Analytics" |
| Phone nav | Four tabs (Build, Setup, Explore, Budget) and a More sheet. | `src/App.tsx` (`PHONE_TABS`, `MORE`) |

## 4. The fold: "Start from a build"

- Title "Start from a build". Summary line unchanged (the sample's name and how many values differ,
  or "Your own build").
- **Cards, not buttons.** Explore's `Card` and `useFacts` move to `src/components/BuildCards.tsx`
  and keep their lazy, one-card-at-a-time composing. Today the whole card is one `<button
  className="xopen">`; it becomes a `<div>` (name, van, blurb, facts, credit) with the two buttons
  below it, and the body is not clickable (owner, §11). Gallery builds first, then the samples,
  from `exploreCards()`. The family build keeps its "The owner's own build" label.
- **Van filter** above the cards, Explore's `<select>`. It shows only when
  `exploreCards(ALL_VANS)` covers more than one van (today three: Transit, ProMaster, Sprinter).
  Its first value is `defaultVan(cards, recipe.van)`: the `recipe` SetupPage gets when it mounts
  (your build, or the one you're looking at), or `ALL_VANS` when no card is on that van. Set once
  in a `useState` initializer; it doesn't follow later changes, and it isn't saved.
- **Two pure helpers** in `src/gallery/explore.ts`, tested in `src/gallery/gallery.test.ts`:
  `vansOf(cards): string[]` (the distinct vans, in card order) and `defaultVan(cards, van)`.
- **Each card has two buttons** (44 px tall on phones, MW-03):
  - **Look around**: calls App's `openCard(card)`, as Explore does, and stays on Setup. Sends
    `gallery_build_opened`. The card being looked at gets `.on` and the line "Showing now,
    read-only. See it on Build or Budget, or start from it." (Setup is the page you're on, so it
    isn't linked.)
  - **Start from this**: calls a new App callback `startCard(card)`. For a sample it does what
    `pickSample` does (`addSample`, `build_created` with `source: sample`) and SetupPage sends
    `sample_selected`. For a gallery card it does `addGallery(latest.current, card.recipe, card.id,
    undefined, fresh.current === true)` and sends `build_created` with `source: gallery`. Either
    way it calls `settle()` and opens the new build, as `pickSample` does.
- **While looking at a build** (`readOnly`): "Start from this" is enabled only on the card being
  looked at, where it does what the banner's "Start from this build" does (App's `keepShared`).
  On every other card it is disabled, with the title "Go back to your build first." "Look around"
  works on every card.
- SetupPage gets the cards' callbacks and state as one prop, like `my`:
  `cards: { open(card), start(card), keep(), viewing: { kind, id } | null }`, where `viewing` is
  App's `fromCard`.
- The card your build came from (your build's `id` is the card's `id`) is marked as `.sample.on`
  is today. "Reset to the sample" stays under the cards.
- `SamplePrice` and its `samplePrices` cache go; the card's facts replace them. The `samples` list
  of `PickOption`s stays: Compare's pickers use it.
- With no cards for the chosen van: "No builds for this van yet." and the "Submit to the gallery"
  pointer, moved from Explore's empty state.
- **The hash.** In EX-01 `openCard` still writes `#explore` when called from Explore; move that
  write into `ExplorePage`'s own `open` handler, so "Look around" on Setup leaves `#setup` in the
  address (a reload must not jump to Explore).

## 5. Explore leaves the nav

- `explore` leaves `PAGES`, `PHONE_TABS` and `MORE`. The import of `ExplorePage` in `App.tsx`
  (a static import today, so Explore is in the shell) goes.
- **`#explore` opens Setup's cards.** `fromHash` returns `setup` for `explore`. Before the first
  render (in `App`'s state initializers) and in the `hashchange` handler, a `#explore` hash:
  1. writes `"sample"` (JSON) to the `camper-workbench.setup.open` localStorage key that
     `useStored` reads, so the fold is open;
  2. replaces the hash with `#setup` (`history.replaceState`, as `clearShareHash` does);
  3. on a first visit, hides the "Pick your van" intro with `setIntro(false)` but leaves
     `fresh.current` true, so a build started from a card still replaces the untouched first
     sample (#110). Do not call `settle()` here.
  SetupPage then scrolls `fold-sample` into view once (a `focus` prop, or `scrollTo` on mount when
  the fold came from the redirect).
- `ExplorePage.tsx` is deleted, and with it `.page.explore`, `.xfilter`'s page-only margins and
  `.xempty`. The card styles (`.xcards`, `.xcard`, `.xkind`, `.xname`, `.xvan`, `.xblurb`,
  `.xfacts`, `.xcredit`, `.xnow`) stay for `BuildCards`.
- Text that names Explore changes: My builds' guide in `SetupPage.tsx` ("submit the build to the
  Explore gallery" becomes "to the gallery"), README (the "Explore" bullet in the pages list, the
  `src/pages/` and `src/gallery/` lines in the layout, the Analytics rows).
- `scripts/shots.sh`: drop `shot explore explore 1400,1300` and `explore-phone=explore`.

## 6. Analytics

| Event | Change |
|---|---|
| `gallery_build_opened` | Same name and params, sent by "Look around" on Setup (EX-01), and only there after EX-02. |
| `explore_filtered` | Same name and params, sent by the fold's van filter on change (not for the default). |
| `sample_selected` | Same name and params, sent by "Start from this" on a sample. |
| `build_created` | Unchanged; `source: gallery` now also comes from "Start from this" on a gallery card. |
| page values | EX-02: `explore` leaves `PAGES` in `src/analytics.ts`; `routeOf('#explore')` returns `{ page: 'setup' }`, so `cleanUrl` sends `#setup`. The two `cleanUrl('…#explore…')` expectations in `src/analytics.test.ts` change to `#setup`. |

README "Analytics" rows say where each is sent from now.

## 7. Size and speed

- `ExplorePage` is a static import today, so it is already in the shell. EX-01 moves the card
  code, it doesn't add it; EX-02 removes the page, so the shell gets a little smaller. Paste the
  `npm run build` size table before and after.
- Facts compose one card at a time when the card nears the screen, as on Explore. Setup's sample
  prices compose every sample today, so the fold does no more work than now.

## 8. The freed phone tab

The phone has four tabs: Build, Setup, Budget, and one now free. **Drawings takes it** (owner, 2026-12-08). The options were:

| Option | For | Against |
|---|---|---|
| **Drawings** (recommended) | Sizes to cut and drill, needed in the garage on most build days. | It's a wide drawing; on a phone it's pinch and pan. |
| Wiring | Checked often while wiring. | Only matters during the rough-in weeks. |
| Three tabs and More | Bigger tap targets. | One more tap for everything else. |

## 9. Risks

- **A long fold.** Eight cards on a phone is a long scroll before "Your van". The van filter
  defaults to your van, which shows five cards for the Transit 148 and fewer for the others.
- **Old links.** `#explore` links keep working (§5); the GA4 page report shows them as `setup`.
- **Compare (CB-05, #217)** plans a "Compare with your build" link in an opened Explore card. It
  moves to the card's "Showing now" line on Setup; whichever task lands second does the move.

## 10. Later, not in this plan

- Explore returns as its own page with stage 3's public builds, or when the gallery outgrows the
  fold (ADR-0029).

## 11. Owner's answers

The owner took every recommendation on 2026-12-08.

| # | Question | Decision |
|---|---|---|
| 1 | What takes the freed phone tab? | **Drawings** (§8). |
| 2 | Should tapping a card's body preview it (Look around), or keep two buttons only? | **Two buttons only:** one tap, one clear result. The card body is not a button. |
| 3 | Van filter default: your van, or All vans? | **Your van:** a shorter list, and the builds that fit. |
