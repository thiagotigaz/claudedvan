# Tasks: saved builds, sharing and Explore

The work for [saved-builds-and-explore.md](saved-builds-and-explore.md) and
[ADR-0014](../adrs/0014-saving-builds-in-stages.md). Each task is one PR, mergeable on its own,
and leaves `main` working.

- Stage 1 tasks are written in full and approved (2026-12-03). Each task has a GitHub issue; status lives there.
- Stage 2 tasks are outlined. Detail them when the stage 2 gate is met.
- Stage 3 gets a task list only when its gate is met.

**Who does what.** mergecrew branches may not touch `.github/`, `scripts/deploy.sh` or `.npmrc`
(ADR-0011), and never edit `docs/BACKLOG.md` (CLAUDE.md). Tasks marked **owner** need one of
those, the VM, or an outside account.

**Rules for every task:**

- **Follow the spec.** If something in it is wrong, change the spec in the same PR and say why.
- **No new runtime dependency in stage 1.**
- **Frontend edits are additive.** Don't move or rename existing frontend files.
- **After a change to a page or view,** run `npm run shots` and look at the PNGs (CLAUDE.md).
  Check 1400 px and phone width.
- **Checks:** `npm test`, `npm run typecheck` and `npm run build` pass, locally and in CI.
- **Analytics:** each new event gets its row in the README Analytics table in the same PR. Event
  params carry no build names or recipes.

## Stage 1: in the browser

| Id | Title | Depends on | Who |
|---|---|---|---|
| SB-01 | `checkRecipe` shared by share links, files and the gallery | — | mergecrew |
| SB-02 | The builds store and the migration | — | mergecrew |
| SB-03 | App wiring: samples, share links and the banner add builds | SB-02 | mergecrew |
| SB-04 | My builds on Setup | SB-03 | mergecrew |
| SB-05 | Download and open build files | SB-01, SB-04 | mergecrew |
| SB-06 | Explore page and the gallery | SB-01, SB-03 | mergecrew |
| SB-07 | Submit to the gallery; drop the old storage key | SB-04, SB-06 | mergecrew (issue form: owner) |
| SB-08 | Gate dashboard in GA4 | SB-04 | owner |

SB-01 and SB-02 can run in parallel. SB-05 and SB-06 can run in parallel after SB-04 and SB-03.

---

### SB-01: `checkRecipe` shared by share links, files and the gallery

**May touch:** `src/engine/validate.ts` (new), `src/engine/validate.test.ts` (new),
`src/engine/share.ts`.

**Acceptance:**

- `checkRecipe(raw: unknown)` in `src/engine/validate.ts` runs the checks in spec §8 and returns
  `{ ok: true, recipe } | { ok: false, error }`. It is pure: no DOM, no React.
- It also accepts the fields share links leave out (`swaps`, `done`), checked as spec §8 says.
- `decodeShare` calls it. `share.test.ts` passes **unchanged**, with the same error messages.

**Tests:**

- Every sample in `RECIPES` passes.
- Each of these fails with a clear message:
  - an unknown van;
  - an unknown module;
  - a module in the wrong slot;
  - an unknown swap id;
  - a non-finite number;
  - a `__proto__` key;
  - contingency -1 or 101;
  - `done` that isn't an array of strings.

**Verify:** `npm test`. Copy a share link on Setup and open it in a private window.

---

### SB-02: The builds store and the migration

**May touch:** `src/builds/store.ts` (new), `src/builds/store.test.ts` (new).

**Acceptance:**

- The types `BuildsStore` and `SavedBuild` from spec §4.
- Pure functions that take a `Storage`-like object:
  - `loadBuilds(storage, fallback)`;
  - `saveBuilds(storage, store)`;
  - `addBuild(store, recipe, from)`;
  - `updateBuild(store, id, recipe)`;
  - `removeBuild(store, id)`;
  - `setActive(store, id)`.

  The add, update, remove and setActive functions return a new store, ordered by newest change
  first.
- **Migration.** `camper-workbench.recipe` with no `camper-workbench.builds` gives a store with
  that one build, active, named as it was. `saveBuilds` also writes the active recipe to
  `camper-workbench.recipe` (the rollback mirror, spec §4).
- **Limits.** The 51st build is refused with a typed error. A recipe over 64 KB is refused.
- **Bad data.** Each recipe is sanitized on load. A broken entry is dropped and the rest load. A
  broken store falls back to the old key, then to the first sample.
- **Ids** come from `crypto.randomUUID()`, injectable for tests.

**Tests:**

- Migration from the old key, with nothing lost.
- Round trip through a fake storage.
- Add, update and remove keep the order and the active id.
- Removing the active build makes the newest remaining build active.
- The last build can't be removed.
- The 51st build and an oversized build are refused.
- A store with one corrupt entry loads the others.
- Storage that throws on `setItem` doesn't throw out of `saveBuilds`; it returns `false`.

**Verify:** `npm test`.

---

