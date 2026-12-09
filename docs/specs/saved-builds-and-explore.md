# Spec: saved builds, sharing and Explore, in stages

**Status:** Approved by the owner — 2026-12-03. Why it's staged, the gates and the stack:
[ADR-0014](../adrs/0014-saving-builds-in-stages.md). Tasks:
[saved-builds-and-explore-tasks.md](saved-builds-and-explore-tasks.md).

| Stage | Detail here | Build when |
|---|---|---|
| 1. In the browser | full (§1–§8) | after the owner reviews this spec |
| 2. Short links | routes, data, rules (§9) | the stage 2 gate is met |
| 3. Accounts | data model, routes, rules (§10) | the stage 3 gate is met; its task list is written then |

---

# Stage 1: in the browser

## 1. Goals

- Keep several named builds in this browser, switch between them, and never lose one by a click.
- Download a build as a file, and open a file, to keep a copy or move it to another device.
- An Explore page that lists the samples and a gallery of builds the owner picked, by van.
- A way for anyone to submit their build to the gallery.
- Analytics events that answer the stage 2 and 3 gates (ADR-0014).

## 2. Non-goals

- No server, no login, no personal data.
- No sync between devices; the file is the way across.
- No change to share links in stage 1. The finishes plan (ADR-0015) later moves them to version 2,
  which adds finishes and swapped parts and still leaves out finished steps.
- No change to Compare builds beyond listing your saved builds (§5).

## 3. User stories

| # | As a… | I want to… | Done when |
|---|---|---|---|
| B1 | visitor | keep the build I had | After this ships, the first load turns the existing single saved build into the first entry of My builds, named as it was, and the app opens it. Nothing else changes. |
| B2 | builder | start another build | "New build" in My builds asks for a van (the existing van picker) and adds a build from the first sample for it. The old build stays. |
| B3 | builder | start from a sample | Picking a sample adds a new build "<sample name>" and switches to it. Your current build stays in the list. |
| B4 | builder | switch builds | Picking a build in My builds makes it the one every page shows. A reload opens the same one. |
| B5 | builder | duplicate, rename and delete | Duplicate adds "Copy of …". Rename edits the name in place (the Setup title already does this). Delete asks once. "Undo" shows for 10 s; after that the build is gone. The last build can't be deleted. |
| B6 | builder | download a build | "Download" saves `<name>.claudedvan.json`, with the finished steps and swapped parts too (a share link leaves out the finished steps). "Download all" saves every build in one file. |
| B7 | builder | open a build file | "Open a file" takes a `.json` file of one build or of all builds, checks every build in it the same way share links are checked, and adds each one as a new build. A bad file says why and adds nothing. |
| B8 | visitor with a share link | keep a shared build | "Use this build" adds it as a new build and switches to it. It no longer replaces yours, so the confirm step goes away. |
| B9 | anyone | explore builds | `#explore` shows cards for the samples and the gallery, filtered by van (grouped like the van picker), with the van, price, seats and beds on each card. |
| B10 | anyone | look at a gallery build | Opening a card shows it read-only with the shared-build banner. "Start from this build" adds it as a new build. |
| B11 | builder | submit my build | "Submit to the gallery" (Setup > Share and save) opens a new GitHub issue in the repo, filled in with the share link and a short checklist. |
| B12 | builder | not lose my builds | The first time I change a build, My builds says once that builds live only in this browser, and offers "Download all". |

## 4. Storage

One localStorage key, `camper-workbench.builds`:

```ts
type BuildsStore = {
  v: 1;
  active: string;               // id of the build every page shows
  builds: SavedBuild[];         // newest change first
};
type SavedBuild = {
  id: string;                   // crypto.randomUUID()
  recipe: Recipe;               // name, van, modules, values, swaps, done, contingency, finishes (ADR-0015)
  createdAt: string;            // ISO 8601
  updatedAt: string;
  from?: { kind: 'sample' | 'gallery' | 'share' | 'file' | 'new' | 'copy'; id?: string }; // id only for samples and gallery builds
};
```

Rules:

