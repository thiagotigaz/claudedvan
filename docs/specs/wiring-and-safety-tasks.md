# Tasks: wiring diagram and safety checks

The work for [wiring-and-safety.md](wiring-and-safety.md) (the spec, § numbers below) and
[ADR-0023](../adrs/0023-wiring-and-safety.md). Each task is one PR, mergeable on its own, and leaves
`main` working. Once the owner approves the plan, each task becomes a GitHub issue in a milestone
"Wiring and safety" with the label `wiring-safety`, under one epic issue; status lives there
(ADR-0016). A task whose dependencies are open is `blocked`; the PR that closes its last dependency
moves it to `agent-ready`.

**Who does what.** mergecrew branches may not touch `.github/`, `scripts/deploy.sh` or `.npmrc`
(ADR-0011). The one **owner** task needs a real phone. No task needs the real van: the owner has
none yet (2026-12-03).

**Rules for every task:**

- **Follow the spec.** If something in it is wrong, change the spec in the same PR and say why.
- **Never invent a number, rule or URL.** Every limit in code is a `NumDef`-style value with
  `source` and `ref` (ADR-0010): `spec` only with a URL where the number can be read, `estimate`
  with a note that says it is a guess. Cite standards by name and section; never paste their text
  (they are copyrighted). Spec §4 lists what was found; §4.4 lists what wasn't.
- **The app is not an inspection.** Text never says a build "passes code". It says what a rule asks
  and whether the plan meets it (spec §4.1).
- **Inches, and no dimension in a view or page** (CLAUDE.md). Feet for wire lengths, as today.
- **Pure logic in `src/electrical/` and `src/safety/`**, with tests, no React and no DOM.
- **Size budget** (ADR-0019, spec §12): paste the `npm run build` size table before and after. The
  whole plan adds at most 6 KB gzip to the shell; the Wiring page is its own lazy chunk of at most
  15 KB.
- **Phones first.** After a change to a page, run `npm run shots`, look at the 1400 px and the
  `-phone.png` (390 px) shots, and put the before and after of what changed in the PR. No sideways
  scroll at 390 px; inputs 16 px and buttons 44 px on phones (MW-03).
- **No build contents in analytics** (spec §13). Each new event gets its README Analytics row in
  the same PR.
