# Ford Transit (US): AWD vs RWD notes

Research doc for ADR-0010 and `docs/MISSION.md`. Written 2026-12-01. It follows the format in
`docs/vans/README.md`. It covers one question: **does AWD change the floor height or the underbody
space of a US Transit, compared with RWD?** No profile value in `src/vans/` changes because of this
file. The only profile edit is a sentence in the `floorAboveGround` note of the six Transit profiles.

Units are inches and pounds. Payload is in pounds because that is how Ford states it.

## Read this first

- **No Ford document was opened for this note.** Every finding below comes from a search-result
  excerpt. Ford's own sites returned 403 in earlier research (`docs/vans/transit-lineup.md`,
  `docs/vans/transit-250-hr-options.md`).
- Each source in the table says whether it was **opened** or **excerpt only**. Nothing here was
  opened. Do not treat an excerpt as a read page. Excerpts can skip text.
- **No AWD-specific measurement in inches was found** for floor height, ride height or underbody
  space. This note gives no AWD number for any profile key.
- Model year is shown for each source. Where a page did not show one, the table says "not stated".
- No URL was invented. Every URL here comes from the research for this task, or from an existing doc
  in this folder.

## Sources

| ID | Source | Kind | Model year | Status |
|---|---|---|---|---|
| A1 | https://cdn.dealereprocess.org/cdn/brochures/ford/2020-transit.pdf (same file as S3 in `transit-lineup.md`) | Ford 2020 brochure, dealer-hosted | 2020 | Excerpt only (too large for the fetch tool) |
| A2 | https://www.worktruckonline.com/articles/ford-transit-keeps-business-moving | Trade press | not stated | Excerpt only. Repeats Ford's claim; it is not independent |
| A3 | https://faroutride.com/ford-transit-order-guide/ | Builder blog | not stated | Excerpt only |
| A4 | https://expeditionportal.com/expedition-portal-classifieds-2020-awd-ford-transit-campervan-conversion/ | Classified ad, a builder's AWD conversion | 2020 | Excerpt only |
| A5 | https://engineneeds.com/2025-ford-transit-cargo-dimensions/ | Parts seller page | 2025 | Excerpt only |
| A6 | https://www.fordtransitusaforum.com/threads/ford-transit-undercarriage.7089/ | Owner forum, old thread | not stated; the thread is old, so likely an early year | Excerpt only |
| A7 | https://www.fordtransitusaforum.com/threads/mid-vs-high.96198/ | Owner forum | not stated | Excerpt only. **Excluded**, see "Floor above ground" |
| A8 | A `fordtransit.org` page (URL not recorded in this task's notes, so not given here) | Owner forum | not stated | Excerpt only. **Excluded**, same reason as A7 |
| S1 | https://www.fromtheroad.ford.com/content/dam/fordmediasite/us/en/library/2025/specs/2025%20Ford%20Transit%20Technical%20Specifications.pdf | Ford spec PDF | 2025 | 403 in earlier research; excerpt only. Row source for the payload table |
| S2 | https://www.fromtheroad.ford.com/content/dam/fordmediasite/us/en/library/2026/specs/2026_Ford_Transit_Specs.pdf | Ford spec PDF | 2026 | 403 in earlier research; excerpt only. Not used for a figure here |
| D1 | `docs/vans/transit-lineup.md` | Repo doc | 2026-12-01 | Read in full |
| D2 | `docs/vans/transit-250-hr-options.md` | Repo doc | 2026-12-01 | Read in full. Source of the payload rows |

## Floor above ground / cargo floor

**Finding: Ford says AWD does not raise the load floor. No inch figure for the difference exists.**

- Ford's 2020 brochure (A1, excerpt) says Transit AWD does not raise the load floor or the seat
  height. This is a Ford claim, read only as an excerpt, and it has no number.
- A2 repeats the claim. It is trade press quoting Ford, so it is not a second line of evidence.
- A3 says AWD has the same ground clearance as RWD.
- A4 says an AWD van as delivered does not stand taller than an RWD one.
- A1's excerpt gives a curb load height of 27.8 to 28.8 across the body columns. It is **not split
  by drive type**, and it is an unloaded figure. The profiles' `floorAboveGround` is 27.875,
  "van loaded", a guess with no `ref`. This note does not change that.

**Conflict.** A5 (2025) says the step-in height may be "slightly higher" on AWD. It gives no number.
**Choice:** keep Ford's claim (no difference), because the dissent has no figure and is from a parts
seller, not from Ford. The profile's note says "no AWD difference is applied here" for that reason.
This is a low-confidence choice; it rests on an excerpt of a brochure.

**Excluded: UK/EU front-wheel-drive comparisons.** A7 and A8 say the floor of an RWD Transit is
about 4 inches higher than the floor of the other drive type. Those posts compare the UK/EU
front-wheel-drive Transit with the rear-wheel-drive one. The US Transit has no FWD (RWD is standard,
AWD is optional; `transit-lineup.md`). The claim is **not** an AWD-vs-RWD difference and is not used
anywhere.

**Ground clearance** is a different thing from floor height, and the figures conflict: forum and
Expedition Portal sources give about 6.1, about 6.8 and about 8 inches. None is a Ford figure, and
this note does not say which source gave which. No profile key uses ground clearance. Not used.

## Underbody space for tanks

**No AWD-specific figures were found.** What exists:

- AWD models include a heavy-duty front axle (A1 excerpt, 2020). This is hardware at the front. The
  excerpt says nothing about the space under the cargo floor.
- A3 says the spare-tire delete (code 51D) is for people who install an underfloor water tank.
  Ford made spare-tire delete optional on cargo vans from 2026 (see also the 2027 row in
  `transit-lineup.md`, which names changes to the spare tire and inflator).
- A6 describes the RWD layout: the fuel tank on the driver side, the exhaust on the passenger side
  and the driveshaft down the centre. It has no AWD data. An AWD van has a second driven axle, so
  the layout under the floor may differ. No source says how.

The question "how much underfloor tank room does an AWD van have, compared with an RWD one?" is
**unanswered**.

## Payload

The only AWD-vs-RWD numbers found. They are Ford's 2025 rows for the T-250 cargo van, high roof, as
recorded in `docs/vans/transit-250-hr-options.md` (S1 there). **2025 only, excerpt, medium-high.**

| Body | Engine, drive | Max payload (lb) |
|---|---|---|
| High roof, Long (148") | 3.5L EcoBoost, RWD | 3,680 |
| High roof, Long (148") | 3.5L PFDI, RWD | 3,747 |
| High roof, Long (148") | 3.5L PFDI, AWD | 3,537 |
| High roof, Long-EL | 3.5L EcoBoost, RWD | 3,452 |
| High roof, Long-EL | 3.5L PFDI, AWD | 3,310 |

AWD has about 150 to 200 lb less payload in these rows, but the rows also differ in engine, so the
gap is not a pure drive-type effect. **Model years 2020 to 2024 were not checked**, and neither were
2026 or later.

## Model years

AWD is available from MY2020, per `docs/vans/transit-lineup.md` (the 2020 refresh; trade press and a
used-car site, `estimate`). Nothing here was checked for 2015 to 2019, when AWD was not offered
according to that doc.

## Open gaps

- Open the **Ford Body Builder Layout Book** for each model year in a browser (the Ford upfit
  publications page returned 403 to the tool; see `docs/vans/README.md`). Check the AWD and RWD
  floor and frame heights, and the underbody space.
- **Owner:** measure `floorAboveGround` loaded on the real van, from the steel floor to the ground at
  the rear doors. Only the owner sets `measured`.
- Open the 2020 brochure (A1) in a browser and read the AWD sentence in full. It is only an excerpt.
- Find an inch figure, from Ford or a builder, for AWD ground clearance and load height.
- The AWD underbody tank-space question is unanswered.
- `docs/vans/transit-lineup.md` still says "AWD floor/ride height: No source found". That row is now
  partly out of date, since Ford's claim exists as an excerpt. The owner should update it.

## Rules for this note

- Inches only (pounds for payload).
- When two sources disagree, both go in this note, with the choice stated.
- No figure appears without a source. Nothing from an excerpt becomes `spec`.
