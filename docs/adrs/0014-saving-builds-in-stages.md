# ADR-0014: Saving and sharing builds in stages: the browser first, a backend only when the numbers ask

**Status:** Proposed — 2026-12-02. Stage 1 changes nothing in ADR-0011: the site stays static.
Stage 2 or 3, if they happen, amend ADR-0011 in their own PRs.

## Context

The owner first asked: "Transform this project in a pnpm corepack project, add a backend to it,
postgres database, google login, people should be able to explore and save their projects." A
first draft of this ADR planned all of that at once. Asked to argue both sides, the owner then
chose to stage it: do the no-backend version now and build a backend only if real use asks for it.

What exists today:

| Need | Today | What's missing |
|---|---|---|
| Save a build | One build in this browser's localStorage (`camper-workbench.recipe`, `src/App.tsx`) | Only one. Picking a sample replaces it. It doesn't follow you to another device, and Safari can clear a site's storage after a week without a visit. |
| Share a build | The whole build packed into the link (`src/engine/share.ts`). On 2026-12-02 the sample links measured 408 to 1,024 characters (the family build is the longest). | Links are long, and a pasted link shows no preview. Finished steps and swapped parts are left out. |
| Copy a build out | "Copy as JSON" and "Load pasted JSON" on Setup | No file to keep or move to another device |
| See other builds | 8 sample builds on Setup | No Explore page, and no way for anyone to add a build |

