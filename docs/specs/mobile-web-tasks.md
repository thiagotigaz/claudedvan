# Tasks: mobile web

The work for [mobile-web.md](mobile-web.md). Each task is one PR, mergeable on its own, and leaves
`main` working. Once the owner approves the plan, each task becomes a GitHub issue in a milestone
"Mobile web"; status lives there (ADR-0016).

**Rules for every task:**

- **Follow the spec.** If something in it is wrong, change the spec in the same PR and say why.
- **No new dependency.**
- **Desktop doesn't change.** Phone rules go in `@media (max-width: …)` blocks; check the 1400 px
  shots too.
- **Phone shots:** run `npm run shots`, look at the `-phone.png` files, and put the before and
  after of the pages you changed in the PR.
- **Checks:** `npm test`, `npm run typecheck` and `npm run build` pass, locally and in CI.
- mergecrew branches may not touch `.github/`, `scripts/deploy.sh` or `.npmrc`.

| Id | Title | Depends on | Who |
|---|---|---|---|
| MW-01 | Phone shots of every page and the sideways-scroll check (takes over #114) | — | mergecrew |
| MW-02 | Navigation: four tabs and More | MW-01 | mergecrew |
| MW-03 | Inputs 16 px, 44 px tap targets, dev-only text hidden on the public site | MW-01 | mergecrew |
| MW-04 | Build: page scrolls, 3D at 45svh, two-finger 3D, full-screen 3D | MW-01 | mergecrew |
| MW-05 | Build: sticky Back / Mark done / Next bar, folded legend | MW-04 | mergecrew |
| MW-06 | Drawings: readable start zoom, two-finger pan, wrapping view tabs | MW-01 | mergecrew |
| MW-07 | Stacked rows for Sources, Parts and Budget; full-width swap dropdown | MW-01 | mergecrew |
| MW-08 | Cut list: short pieces and offcuts | MW-01 | mergecrew |
| MW-09 | Try every page on a real iPhone and Android; file bugs | MW-02 to MW-08 on dev | owner |

MW-01 goes first: it is the test for the rest. Then MW-02, 03, 04, 06, 07 and 08 can run in
parallel; MW-02, 03 and 04 all touch `styles.css` and `App.tsx`, so the later ones rebase.

## MW-01 Phone shots and the sideways-scroll check

- `scripts/shots.sh` takes every page at `SIZE=390x844` through `scripts/shot3d.mjs` as
  `<page>-phone.png` (Build at two steps, Drawings side view).
- `shot3d.mjs` (or a small sibling script) reads `document.documentElement.scrollWidth` after
  load and prints `OVERFLOW <page> <width>` when it is over 390; the script exits non-zero if any
  page overflows.
- The `viewport` user property (spec §6) and its README Analytics row.
- **Done when:** every page has a phone shot and the run lists today's overflows. It doesn't need
  to pass yet.

## MW-02 Navigation

Spec §3.1. The More sheet is a plain element in `App.tsx`, not a `<dialog>` polyfill. Focus moves
into it and back to More when it closes. **Done when:** every page is two taps away at 390 px,
the open page's name is always visible, desktop is unchanged.

## MW-03 Inputs, tap targets, dev-only text

Spec §3.6. Dev-only text uses `import.meta.env.DEV`. **Done when:** no input, select or textarea is
under 16 px at 390 px; buttons and tabs measure ≥ 44 px in the phone shots; the public build has no
`npm run` or `.csv` text in Budget, Parts or Sources.

## MW-04 Build: scrolling and 3D

Spec §3.2. Below 900 px the `.build` grid stops being a scroll box. OrbitControls gets
`touches={{ ONE: null, TWO: DOLLY_ROTATE }}` on touch screens and the canvas
`touch-action: pan-y`; full screen uses a fixed overlay (not the Fullscreen API, which iOS Safari
lacks for non-video elements). **Done when:** a one-finger swipe on the 3D scrolls the page (check
with DevTools touch emulation), two fingers turn it, full screen opens and closes.

## MW-05 Build: bottom bar and legend

Spec §3.2. The bottom bar respects `env(safe-area-inset-bottom)`. Mark done uses the same handler as
today. **Done when:** at 390 × 844, a step can be marked and the next opened without scrolling.

## MW-06 Drawings

Spec §3.3. The start zoom comes from the drawing's text size, not a fixed number, so it works for
every view. **Done when:** the side view's labels are ≥ 11 px on screen at 390 px, one finger
scrolls the page, pinch zooms.

## MW-07 Stacked rows

Spec §3.4. CSS only where possible (`display: block` rows with `data-label` on cells). **Done
when:** Sources shows every value, Parts shows category and price, Budget dropdowns show the
price, all at 390 px, with no sideways scroll.

## MW-08 Cut list

Spec §3.5. **Done when:** no cut label is clipped in the phone shot.

## MW-09 Real phones (owner)

Open dev.claudedvan.com on an iPhone (Safari) and an Android (Chrome). On each page: reach it from
the menu, scroll past the 3D or drawing, tap an input, mark a step done. File anything wrong as a
`bug` issue in the milestone, with a screenshot.
