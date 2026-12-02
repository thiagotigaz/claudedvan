# ADR-0014: Accounts and a small backend: pnpm workspace, Hono, Postgres, Better Auth

**Status:** Proposed — 2026-12-02. Amends ADR-0011 once accepted: the site stays static, and an
API is added next to it.

## Context

The owner asked: "Transform this project in a pnpm corepack project, add a backend to it,
postgres database, google login, people should be able to explore and save their projects."

Today a build lives only in the visitor's browser (localStorage, `src/App.tsx`) or in a share
link that carries the whole recipe in the URL hash (`src/engine/share.ts`). There is no server
code; the live site is a static Vite build that Caddy serves from the existing VM (ADR-0011).
The 3D planner is most of the app and runs entirely in the browser.

The product spec is [`docs/specs/accounts-and-explore.md`](../specs/accounts-and-explore.md);
the work, split into one-PR tasks, is [`docs/specs/accounts-and-explore-tasks.md`](../specs/accounts-and-explore-tasks.md).

## Decision

**Package manager: pnpm through corepack.** `package.json` pins `"packageManager": "pnpm@<exact
version>"`. A `pnpm-workspace.yaml` lists the workspace packages; `pnpm-lock.yaml` replaces
`package-lock.json`. Pin the newest pnpm release when the conversion is done: on 2026-12-02 that
is 12.25.1, and the owner's machine already runs pnpm 12. (The first request said 10.x; see the
spec's open questions.) Node 25 and later no longer ship corepack, and the owner's Mac runs Node
26, so the README says `npm i -g corepack && corepack enable` first. CI stays on Node 22, which
still ships corepack.

**Layout: the frontend stays at the repo root.** `src/`, `index.html`, `vite.config.ts` and the
data files don't move. The backend is one workspace package at `server/`. Moving the frontend into
`apps/web` would touch every file and every open branch for no gain.

**Frontend: Vite + React, kept.** Not Astro, not Next. The app is a client-heavy 3D single-page
app: `compose` runs in the browser on every change, three.js renders every step, and nothing
benefits from server rendering. The live site stays a static build, so it keeps working with no
backend.

**API: Hono on `@hono/node-server`, Node 22.** Not NestJS. The API is about a dozen JSON routes;
NestJS brings decorators, dependency injection and a module system that cost more than the routes
themselves. Hono is small, typed, runs on plain Node, and its `app.request()` makes route tests
cheap. Request bodies are validated with zod.

**Database: Postgres through Drizzle ORM.** Drizzle schemas are TypeScript, the SQL it writes is
predictable, and drizzle-kit migrations are checked in under `server/drizzle/`. Local development
runs Postgres from `docker-compose.yml`. Tests run against PGlite (Postgres compiled to WASM,
in-process), so CI needs no database service and contributors need no Docker to run tests.

**Login: Better Auth with Google**, through its Drizzle adapter, with cookie sessions (httpOnly,
`Secure` on https, `SameSite=Lax`). It owns the OAuth dance, state and PKCE, session storage and
sign-out, so none of that is hand-written. We keep only what login needs: the Google account id,
name, email and avatar URL. Google's access, refresh and id tokens, and the session's IP address
and user agent, are not stored. Fallback if Better Auth can't do that: Arctic for the OAuth
exchange plus our own `session` table.

**Server-side recipe validation reuses the engine.** `src/engine` can't be loaded by plain Node:
it uses extensionless imports, `import.meta.glob` (`src/vans/index.ts`, `src/engine/catalog.ts`)
and `?raw` CSV imports. It does not import React. So the server is bundled and tested with Vite
(`vite build --ssr`, vitest), which resolves all three. That lets the server check van ids, module
ids and slots, and catalog ids against the same registries the app uses. A zod schema checks the
shape and size first. If the Vite SSR bundle proves unworkable, the fallback is the zod schema
plus id lists generated at build time. Either way the size cap and shape checks stay.

**Privacy: builds are private by default.** A saved build is visible only to its owner until
the owner marks it public. Only public builds appear in Explore, and anyone can open one by its
link. No build contents and no account data go to Google Analytics; the new events carry ids and
counts only, as today (`src/analytics.ts`). Users can delete their account, which deletes their
builds and sessions.

**The app keeps working with no backend and no login.** localStorage and share links stay
exactly as they are. Saving to an account is an extra. If `/api` doesn't answer, the sign-in
button, "Save to my account", "My builds" and Explore are hidden, and nothing else changes.

**Production hosting plan:**

- The API runs as a systemd service on the existing VM: an unprivileged user, Node 22, listening
  on `127.0.0.1` only, secrets in a root-owned environment file (mode 600) that is not in git.
- Caddy's site block for claudedvan.com gets a `/api/*` route that reverse-proxies to that
  port, ahead of the static file server. The API is same-origin with the site, so there's no CORS
  and the cookie is first-party.
- Postgres runs on the same VM, listening on localhost with its own database and least-privilege
  role (ADR-0011 notes a Postgres already installed there), or on a managed Postgres if the owner
  prefers backups and upgrades handled for them. The API only needs `DATABASE_URL`.
- A deploy builds the server bundle, uploads it next to the site release, runs the checked-in
  migrations, then restarts the service. Rollback repoints the release; migrations are written
  to be backward-compatible for one release.
- Nightly `pg_dump` of the database, kept off the VM.

No hostnames, IP addresses or key paths go in public docs; the repo is public.

## Consequences

- Contributors run `pnpm install` instead of `npm install`. Every command in CLAUDE.md and README
  changes from `npm run x` to `pnpm x`.
- `pnpm-workspace.yaml` holds pnpm settings that `.npmrc` used to hold. mergecrew may not touch
  `.github/`, `scripts/deploy.sh` or `.npmrc` (ADR-0011); the owner should add
  `pnpm-workspace.yaml` to that list.
- Changes to `src/engine`, `src/vans` or `src/modules` now also change what the server accepts.
  The root tests and the server tests both run in CI, so a module that breaks validation fails
  CI.
- A module or van removed later leaves old saved builds pointing at an id that no longer exists.
  Reads still return them, and the client's `sanitizeRecipe` and `compose` already fall back.
  Writes reject unknown ids.
- The site now has personal data (name, email). That needs a privacy note on the site and a working
  account deletion before launch.
- ADR-0011's "each visitor's build lives in their browser until a sharing feature exists" no
  longer fully holds; once this is accepted, mark ADR-0011 amended by this ADR.

## Alternatives considered

- **NestJS.** Rejected: too heavy for a dozen routes.
- **Next.js or Astro for the whole app.** Rejected: server rendering doesn't help a 3D SPA,
  and moving would rewrite routing and the build for no user-visible gain.
- **Express or Fastify.** Both fine; Hono is smaller, typed end to end, and its in-memory
  `app.request()` makes tests simpler.
- **Prisma.** Heavier client and a generate step; Drizzle stays closer to SQL and works with
  PGlite for tests.
- **Auth.js, Lucia, or hand-written OAuth.** Lucia is deprecated; Auth.js is centred on Next.
  Hand-written OAuth is where security bugs live. Arctic plus our own sessions is the fallback.
- **A hosted backend (Supabase, Firebase).** Fewer moving parts, but it moves user data to a
  third party, and the owner already runs a VM with Postgres.
- **Keep npm workspaces.** Works, but the owner asked for pnpm; pnpm's strict `node_modules`
  also catches undeclared dependencies between the app and the server.
- **Public by default.** Rejected: people save half-finished builds with their own names on them.
  Publishing is a deliberate act.
