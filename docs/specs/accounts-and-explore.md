# Spec: accounts, saved builds and Explore

**Status:** Proposed — 2026-12-02. Stack and reasons: [ADR-0014](../adrs/0014-accounts-backend-stack.md).
Work split into one-PR tasks: [accounts-and-explore-tasks.md](accounts-and-explore-tasks.md).

The owner asked: "Transform this project in a pnpm corepack project, add a backend to it,
postgres database, google login, people should be able to explore and save their projects."

## 1. Goals

- Sign in with Google, in one click, from any page.
- Save the build you're editing to your account, keep several, and open them on any device.
- Rename, delete, and make a saved build public or private. Builds are private until you say otherwise.
- Explore other people's public builds, filtered by van, open one read-only, and copy it into
  your own builds.
- Delete your account and everything in it yourself.
- Everything that works today keeps working with no backend and no login.

## 2. Non-goals (for this spec)

- No other login providers, no email/password, no magic links.
- No collaboration, comments, likes, follows or public profiles.
- No server-side `compose`: prices, steps and checks are still computed in the browser.
- No autosave or sync of the localStorage build; saving to the account is a button.
- No server copy of `data/purchases.csv`; "Mark bought" stays dev-only.
- No moderation tools beyond the owner unpublishing a build by hand (see open questions).
- No change to share links (`#share/…`), their format or their limits.

## 3. User stories

Each story ends in a check that can be tested. "Signed in" means a valid session cookie.

| # | As a… | I want to… | Done when |
|---|---|---|---|
| U1 | visitor | sign in with Google from the header | The header button sends me to Google and back to the page I was on; the header then shows my avatar and name. |
| U2 | signed-in user | save the build I'm editing | On Setup > "Share and save", "Save to my account" creates a private saved build named after the build; the next save of the same build updates it rather than making another. |
| U3 | signed-in user | see my builds | "My builds" lists my saved builds, newest change first, with van, public or private, and when each was last changed. |
| U4 | signed-in user | open one of my builds | Opening one shows it read-only with the shared-build banner; "Use this build" replaces the build in this browser after a confirm, the same as a share link today. |
| U5 | signed-in user | rename a saved build | The new name shows in My builds and in the build itself; 1–80 characters. |
| U6 | signed-in user | delete a saved build | After a confirm it is gone from My builds and Explore; the build in this browser is untouched. |
| U7 | signed-in user | make a build public or private | A toggle with one line explaining that public means anyone can open it and see its name. Private builds disappear from Explore at once. |
| U8 | anyone | explore public builds by van | `#explore` lists public builds newest first, 24 at a time with "Load more", and a van filter grouped like the van picker. |
| U9 | anyone | open a public build | It opens read-only with the banner, like a share link; the link `#open/<id>` can be shared. |
| U10 | signed-in user | copy a public build into my builds | "Save a copy to my builds" on the banner creates a private copy I own, named "Copy of …"; finished steps are not copied. |
| U11 | signed-in user | sign out | The header menu's "Sign out" ends the session on the server; the save and My builds controls show "Sign in" again. |
| U12 | signed-in user | delete my account and data | The header menu's "Delete my account" asks me to type DELETE, then removes my account, sessions and every saved build, public ones included, and signs me out. |
| U13 | signed-in user | download my data | "Download my data" gives a JSON file with my account fields and every saved build. |
| U14 | visitor on a site with no API | use the app as today | With `/api` unreachable, no sign-in button, no account controls and no Explore link show, and nothing else changes. |

## 4. Data model

Postgres, through Drizzle (`server/src/db/schema.ts`), migrations in `server/drizzle/`.

### Better Auth tables

Generated from the Better Auth config, then trimmed to what login needs:

| Table | Columns kept | Notes |
|---|---|---|
| `user` | `id` text pk, `name` text, `email` text unique, `email_verified` bool, `image` text null, `created_at`, `updated_at` | `image` is Google's avatar URL; we don't download it. |
| `account` | `id`, `user_id` fk → user cascade, `provider_id` (`google`), `account_id` (Google `sub`), `created_at`, `updated_at` | `access_token`, `refresh_token`, `id_token` and their expiry columns exist because Better Auth's schema has them, but are always null: a `databaseHooks.account.create.before`/`update.before` hook strips them. |
| `session` | `id`, `user_id` fk → user cascade, `token` unique, `expires_at`, `created_at`, `updated_at` | `ip_address` and `user_agent` always null (session hook strips them). |
| `verification` | Better Auth's own: OAuth state and PKCE verifier | Rows live minutes. |