The site went on Hacker News on the morning of 2026-12-02, the same day GA4 went live (PRs #42 and
#43). The `share` and `shared_build_opened` events already measure how much people share.

## Why not build the backend now

1. **Nobody knows yet whether people save or come back.** GA4 will show it within weeks, at no cost.
2. **Personal data changes what the site is.** Today it is static files: nothing to breach and
   nothing to delete. Google login brings stored names and emails, a privacy note, account
   deletion, session security, patching, backups and uptime, all on the VM that serves the owner's
   other sites.
3. **An empty Explore page is worse than none.** It needs builds before launch, then moderation.
4. **The owner's time.** This is the year of the van build. A backend is a chore forever.
5. **Stored builds make module renames into data migrations.** Share links already have this
   problem in a small way. Saved builds would make it permanent.

## Why a backend may still be right later

1. Explore as a living library of real builds, beyond what the owner picks.
2. Saving across devices: plan on the laptop, check on the phone in the van.
3. Short links, and preview images when a link is pasted. The finishes plan (FV-18, PR #47)
   needs a server for those.
4. Progress (finished steps, purchases) kept for a year without depending on one browser.

## Decision

Three stages. Each ships on its own and the app keeps working without the ones after it. Stage 1
is approved to plan in detail and to build after review. Stages 2 and 3 are built only when their
gate (below) is met; the owner decides at each review date.

| Stage | What | Server | Personal data | Gate |
|---|---|---|---|---|
| **1. In the browser** | Several named builds in the browser, download and open a build file, an Explore page of samples plus a gallery the owner picks, a "Submit to the gallery" link | none | none | none: plan now, build after review |
| **2. Short links** | An anonymous snapshot service: post a build, get a short id. Short links, link previews, and preview images later (FV-18). | small API + Postgres on the VM | none | sharing is used (below) |
| **3. Accounts** | Sign in with Google, builds saved to an account on every device, public builds in Explore | the same API, with auth | Google id and name, email if Better Auth requires it | people come back and move builds between devices (below) |

### Gates

The owner sets the numbers before looking at the data. The ones below are proposals. The first
week after Hacker News is a spike, so the gates read the weeks after it.

| Gate | Review on | Signal (GA4) | Proposed bar |
|---|---|---|---|
| Stage 2 | 2026-12-16, again 2026-12-30 | `share` and `shared_build_opened` with `valid=yes`, week of 2026-12-09 to 12-15 and later | 20 or more of each in a week, or the owner wants link previews anyway (for the blog, or for FV-18) |
| Stage 3 | 4 weeks after stage 1 ships | Stage 1's events: `build_file_opened` (moving a build to another device), `builds` user property 2 or more, returning users among people with `build_created` | 10 or more `build_file_opened` a week, or 5 or more people asking for sync (HN, GitHub issues, email) |

`build_file_opened` is the proxy for "I want this on my other device": GA4 can't see one person
across devices, but it can see people carrying a file between them.

If a gate isn't met, that stage stays a plan. Revisit at the next review, or drop it.

### Stack, for stages 2 and 3 only

- **Frontend: Vite + React, kept.** Not Astro, not Next. The app is a 3D single-page app that
  computes everything in the browser. Server rendering buys nothing.
- **API: Hono on Node 22** (`@hono/node-server`), not NestJS. Stage 2 is three routes and stage 3
  about a dozen. NestJS's dependency injection and modules would outweigh the routes. Fastify
  would also be fine. Hono is smaller, and `app.request()` makes route tests cheap.
- **Database: Postgres on the existing VM** (ADR-0011 says one is installed and unused), with
  Drizzle and checked-in migrations, and PGlite for tests. SQLite would be enough for stage 2
  alone. Postgres is chosen because it is already there, the owner asked for it, Explore filters
  (by van or budget) run well on `jsonb`, and stage 3 needs real concurrent writes.
- **The server stores builds as data. It does not run the engine.** The first draft bundled
  `src/engine` into the server with `vite build --ssr` to validate every saved build. That bundle
  forced a workspace layout and tied every module change to the API. Instead, the server checks
  the shape and the size of a build with a zod schema. The app already cleans every build it
  opens with `sanitizeRecipe`, as it does for share links today. The server is a plain TypeScript
  Node package, bundled with esbuild.
- **Login (stage 3): Better Auth with Google**, cookie sessions. It keeps the Google account id and
  name. It keeps the email only if Better Auth can't run without one. No Google tokens, IP
  addresses or user agents are stored. Fallback: Arctic for the OAuth exchange, plus our own
  sessions table.
- **pnpm via corepack is a separate decision.** None of the stages needs it. Stage 2 adds a
  `server/` package, which pnpm workspaces handle well, so the conversion should land before stage
  2. It is its own task (S0) and the owner may do it at any time.
- **Hosting (stages 2 and 3):** a systemd service on the VM, on `127.0.0.1` only. Caddy proxies
  `/api/*` and `/b/*` to it, so it is same-origin with the site (no CORS, a first-party cookie).
  There is a nightly `pg_dump`, kept off the VM. If the API is down, the static site works as it
  does today and only the server features hide.

No hostnames, IP addresses or key paths go in public docs; the repo is public.

## Consequences

- Stage 1 is all frontend. It needs no new dependency, no secret and no server change, and
  mergecrew can build all of it.
- Picking a sample, opening a share link with "Use this build", or opening a file now **adds** a
  build instead of replacing the one you had. Nothing is lost by a click.
- Gallery builds live in the repo under Apache-2.0 like everything else. Submitting one means
  agreeing to that, and the submit page says so.
- `checkRecipe` (the checks `decodeShare` does inline today) moves into
  `src/engine/validate.ts`, so share links, build files and the gallery all use one check.
- Stage 2's snapshots are anonymous and kept indefinitely, so a short link never breaks. Each one
  has a delete token kept in the creator's browser.
- If stage 3 happens, a privacy note and working account deletion ship before sign-in goes live.

## Alternatives considered

- **Everything at once (this ADR's first draft): pnpm workspace, Hono, Postgres, Better Auth,
  server-side engine validation.** Rejected for now. It costs a backend, personal data and
  ongoing operations before anyone has shown they need it. Its stage 3 parts are kept in the spec.
- **NestJS.** Too heavy for three to twelve routes.
- **Next.js or Astro.** Server rendering doesn't help a 3D SPA.
- **A hosted backend (Supabase, Firebase).** Least code for stage 3, but user data moves to a
  third party and the app is tied to that vendor. Worth reconsidering only if the owner doesn't
  want to run the API on the VM.
- **Cloudflare Workers + D1 for stage 2.** No VM work and a free tier, but it adds a second host
  and account for a three-route service. The VM already runs Caddy and Postgres.
- **Stage 2 skipped, straight to accounts.** Short links and previews need no login, and they're
  the cheapest way to see whether a server earns its keep.
- **IndexedDB instead of localStorage for stage 1.** Builds are 1 to 3 KB each; localStorage's
  roughly 5 MB is plenty, and the code already uses it.
