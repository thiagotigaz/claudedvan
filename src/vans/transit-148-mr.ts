import type { VanProfile } from '../engine/types';
import { FORD_TRANSIT_BEMM } from './fordTransitManual';
import { FORD_TRANSIT_PAINTS } from './paints';

/**
 * Ford Transit 148" wheelbase, regular length (Long, not Long-EL), medium roof, cargo van.
 * Research, sources and confidence for every number: docs/vans/transit-148-mr.md.
 * `heightBare`, `wellsBare`, `doorOpening` and `slideWidth` are `spec`: read in Ford's Body Builder Layout Book
 * (MY2020, p. 19; same figures in MY2021). Ford publishes no other value in this profile, so the rest are
 * estimates (ADR-0010).
 * To promote a value: read it in a Ford table or Ford page and set `source: 'spec'` with that URL in `ref`,
 * or measure the real van and set `source: 'measured'` (owner only).
 *
 * The body is the regular 148 high roof's (docs/vans/transit-148-hr.md), and the same body as `transit-148-lr`;
 * only the roof differs. So the floor, wheel tub, door and pillar values are copied from `transit-148-hr`, and
 * `heightBare`, `curveStartBare` and `widthTopBare` are the roof-dependent ones.
 * Model years: 72.0" is the 2025 and 2026 figure. Ford's 2027 page lists 70.3" (seen as a search excerpt).
 * 2020 to 2024 were not checked year by year.
 */
// Ford's own figures: read in the PDF, which Ford publishes on its upfit publications page (docs/vans/transit-148-hr.md, F3).
const FORD_PUBS = 'https://www.fordpro.com/en-us/upfit/publications/';
const BBLB = 'Ford Transit Body Builder Layout Book MY2020 (CHLC14-000000-BBLB-AA-01, rev. 2020-12-28), p. 19, Cargo Capacity table; the MY2021 book repeats it on p. 19';
const INHERITED = 'Guess: copied from the regular 148 high roof, which is the same body under a different roof.';

export const transit148mr: VanProfile = {
  id: 'transit-148-mr',
  make: 'Ford',
  wheelbase: 148,
  roof: 'Medium roof',
  manual: FORD_TRANSIT_BEMM,
  paints: FORD_TRANSIT_PAINTS,
  name: 'Ford Transit 148 medium roof',
  blurb: 'Cargo van, regular long body, medium roof: about 72 inches of factory cargo height, about 69 inches finished after the floor and ceiling go in. Whether you can stand depends on how tall you are and how thick your floor and ceiling are. The body is the same as the 148 high roof with a lower roof, so most numbers are copied from it. The sample build (the bunk, overhead cabinets, roof gear) may not fit under this roof; the checks say what does not. The 72 inch figure is for 2025 and 2026; a 2027 listing says 70.3 inches and 2020 to 2024 were not checked, so check your year. All numbers are estimates until measured.',
  params: {
    heightBare: { value: 72.0, min: 50, source: 'spec', ref: FORD_PUBS, label: 'Floor rib tops to roof bows', note: `${BBLB}: H505 Cargo Height Maximum 72.0" for the 148" wheelbase medium roof van ("Long" wheelbase, Medium roof column). Ford gives the maximum height; from the floor rib tops to the underside of the roof bows can be a little less. Measure to confirm.` },
    widthLowBare: { value: 71.5, min: 50, source: 'estimate', label: 'Pillar face to pillar face, below the curve', note: `${INHERITED} Ford's 70.2\" interior width is to the trim, not the pillars.` },
    widthTopBare: { value: 64, min: 40, source: 'estimate', label: 'Pillar face to pillar face at the roof', note: `${INHERITED} Guessed for a high roof; a medium roof's top may be shaped differently. Measure.` },
    curveStartBare: { value: 45, max: 45, source: 'estimate', label: 'Height where the walls start curving in', note: 'Guess, no source. 51 (the high roof guess) scaled by 72 / 81.5 and rounded, the same made-up scaling the 130 medium roof uses. From the steel floor. Must stay under the roof height: the cap of 45 keeps it below the shortest roof Setup allows (50) less the ceiling build-up. Measure.' },
    wellsBare: { value: 54.8, source: 'spec', ref: FORD_PUBS, label: 'Between the steel wheel tubs', note: `${BBLB}: W201 Cargo Width Between Wheelhouse 54.8" for the 148" wheelbase medium roof van ("Long" wheelbase, Medium roof column).` },
    wellStart: { value: 27, source: 'estimate', label: 'Wheel tub start, from the rear doors', note: `${INHERITED} The wheelbase and rear overhang are the same, so the wheel wells should be at the same place. Measure.` },
    wellLength: { value: 36, source: 'estimate', label: 'Wheel tub length', note: `${INHERITED} Upfit Supply lists 35.` },
    wellTub: { value: 12.625, source: 'estimate', label: 'Wheel tub height above the steel floor', note: `${INHERITED} Upfit Supply lists 11.` },
    doorOpening: { value: 61.7, source: 'spec', ref: FORD_PUBS, label: 'Rear door opening width', note: `${BBLB}: W203 Rear Cargo Door Opening Width 61.7" for the 148" wheelbase medium roof van ("Long" wheelbase, Medium roof column). (59.8" in the same table is the passenger wagon.)` },
    slideRear: { value: 90, min: 20, source: 'estimate', label: 'Sliding door opening, rear edge, from the rear doors', note: `${INHERITED} Passenger side. Nothing gets built across the opening. Measure it: it decides where a bathroom can go.` },
    slideWidth: { value: 51.2, min: 30, source: 'spec', ref: FORD_PUBS, label: 'Sliding door opening width', note: `${BBLB}: L508 Side Cargo Door Opening Width - Sliding 51.2" for the 148" wheelbase medium roof van ("Long" wheelbase, Medium roof column).` },
    slideHeight: { value: 63.0, min: 30, source: 'spec', ref: FORD_PUBS, label: 'Sliding door opening height', note: `${BBLB}: H508 Side Cargo Door Opening Height 63.0" for the 148" wheelbase medium roof van ("Long" wheelbase, Medium roof column). From the steel floor.` },
    floorAboveGround: { value: 27.875, source: 'estimate', label: 'Steel floor above the ground at the rear doors', note: `${INHERITED} Van loaded. Sets the cooking height of a rear slab. AWD vs RWD: Ford says its AWD does not raise the load floor (2020 brochure, excerpt only), so no AWD difference is applied here. See docs/vans/transit-awd-notes.md.` },
    floorRib: { value: 0.375, source: 'estimate', label: 'Height of the steel floor ribs', note: `${INHERITED} Lay a straightedge across two ribs and measure down to the valley.` },
    buildLength: { value: 111, min: 60, source: 'estimate', label: 'Rear doors to the back of the 2nd-row bench', note: 'Not the 143.7\" cargo floor length. A design choice, not a Ford figure: the same 111 as the regular 148 high roof. Measure.' },
    wallCavity: { value: 2.5, source: 'estimate', label: 'Pillar face to outer skin', note: `${INHERITED} Depth of the wall cavity that holds insulation, wires and pipes.` },
    pillarFirst: { value: 22, source: 'estimate', label: 'First wall pillar ahead of the rear door frame', note: `${INHERITED} Measure.` },
    pillarSpacing: { value: 24, min: 12, source: 'estimate', label: 'Spacing between wall pillars', note: `${INHERITED} Transit pillars are not evenly spaced. Measure each one and adjust.` },
  },
};