If Better Auth rejects null tokens or the hooks can't strip them, stop and say so in the PR (fallback in ADR-0014).

### `projects`

| Column | Type | Rule |
|---|---|---|
| `id` | uuid pk, `gen_random_uuid()` | Unguessable; used in `#open/<id>`. |
| `owner_id` | text, fk → `user.id` on delete cascade, not null | |
| `name` | text not null | 1–80 characters after trimming, no control characters. Copied into `recipe.name` on every write so the two never disagree. |
| `van_id` | text not null | Copied from `recipe.van` on every write; used by the Explore filter. |
| `recipe` | jsonb not null | The sanitized recipe (§6). Check constraint `octet_length(recipe::text) <= 65536`. |
| `is_public` | boolean not null default false | |
| `published_at` | timestamptz null | Set when it becomes public, cleared when private. Explore sorts on it. |
| `copied_from` | uuid null, fk → `projects.id` on delete set null | Set by copy. |
| `created_at`, `updated_at` | timestamptz not null default now() | `updated_at` set by every write. |

Indexes: `(owner_id, updated_at desc)`; partial `(published_at desc, id) where is_public`;
partial `(van_id, published_at desc, id) where is_public`.

Limits: 200 projects per user (`409 limit_reached` on create or copy past it).

## 5. API

Everything is under `/api`, JSON in and out, same origin as the site. Every response is
`Cache-Control: no-store` except `GET /api/explore` and `GET /api/health`.

Errors always look like `{ "error": "<code>", "message": "<one sentence for people>" }`, plus
`issues` on `422`:

| Status | `error` | When |
|---|---|---|
| 400 | `bad_request` | Malformed JSON, bad query parameter or cursor |
| 401 | `unauthenticated` | A route that needs a session has none |
| 403 | `bad_origin` | A write whose `Origin` isn't the site (CSRF, §8) |
| 404 | `not_found` | No such project, **or it is someone else's private project** (never 403, so ids don't leak) |
| 409 | `conflict` | `baseUpdatedAt` is older than the stored `updated_at` |
| 409 | `limit_reached` | 200 projects already |
| 413 | `too_large` | Body over 70 KB, or sanitized recipe over 64 KB |
| 415 | `unsupported_media_type` | A write without `Content-Type: application/json` |
| 422 | `invalid_recipe` | Recipe fails validation; `issues: [{ path, message }]`, at most 20 |
| 429 | `rate_limited` | Over a limit (§8); `Retry-After` header set |
| 500 | `internal` | Anything else; logged with a request id, no details returned |
| 503 | `unavailable` | Database down |

### Shapes

```ts
type User = { id: string; name: string; email: string; image: string | null };
type ProjectSummary = {
  id: string; name: string; vanId: string; isPublic: boolean;
  createdAt: string; updatedAt: string; publishedAt: string | null; // ISO 8601
};
type Project = ProjectSummary & { recipe: Recipe; copiedFrom: string | null; mine: boolean };
type PublicSummary = {
  id: string; name: string; vanId: string; publishedAt: string; updatedAt: string;
  modules: Partial<Record<SlotId, string>>; // from the stored recipe, so a card can name the bed, galley…
};
type Page<T> = { items: T[]; nextCursor: string | null };
```

`Recipe` and `SlotId` are the types in `src/engine/types.ts`. Owner name, email and avatar are
**never** in a project or Explore response (see open questions).

### Routes

