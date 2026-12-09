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
- **Cards, not buttons.** Explore's card moves to `src/components/BuildCards.tsx` (with `useFacts`,
  the lazy, one-card-at-a-time composing it has today). Gallery builds first, then the samples,
  from `exploreCards()`. The family build keeps its "The owner's own build" label.
- **Van filter** above the cards, Explore's `<select>`, shown only when the cards cover more than
  one van. Default: the van of the build you have open, falling back to "All vans" if no card
  is on that van. The choice is not saved.
- **Each card has two buttons** (44 px tall on phones, MW-03):
  - **Look around**: opens it read-only exactly as Explore does today (`openCard`), staying on
    Setup. The card shows "Showing now, read-only. See it on Build, Setup or Budget." The banner's
    "Start from this build" adds it.
  - **Start from this**: what a sample button does today (`pickSample`): adds it as a new build and
    opens it. For a gallery build, `addGallery` instead of `addSample`.
- The card you're working from (your build's id is the card's id) is marked as today's `.sample.on`.
- "Reset to the sample" stays under the cards.
- `SamplePrice` goes; the card's facts replace it.
- Read-only (looking at a shared build): "Start from this" is disabled, as the sample buttons are
  today; "Look around" works.

## 5. Explore leaves the nav

- `explore` leaves `PAGES`, `PHONE_TABS` and `MORE`.
- `fromHash`: `#explore` returns `setup`, and Setup opens the `sample` fold (the fold key in
  `useStored` is set before the first render) and scrolls it into view. The hash is then replaced
  with `#setup`, as `clearShareHash` does.
- `openCard` stops writing `#explore`; it leaves the hash as it is. `keepShared` already goes to
  `#setup` for a card.
- `ExplorePage.tsx` and its CSS (`.page.explore`, `.xfilter`, `.xempty`, `.xcards` once moved)
  are deleted; `.xcard` styles move with the component.
- Text that names Explore changes: My builds' guide ("submit the build to the gallery"), README
  ("Explore" section, the `src/pages/` line, the `src/gallery/` line), and the empty state ("No
  builds for this van yet") moves to the fold.

## 6. Analytics

| Event | Change |
|---|---|
| `gallery_build_opened` | Same name and params, sent by "Look around". |
| `explore_filtered` | Same name and params, sent by the fold's van filter. |
| `sample_selected` | Same name and params, sent by "Start from this" on a sample. A gallery card sends `build_created` with `source: gallery` (as today from the banner). |
| page values | `explore` leaves `PAGES` in `src/analytics.ts`; `routeOf('#explore')` returns `setup`. |

README "Analytics" rows say where each is sent from now.

## 7. Size and speed

- The card code joins the shell (SetupPage is in it); about 1 KB gzip. The `ExplorePage` lazy chunk
  goes away. Paste the `npm run build` size table before and after.
- Facts compose one card at a time when the card nears the screen, as on Explore. Setup's sample
  prices already compose every sample, so the fold does no more work than today.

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