### SB-03: App wiring: samples, share links and the banner add builds

**May touch:** `src/App.tsx`, `src/pages/SetupPage.tsx` (the sample click and its help text only),
`src/analytics.ts` (the `builds` user property), `README.md` (Analytics).

**Acceptance:**

- `App` holds the `BuildsStore`. `recipe` is the active build. Edits update that build and save,
  except during the first-visit intro, as today.
- **Samples.** Picking a sample adds a build from it and switches to it (story B3). "Reset to the
  sample" still resets the active build.
- **Share links.** "Use this build" on the shared banner adds the build and switches to it, with no
  confirm (B8).
- **Other tabs.** A `storage` event for `camper-workbench.builds` from another tab reloads the
  store.
- **Analytics:**
  - `build_created` with `source` `sample` or `share`;
  - the `builds` user property, on load and when the count changes.
- **No change for a returning visitor with one build.** The same build opens on the same page.

**Tests:**

- The intro still saves nothing on a first visit.
- Picking a sample adds a build; picking another sample adds a second.
- "Use this build" adds and switches.

Extract pure helpers if `App` is hard to test.

**Verify:** `npm run shots`. By hand:
- with an old single build in localStorage, load the new app and check it's there;
- pick two samples and check all three builds exist (devtools until SB-04);
- open a share link, use it, and check your build is still there.

---

### SB-04: My builds on Setup

**May touch:** `src/components/MyBuilds.tsx` (new), `src/pages/SetupPage.tsx` (the `share` fold:
title, summary, guide, render `<MyBuilds>`), `src/components/CompareBuilds.tsx` (if needed to
list saved builds), `src/styles.css`, `scripts/shots.sh`, `README.md` (Analytics).

**Acceptance:**

- **The fold** is titled "My builds, share and save" (spec §5).
- **The list** shows the name, van, price (from `compose`) and last change of each build, and
  marks the active one.
- **Actions:**
  - Open switches to the build;
  - Duplicate adds "Copy of …";
  - Delete asks once, then shows Undo for 10 s;
  - "New build" uses the van picker.
- **The last build** can't be deleted (the button is disabled, with a tooltip).
- **The storage note:** the B12 one-time note, and the "isn't saving" message when storage fails
  (spec §4).
- **Compare builds** lists the saved builds after the current one and before the samples.
- **Read-only.** All controls are disabled while previewing a shared build.
- **Analytics:** `build_created` (`new`, `copy`), `build_switched`, `build_deleted` (after the
  undo window).
- **Screenshots.** `scripts/shots.sh` seeds three builds and shoots Setup with this fold open.

**Tests:** Undo restores the build in the same place. Delete sends its event only after the
window closes.

**Verify:** `npm run shots`, and check the fold at 1400 px and 390 px: no overlapping labels, and
names longer than 40 characters are cut with an ellipsis.

---

### SB-05: Download and open build files

**May touch:** `src/builds/file.ts` (new), `src/builds/file.test.ts` (new),
`src/components/MyBuilds.tsx`, `README.md` (Analytics, and a line on build files).

**Acceptance:**

- **The formats** of spec §6. "Download" on a row saves one build. "Download all" saves every
  build.
- **Open a file** accepts:
  - one build;
  - all builds;
  - a bare recipe from "Copy as JSON".

  Every build goes through `checkRecipe` and `sanitizeRecipe`, and each valid one is added. Files
  are limited to 1 MB and 50 builds.