- **Pure code with tests.** The store logic lives in `src/builds/store.ts`, as functions over a
  `Storage`-like interface: load, save, add, update, remove, setActive and migrate. No React, no
  DOM. `App.tsx` calls them.
- **Migration.** If `camper-workbench.builds` is missing and `camper-workbench.recipe` exists, the
  store is built from it, with one build marked active. For one release the active build is
  also written to `camper-workbench.recipe`, so rolling back to the previous release still finds
  it. Remove that mirror in a later PR (task SB-07).
- **First visit.** It behaves as today (`isFirstVisit`, the "Pick your van" intro). Nothing is
  saved until the visitor picks a van, continues, or edits.
- **Every load is sanitized.** Each recipe goes through `sanitizeRecipe` on load, as today. One
  bad entry is dropped with a console warning and doesn't break the others.
- **Limits.** At most 50 builds; adding a 51st says "Delete a build first" (the owner can change
  this). A single build over 64 KB of JSON is refused. Builds are about 1 to 3 KB today.
- **Storage full or blocked.** The app keeps working for the session, and My builds shows
  "This browser isn't saving builds. Download them to keep them." That's the existing behaviour,
  plus the message.
- **Persistence.** Don't call `navigator.storage.persist()`: Firefox answers it with a permission
  prompt. Instead, the first time a build is changed, My builds shows a one-line note (B12): "Your
  builds live in this browser only. Download them to keep a copy." It is dismissed once, under the
  key `camper-workbench.persist-noted`. The downloaded file is the real backup.
- **Two tabs.** A `storage` event from another tab reloads the list. If both tabs edit the same
  build, the last write wins. This is acceptable for stage 1 and said in a code comment.

## 5. UI changes

All additive. Labels are short and plain (`docs/OWNER.md`). Sizes and colors come from
`src/styles.css` variables. Run `npm run shots` after each UI task and check the PNGs.

| Where | Change |
|---|---|
| Setup, "Share and save" fold | Renamed **"My builds, share and save"**. On top, **My builds**: a list with the name, van, price and last change of each build, with Open, Duplicate, Delete and "Download". The active build is marked. Below: "New build", "Open a file", "Download all". Then the existing share bar (link, JSON, spare money), plus "Submit to the gallery". |
| Setup, "Start from a sample" | Picking a sample adds a build (B3). The help text says so. "Reset to the sample" keeps working on the active build. |
| Shared-build banner (`App.tsx`) | "Use this build" adds the build (B8) and drops the confirm. For gallery builds the button reads "Start from this build". |
| Setup header title | Unchanged. It renames the active build. |
| Compare builds | The list gains your saved builds after the current one and before the samples, so two of your own builds can be compared. |
| New page `#explore` ("Explore") | In `PAGES` after Setup. A van filter `<select>` from `vanGroups()`, "All vans" by default. Cards for gallery builds first, then samples. Each card shows the name, van, total price, seats, sleeps and the credit if any. Clicking a card opens it read-only through the existing `shared` state; the hash becomes `#explore`. The empty state reads "No builds for this van yet. Submit yours from Setup." |
| `scripts/shots.sh` | Adds `explore`, and Setup with the My builds fold open and three builds in it (seed through a URL flag or a localStorage preload in the script). |

Card numbers come from `compose` in the browser. Cards compose lazily as they scroll into view,
so a long gallery doesn't block the page.

## 6. Build files

- **One build:**
  `{ "format": "claudedvan-build", "v": 1, "exported": "<ISO date>", "build": <Recipe> }`.
- **All builds:**
  `{ "format": "claudedvan-builds", "v": 1, "exported": "<ISO date>", "builds": [<Recipe>, …] }`.
- **File names:** `<name, slugged, at most 40 characters>.claudedvan.json`, and
  `claudedvan-builds-<YYYY-MM-DD>.json` for all builds.
- **Download:** a `Blob` and an `<a download>`. No server.
- **Open:** an `<input type="file" accept=".json,application/json">`, files up to 1 MB, at most
  50 builds per file. Every build goes through `checkRecipe` (§8) and `sanitizeRecipe`. A file
  from "Copy as JSON" (a bare recipe) is accepted too.