| Method and path | Auth | Request | Success | Errors |
|---|---|---|---|---|
| `GET /api/health` | none | | `200 { ok: true, db: "up" }` | `503` |
| `GET, POST /api/auth/*` | Better Auth | Better Auth's own routes: `POST /api/auth/sign-in/social` `{ provider: "google", callbackURL }`, `GET /api/auth/callback/google`, `POST /api/auth/sign-out`, `GET /api/auth/get-session` | Better Auth's | `429` |
| `GET /api/me` | optional | | `200 { user: User \| null }` | `503` |
| `DELETE /api/me` | required | `{ confirm: "DELETE" }` | `204`, session cookie cleared | `400` wrong confirm, `401` |
| `GET /api/me/export` | required | | `200` JSON `{ user: User, projects: Project[] }`, `Content-Disposition: attachment` | `401` |
| `GET /api/projects` | required | `?cursor=&limit=` (limit 1–100, default 50) | `200 Page<ProjectSummary>`, newest `updated_at` first | `400`, `401` |
| `POST /api/projects` | required | `{ name?: string, recipe: unknown }` (name defaults to `recipe.name`) | `201 Project` (private) | `401 403 409 413 415 422 429` |
| `GET /api/projects/:id` | optional | | `200 Project` if mine or public | `404` |
| `PATCH /api/projects/:id` | required, owner | `{ name?, recipe?, isPublic?, baseUpdatedAt? }`, at least one of the first three | `200 Project` | `401 403 404 409 413 415 422 429` |
| `DELETE /api/projects/:id` | required, owner | | `204` | `401 403 404` |
| `POST /api/projects/:id/copy` | required | `{ name? }` | `201 Project`: private, mine, `copiedFrom` set, `recipe.done` emptied, name defaults to "Copy of …" cut to 80 | `401 403 404 409 429` |
| `GET /api/explore` | none | `?van=<van id>&cursor=&limit=` (limit 1–50, default 24) | `200 Page<PublicSummary>`, newest `published_at` first; `Cache-Control: public, max-age=60` | `400` unknown van or bad cursor, `429` |

Rules that apply to every route:

- `:id` must be a uuid, or the answer is `404`.
- A cursor is opaque base64url of the last row's sort key and id, for keyset pagination. No
  offsets.
- The visibility toggle is `PATCH { isPublic }`. Making a build public sets `published_at` to now;
  making it private clears it.
- `/api/purchase` stays the Vite dev server's own route (`vite.config.ts`, `purchases()` plugin).
  The API must not define it, and the dev proxy must leave it alone.

## 6. Recipe validation

A recipe from a client is untrusted, like a share link. On every `POST`/`PATCH` with a recipe:

1. **Size.** Hono `bodyLimit` of 70 KB on the raw body, so it's rejected before parsing.
2. **Shape** (zod, `server/src/recipe.ts`). A plain object with:
   - `name` string ≤ 80; `blurb` string ≤ 500; `id` string ≤ 64;
   - `van` matching `^[a-z0-9-]{1,64}$`;
   - `modules`: object, keys from `SLOTS`, values `^[a-z0-9-]{1,64}$`;
   - `values`: object of at most 500 entries, keys `^[a-z0-9-]{1,64}\.[A-Za-z][A-Za-z0-9_]{0,63}$`,
     values a finite number or a string ≤ 200;
   - `contingency` a number from 0 to 100;
   - `swaps`: object of at most 300 entries, catalog-id keys and values;
   - `done`: array of at most 500 step ids of ≤ 64 characters.

   Unknown top-level keys are dropped. Keys `__proto__`, `constructor` and `prototype` are
   rejected anywhere.
3. **Registries.** These use the same code the app uses:
   - the van is in `VANS`;
   - every module exists (`moduleById`) and sits in its own slot;
   - every swap names a catalog item (`CATALOG`).

   This is the check `decodeShare` in `src/engine/share.ts` does inline today. Task AE-05 moves
   it into a pure `checkRecipe(raw)` in `src/engine/validate.ts`, which `decodeShare` and the
   server both call.
4. **Sanitize.** Store `sanitizeRecipe(parsed, RECIPES[0])` (`src/engine/compose.ts`), then set
   `recipe.name` to the project name.
5. **Size again.** If `JSON.stringify` of the result is over 65,536 bytes of UTF-8, the answer
   is `413`.

Reads never re-validate. A build saved before a module was removed still loads; the client runs
it through `sanitizeRecipe` and `compose`, which already ignore unknown ids.

### Can the server import `src/engine` with plain Node?

**No, not without Vite.** This was checked on 2026-12-02 by running
`node -e "import('./src/engine/compose.ts')"`. It fails at once with `ERR_MODULE_NOT_FOUND` on
`../model/derive`. There are three blockers:

