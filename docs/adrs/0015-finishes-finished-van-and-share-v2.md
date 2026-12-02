# ADR-0015: Finishes in the recipe, a finished-van page, a procedural exterior, and share links v2

**Status:** Proposed — 2026-12-02. Builds on ADR-0002 (framework), ADR-0003 (phases), ADR-0008
(catalog), ADR-0010 (sourced numbers) and, for saved builds, ADR-0014 (Proposed, PR #45).

## Context

The owner asked to "paint cabinets and things like that", to "share a build with a friend with all
the details, all the colors, everything painted, all the items selected", and to "navigate and
interact with the van, and see the van ready, including the color of the van, not only the
skeleton".

Today a part's color comes only from its `kind` and follows dark mode (`KIND_TOKEN` in
`src/scene/Scene.tsx`). The 3D view shows the build area as boxes inside outline lines, with no
van body. The only finish in the shopping list is one fixed `finish` lot. A share link (v1) drops
the swapped store items and the progress. The product spec is
[`docs/specs/finishes-and-finished-van.md`](../specs/finishes-and-finished-van.md); the tasks are
[`docs/specs/finishes-and-finished-van-tasks.md`](../specs/finishes-and-finished-van-tasks.md).

## Decision

**1. Finishes live in the recipe as a string map keyed by finish group or part id.**
`Recipe.finishes?: Record<string, string>`, values `<material>/<color>` (`paint/#2f4f4f`,
`factory/YZ`). Keys are a fixed list of finish groups (`FINISH_GROUPS` in `src/engine/types.ts`:
exterior, walls, ceiling, floor, cabinet-boxes, cabinet-fronts, counters, bed-frame, mattresses,
upholstery, hardware) or a part id, which overrides its group. Modules only tag their solids and
surfaces with a group (`finish`) and may give defaults (`finishDefaults`); materials, colors and
buying data live in `src/finishes/`. Invalid entries are ignored and counted, never fatal.

**2. A finish is priced and scheduled.** A compose stage, `applyFinishes`, measures area per
material from the tagged parts, turns it into quarts, sheets, rolls or yards with sourced coverage
numbers (`NumDef` with `source` and `ref`, as in ADR-0010), prices them from
`data/catalog-finish.csv` (ADR-0008), and adds `wall-finish` (close), `finish-parts` (furniture,
before assembly) and `finish-touchup` (finish) only when needed. It replaces the fixed `finish`
lot. A finish that is a product (vinyl plank, hardware in a finish, a countertop species) acts as
a swap, and wins over `recipe.swaps` for that item.

**3. The exterior paint is a finish, from the maker's list only.** Each model line has a paint
list (`src/vans/paints/<make-line>.ts`): name, code, model years, source URL. A color without a
code from a maker document isn't listed. The display hex is marked as an estimate unless a
published swatch is cited. No free exterior color.

**4. A separate "Van" page shows the finished van.** `#van/<spot>/<part>`, lazy-loaded, sharing
scene code with the Build page, which keeps its step-by-step look. It draws every part visible
after the last step in its finish, with colors independent of the theme, static parts batched by
material (`InstancedMesh`), preset camera spots computed from the project, click-for-details, and
later moving parts (`Solid.motion`) and a walk mode. Budget on a phone: 150 draw calls, 150,000
triangles, DPR at most 2, `frameloop="demand"`.

**5. The exterior is generated from the van profile, not downloaded.** An optional `exterior`
block of sourced numbers on `VanProfile` (overall length, height, width, wheelbase, rear overhang,
tire size, cab shape estimates) drives a pure geometry function: the interior wall curve pushed
out to the skin, a tapered cab, door pieces, glass, cylinder wheels. At most 8,000 triangles. No
badges or logos. Marketplace licenses (CGTrader, TurboSquid) forbid redistributing model files, a
Ford model on TurboSquid needs Ford's approval, CC licenses grant no trademark rights, and no
CC0/CC-BY high-roof Transit was found. A CC0/CC-BY model may be added later only with credit and
a test that aligns it to the profile.

**6. Share links stay hash-based, at version 2, and carry everything.** v2 adds `swaps`,
`finishes` and, only when the person ticks it, `done`. It is plain base64url JSON: the heaviest
realistic family build is 4,528 characters, under a third of `MAX_PAYLOAD` (16,000), so no
compression and no async decode. v1 links decode forever, pinned by frozen fixtures; one
`migrate()` upgrades older recipes for links, localStorage and the server. Shared links open
read-only on the Van page. A saved build (ADR-0014, `#open/<id>`) is for short links, live
updates and social previews; the server's recipe shape must accept `finishes` before saved builds
ship. Social preview images are possible only for public saved builds, and are optional.

**7. Analytics never see build contents.** New events carry fixed ids (group, material, spot),
never colors, codes, names or payloads; `cleanUrl` strips `#van/…` and share payloads.

## Consequences

- Every module that adds a visible part tags it with a finish group; a test fails on an untagged
  visible part not on an explicit allow-list.
- The README lists the finish group ids next to the shared step ids.
- Changing the family build's look is now a recipe change, not a code change.
- The budget changes slightly when the fixed `finish` lot is replaced by computed lines; the task
  documents the difference.
- `src/engine/share.ts` can never drop v1 decoding without a new ADR.
- The exterior looks simple. That is accepted for now.
- Saved builds (PR #45) must carry `finishes`; task FV-14 changes AE-05's zod shape.

## Alternatives considered

- **Finishes inside `values` (`galley-build.frontColor`).** Rejected: every module would need its
  own color options, the same choice ("all fronts navy") would be repeated per module, and a new
  module would have no finishes until someone added them.
- **Finishes per catalog item.** Rejected: one sheet of plywood becomes a navy door and a clear
  shelf; color belongs to the part, not the purchase.
- **A "finished" toggle on the Build page.** Possible, and open with the owner. Rejected for now:
  the Build page's state (step, instruction, voice, layers) doesn't apply to the finished view, and
  a shared link needs a clean place to land.
- **A low-poly model file per van.** Rejected for now: licensing, trade dress, no suitable free
  high-roof model, 16 van profiles to cover, and drift from the profile's numbers.
- **Compressed share links (deflate).** Rejected for now: it would halve a link that is already
  short, at the cost of async decoding or a dependency. Revisit if payloads near `MAX_PAYLOAD`.
- **Only saved builds for sharing.** Rejected: sharing must keep working with no backend and no
  account (ADR-0014 keeps the app usable without them).
- **Free exterior colors.** Rejected: the owner asked for the van's color, and ADR-0010's rule
  (no invented numbers) applies to paint codes too.
