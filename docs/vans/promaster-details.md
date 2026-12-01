# Ram ProMaster 136": wall pillars, roof bows and factory roof attachment points

Profiles: `src/vans/promaster-136-hr.ts` (`promaster-136-hr`) and `src/vans/promaster-136-lr.ts`
(`promaster-136-lr`). Rules: ADR-0010 and `docs/vans/README.md` sections 3 and 4.
Parent research docs: `docs/vans/promaster-136-hr.md` and `docs/vans/promaster-136-lr.md`.
Layout and wording follow `docs/vans/transit-148-hr-details.md`.
Written 2026-12-01.

## Read this first

**Status: unfinished research. No number below was read from a page that opened.** Every figure
is from a search-result excerpt. Under ADR-0010 and README section 4, this means:

- Nothing here is `spec`. No Ram document was read.
- No `ref` was added to either profile, and **no profile value was changed**. `pillarFirst` and
  `pillarSpacing` keep 20 and 24 (`estimate`, copied from the 159 HR profile). The two profile
  files were not touched at all.
- Only the owner can set `measured`.

What was tried on 2026-12-01:

| page | result |
|---|---|
| The three ProMaster Forum threads (P1, P2, P3) | Fetch returned **409** with an empty body. **Excerpt only.** |
| The Ram Body Builder PDF (R1) | Fetch returned **200**, `application/pdf`, but the body was binary data the tool could not read. The address exists. **Its contents were not read.** |
| Two DIYvan product pages (D1, D2) | Fetch returned **403** (access denied). **Excerpt only.** |

**Wall rib (pillar) positions: no source found.** `pillarFirst` and `pillarSpacing` are wall pillar
positions measured from the inside face of the closed rear doors. Every figure found is about the
**roof**: roof beams (bows) or roof attachment points. Following `transit-148-hr-details.md`,
roof figures are **not** converted into wall pillar values.

**Tests were not run.** See "Checks".

## Scope and naming

- Van: Ram ProMaster cargo van, 136" wheelbase, standard roof and high roof. 1500, 2500 and 3500
  share the body in the sources recorded in the parent docs.
- The 159 and 159 extended are **not** covered. Two 159 items below are listed only so nobody
  re-finds them and applies them to the 136.
- Model years are "not stated" for every row unless a row gives one. A forum post's date is the
  date of the post, not the model year of the van, and the row says which.
- **Origin the repo uses:** `src/engine/types.ts` and `docs/vans/README.md` say depth `d` runs
  forward from the inside face of the closed rear doors. In `src/model/derive.ts`, `pillars`
  starts with one pillar at d = 1.5, then adds one at `pillarFirst`, then one every
  `pillarSpacing` (line 49). Each pillar is 3" wide and `d` is its centre.

## Sources

"Opened" means someone fetched the page and read the text. "Excerpt" means the number was seen only
in a search-result snippet. Labels: **Ram** = Ram (FCA) publication; **dealer**; **builder** =
builder, installer or owner measurement (forum posts are owner measurements, labeled as such).

| id | label | what | URL | opened? |
|---|---|---|---|---|
| R1 | Ram (unverified) | Ram Body Builder PDF from the 2014 ProMaster body builder pages. A forum post says its pages 5 and 6 show the roof attachment spacing for all models. | http://www.rambodybuilder.com/iph/iph2014/ph2014/phvan/phdocs/vf/phdrec.pdf | **No.** Fetched: 200, `application/pdf`, binary body not readable. The address comes from a forum post (P3). The file exists, but nobody has read it, so **nothing from it counts as `spec`**. A person needs to open it in a browser. |
| R2 | Ram (unverified) | Ram Body Builder chart, "ProMaster Views & Charts" (image URL). Already recorded in the parent docs. | https://www.ramtrucks.com/BodyBuilder/service/Image?imageId=MtQrP%2FFqLY5r%2Fest8MtGjGgHzAHGUTU0WB3rWuqSY7YmQ2vEhuBWBOxF6R12bStT%0A | **No.** Not fetched again. It is a cargo-size chart, so it is not expected to hold roof bow or pillar positions. |
| P1 | builder (forum owner measurement) | ProMaster Forum, "Promaster 159 roof beam and bay diagram". A DIYvan staff member posts a 159 beam diagram. Another poster measures bay 2 on a 136. | https://www.promasterforum.com/threads/promaster-159-roof-beam-and-bay-diagram.100972/ | **No.** Fetch: 409. Excerpt only (search result; the `/latest` page address was also in the result). Posts are about 1,460 days old on 2026-12-01 (around late 2022). |
| P2 | builder (forum owner posts) | ProMaster Forum, "Roof connect points". Points to pages 5 and 6 of a Ram Body Builder PDF; a 136 owner confirms the 2 and 3 distances. | https://www.promasterforum.com/threads/roof-connect-points.90003/ | **No.** Fetch: 409. Excerpt only. Posting date not seen. |
| P3 | builder (forum owner posts) | ProMaster Forum, "Measurments for roof rack mounts" (2014-era thread). Source of the R1 address, and has a 159 tape measurement. | https://www.promasterforum.com/threads/measurments-for-roof-rack-mounts.37313/ | **No.** Fetch: 409. Excerpt only. |
| D1 | dealer (upfit, DIYvan) | DIYvan, "Promaster Interior Framing Support System for Fans or AC units". Option names list 136 bays 1 to 4 and 159 bays 1 and 2. It is a product page, and the excerpt gives no beam positions. | https://diyvan.com/products/promaster-interior-framing-support-system-for-fans-or-ac-units | **No.** Fetch: 403. Excerpt only. **Not confirmed** to be the "listing for the 136 diagram" that P1 refers to; P1 only names it as the internal framing listing. |
| D2 | dealer (upfit, DIYvan) | DIYvan, "Promaster High Roof Interior Framing Support System for Vent Fans". Same bay option names. | https://diyvan.com/products/promaster-high-roof-interior-framing-support-system-for-vent-fans | **No.** Fetch: 403. Excerpt only. Same caveat as D1. |