- **Finished steps** are kept in files, unlike share links. Swaps and finishes are kept in both
  (share link v2, ADR-0015). That makes the file the full backup.

## 7. Gallery and Explore

- **Where the builds live.** One file per build in `src/gallery/<id>.ts`, exporting
  `{ id, recipe, credit?: string, note?: string, added: 'YYYY-MM-DD' }`, and listed in
  `src/gallery/index.ts`. A test composes every gallery build on its van and fails on any error,
  as `compose.test.ts` does for the samples.
- **Credit.** A first name or handle, only if the submitter gave one in the issue. Never an email.
- **Submit.** "Submit to the gallery" opens
  `https://github.com/thiagotigaz/claudedvan/issues/new?title=…&body=…` in a new tab. The body has:
  - the share link;
  - the van;
  - a line for the credit name;
  - a checklist: "I'm happy for this build to be in the public repo under Apache-2.0" and
    "There's nothing private in the build name".

  The share link carries no finished steps, which is right for a public gallery. From share link
  v2 (ADR-0015) it carries the swapped parts and finishes, so a gallery build keeps its store
  picks and colours, and `src/gallery/<id>.ts` keeps them in its recipe. A GitHub account is
  needed; the page says so.
- **Adding one.** The owner, or a mergecrew task the owner starts, decodes the link, writes
  `src/gallery/<id>.ts`, and closes the issue with a link to the PR.
- **Optional, owner only:** a GitHub issue form in `.github/ISSUE_TEMPLATE/gallery.yml`. mergecrew
  may not touch `.github/`.
- **Moderation** is the owner merging or not. Nothing goes public without a PR.

## 8. Validation shared by links, files and the gallery

`decodeShare` in `src/engine/share.ts` checks a build inline today. Move those checks into a pure
`checkRecipe(raw: unknown)` in `src/engine/validate.ts`. It returns
`{ ok: true, recipe } | { ok: false, error: string }`, and makes these checks:

- the van is in `VANS`;
- every module exists and sits in its own slot;
- values are finite numbers or short strings;
- contingency is 0 to 100;
- swaps name catalog items;
- `done` is an array of short strings;
- `finishes`, when present, is a map of short strings; unknown entries are dropped and counted,
  never fatal (finishes spec §7.1);
- no `__proto__`, `constructor` or `prototype` keys.

`decodeShare` keeps its messages and `share.test.ts` passes unchanged. Build files and gallery
tests call the same function. Stage 2's server does **not** import it (ADR-0014): the server only
checks shape and size.

## 8a. Analytics for stage 1

Through `track()`. Values are fixed strings, counts or our own ids (sample and gallery ids), never
build names or recipes. Each event's row goes into the README Analytics table in the same PR as
the event.

| Event | When | Params |
|---|---|---|
| `build_created` | A build is added | `source`: `new`, `sample`, `gallery`, `share`, `file`, `copy` |
| `build_switched` | Another build made active | |
| `build_deleted` | Delete kept (not undone) | |
| `build_file_downloaded` | Download or Download all | `count` |
| `build_file_opened` | A file opened | `valid` (`yes`/`no`), `count` |
| `gallery_build_opened` | A card opened on Explore | `build_id` (gallery or sample id), `kind`: `gallery` or `sample` |
| `explore_filtered` | Van filter changed | `van_id` |
| `gallery_submit_clicked` | Submit to the gallery | |
| user property `builds` | On load and on change | `1`, `2`, `3-5`, `6+` |

`explore` joins the `page` values in `src/analytics.ts`. Explore and its cards send no other new
data.

---

# Stage 2: short links (when its gate is met)

## 9. Snapshot service

An anonymous, append-only store of builds. There is no login and no personal data.

**Table `snapshots`** (Postgres, Drizzle):

| Column | Type | Rule |
|---|---|---|
| `id` | text pk | 10 characters, base62, random (`crypto.getRandomValues`), retried on a clash |
| `recipe` | jsonb not null | as posted, after the shape check; `octet_length(recipe::text) <= 32768` |
| `van_id` | text not null | from `recipe.van`, for counts by van |
| `delete_hash` | text not null | SHA-256 of a 32-byte random delete token, returned once |
| `created_at` | timestamptz not null default now() | |

