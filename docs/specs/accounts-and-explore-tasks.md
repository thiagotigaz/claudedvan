# Tasks: accounts, saved builds and Explore

The work for [accounts-and-explore.md](accounts-and-explore.md) (the spec) and
[ADR-0014](../adrs/0014-accounts-backend-stack.md), in dependency order. Each task is one PR,
mergeable on its own, and leaves `main` working. The live site must look and work as it does
today until AE-14 turns the API on.

**Who does what.** mergecrew branches may not touch `.github/`, `scripts/deploy.sh` or `.npmrc`
(ADR-0011), and never edit `docs/BACKLOG.md` (CLAUDE.md). Tasks marked **owner or non-mergecrew
session** need one of those, or the VM, or Google Cloud.

**Rules for every task:**

- Follow the spec's routes, shapes, error codes and limits exactly. If one is wrong, change the
  spec in the same PR and say why.
- No real secrets anywhere. Never read or print the root `.env` (it holds the ElevenLabs key).
  Tests never call Google.
- Frontend edits are additive: no frontend file is moved or renamed.
- After any change to a page or view, run `pnpm shots` and look at the PNGs (CLAUDE.md).
- Root `pnpm test`, `pnpm typecheck` and `pnpm build`, and the server's `test` and `typecheck`,
  pass locally and in CI.

| Id | Title | Depends on | Who |
|---|---|---|---|
| AE-01 | pnpm via corepack, CI and scripts | — | owner or non-mergecrew session |
| AE-02 | `server/` skeleton, health route, dev wiring | AE-01 | mergecrew |
| AE-03 | Postgres: docker-compose, Drizzle schema, migrations | AE-02 | mergecrew |
| AE-04 | Better Auth with Google, `GET /api/me` | AE-03 | mergecrew |
| AE-05 | Recipe validation shared by the app and the server | AE-02 | mergecrew |
| AE-06 | Projects: CRUD, visibility, copy | AE-04, AE-05 | mergecrew |
| AE-07 | `GET /api/explore` | AE-06 | mergecrew |
| AE-08 | Account deletion and export (server) | AE-06 | mergecrew |
| AE-09 | Frontend API client and `useAccount` | AE-01 | mergecrew |
| AE-10 | Sign-in UI and privacy note | AE-04, AE-09 | mergecrew |
| AE-11 | Save to my account and My builds | AE-06, AE-10 | mergecrew |
| AE-12 | Explore page and `#open/<id>` | AE-07, AE-09 | mergecrew |
| AE-13 | Account deletion and export UI | AE-08, AE-10 | mergecrew |
| AE-14 | Production setup | AE-08 (and AE-10 to be useful) | owner |

AE-05 can run alongside AE-03 and AE-04. AE-09 can start as soon as AE-01 is in.

---

## AE-01: pnpm via corepack, CI and scripts

**Depends on:** nothing. **Who:** owner or a non-mergecrew session (touches `.github/` and
`scripts/deploy.sh`).

**May touch:** `package.json`, `package-lock.json` (delete), `pnpm-lock.yaml` (new),
`pnpm-workspace.yaml` (new), `.github/workflows/ci.yml`, `scripts/deploy.sh`, `scripts/shots.sh`,
`CLAUDE.md` (Commands), `README.md` (Run it), `docs/adrs/0011-hosting-and-voice.md` (protected
files list).

**Acceptance:**

- `package.json` has `"packageManager": "pnpm@<exact latest version>"` (12.25.1 on 2026-12-02,
  unless the owner picks 10.x; spec open question 1).