- **New step text needs voice clips.** A PR that adds or changes step text lists the new texts in
  its body; they are recorded later by the owner (#85).
- **Checks:** `npm test`, `npm run typecheck` and `npm run build` pass, locally and in CI.
  `src/engine/compose.test.ts` stays green.
- Anything found and not done becomes a `follow-up` issue linked from the PR.

| Id | Title | Depends on | Who |
|---|---|---|---|
| WS-01 | Check groups, and sources on checks and instructions (engine only) | — | mergecrew |
| WS-02 | Wire, fuse and breaker tables, each number sourced | — | mergecrew |
| WS-03 | Every powered fixture says what it draws | — | mergecrew |
| WS-04 | `circuits(project)`: the build's one-line model | WS-02, WS-03 | mergecrew |
| WS-05 | Electrical checks | WS-01, WS-04 | mergecrew |
| WS-06 | Catalog rows: safety kit and the missing electrical parts | — | mergecrew |
| WS-07 | Modules buy what the circuits need; fuse sizes in the steps | WS-05, WS-06, FB-06 (#67) | mergecrew |
| WS-08 | Safety rules on steps, the safety kit and the Safety checks: split into WS-08a, b, c | WS-08a, WS-08b, WS-08c | — |
| WS-08a | Safety rules on steps (`SAFETY_RULES`, `applySafety`) | WS-01, WS-06 | mergecrew |
| WS-08b | The `safety-kit` step: smoke alarm, CO alarm, extinguisher | WS-08a | mergecrew |
| WS-08c | The Safety checks (group `safety`) | WS-08b | mergecrew |
| WS-09 | Checks by group, with source links, on Setup, Drawings and Build | WS-05, WS-08c, MW-03 (#129), MW-05 (#131), PF-04 (#172) | mergecrew |
| WS-10 | The Wiring page | WS-05, MW-02 (#128), MW-07 (#133) | mergecrew |
| WS-11 | Wiring diagram and safety list in the print binder | WS-09, WS-10, PB-06 (#161), PB-07 (#162) | mergecrew |
| WS-12 | Try it on a phone | WS-07, WS-08c, WS-09, WS-10 on dev | owner |

WS-01, WS-02, WS-03 and WS-06 can start at once. WS-08 can run alongside WS-04 to WS-07; it is
done as three PRs in order, WS-08a, WS-08b, WS-08c (one run of the whole task ran out of turns).
WS-09 and WS-10 touch different pages. WS-03 and WS-07 touch modules that the family build fixes (#155) and
finishes (#193) tasks also touch: the later PR rebases, and neither changes the other's lines.

---

### WS-01: Check groups, and sources on checks and instructions (engine only)

Spec §8.1, §8.2. **Depends on:** nothing. **Who:** mergecrew.

**May touch:** `src/engine/types.ts` (`Cite`, `CHECK_GROUPS`, `Check.group?`, `Check.sources?`,
`HowStep.cite?`), `src/engine/manual.ts` (the `no-drill-floor` check's group and cite),
`src/modules/seats.ts`, `heat.ts`, `hotwater.ts`, `galley.ts`, `water.ts`, `power.ts`, `solar.ts`,
`climate.ts`, `electrical.ts` (only the `group` and `sources` of existing checks),
`src/engine/checks.test.ts` (new), `README.md` (How it is built: check groups).

**Do:**

- The types of spec §8.1, exactly. `CHECK_GROUPS` is a fixed list like `PHASES`: `safety`,
  `electrical`, `fit`. A check with no group counts as `fit`.
- Tag the existing checks as the table in spec §8.2 says, with the sources it names and no others.
- No visible change: pages still list `project.checks` as today.

**Tests:** for every sample and every module in every van, every check's `group` is in
`CHECK_GROUPS` or missing; every cite has a name and a `url` starting with `https://`; the checks of
the §8.2 table carry their group; check ids, values and statuses are unchanged for every sample.

**Done when:** `npm test` passes and `npm run shots` shows no change.

---

### WS-02: Wire, fuse and breaker tables, each number sourced

Spec §4.2, §4.3, §5.2. **Depends on:** nothing. **Who:** mergecrew. Data and pure functions only;
nothing uses them until WS-04.

**May touch:** `src/electrical/wire.ts` (new), `src/electrical/fuses.ts` (new),
`src/electrical/electrical.test.ts` (new), `docs/standards/wiring.md` (new: the tables with their
sources, like `docs/vans/*.md`).

**Do:**

- `WIRES`: one row per catalog wire item the modules use (`wire-14-2`, `wire-10-2`, `wire-12-3`,
  `wire-2awg`, `cable-4awg`, `cable-2-0`, `wire-pv-10`, `amp-kit-8awg`, and `wire-10-3` once WS-06
  adds it): gauge, conductors, insulation temperature, `use` (`dc`, `ac` or `pv`), resistance per
  1,000 ft and ampacity, each a sourced value. Read the gauge and insulation rating from the
  default catalog item's product page; read resistance and ampacity from the sources in spec §4.2.
- `maxFuse(wire)`: the largest fuse or breaker the wire may have, by the rule of spec §4.3 for its
  `use`.
- `FUSES`: the standard sizes of each fuse family the build uses (ATO/ATC blade, ANL, MRBF if WS-06
  adds it, class T) and of the breakers, from the makers' datasheets. `fuseFor(amps, family)`: the
  smallest standard size at or above `amps`.
- Every number the spec lists as not found (§4.4) stays `estimate` with a note, or is left out with
  a comment saying why.

**Tests:** every wire item asked for by any module in any sample has a `WIRES` row; every `spec`
value has a `ref` starting with `https://`; `maxFuse` is never above the ampacity; `fuseFor(11,
'ato')` is 15 and `fuseFor(15, 'ato')` is 15; each wire's resistance falls as its gauge gets
thicker.

**Done when:** `npm test` passes, and `docs/standards/wiring.md` has a source link on every row.

---

### WS-03: Every powered fixture says what it draws

Spec §5.1. **Depends on:** nothing. **Who:** mergecrew.

**May touch:** `src/engine/types.ts` (`Draw`, `Fixture.draw?`), `src/modules/*.ts` (fixtures
only), `src/engine/compose.test.ts`, `README.md` (Add a module: "a powered fixture says what it
draws").

**Do:**

- `Draw` exactly as spec §5.1. Every fixture with `system` `dc`, `ac` or `main` and a `cable` gets
  a `draw`, read from the default catalog item's manual or spec sheet (`source: 'spec'`, `ref`), or
  an `estimate` with a note. Where the maker names a fuse, set `fuse` and cite it.
- Spare outlets and stubs (an outlet whose appliance isn't chosen) use the `spare` draw of spec
  §5.1, not a guess.
- `drop` is `10` only for lights; everything else is `3` (spec §4.3).
- No change to steps, the shopping list or checks. The PR lists every draw with its source, and
  which stayed `estimate`.

**Tests** (`compose.test.ts`): for every sample and every module in every van, every `dc`, `ac` and
`main` fixture with a cable has a `draw` with `amps > 0`; every `spec` draw has a `ref`; `bom`,
`steps` and `checks` of every sample are unchanged.

**Done when:** `npm test` passes and the app looks the same.

---

### WS-04: `circuits(project)`: the build's one-line model

Spec §5.3, §5.4. **Depends on:** WS-02, WS-03. **Who:** mergecrew.

**May touch:** `src/electrical/circuits.ts` (new), `src/electrical/circuits.test.ts` (new),
`src/engine/types.ts` (`PowerPart`, `Contribution.power?`, `VanManual.upfit?`),
`src/engine/compose.ts` (call it after `settle`; `Project.circuits`), `src/modules/power.ts`,
`solar.ts`, `climate.ts`, `electrical.ts` (publish their `power` parts only),
`src/vans/fordTransitManual.ts` (CCP2), `README.md` (How it is built).

**Do:**

- Modules publish the parts of spec §5.4 (battery, main fuse, switch, shunt, busbars, fuse block,
  DC-DC charger, inverter or inverter-charger, shore charger, solar controller, PV breaker,
  amplifier) as `power` parts with their ratings. No new solids, steps or lines.
- `FORD_TRANSIT_BEMM.upfit`: CCP2, 175 A, with its page (spec §4.2).
- `circuits(project)` returns the `OneLine` of spec §5.3: sources, the battery and its protection,
  feeders, the DC branches on the fuse block, the 120V side and its branches, each branch with
  wire, one-way feet, current, the fuse or breaker it has or should have, voltage drop, and the
  limits it is judged by.
- A build with no power module still gets its branches (fuses to buy later); a power station build
  feeds the fuse block from the station's 12V port.

**Tests:** the family build's one-line has one branch per `dc` run (the PV pair as a `pv` branch)
and one 120V branch per `ac` run, with the same feet as `run.ft`; voltage drop of a 10 AWG tinned branch, 20 ft one way at 5 A,
is 40 ft × 1.29 Ω/1,000 ft × 5 A ÷ 12.8 V = 2.0 % (spec §4.2 N-RES), within 0.05 %; a build with shore power and a separate inverter reports no
transfer switch (spec §6, E-AC3); a build without power has branches and no battery; every module
in every van composes.

**Done when:** `npm test` passes; the PR pastes the family build's one-line as text.

---

### WS-05: Electrical checks

Spec §6. **Depends on:** WS-01, WS-04. **Who:** mergecrew.

**May touch:** `src/electrical/checks.ts` (new), `src/electrical/checks.test.ts` (new),
`src/engine/compose.ts` (add them), `src/modules/power.ts` (drop the `inverter-current` check if
E-DC6 replaces it, keeping its id).

**Do:**

- Every check in the spec §6 table, group `electrical`, with the sources the table names, in plain
  words with the numbers in the value ("15 A on 14 AWG"), one check per rule (not per circuit): the
  detail names the circuits that miss it.
- A circuit whose draw is an `estimate` says so in the detail.

**Tests:** each check fails or warns on a build made to break it, and is `ok` on one that meets it;
a 30 A shore inlet on 12 AWG fails E-AC4; shore power with a separate inverter fails E-AC3; a 14 AWG
branch with a 20 A fuse fails E-DC1; the PR lists every non-`ok` electrical check on every sample.

**Done when:** `npm test` passes, and Setup's checks list shows the new checks on the family build.

---

### WS-06: Catalog rows: safety kit and the missing electrical parts

Spec §7.2, §11. **Depends on:** nothing. **Who:** mergecrew. Data only; nothing asks for them
until WS-07 and WS-08.

**May touch:** `data/catalog-safety.csv` (new), `data/catalog.csv` (new rows only),
`src/engine/catalog.test.ts` or the existing catalog test.

**Do:**

- With the shared header and ADR-0008 (two or more options, best value first, preferred stores
  first, `Price Status` and `Checked` on every row, a real product link): a 10-year sealed smoke
  alarm; a fire extinguisher of the rating spec §7.3 names; an RV or marine 120V AC panel with a
  main breaker and branch breakers; a GFCI receptacle; a 30 A automatic transfer switch; the
  inverter's DC fuse and holder of the size its manual asks; a fuse and holder for the fuse block
  feed; the solar controller's output fuse and holder; `wire-10-3` (10/3 tinned marine cable).
- Each row's `Spec` says the rating that matters (amps, volts, UL listing); `Notes` link the
  manual page that gives the size.

**Tests:** every new row parses with a price, a link and a `Checked` date; ids are unique across
all catalog files; each new `Group` has at least two options.

**Done when:** `npm test` passes and the size table is within the plan's budget.

---

### WS-07: Modules buy what the circuits need; fuse sizes in the steps

Spec §11. **Depends on:** WS-05, WS-06, FB-06 (#67). **Who:** mergecrew.

**May touch:** `src/modules/power.ts`, `solar.ts`, `climate.ts`, `electrical.ts`, `bunk.ts`,
`galley.ts`, `underbed.ts`, `hotwater.ts` (120V outlets and the shore run only),
`src/electrical/circuits.ts` (the `extend` lines), `src/engine/compose.test.ts`, `README.md`.

**Do:**

- The fixes in spec §11.1: the inverter's DC fuse and cable, the fuse block feed fuse, the solar
  controller's output fuse, the AC panel whenever there are 120V branches and a source, the
  transfer switch when shore power and a separate inverter feed the same panel, GFCI receptacles,
  and the shore inlet run in 10/3.
- The `power-connect` step's last instruction lists the fuses from the circuits ("15 A: roof fan,
  reading lights…; 30 A: fridge, water pump…"), replacing "15 A on 14 AWG, 30 A on 10 AWG".
- The family build has no `fail` in the electrical group, and every `warn` says why in the PR.
  The PR states the family build's total before and after, and explains any change over $25.

**Tests:** for every sample, no electrical check fails; with shore power and a separate inverter
the build buys a transfer switch; with an inverter-charger it doesn't; every `power-connect` fuse
line matches the circuits.

**Done when:** `npm test` passes; `budget.png` and `budget-phone.png` show the new lines under
their steps; a `b-power-connect` shot shows the fuse list.

---

### WS-08: Safety rules on steps, the safety kit and the Safety checks

Spec §7. **Depends on:** WS-01, WS-06. **Who:** mergecrew.

**Split into three tasks** (owner, 2026-12-07), one PR each, in this order; each issue lists its
own steps and tests, taken from the text below:

- **WS-08a**, safety rules on steps: `SAFETY_RULES` and `applySafety` (spec §7.1, §7.4). Depends
  on WS-01, WS-06.
- **WS-08b**, the `safety-kit` step: smoke alarm, CO alarm, extinguisher (spec §7.2), and the
  alarm lines of `heat.ts`, `hotwater.ts` and `galley.ts` moved to it. Depends on WS-08a.
- **WS-08c**, the Safety checks, group `safety` (spec §7.3). Depends on WS-08b.

Tasks that waited on WS-08 (WS-09, WS-12) wait on WS-08c.

**May touch:** `src/safety/rules.ts` (new), `src/safety/apply.ts` (new), `src/safety/safety.test.ts`
(new), `src/engine/compose.ts` (call `applySafety` after `applyManual`), `src/modules/heat.ts`
(`coAlarm` moves to `src/safety/`, same part id and catalog item), `src/modules/hotwater.ts`,
`src/modules/galley.ts` (their alarm lines defer to the kit), `README.md` (shared step id
`safety-kit`; How it is built: safety rules).

**Do:**

- `SAFETY_RULES`: the rules of spec §7.4, each with its step, its `when`, its text and its cites.
  `applySafety` adds each rule whose step is in the build and whose `when` holds to that step, as
  an instruction with `cite`, the way `applyManual` adds Ford's rules.
- The safety kit of spec §7.2: smoke alarm, CO alarm (one, whatever burns fuel), fire extinguisher,
  each a solid in its place, a shopping line and an `info` entry, all in the new `safety-kit` step
  (finish phase, order 85, before `shakedown`).
- The checks of spec §7.3, group `safety`, with their sources.
- The PR lists the new instruction texts (voice clips, #85) and the family build's total before and
  after.

**Tests:** every sample has exactly one smoke alarm, one CO alarm and one extinguisher; a propane
build gets the propane detector check and the locker rule, a build with no propane gets neither;
each rule appears once, on its step, only when its `when` holds; each §7.3 check fails or warns on a
build made to break it; every cite has an `https://` URL; every module in every van composes.

**Done when:** `npm test` passes and a `b-safety-kit` shot shows the alarms and the extinguisher.

---

### WS-09: Checks by group, with source links, on Setup, Drawings and Build

Spec §8.3, §8.4. **Depends on:** WS-05, WS-08c, MW-03 (#129), MW-05 (#131), PF-04 (#172). **Who:**
mergecrew.

**May touch:** `src/pages/SetupPage.tsx` (the Checks fold), `src/pages/DrawingsPage.tsx` (its
checks panel), `src/pages/BuildPage.tsx` (instructions with `cite`), `src/components/CheckList.tsx`
(new, shared), `src/styles.css`, `src/analytics.ts`, `scripts/shots.sh` (a `setup-checks` shot with
the fold open), `README.md` (Pages, Analytics: `source_opened`).

**Do:**

- One `CheckList` component used by Setup and Drawings: groups in `CHECK_GROUPS` order, each with
  its own count, problems first inside a group, passing ones folded, and each check's sources as
  links (spec §8.3).
- The Checks fold's summary counts per group ("Safety: 1 warning · Electrical: all pass · Fit: 2
  warnings").
- On the Build page, an instruction with `cite` shows its sources as links after the text, and a
  small "Safety" or "Ford" tag; the voice reads the text only (spec §8.4).
- `source_opened` with `group` only.

**Tests:** grouping puts every check in exactly one group; a check with two cites renders two
links; the spoken text of an instruction with `cite` doesn't contain the cite; `source_opened`
params are exactly `{ group }`.

**Done when:** `setup-checks.png` and `setup-checks-phone.png` show three readable groups with 44 px
links and no sideways scroll at 390 px; a Build shot of `power-connect` shows a cited rule.

---

### WS-10: The Wiring page

Spec §9. **Depends on:** WS-05, MW-02 (#128), MW-07 (#133). **Who:** mergecrew.

**May touch:** `src/pages/WiringPage.tsx` (new, lazy), `src/components/OneLine.tsx` (new),
`src/App.tsx` (the `wiring` page, in More on phones), `src/pages/BuildPage.tsx` (one "Wiring
diagram" link on the `wires` and `power-connect` steps), `src/styles.css`, `src/analytics.ts`,
`scripts/shots.sh` (`wiring` and `wiring-phone` shots, and one for a shore-power build),
`README.md` (Pages, Analytics: `wiring_viewed`).

**Do:**

- The page of spec §9: the 12 V, Charging and 120 V parts of the one-line as HTML and CSS, the
  circuit rows with their numbers and status, tap to open a circuit, links to the step that pulls
  it and to the checks.
- A lazy chunk of at most 15 KB gzip (ADR-0019); it never imports three.js.
- A build with no electrical rough-in shows one line: "No wiring in this build. Pick Electrical
  rough-in on Setup."
- `wiring_viewed` with `section` only.

**Tests:** every circuit of the one-line appears once; the row order matches the fuse block; the
page renders for every sample without errors; `wiring_viewed` params are exactly `{ section }`.

**Done when:** `wiring.png` and `wiring-phone.png` show the family build readable, no labels
overlapping, no sideways scroll at 390 px, 44 px rows; the size table shows the lazy chunk within
15 KB and the shell within the plan's 6 KB.

---

### WS-11: Wiring diagram and safety list in the print binder

Spec §10. **Depends on:** WS-09, WS-10, PB-06 (#161), PB-07 (#162). **Who:** mergecrew.

**May touch:** `src/print/WiringSection.tsx` (new), `src/print/SafetySection.tsx` (new), the
binder's section list and options, `src/print.css`.

**Do:**

- After "Wiring and plumbing runs", a "Wiring diagram" section: the one-line from WS-10 in print
  styles, with a ☐ per circuit for "fuse fitted".
- On the cover, "Read first" already lists every check that isn't `ok`; group them as Setup does.
- A "Safety" section: the kit, the Safety checks, and every safety rule with its step number and
  source, so the list can hang next to the door.
- Cited instructions print their sources as text (name and section) after the instruction.

**Tests:** every circuit and every safety rule of the family build prints once; `npm run binder`
passes (no text under 8 pt, no overlap, no overflow).

**Done when:** the binder PDF's new pages are in the PR, before and after page counts given.

---

### WS-12: Try it on a phone (owner)

**Depends on:** WS-07 to WS-10 on dev. **Who:** owner. **May touch:** nothing; problems go in new
issues.

**Do:**

- On a phone: open Setup's Checks and read the Safety and Electrical groups; open two sources; open
  the Wiring page and find the fridge's fuse and wire; follow its link to the step; add shore power
  on Setup and see the transfer switch appear.
- In GA4, register the event-scoped dimensions `group` and `section`.

**Done when:** each problem found is a `bug` issue in the milestone with a screenshot, and the
dimensions exist.