Not found at all: a Ram or DIYvan diagram, table or drawing of wall rib, roof bow or roof
attachment positions for the 136 that anyone read.

## Standard roof vs high roof

| figure | covers | note |
|---|---|---|
| P1 bay 2 = 30 5/32" (center to center) | **Not stated** | The poster says "my 136". The excerpt does not say standard or high roof. The thread's own diagram is for the 159 high roof. |
| P2 roof attachment spacing (R1 pages 5 and 6) | **Not stated** | The post says the PDF shows "all models". The 136 owner's roof height is not in the excerpt. |
| P3 159 tape measure (41 3/4" and 28") | 159 only | Not applicable to the 136. |
| D1, D2 bays 1 to 4 on the 136 | D2 is titled "High Roof"; D1 does not say | Option names only, no distances. |

The standard roof and the high roof are **not** merged here. `promaster-136-lr.md` already notes
that body-shared values copied from the high roof are an inference. The same holds for ribs: no
source says the standard roof has the same rib or bow positions as the high roof.

## 1. Roof bow spacing (roof beams)

Kept separate from wall ribs because they are different parts.

| what | value | datum | source | label | years | note |
|---|---|---|---|---|---|---|
| Bay 2 on a 136", beam center to beam center | 30 5/32" (30.156") | center to center, **not** from the door face | P1 | builder, excerpt | not stated | The poster says the DIYvan diagram shows 30" and that cumulative rounding could make holes miss beams. The poster asks for dimensions from a zero reference. |
| Bay 2 on the same diagram | 30" | center to center (as the poster quotes it) | P1 (second-hand) | builder (DIYvan diagram, not seen) | not stated | The diagram itself was not seen. |

- **Disagreement:** 30" against 30 5/32" for bay 2. **Preferred: 30 5/32"**, a direct tape
  measurement on a 136, while the 30" is the poster's description of a diagram that a DIYvan post
  says will be updated from newer CAD. Both are excerpts, and the difference is 5/32".
- **Bay 1, 3, 4 and the position of the first beam from the rear door face: no source found.**
  So the datum "from the rear door face" is not available for any bow. Only bay 2 is recorded,
  and a single spacing says nothing about the other bays.
- A DIYvan post says a 136 diagram exists at their framing listing and will be updated. D1 and D2
  are the candidates, and neither opened.
- One P1 poster says they had assumed the 136 and the 159 had the same number of roof ribs with
  the same bay sizes. The excerpt does not give the correction. So **the number of bays on the 136
  is not confirmed here.**
- The model has **no key** for bows. Confidence: **low**.

## 2. Wall rib (pillar) positions from the rear door frame

**No source found.** Nothing found gives the distance from the rear door face to the first wall
pillar, or between wall pillars, on a ProMaster 136.

- The bay 2 figure (30 5/32") is a **roof beam** spacing. It is not used for `pillarSpacing`.
  The roof beams and wall pillars are not stated to be at the same positions.
- The 159 tape measurement (P3: rear to second nub 41 3/4", second to third 28") is a 159, and the
  excerpt does not say what a "nub" is (roof mount, rib, or something else). **Not applicable to
  the 136. Not used.**
- Confidence in the current 20 and 24: **guess** (copied from the 159 HR profile, itself a guess).
  Only a tape measure on the real van, or a Ram drawing someone has read, can settle this.

## 3. Factory upfitter mounting points (roof attachment points)

Excerpt only. Nothing here has a `ref`.

| what | value | source | label | years | note |
|---|---|---|---|---|---|
| Where the spacing is shown | Pages 5 and 6 of the Ram Body Builder PDF (R1), for all models | P2 (second-hand) | builder, excerpt | R1 is under the 2014 pages; model years covered not stated | The PDF was fetched (200, PDF) but not read. |
| A 136" owner confirms the "2 and 3 distances" | **no numbers seen in the excerpt** | P2 | builder, excerpt | not stated | The excerpt does not give the numbers, so none is recorded. |
| Rear to second nub, second to third (a 159) | 41 3/4" and 28" | P3 | builder (tape measure), excerpt | 2014-era thread; model year not stated | A **159**. Not applicable to the 136. |

**Dimension convention.** A forum excerpt in P2 says the center measurement is only half of the
total, while the other measurements are full measurements. So **any figure from R1 or P2 must say
whether it is a half or a full width before use.** The model uses `x` centered on the van, so a
half-width reading would be a distance from the center line. Nothing is converted here.

- **Side-to-side spacing:** no number seen for the 136.
- **Fore-aft spacing:** no number seen for the 136.
- **Floor and wall anchors:** no source states any for the ProMaster 136, so none is listed.
- Confidence: **low**.

## Model limitation (record only; no code changed)

`src/model/derive.ts` line 49 builds `pillars` from `pillarFirst` and `pillarSpacing`.
`docs/vans/transit-148-hr-details.md` says `roofGap` in `src/modules/climate.ts` treats those
pillars as the roof bow positions (it is called from `climate.ts` and `src/modules/solar.ts`).
If the real bows are not at the wall pillar positions, the AC, fan and solar gaps the app finds
will not match the van. The one bow figure found here (bay 2 = 30 5/32") differs from the
24" `pillarSpacing` estimate, which fits that concern but proves nothing, since the 24" is a guess.
Fixing it needs a separate bow list in the model. That is outside this task and is a follow-up for
the PR description.

## Profile mapping

| profile | key | old value | new value | `source` | `ref` |
|---|---|---|---|---|---|
| `promaster-136-hr` | `pillarFirst` | 20 | unchanged | estimate | none |
| `promaster-136-hr` | `pillarSpacing` | 24 (`min: 12`) | unchanged | estimate | none |
| `promaster-136-lr` | `pillarFirst` | 20 | unchanged | estimate | none |
| `promaster-136-lr` | `pillarSpacing` | 24 (`min: 12`) | unchanged | estimate | none |

No profile file was edited, including notes. The existing notes ("Guess: copied from ...") are
still true. `docs/vans/promaster-136-hr.md`, `docs/vans/promaster-136-lr.md` and
`docs/vans/open-questions.md` were not touched because no value or `ref` moved.

## Open gaps

Need a tape measure on the real van (only the owner sets `measured`):

1. `pillarFirst`: from the inside face of the closed rear doors to the centre of the first wall pillar, both sides.
2. `pillarSpacing`: the position of every wall pillar, so a real average (or an uneven list) can be written down. Say whether the van is a standard or high roof.
3. Roof bow positions from the rear door face, for every bay, and the number of bays.
4. The roof attachment points (if the van has them), side to side and fore and aft, with the half or full convention written down.

Need a person to open these in a browser (the tool got 403, 409 or unreadable binary):

1. **R1**, the Ram Body Builder PDF, pages 5 and 6: the roof attachment spacing for the 136, and the model years of the document. If it states wall rib positions, those can set `pillarFirst` and `pillarSpacing`, and then `spec` becomes possible with the URL in `ref`.
2. **P1, P2, P3**, to confirm the excerpt figures, the thread dates, and the 136 owner's roof height and model year.
3. **D1 and D2**, to find DIYvan's 136 framing diagram and its distances, and whether it is for the high roof, the standard roof or both.
4. A Ram drawing or guide that says whether the standard roof has the same bows as the high roof.

## Checks

- The shell was not available in this session (only file, search and fetch tools), so
  `npm run typecheck`, `npm test`, `npm run build` and `git diff --stat` were **not run**.
  Nothing here claims they pass. Run them before merging. No source file changed, so the
  profile tests (`src/vans/index.test.ts`, `src/engine/vanSources.test.ts`,
  `src/engine/compose.test.ts`) should not be affected. Only `docs/vans/promaster-details.md` is new.
- Every number above is an excerpt reading. Every URL was seen in a search result, a planner lead,
  or a fetch. No `spec` label is used.
- Follow-ups for the PR description (not done here): a separate roof bow list in the model; the
  Transit, Sprinter and 159 profiles that copy their own pillar guesses are unchanged.

## How this was researched

On 2026-12-01 these were fetched: P1, P2 and P3 (409), R1 (200, unreadable PDF), D1 and D2 (403).
One search for the DIYvan 136 framing diagram returned the P1 excerpts and the D1 and D2 product
pages. All other content was a planner lead or search excerpt.