- `pnpm-workspace.yaml` exists and lists `server` (a package that doesn't exist yet is fine).
- `package-lock.json` is deleted and `pnpm-lock.yaml` committed.
- `pnpm install --frozen-lockfile` on a clean clone works.
- `pnpm dev`, `pnpm test`, `pnpm typecheck`, `pnpm build`, `pnpm shots`, `pnpm voice -- --dry-run`
  behave as their npm versions did.
- CI:
  - keeps `actions/checkout`, `actions/setup-node` and every other action on its current pinned
    SHA;
  - adds `corepack enable` before `setup-node`, and sets `cache: pnpm` on `setup-node`;
  - runs `pnpm install --frozen-lockfile`;
  - runs typecheck, test and build in the root **and every workspace package that has the
    script** (for example `pnpm -r --include-workspace-root --if-present run test`), so later
    tasks add server checks with no CI edit;
  - leaves the main-branch "Pack the built site", upload, and `publish` (cosign, `site` branch)
    steps byte-for-byte as they are.
- `scripts/deploy.sh` and `scripts/shots.sh` say `pnpm` instead of `npm`.
- CLAUDE.md "Commands" and README "Run it" use pnpm. README says that on Node 25 or later, run
  `npm i -g corepack && corepack enable` first.
- ADR-0011's list of files mergecrew may not touch gains `pnpm-workspace.yaml`.

**Tests:** none new. The existing suite must pass under pnpm.

**Verify:** fresh clone, `corepack enable && pnpm install --frozen-lockfile && pnpm test && pnpm
build`. CI is green on the PR. After merge, CI on `main` still publishes the signed `site` branch.

---

## AE-02: `server/` skeleton, health route, dev wiring

**Depends on:** AE-01.

**May touch:** `server/**` (new), root `package.json` (scripts, dev dependencies), `vite.config.ts`,
`.gitignore`, `README.md`, `CLAUDE.md` (Commands).

**Acceptance:**

- `server/package.json` (`"name": "@claudedvan/server"`, private, `"type": "module"`), with
  scripts `dev`, `build`, `start`, `test`, `typecheck`.
- `server/src/app.ts` exports `createApp(deps)` returning a Hono app; `server/src/main.ts`
  starts it with `@hono/node-server` on `127.0.0.1:${PORT ?? 8787}`.
- `GET /api/health` → `200 { ok: true }` (the `db` field comes in AE-03).
- Middleware:
  - a JSON error handler that returns the spec §5 error shape;
  - unknown `/api/*` → `404 { error: "not_found" }`;
  - `bodyLimit` 70 KB → `413 too_large`;
  - a request id;
  - `X-Content-Type-Options: nosniff`;
  - `Cache-Control: no-store` by default.
- The server is **built with Vite in SSR mode** (`server/vite.config.ts`, `vite build --ssr
  src/main.ts`) into `server/dist/`. Dependencies are bundled where they can be, so production
  needs no `node_modules`; if one can't be bundled, say which in the PR. Dev runs with Vite's
  module runner or `vite-node` in watch mode. This is what lets AE-05 import `src/engine`.
  Prove it here: a smoke test imports `VANS` from `../../src/vans` and checks there's at least
  one.
- Root `pnpm dev` starts both the web app (5173) and the server (8787), and Ctrl-C stops both.
  `pnpm dev:web` starts the web app alone, which works with no server.
- `vite.config.ts` proxies `/api` to `http://127.0.0.1:8787`. `/api/purchase` is still answered
  by the existing `purchases()` plugin.
- `server/.env.example` lists `PORT`, `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`,
  `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, all with placeholder values and a comment each.
  `.gitignore` gains `!.env.example` (today `.env.*` would ignore it). The server loads
  `server/.env` only (`node --env-file-if-exists=server/.env` or equivalent), never the root
  `.env`.
- README gets a short "Server" section: what it is, `pnpm dev`, `.env.example`.

**Tests** (`server/src/*.test.ts`, vitest, through `app.request()`):

- health returns 200 and the JSON;
- an unknown `/api/x` gives a 404 with the error shape;
- a 71 KB body gives a 413;
- a thrown error gives a 500 with no stack in the body;
- the `VANS` smoke import.

**Verify:** `pnpm --filter @claudedvan/server test` and `typecheck`, then `pnpm dev`, then
`curl localhost:5173/api/health` (through the proxy). With only `pnpm dev:web` running, the app
works. Mark bought still works on the Budget page under dev.

---

## AE-03: Postgres: docker-compose, Drizzle schema, migrations

**Depends on:** AE-02.

**May touch:** `docker-compose.yml` (new), `server/**`, `README.md`, `CLAUDE.md` (Commands).

**Acceptance:**

- `docker-compose.yml`:
  - one `postgres:17` service, bound to `127.0.0.1:5432`;
  - a named volume;
  - user, password and database `claudedvan`, which are dev-only values, with a comment saying so;
  - a healthcheck.
- `server/src/db/schema.ts`:
  - the Better Auth tables `user`, `session`, `account` and `verification`, with Better Auth's
    expected columns (spec §4; generate them with the Better Auth CLI if that is simpler, then
    check them in);
  - `projects` exactly as spec §4: columns, foreign keys and cascades, the 64 KB check
    constraint, and the three indexes.
- `server/drizzle.config.ts`; migrations generated by drizzle-kit and checked in under
  `server/drizzle/`.
- Scripts `db:generate`, `db:migrate` and `db:studio`. `pnpm db:up` (root) runs
  `docker compose up -d`.
- `server/src/db/client.ts` builds a Drizzle client from `DATABASE_URL` with `postgres`
  (postgres.js).
- A test helper builds one on PGlite and applies the checked-in migrations.
- `GET /api/health` runs `select 1`: `200 { ok: true, db: "up" }`, or `503 unavailable` when it
  fails.

**Tests:**

- migrations apply cleanly to an empty PGlite;
- the check constraint rejects a 65,537-byte recipe;
- deleting a user deletes their projects (cascade);
- deleting a project sets `copied_from` to null on its copies;
- health returns 503 when the db client throws.

**Verify:** `pnpm db:up && pnpm --filter @claudedvan/server db:migrate`, then `curl
localhost:5173/api/health`. Tests pass with Docker stopped.

---

## AE-04: Better Auth with Google, `GET /api/me`

**Depends on:** AE-03.

**May touch:** `server/**`, `README.md` (Server section).

**Acceptance:**

- `server/src/auth.ts` sets up Better Auth as spec §7 says:
  - Google only, scopes `openid email profile`, Drizzle adapter;
  - `baseURL = BETTER_AUTH_URL`, `trustedOrigins = [BETTER_AUTH_URL]`;
  - cookie attributes, 30-day sessions slid at most once a day, cookie cache off;
  - account linking off.
- Better Auth is mounted at `/api/auth/*`.
- Database hooks keep Google's access, refresh and id tokens, and the session's IP and user agent,
  out of the database (spec §4). If Better Auth can't do that, stop and report it (ADR-0014
  fallback: Arctic).
- A `session` middleware puts `user` (or null) on the context. A `requireUser` middleware answers
  `401 unauthenticated`.
- `GET /api/me` → `200 { user: { id, name, email, image } | null }`.
- Hono `csrf()` on non-GET `/api/*` with origin `BETTER_AUTH_URL` gives `403 bad_origin`.
  Non-JSON writes give `415`.
- The Better Auth rate limiter is on for sign-in (10 per minute per IP). The IP comes from
  `X-Forwarded-For` only when the socket is loopback.

**Tests** (never call Google):

- A test helper creates a user and session through Better Auth's internal adapter
  (`auth.$context`) and returns a signed cookie. Every later server test uses it.
- `/api/me` signed out → `{ user: null }`; signed in → the user, with no token fields.
- Simulated OAuth callback. Intercept Google's token and userinfo endpoints with undici
  `MockAgent` or the provider's `getUserInfo` override. Start at `POST
  /api/auth/sign-in/social`, follow to `/api/auth/callback/google` with the returned `state`,
  then assert:
  - a `user` and an `account` exist with `account_id` = the mocked `sub`;
  - the token columns and the session's IP and user agent are null;
  - the cookie is httpOnly and `SameSite=Lax`.
- A second sign-in with the same `sub` updates name and image and creates no new user.
- A cross-origin POST gives 403; a write with `text/plain` gives 415.
- A session past `expires_at` is treated as signed out.

**Verify:** with a real Google client in `server/.env` (the owner's, local only), sign in at
`localhost:5173/api/auth/sign-in/social`, then `curl` `/api/me` with the cookie. Without
credentials, the tests are enough.

---

## AE-05: Recipe validation shared by the app and the server

**Depends on:** AE-02. Another session may be editing `src/engine` and `src/modules`; keep the
engine change small and rebase often.

**May touch:** `src/engine/validate.ts` (new), `src/engine/validate.test.ts` (new),
`src/engine/share.ts` (call `checkRecipe` instead of the inline checks; no behaviour change),
`server/src/recipe.ts` (new), `server/src/recipe.test.ts` (new).

**Acceptance:**

- `checkRecipe(raw: unknown): { ok: true; recipe: Recipe } | { ok: false; issues: { path: string; message: string }[] }`
  in `src/engine/validate.ts`. It is pure: no DOM, no React. It runs the registry checks
  `decodeShare` does today: van in `VANS`; every module exists and sits in its own slot; values
  are numbers or strings; contingency ≥ 0. It also checks that swaps name catalog items.
- `decodeShare` uses it. `src/engine/share.test.ts` passes unchanged, and its error messages stay
  the same.
- `server/src/recipe.ts` exports `parseRecipe(body: unknown)`, which runs spec §6 steps 2–5 in
  order:
  - the zod shape;
  - `checkRecipe`;
  - `sanitizeRecipe(…, RECIPES[0])`;
  - the 65,536-byte cap.

  It returns the stored recipe, or a typed error that maps to `422 invalid_recipe` with up to 20
  `issues`, or to `413 too_large`.
- It works from the Vite SSR bundle (AE-02). If that failed, the PR uses the zod schema plus
  generated id lists and says so.

**Tests:**

- `validate.test.ts`: every sample in `RECIPES` passes; an unknown van, an unknown module, a
  module in the wrong slot and an unknown swap id each fail with a path.
- `recipe.test.ts`:
  - every sample in `RECIPES` on every van in `VANS` passes;
  - a 65 KB name or a 600-key `values` is rejected;
  - `NaN` or `Infinity` sent as strings stay strings, and an object value is rejected;
  - a `__proto__` key is rejected;
  - `contingency: -1` or `101` is rejected;
  - unknown top-level keys are dropped;
  - the stored recipe equals `sanitizeRecipe` of the input.

**Verify:** `pnpm test` at the root and in the server. Share links still open (manual: copy a link
on Setup and open it).

---

## AE-06: Projects: CRUD, visibility, copy

**Depends on:** AE-04, AE-05.

**May touch:** `server/**`.

**Acceptance:**

- The routes `GET /api/projects`, `POST /api/projects`, `GET/PATCH/DELETE /api/projects/:id` and
  `POST /api/projects/:id/copy` follow spec §5 exactly: shapes, status codes, cursors, limits.
- Writes:
  - use `parseRecipe`;
  - set `name` into `recipe.name`, and `van_id` from `recipe.van`;
  - set `updated_at`;
  - handle `published_at` on visibility changes;
  - give `409 conflict` on a stale `baseUpdatedAt`;
  - give `409 limit_reached` past 200 projects.
- Reads return `mine: true|false`. Someone else's private project is `404` for every verb.
- Copy empties `recipe.done`, sets `copied_from`, makes the copy private, and names it
  "Copy of …" cut to 80 characters.
- Rate limits: 60 writes and 120 reads per minute per user, giving `429` with `Retry-After`.

**Tests**, with two users A and B, plus a signed-out client:

- Signed out: every write route gives 401, and `GET /api/projects` gives 401.
- A creates (201, private), lists it, gets it, renames it, and toggles it public and back
  (checking `published_at`). A deletes it, then gets 404.
- B on A's private project: GET, PATCH, DELETE and copy all give 404, and the database row is
  unchanged.
- B on A's public project: GET gives 200 with `mine: false`; PATCH and DELETE give 404; copy
  gives 201, owned by B, private, with `done` empty.
- An invalid recipe gives 422 with `issues`; an oversized one gives 413; a bad uuid gives 404.
- A stale `baseUpdatedAt` gives 409.
- The 201st project gives `limit_reached`.
- The 61st write in a minute gives 429.
- Pagination: 120 projects, then pages of 50, 50 and 20, with a null cursor at the end.

**Verify:** the tests. Then, with `pnpm dev` and a signed-in cookie, `curl` a create and a list.

---

## AE-07: `GET /api/explore`

**Depends on:** AE-06.

**May touch:** `server/**`.

**Acceptance:**

- `GET /api/explore?van=&cursor=&limit=` follows spec §5:
  - public projects only, newest `published_at` first, keyset cursor;
  - `limit` from 1 to 50, default 24;
  - `van` must be in `VANS`, or `400`;
  - each item is a `PublicSummary` with `modules` taken from the stored recipe;
  - no owner fields;
  - `Cache-Control: public, max-age=60`;
  - 120 requests per minute per IP.

**Tests:**

- Only public projects appear; a private one and a deleted one don't.
- The van filter returns only that van; an unknown van gives 400.
- The order is by `published_at`: re-publishing moves a build to the top.
- Pagination has no duplicates or gaps across pages when two rows share a `published_at`.
- No response carries an owner field: no `email`, `ownerId`/`owner_id`, `image`, or the owner's name (check the serialized JSON against a user with a distinctive name).
- It works signed out.

**Verify:** the tests, then `curl 'localhost:5173/api/explore?van=transit-148-hr'`.

---

## AE-08: Account deletion and export (server)

**Depends on:** AE-06.

**May touch:** `server/**`.

**Acceptance:**

- `DELETE /api/me` with `{ confirm: "DELETE" }`:
  - deletes the user in one transaction, which cascades to accounts, sessions and projects
    (public ones included);
  - clears the session cookie;
  - answers `204`.
  - The wrong `confirm` gives 400; signed out gives 401.
- `GET /api/me/export` returns `{ user, projects }` with every project in full, as an attachment.

**Tests:**

- After deletion:
  - no rows remain for the user in any table;
  - their public build is gone from Explore;
  - B's copy of it survives with `copied_from` null;
  - the old cookie now gets `{ user: null }` from `/api/me`.
- The export holds exactly A's projects and none of B's, and no token or session fields.

**Verify:** the tests.

---

## AE-09: Frontend API client and `useAccount`

**Depends on:** AE-01. The API contract is spec §5; tests mock `fetch`, so this doesn't need the
server merged.

**May touch:** `src/api.ts` (new), `src/api.test.ts` (new), `src/components/useAccount.ts` (new).

**Acceptance:**

- `src/api.ts` has typed functions for every spec §5 route the UI uses:
  - `me`, `signIn(callbackURL)`, `signOut`;
  - `listMine`, `create`, `update`, `remove`, `copy`, `getProject`;
  - `explore`, `deleteAccount`, `exportUrl`.

  They use `credentials: 'same-origin'`, a 5 s timeout with `AbortController`, and throw
  `ApiError { status, code, message }`.
- `isUnavailable(err)` is true for a network error, a timeout, a non-JSON response, a `404` on
  `/api/me`, or any `5xx`.
- `signIn(callbackURL)` posts to `/api/auth/sign-in/social` and then sets `window.location` to
  the returned URL. `callbackURL` is cut with `cleanUrl` from `src/analytics.ts`, so no share
  payload goes to Google.
- `useAccount()` returns `{ status, user, refresh }`, as in spec §10. Nothing renders from it yet.

**Tests** (`src/api.test.ts`, with mocked `fetch`):

- Each function hits the right method, path and body.
- `me` returns `user: null` when signed out.
- Unavailable is true for: an HTML 200 response (the static host's `index.html`), a 404, a 502,
  a rejected `fetch`, and a timeout (fake timers).
- An error body becomes an `ApiError` with its code.
- The `signIn` callback URL has no `#share/` payload.

**Verify:** `pnpm test`, `pnpm typecheck`.

---

## AE-10: Sign-in UI and privacy note

**Depends on:** AE-04, AE-09.

**May touch:** `src/components/AccountMenu.tsx` (new), `src/components/Privacy.tsx` (new, or a
section of the menu), `src/App.tsx` (render the menu, create `useAccount`), `src/analytics.ts`
(no change expected), `src/styles.css`, `README.md` (Analytics table: `login`, `logout`).

**Acceptance:**

- The header shows "Sign in" when signed out, an avatar menu when signed in (spec §10), and
  nothing when unavailable.
- Sign-in returns to the same page, and the menu shows the name and email.
- Sign out calls the API, then shows "Sign in".
- The avatar image has `referrerPolicy="no-referrer"`, with an initials fallback.
- The privacy note says what is stored, why, how to delete it, and that backups age out in 30
  days (spec §9).
- The `login` and `logout` events are sent with no params beyond `method`.
- With no server (`pnpm dev:web`, `vite preview`, the live static site), the header is exactly as
  today.

**Tests:**

- A component test, or `useAccount` state tests, covering all four states and what renders
  in each.
- An analytics test that `login` carries only `method`.

**Verify:** `pnpm shots` with and without the server running. The header doesn't overlap the nav
at 1400 px and at phone width (390 px). Do one real sign-in locally if a Google client is set up.

---

## AE-11: Save to my account and My builds

**Depends on:** AE-06, AE-10.

**May touch:** `src/components/MyBuilds.tsx` (new), `src/pages/SetupPage.tsx` (render
`<MyBuilds>` in the `share` fold; one clause in its `summary`/`guide`), `src/App.tsx` (pass
account state; open a saved build into `shared`), `src/styles.css`, `README.md` (Analytics
rows).

**Acceptance:** spec stories U2–U7, with these specifics.

- **Save.**
  - "Save to my account" creates a build. Once a build is linked (the `camper-workbench.cloud`
    key, spec §10), the button becomes "Save changes", which PATCHes with `baseUpdatedAt`.
  - A 409 offers "Save as a new build", "Overwrite" or "Cancel".
  - The link is cleared when a sample is picked, JSON is loaded, or "Use this build" is chosen,
    and when another user signs in.
- **My builds.** A list with Open (`#open/<id>`, into the shared banner), Rename (inline, 1–80
  characters), a Public/Private toggle with its one-line explanation, and Delete with a confirm.
- **The local build.** Nothing here changes `camper-workbench.recipe` except "Use this build"
  after its confirm.
- **Errors.** Shown inline on the control that failed; everything else keeps working.
- **Read-only.** Hidden when unavailable and in read-only (shared preview) mode.
- **Analytics.** `build_saved`, `build_save_conflict`, `build_renamed`, `build_deleted`,
  `build_visibility_changed` and `my_build_opened`, as spec §12.

**Tests:**

- The link-key logic is pure functions with unit tests: set on create, cleared on sample, JSON
  load and use; ignored for another user.
- The 409 path picks the right request for each choice.
- No `track` call carries a name, id or recipe: spy on `track` and assert the params against
  spec §12.

**Verify:** `pnpm shots` (Setup with the fold open, signed out and signed in with fixtures if the
script supports them). Manually, with `pnpm dev` and a test user: save, change, save, open in
another browser, toggle public, delete.

---

## AE-12: Explore page and `#open/<id>`

**Depends on:** AE-07, AE-09. Uses the account state from AE-10 for "Save a copy" if it's merged;
otherwise it hides that button.

**May touch:** `src/pages/ExplorePage.tsx` (new), `src/App.tsx` (`PAGES`, `fromHash`, `onHash`,
banner button, render), `src/analytics.ts` and `src/analytics.test.ts` (`explore` page, `open`
route), `src/styles.css`, `scripts/shots.sh` (add `explore`), `README.md` (Pages, Analytics).

**Acceptance:** spec stories U8–U10, with these specifics.

- **Explore page.** `#explore` lists public builds with the van filter (from `vanGroups()`),
  cards and "Load more". The Explore nav link exists only when the API is available. Opening
  `#explore` directly shows the unavailable text.
- **Opening a build.**
  - `#open/<uuid>` fetches the project and shows it through the existing `shared` state and
    banner, then replaces the hash with `#setup`.
  - A not-found shows the `sharenotice` text from spec §10.
  - A share link (`#share/…`) still works exactly as before.
- **The banner** shows "Save a copy to my builds" when signed in and `mine` is false; it calls
  copy, then says where the copy went.
- **Analytics.**
  - `routeOf('#open/<id>')` is `{ page: 'setup' }`, and `cleanUrl` drops the id.
  - `explore` is in `PAGES`.
  - The events `explore_filtered`, `explore_build_opened` and `build_copied` are added.

**Tests:**

- `analytics.test.ts`: `cleanUrl('https://claudedvan.com/#open/<uuid>')` gives
  `https://claudedvan.com/#setup`, and `#explore` is kept.
- The `fromHash` mapping for `explore` and `open` (export it, or test through a small pure
  helper).
- ExplorePage pagination appends without duplicates (mocked API).
- An unknown id shows the notice and leaves the local build untouched.

**Verify:** `pnpm shots`, including `explore` with no server (the unavailable text) and with the
server and seeded public builds. Cards must not overlap at 1400 px and 390 px. Open a card, then
"Use this build", then confirm, and check the local build is replaced.

---

## AE-13: Account deletion and export UI

**Depends on:** AE-08, AE-10.

**May touch:** `src/components/AccountMenu.tsx`, `src/styles.css`, `README.md` (Analytics rows).

**Acceptance:**

- **Delete my account.**
  - The menu item opens a dialog that says what will be deleted, including the public builds,
    and that this browser's own build stays.
  - The delete button stays disabled until DELETE is typed.
  - On success the app shows "Account deleted", returns to signed out, and clears the
    `camper-workbench.cloud` link.
- **Download my data.** It downloads the export.
- **Analytics.** `account_data_exported` and `account_deleted`.

**Tests:**

- The confirm button is disabled until the text matches.
- On success, the cloud link key is cleared and the local recipe key is not.

**Verify:** `pnpm shots` of the dialog. Manually, delete a test account locally and check the
database is empty for it.

---

## AE-14: Production setup

**Depends on:** AE-08 (all server routes), and AE-10 for anyone to see it. **Who:** owner (Google
Cloud, the VM, `scripts/deploy.sh`, secrets). Nothing here goes in public docs with hostnames,
IPs or key paths.

**May touch:** `scripts/deploy.sh`, `docs/adrs/0014-accounts-backend-stack.md` (status to
Accepted), `docs/adrs/README.md`, `docs/adrs/0011-hosting-and-voice.md` (mark amended), `README.md`.
On the VM: the Caddyfile, a systemd unit, Postgres, an environment file.

**Acceptance:**

1. **Google OAuth client.** In Google Cloud Console:
   - an OAuth consent screen (External) with the app name, support email and a privacy note
     URL;
   - scopes `openid`, `email` and `profile` only;
   - a "Web application" OAuth client.

   Authorized JavaScript origins: `https://claudedvan.com` and `http://localhost:5173`.
   Redirect URIs: `https://claudedvan.com/api/auth/callback/google` and
   `http://localhost:5173/api/auth/callback/google`. Add `dev.claudedvan.com` only if spec open
   question 5 says it gets an API. Publish the consent screen out of "Testing" before launch.
2. **Secrets.** An environment file outside the repo, owned by root and readable only by the
   service user (mode 600). It sets `DATABASE_URL`, `BETTER_AUTH_SECRET` (32+ random bytes, for
   example `openssl rand -base64 32`), `BETTER_AUTH_URL=https://claudedvan.com`,
   `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `PORT`.
3. **Postgres.** Either local on the VM or managed (spec open question 4):
   - a database `claudedvan` and a role that owns only it;
   - listening on localhost only, if local;
   - a nightly `pg_dump` kept off the VM, with 30-day retention.
4. **systemd.** A unit `claudedvan-api.service` that:
   - runs as an unprivileged user and starts `node <release>/server/main.js`;
   - reads the environment file and restarts on failure;
   - uses `NoNewPrivileges=true`, `ProtectSystem=strict` and `PrivateTmp=true`;
   - listens on `127.0.0.1:<PORT>` only.
5. **Caddy.** In the claudedvan.com site block, `handle /api/* { reverse_proxy 127.0.0.1:<PORT> }`
   goes before the static file server. `caddy validate`, then reload.
6. **Deploy.** `scripts/deploy.sh`:
   - builds the server bundle too;
   - uploads it into the same dated release folder;
   - runs `db:migrate` against production;
   - restarts the service;
   - then repoints `current`.

   Rollback repoints `current` and restarts. Migrations are backward-compatible for one release.
7. **ADRs.** ADR-0014 is marked Accepted; ADR-0011 is marked "amended by ADR-0014".

**Tests:** none in the repo. The checks are below.

**Verify:**

- `curl https://claudedvan.com/api/health` gives `{ ok: true, db: "up" }`.
- Sign in with Google on the live site; save, publish, then open in a private window from
  Explore; delete the account.
- `curl -X POST https://claudedvan.com/api/projects -H 'Origin: https://evil.example'` gives 403.
- Stopping the service: the site still works and the account UI hides.