1. **Extensionless relative imports.** `tsconfig.json` uses `moduleResolution: "bundler"`, so
   imports are written without extensions. `tsx` would fix this one.
2. **`import.meta.glob`.** `src/vans/index.ts` uses it to find every van file, and
   `src/engine/catalog.ts` uses it for `data/catalog*.csv`. Node and `tsx` don't support it.
3. **`?raw` imports.** `src/engine/catalog.ts` imports `data/purchases.csv?raw`, and the glob
   above uses `query: '?raw'`. Node and `tsx` don't support these either.

`sanitizeRecipe` lives in `compose.ts`, which imports `catalog.ts`, so even the sanitizer pulls
in blockers 2 and 3. `share.ts` imports `../modules`, `../recipes`, `../vans` and `./compose`.
**Nothing in `src/engine`, `src/modules`, `src/vans`, `src/recipes`, `src/model` or `src/tools`
imports React**; `import.meta.env` appears only in `src/analytics.ts`, `src/components/speak.ts`
and `src/pages/BudgetPage.tsx`, none of which the server needs.

So the server is bundled with Vite in SSR mode (`vite build --ssr`) and tested with vitest. Both
resolve all three blockers at build time, the same way the frontend build and tests do today.
The fallback, if that fails in task AE-02, is a zod-only check plus id lists generated by a
script run under vitest. The PR must say so.

## 7. Auth and sessions

- **Better Auth** (`server/src/auth.ts`), Google provider only, Drizzle adapter, mounted at
  `/api/auth/*`.
- **Base URL.** `baseURL = BETTER_AUTH_URL`, which is the site's origin, not the API's port:
  `https://claudedvan.com` in production and `http://localhost:5173` in dev, through the Vite
  proxy. So the cookie is first-party and the callback is `<site>/api/auth/callback/google`.
- **Scopes.** `openid email profile` only. No offline access, no refresh token.
- **Cookie.** httpOnly, `SameSite=Lax`, `Path=/`. It is `Secure` with the `__Secure-` prefix
  whenever the base URL is https, and plain on `http://localhost` (Safari won't keep a `Secure`
  cookie there).
- **Session length.** 30 days, slid forward at most once a day on use. Sign-out deletes the
  session row. Cookie caching is off, so a deleted account or session stops working on the next
  request.
- **Sign-in flow.** The client posts `sign-in/social` with `callbackURL` set to the current page
  with the hash cut to the page (the same cut `cleanUrl` makes), so a share payload never travels
  through Google. On return, the app re-reads `/api/me`.
- **Account fields.** On first sign-in Better Auth creates the `user` from Google's profile:
  `sub` goes to `account.account_id`, plus name, email and picture. Later sign-ins update name
  and image. If two Google accounts share an email, they don't link: the second gets an error.
  Account linking is off.
- **Trusted origins.** `trustedOrigins` is exactly `BETTER_AUTH_URL`.

## 8. Security

| Concern | Rule |
|---|---|
| CSRF | `SameSite=Lax` cookie, plus Hono's `csrf()` middleware on every non-GET `/api` route, which rejects an `Origin` other than `BETTER_AUTH_URL` with `403 bad_origin`. Writes must be `Content-Type: application/json` (`415` otherwise), which a plain HTML form can't send. Better Auth checks origins on its own routes. |
| CORS | None. The API is same-origin; it sends no `Access-Control-Allow-*` headers, so browsers block cross-origin reads. |
| Rate limits | In-process, per client IP. The IP comes from `X-Forwarded-For` only when the request comes from Caddy on localhost; otherwise it's the socket address. Sign-in: Better Auth's limiter, 10 per minute. Writes: 60 per minute per user. Reads of `/api/projects*`: 120 per minute per user. Explore: 120 per minute per IP. Past a limit: `429` with `Retry-After`. One process, so memory is enough; revisit if there are ever several. |
| Body size | 70 KB raw body cap; 64 KB recipe cap after sanitizing (§6). |
| Validation | Every body and query is parsed with zod before use. Recipes go through §6. |
| Authorization | Every project query filters on `owner_id = session user` for writes. Reads allow `owner_id = user OR is_public`. Tests prove another user's private project is `404` for GET, PATCH, DELETE and copy. |
| SQL | Drizzle query builder only; no string-built SQL. |
| Errors | `500` bodies never include stack traces or SQL. Logs carry a request id and never include cookies, recipes or emails. |
| Secrets | `server/.env` locally (git-ignored; the root `.env` with the ElevenLabs key is not read by the server). In production, an environment file outside the repo. `.env.example` lists the names only. |
| XSS | Build names and blurbs are user text shown to others. React escapes them. No `dangerouslySetInnerHTML`, and no names in `title` attributes built from HTML. |
| Headers | API responses set `X-Content-Type-Options: nosniff`. HSTS is already Caddy's job. |

