# ADR-0019: A size budget in every build; the page before the 3D, the 3D before analytics

**Status:** Accepted — 2026-12-03. Amended 2026-12-14: only the owner changes `scripts/budget.json`, lowering included (CLAUDE.md, README "Size budget"); the `css` line counts the CSS of the first visit, and a lazy page's own CSS counts in that page's line (owner, 2026-12-14; #474). Plan: [`specs/phone-performance.md`](../specs/phone-performance.md).

## Context

The owner wants the site to work well on a phone. Measured on an emulated mid-range phone (spec §2),
the Build page's step text takes 5.9 s on slow 4G, because it ships in one chunk with three.js and
that chunk then shares the line with Google Analytics. Nothing stops a later change from putting
three.js, or a big data file, in the code every page loads: nobody looks at chunk sizes, and CI only
runs `npm test` and `npm run build`. mergecrew can't change CI (ADR-0011).

## Decision

- **A size budget, checked by `npm run build`.** A Vite plugin adds up the gzip size of what each
  page downloads before its content shows, compares it with `scripts/budget.json`, and fails the
  build when a line is over. It also fails if three.js or React Three Fiber end up in the shell
  every page loads. Only the owner changes a budget (amended 2026-12-14, see the status line).
- **Content first, then 3D, then analytics.** A page's text never waits for three.js. The 3D is its
  own chunk and loads while the text is already readable. Third-party scripts (gtag.js today) load
  after the page is ready: on Build, after the first 3D frame.
- **No preloading of what the page doesn't show.** Measured: preloading three.js for every page made
  every other page 1.4 s slower on slow 4G. Pages visits land on (Setup, Explore, Build's text) stay
  in the shell, because a second round trip costs more than the bytes it saves.
- **One way to measure.** `npm run perf` (390 × 844 phone, 4× CPU, DevTools Fast 4G and Slow 4G,
  against a production build). PRs that change what loads, or the 3D, paste its before and after.
- **No speed dependencies.** Timings for analytics use the browser's own APIs; no `web-vitals`,
  no Lighthouse.

## Consequences

- A PR that adds a lot of code to every page fails CI and has to say why, instead of slowing phones
  without anyone noticing.
- Some first page views reach GA4 a few seconds later, and a visitor who leaves before that sends
  nothing.
- Timing numbers stay a local check, not a CI gate: they need Chrome and vary between machines.

## Alternatives considered

- **Budget in CI as its own step.** Better isolated, but mergecrew can't edit `.github/`, and the
  build already runs in CI.
- **Lighthouse CI.** A new tool and a server-like setup; it can't see our two key moments (step text,
  first 3D frame).
- **Preload everything.** Measured slower for every page but Build.
