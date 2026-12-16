# ADR-0023: Circuits are computed from the runs and judged against cited rules; safety rules attach to steps like the van maker's

**Status:** Accepted — 2026-12-04. "The diagram is HTML" amended by ADR-0030 (a computed drawing above the cards). Plan: [`specs/wiring-and-safety.md`](../specs/wiring-and-safety.md).
Tasks: [`specs/wiring-and-safety-tasks.md`](../specs/wiring-and-safety-tasks.md). Builds on ADR-0003
(every part belongs to a step), ADR-0007 (home runs from one bay), ADR-0008 (catalog), ADR-0010
(sourced numbers), ADR-0019 (size budget) and ADR-0021 (the power cupboard).

## Context

The owner asked for a wiring diagram of the 12 V and 120 V system with wire gauges, fuse and
breaker sizes, Ford's CCP2, the shore inlet and the transfer switch, with checks that cite ABYC or
NEC (#98), and for one Safety group of checks with a source for each rule, attached to steps the way
Ford's manual rules are (#99).

The engine already has every run (path, length, wire), but no fixture says what it draws, fuse sizes
live only in step text, and checks carry no source. Reading the code for this plan found real gaps:
120V outlets with no breaker or GFCI, no transfer switch when shore power meets a separate inverter,
a 30 A shore inlet on 20 A wire, fuses named in steps but never bought, no smoke alarm, no fire
extinguisher and no guard on the upper bunk.

The rules are in copyrighted standards. ABYC E-11 and the NEC's current editions are paywalled; the
public full texts are ABYC E-11 of 2003 and the NEC of 2017. NFPA 1192 (RVs) is readable through
NFPA's own public-input report (2021 text).

## Decision

- **Which rule for what.** 12 V wiring is judged by ABYC E-11, through the public guides of the
  parts' makers (Blue Sea, Ancor, Victron). 120 V by the NEC, Article 551. PV wire by NEC 690.
  Alarms, extinguishers, ways out and propane by NFPA 1192. Seats by FMVSS. The upper bunk's guard by
  16 CFR 1513 (home bunk beds), because no RV rule covers bunks. The van by its maker's manual.
- **Cite, don't copy.** Every rule in the app names its source, section and edition, links to a
  public page, and says in the app's own words what it asks. No standard's text or table is copied.
  A number from a standard is a sourced value like a van dimension (ADR-0010): `spec` with a URL
  where it can be read, otherwise `estimate` with a note.
- **Not an inspection.** No text says a build "passes" or "meets code". Checks say what a rule asks
  and whether the plan does it, and the lists that show them open with "Checked against the rules
  named on each line. Not an inspection."
- **Circuits are computed, not drawn by hand.** Each powered fixture declares its draw (amps,
  source, the maker's fuse if any, the voltage drop it can take). A pure `circuits(project)` builds
  the one-line model from runs, fixtures and the power parts modules publish. Fuses are sized from
  the draw unless the maker names one. The engine never changes a wire on its own: checks report,
  modules choose.
- **Fuses protect the wire at 100% of its ampacity** (ABYC allows 150%; Victron advises the lower),
  with the NEC's 15, 20 and 30 A limits on 14, 12 and 10 AWG. Voltage drop is 3% for everything but
  lights (10%), on the round trip.
- **Checks have a group and sources.** `Check.group` is `safety`, `electrical` or `fit`;
  `Check.sources` lists cites. Pages list checks by group.
- **Safety rules attach to steps like Ford's.** A safety rule names its step and when it applies;
  compose adds it to that step after the van maker's rules. Its source is a `cite` on the
  instruction, shown as a link and not read aloud. Ford's rules keep their text.
- **A safety kit in every build.** A smoke alarm, a CO alarm and a fire extinguisher come from the
  engine, not a slot, in a `safety-kit` step in the finish phase, so no build can leave them out.
- **The diagram is HTML on its own page.** `#wiring`, a lazy chunk, in More on phones. Boxes and CSS
  borders, not a scale drawing: it reflows to 390 px, prints, and reads as lists to a screen reader.
  The `src/draw/` primitives and inches don't apply to it.

## Consequences

- Every powered fixture in every module gets a draw; a test fails on one without.
- Builds with an inverter start buying a 120V panel and GFCI outlets; builds with shore power and a
  separate inverter a transfer switch; every build a smoke alarm, a CO alarm and an extinguisher.
  Totals go up; the PRs that add them state by how much.
- New warnings appear on old builds; one check per rule keeps the list short.
- Section numbers come from older editions until someone reads the current ones; each cite says
  which edition.
- New instruction texts need voice clips (#85).
- A tenth page joins the nine; on phones it sits in More (MW-02).

## Alternatives considered

- **Draw the schematic as an SVG at a scale, like the drawings.** Rejected: a one-line has no scale;
  a fixed picture shrinks to unreadable text at 390 px, which the owner has rejected before.
- **Size wires automatically.** Deferred (spec open question 2): it changes the shopping list under
  the user, and needs a catalog row for every gauge.
- **Cite only federal rules and makers' manuals.** Rejected: nothing federal covers alarms, ways
  out or 12 V wiring in a van; NFPA 1192 and ABYC E-11 are what RV and DC part makers build to.
- **A "Safety" slot with its own module.** Rejected: a slot can be left empty, and the alarms and
  extinguisher must be in every build.
- **Put the sources in the instruction text, as Ford's rules do.** Rejected for new rules: links
  can't be followed from text, and the voice would read URLs and section numbers.