## 9. Privacy

- **Stored:** Google account id, name, email, avatar URL, and the builds people save. Nothing
  else. Google tokens, IP addresses and user agents are not stored (§4).
- **Shown to others:** only a public build's name and recipe. No owner name, email or avatar.
- **Google Analytics:** never send build names, recipes, project ids, user ids, names or emails.
  New events (§12) carry fixed strings and counts only. `#open/<id>` must report as the Setup page
  with no id, the same way `cleanUrl` already strips share links.
- **Deletion.** `DELETE /api/me` deletes the user. Cascades remove accounts, sessions and every
  project, public ones too, in one transaction. Copies other people made keep their content with
  `copied_from` set to null. No soft delete, no grace period. Backups age out in 30 days; the
  privacy note says so.
- **Export.** `GET /api/me/export` returns everything stored about the user.
- **Privacy note.** One short paragraph, linked from the sign-in menu, saying what is stored, why,
  and how to delete it. It is a task deliverable (AE-10).

## 10. UI changes

All additive; no frontend file moves or renames. Sizes and colors come from `src/styles.css`'s
existing variables. Labels follow `docs/OWNER.md`: short and plain.

| Where | Change | Files |
|---|---|---|
| API client | `src/api.ts`: typed `fetch` wrappers for §5, `credentials: 'same-origin'`, 5 s timeout. Errors are an `ApiError { status, code, message }`. "Unavailable" means a network error, a timeout, a non-JSON answer (the static host's `index.html`), a `404` on `/api/me`, or a `5xx`. | new `src/api.ts`, `src/api.test.ts` |
| Account state | `useAccount()` returns `{ status: 'unavailable' \| 'loading' \| 'signed-out' \| 'signed-in', user, refresh }`. It calls `/api/me` once on load and again on window focus after a sign-in. One instance, created in `App` and passed down. | new `src/components/useAccount.ts` |
| Header | Right of the nav in `App.tsx`'s `<header className="topbar">`: "Sign in" when signed out. Signed in, an avatar button opens a menu: name and email, My builds (goes to `#setup` and opens "Share and save"), Download my data, Privacy, Sign out, Delete my account. Nothing when unavailable. The avatar `<img>` gets `referrerPolicy="no-referrer"`, with initials if it fails to load. | new `src/components/AccountMenu.tsx`; `src/App.tsx` (render it) |
| Setup, "Share and save" | Below the existing `sharebar` in the `id: 'share'` fold of `SetupPage.tsx`, one new component. Signed out: "Sign in to save this build to your account." Signed in: "Save to my account" (or "Save changes" once linked, with "Saved 2 min ago"), then **My builds**, a list with Open, Rename, Public/Private toggle and Delete. Hidden when unavailable or `readOnly`. The fold's `summary` and `guide` text gain one clause. | new `src/components/MyBuilds.tsx`; `src/pages/SetupPage.tsx` (render it, about 3 lines) |
| Link to the saved build | localStorage key `camper-workbench.cloud`: `{ projectId, userId, updatedAt }` for the build in this browser, so "Save changes" PATCHes it with `baseUpdatedAt`. A `409` offers "Save as a new build" or "Overwrite". Choosing a sample, loading JSON or "Use this build" clears the link. A different user signing in ignores it. | `src/components/MyBuilds.tsx` |
| Opening a saved or public build | New hash route `#open/<uuid>`. `App.tsx` fetches the project and puts it in the existing `shared` state, so the banner, read-only mode and "Use this build" confirm work unchanged. The banner gains "Save a copy to my builds" when signed in and the build isn't mine. Not found: the existing `sharenotice` with "That build couldn't be opened. It may be private or deleted." The hash is replaced with `#setup` after reading, like `clearShareHash`. | `src/App.tsx` (`fromHash`, `onHash`, banner) |
| Explore page | New `#explore` page, in `PAGES` only when the API is available. A van filter (a `<select>` grouped by make, from `vanGroups()` in `src/vans/index.ts`), a grid of cards (name, van name, three module names from `modules`, published date), "Load more". Each card links to `#open/<id>`. Empty: "No public builds for this van yet." Unavailable when opened directly: "Explore needs the online service, which isn't reachable right now." | new `src/pages/ExplorePage.tsx`; `src/App.tsx` (`PAGES`, render); `src/styles.css` |
| Analytics routes | `PAGES` in `src/analytics.ts` gains `explore`. `routeOf('#open/…')` returns `{ page: 'setup' }`, so `cleanUrl` drops the id. | `src/analytics.ts`, `src/analytics.test.ts` |
| Dev proxy | `server.proxy['/api']` → `http://127.0.0.1:8787`. The `purchases()` middleware keeps answering `/api/purchase` first, because plugin middlewares run before Vite's proxy; a test or a manual check confirms it. | `vite.config.ts` |
| Screenshots | `scripts/shots.sh` adds `explore`. With no API running it shows the unavailable text. | `scripts/shots.sh` |

## 11. Offline and no-backend behaviour

- The live site, `pnpm dev` without the server, `vite preview`, the tests and the screenshot
  script all run with no API. In all of them the app looks and works exactly as today, with no
  console errors beyond the one failed `/api/me` request.
- Availability is decided once per page load, by `/api/me`. If it's unavailable, the account UI
  never renders. A later failure (the API goes down mid-visit) shows the error inline on the
  control that failed ("Couldn't save. Your build is still in this browser.") and keeps
  everything else.
- The localStorage build (`camper-workbench.recipe`) is always the working copy. Saving to the
  account never changes or clears it; only "Use this build" replaces it, after the existing
  confirm.
- Share links keep working for builds of any kind, and never need the API.

## 12. Analytics events to add

Through `track()` in `src/analytics.ts`. Values are fixed strings or counts, never names, ids,
emails or recipes. The README "Analytics" table gets these rows in the same PR as each event.

| Event | When | Params |
|---|---|---|
| `login` | Back from Google, signed in (GA4 recommended event) | `method: "google"` |
| `logout` | Sign out | |
| `build_saved` | Save to my account | `kind`: `new` or `update` |
| `build_save_conflict` | A save got `409 conflict` | `choice`: `new`, `overwrite` or `cancel` |
| `build_renamed` | Rename saved | |
| `build_deleted` | A saved build deleted | |
| `build_visibility_changed` | Public/private toggled | `visibility`: `public` or `private` |
| `my_build_opened` | A build opened from My builds | |
| `explore_filtered` | The van filter changed | `van_id` |
| `explore_build_opened` | A build opened from Explore or an `#open/` link that isn't mine | `van_id`, `method`: `explore` or `link` |
| `build_copied` | "Save a copy to my builds" | |
| `account_data_exported` | Download my data | |
| `account_deleted` | Delete my account finished | |

## 13. Open questions for the owner

1. **pnpm version.** The first request said pnpm 10.x. pnpm 12 is current (12.25.1) and is what
   your Mac runs. The plan pins 12; say if you want 10.
2. **Owner names on public builds.** The plan shows no owner info in Explore. Do you want an
   opt-in "show my first name" per build?
3. **Moderation.** Public builds have a free-text name. Is "the owner unpublishes by hand in SQL"
   enough at launch, or do you want a "Report" link?
4. **Where the API runs.** Postgres on the same VM (one is installed there already, per
   ADR-0011), or a managed Postgres?
5. **dev.claudedvan.com.** Should it get its own API and database, so it is a full staging site?
   Or should it stay static, where the account features simply hide?
6. **Autosave.** Once a build is linked to a saved build, should edits save on their own every
   few seconds? The plan says no for v1.
7. **Limits.** 200 builds per person and 64 KB per build: is that fine? A real build is about
   3 KB today.
8. **Finished steps (`done`).** Saved builds keep them; copies and public views drop them. Should
   public builds show your progress instead?
9. **A privacy note** is needed before launch (§9). Is a short page in the app enough, or do you
   want a separate privacy policy?