No IP address, user agent or cookie is stored. Rate limiting is in memory.

**Routes** (Hono, same origin through Caddy):

| Method and path | Request | Success | Errors |
|---|---|---|---|
| `GET /api/health` | | `200 { ok: true, db: "up" }` | `503` |
| `POST /api/snapshots` | `{ recipe }`, JSON, body ≤ 40 KB | `201 { id, url: "/b/<id>", deleteToken }` | `400` bad JSON, `413` too large, `415` not JSON, `422` shape, `429` (30 an hour per IP) |
| `GET /api/snapshots/:id` | | `200 { recipe, createdAt }`, `Cache-Control: public, max-age=31536000, immutable` | `404` |
| `DELETE /api/snapshots/:id` | header `X-Delete-Token` | `204` | `404` (bad id or bad token, the same answer) |
| `GET /b/:id` | | `index.html` with the link-preview tags filled in (build name, van, price from the stored recipe's name and van only), so link previews work without JS | `302` to `/` if unknown |

**Rules:**

- **The shape check is zod only:**
  - `van` and module ids match `^[a-z0-9-]{1,64}$`;
  - module keys come from a list of slot ids, generated at build time from `SLOTS` into
    `server/src/slots.json`;
  - values are numbers or strings of at most 200 characters, with at most 500 entries;
  - `name` is at most 80 characters, and `contingency` is 0 to 100;
  - `done` is dropped, as in share links;
  - `swaps` and `finishes` are kept, as in share links v2 (ADR-0015): at most 300 and 200
    entries, keys `^[a-z0-9-]{1,64}$`, values strings of at most 64 and 48 characters;
  - no prototype keys.
- **The app** gets "Copy short link" next to "Copy share link". On first use it explains, in one
  line, that the build is stored on claudedvan.com. The `deleteToken` is kept with the saved build
  in the browser (`SavedBuild.snapshots`). "Delete short link" calls DELETE.
- **The app reads `/b/<id>`** on load (`location.pathname`), fetches the snapshot, shows it
  through the existing `shared` state, then replaces the URL with `/#setup`. If the API is down it
  says "That link needs claudedvan.com's server, which isn't answering. Try again later."
- **Preview images** (S2-06, #62) are a later PR. The client renders a PNG of the build's 3D and
  posts it once with the snapshot (at most 300 KB, PNG or WebP only, dimensions checked).
  It is served at `/b/<id>.png`.
- **Analytics:** `short_link_created`, `short_link_opened` (`valid`), `short_link_deleted`.
  `cleanUrl` maps `/b/<id>` to `/#setup`, so the id never reaches GA4.

**Stack** (ADR-0014):
- `server/` is a package of plain TypeScript, bundled with esbuild, tested with vitest and
  PGlite, and validated with zod.
- Production runs it as a systemd service on `127.0.0.1`. Caddy proxies `/api/*` and `/b/*` to
  it.
- A nightly `pg_dump` is kept off the VM.

---

# Stage 3: accounts (when its gate is met)

## 10. Accounts, saved builds online, public Explore

This keeps the useful parts of the first draft, changed by ADR-0014. Its tasks are written when
the gate is met, against what stages 1 and 2 actually shipped.

**What it adds:**

- Sign in with Google.
- My builds gains "Save to my account" per build. The browser list stays the working copy.
- Builds open on any device.
- A build can be made public, and public builds join Explore.
- People can copy a public build, export their data, and delete their account.

**Data:**

- **Better Auth tables**, trimmed:
  - `user`: id, name, email only if Better Auth requires it, avatar URL;
  - `account`: Google `sub`, with token columns always null;
  - `session`: no IP address or user agent;
  - `verification`.
- **`projects`:**
  - `id` uuid, `owner_id` (cascades on delete), `name` (1 to 80 characters), `van_id`;
  - `recipe` jsonb, at most 64 KB;
  - `is_public` false by default, `published_at`, `copied_from` (set null on delete);
  - `created_at`, `updated_at`.
  - Indexes on `(owner_id, updated_at desc)` and on public builds by `published_at` and by van.
  - 200 builds per user.

**Routes:**

| Method and path | Auth | What it does |
|---|---|---|
| `/api/auth/*` | | Better Auth |
| `GET /api/me` | | the signed-in user, or `{ user: null }` |
| `DELETE /api/me` | yes | deletes the account; needs `{ confirm: "DELETE" }` |
| `GET /api/me/export` | yes | everything stored about the user |
| `GET /api/projects` | yes | the user's projects |
| `POST /api/projects` | yes | creates a project |
| `GET /api/projects/:id` | | the project, if it's the user's or public |
| `PATCH /api/projects/:id` | yes | `name`, `recipe`, `isPublic`; `baseUpdatedAt` catches conflicts |
| `DELETE /api/projects/:id` | yes | deletes the project |
| `POST /api/projects/:id/copy` | yes | copies a project |
| `GET /api/explore` | | public builds; `?van=&cursor=&limit=` |

Pages use cursors, not offsets. Someone else's private build is `404`, never `403`.

**Rules:**

- **The server checks shape and size only, as in stage 2.** The app sanitizes what it opens.
- **The cookie** is httpOnly, `SameSite=Lax`, and `Secure` on https.
- **CSRF:** writes must come from the site's own origin and be JSON.
- **Rate limits** apply per user and per IP.
- **Never sent to GA4:** names, emails, project ids or recipes.
- **Before sign-in goes live:**
  - a privacy note: what is stored, why, how to delete it, and that backups age out in 30 days;
  - account deletion;
  - data export.

**Google OAuth client:**
- origins `https://claudedvan.com` and `http://localhost:5173`;
- redirect URIs `/api/auth/callback/google` on each;
- scopes `openid email profile` only;
- the consent screen published out of "Testing" before launch.

---

## 11. Decisions

The owner asked Claude to decide these on 2026-12-02.

| # | Question | Decision | Why |
|---|---|---|---|
| 1 | Gate numbers | **Kept as proposed, and now fixed:** stage 2 at 20 `share` and 20 valid `shared_build_opened` in a week after the HN spike; stage 3 at 10 `build_file_opened` a week or 5 separate asks for sync. | Fixed before any data arrives, so they can't be bent to fit the numbers. 20 a week is about 3 a day: low enough for a hobby site to reach, high enough that it isn't one person testing. File opens are the only cross-device signal GA4 can see. |
| 2 | pnpm | **Pinned to pnpm 12 (current), converted right before stage 2 (task S0), not now.** | Stage 1 has no server package, so pnpm brings nothing yet. Swapping the lockfile while mergecrew runs eight stage 1 branches would only cause conflicts. pnpm 12 is current and what the owner's Mac runs; 10 is two majors old. |
| 3 | Gallery credit | **Yes, opt-in:** a first name or handle, only if the submitter writes one in the issue. Never an email. | Credit is why people submit. It's their choice, and they're already posting publicly on GitHub. |
| 4 | GitHub account to submit | **Yes for stage 1.** | No server needed, and every submission comes with a review and a PR: moderation for free. The HN audience mostly has GitHub. If people want to submit without it, that's a stage 2 signal. |
| 5 | 50 builds per browser | **Yes.** | 50 builds of 1 to 3 KB is at most about 150 KB, well under localStorage's roughly 5 MB, and still more than anyone planning one van needs. A cap also stops runaway loops filling storage. |
| 6 | Explore: page or Setup mode | **Its own page, `#explore`, in the nav.** Superseded by [ADR-0029](../adrs/0029-explore-into-setup.md) once accepted. | It gets a link to post (`claudedvan.com/#explore`) and is found from the nav. Setup is already crowded; the owner asked on 2026-12-02 to reorganize it. |
| 7 | The family build in the gallery | **No copy. The family sample's card gets the label "The owner's own build"** (no name). | It's already the first sample (`family-four-transit`, ADR-0012). A gallery copy would show twice and drift from the sample. The label gives it the same weight without a name in public. |