- **A bad file** adds nothing and says why ("This isn't a claudedvan build file", or the
  `checkRecipe` error, with the build's position).
- **Finished steps and swaps** are kept.
- **Analytics:**
  - `build_file_downloaded` (`count`);
  - `build_file_opened` (`valid`, `count`);
  - `build_created` (`file`).

**Tests:**

- A round trip keeps everything, `done` and `swaps` included.
- A file of all builds opens as that many builds.
- A bare recipe works.
- Each of these is rejected and adds nothing:
  - a file over 1 MB;
  - a file with 51 builds;
  - a file with one bad build;
  - a file of the wrong `format`.
- Slugged file names: special characters are removed, and names are cut to 40 characters.

**Verify:** download in Chrome, open the file in Safari (or a private window), and check the
build matches, finished steps included.

---

### SB-06: Explore page and the gallery

**May touch:** `src/gallery/index.ts` (new), `src/gallery/gallery.test.ts` (new),
`src/pages/ExplorePage.tsx` (new), `src/App.tsx` (`PAGES`, render, opening a card into `shared`,
the banner button label), `src/analytics.ts` and `src/analytics.test.ts` (the `explore` page),
`src/styles.css`, `scripts/shots.sh`, `README.md` (Pages, Analytics).

**Acceptance:**

- **The gallery.** `src/gallery/index.ts` exports `GALLERY: GalleryBuild[]` (spec §7). It starts
  empty: Explore still shows the samples. The `family-four-transit` sample card is labelled "The
  owner's own build" (spec §11, decision 7).
- **The page.** `#explore` is per spec §5:
  - a van filter;
  - gallery cards first, then samples;
  - cards that compose lazily;
  - the empty-state text.
- **Opening a card** shows the build read-only through `shared`. The banner button reads "Start
  from this build", and using it adds the build with `source` `gallery`, or `sample` for a sample.
- **Analytics:**
  - `gallery_build_opened`;
  - `explore_filtered`;
  - `explore` added to the `page` values;
  - `cleanUrl` keeps `#explore`.

**Tests:**

- Every gallery build passes `checkRecipe` and composes on its van with no errors.
- Gallery ids are unique and don't clash with sample ids.
- The filter shows only that van's builds.

**Verify:** `npm run shots` with `explore`. Cards must not overlap at 1400 px or 390 px. Open a
card, start from it, and check it's a new build in My builds.

---

### SB-07: Submit to the gallery; drop the old storage key

**May touch:** `src/components/MyBuilds.tsx` or `src/pages/SetupPage.tsx` (the button),
`src/builds/store.ts` (remove the mirror), `src/builds/store.test.ts`, `README.md` (how to add
a gallery build). **Owner, optional:** `.github/ISSUE_TEMPLATE/gallery.yml`.

**Acceptance:**

- **"Submit to the gallery"** opens the prefilled GitHub issue of spec §7 in a new tab. The URL is
  under 8,000 characters for every sample. If it would be longer, the body says "paste your share
  link here", copies the link to the clipboard, and says so.
- **The note.** A line under the button says that a GitHub account is needed and that the build
  becomes public under Apache-2.0.
- **The README** says how the owner turns an issue into `src/gallery/<id>.ts`.
- **The old key.** Remove the `camper-workbench.recipe` mirror, but **only in a release at least
  one deploy after SB-03 reached production**. Until then, leave this part out of the PR and say
  so.
- **Analytics:** `gallery_submit_clicked`.

**Tests:** the issue URL for every sample is under 8,000 characters and contains its share link.

**Verify:** click it and check GitHub shows the filled issue. Don't submit it.

---

### SB-08: Gate dashboard in GA4 (owner)

**May touch:** GA4 only.

**Acceptance:**

- **Custom dimensions** (event-scoped): `source`, `valid`, `kind`, `count`, `van_id`.
  `van_id` may already exist from PR #42; check first.
- **The user property** `builds` as a user-scoped dimension.
- **Key events:** `build_file_opened`, `gallery_submit_clicked`.
- **One exploration, "Gates":** weekly counts of `share`, `shared_build_opened` (valid=yes),
  `build_file_opened`, `build_created` by source, and users by `builds`.
- **Calendar entries** for the stage 2 reviews (2026-12-16 and 2026-12-30) and the stage 3 review
  (4 weeks after SB-04 reaches production).

---

## Stage 2: short links (outline; detail when the gate is met)

| Id | Title | Who |
|---|---|---|
| S0 | pnpm via corepack: `packageManager`, `pnpm-workspace.yaml`, lockfile, CI with `corepack enable` and `cache: pnpm`, scripts and docs. Pin pnpm 12. Done right before S2-01, not during stage 1 (spec §11, decision 2). | owner or non-mergecrew session (touches `.github/`, `scripts/deploy.sh`) |
| S2-01 | `server/`: a Hono app, esbuild bundle, vitest, PGlite, the error shape, body limit, health route; `vite.config.ts` proxies `/api` and `/b` in dev, leaving `/api/purchase` to the existing plugin. No import from `src/`, except `SLOTS` generated into `server/src/slots.json` by a script. | mergecrew |
| S2-02 | The `snapshots` table and migration; the POST, GET and DELETE routes; zod shape check; rate limit; tests (round trip, oversized, prototype keys, wrong token, unknown id, no IP stored). The shape keeps `swaps` and `finishes` and drops `done` (spec §9, ADR-0015); a test round-trips a recipe with both. | mergecrew |
| S2-03 | Client: "Copy short link", the delete token kept with the saved build, "Delete short link", reading `/b/<id>`, unavailable message, `cleanUrl` for `/b/`, analytics. | mergecrew |
| S2-04 | `GET /b/:id` serves `index.html` with the preview tags filled in. | mergecrew |
| S2-05 | Production: Postgres database and role, systemd unit, Caddy `/api/*` and `/b/*`, the environment file, nightly `pg_dump` off the VM, `deploy.sh` builds and uploads the server and runs migrations. ADR-0011 gets marked amended. | owner |
| S2-06 | Preview images (#62). | mergecrew + owner |

## Stage 3: accounts

No tasks yet. When the gate is met, write them from spec §10 against what stages 1 and 2 shipped.
They will cover:
- Better Auth;
- projects;
- Explore with public builds;
- the account UI;
- deletion and export;
- the privacy note;
- production.

The first draft of this plan (PR #45, first commit) has a 14-task breakdown to start from.
