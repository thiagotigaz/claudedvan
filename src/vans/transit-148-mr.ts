import type { VanProfile } from '../engine/types';

/**
 * Ford Transit 148" wheelbase, regular length (Long, not Long-EL), medium roof, cargo van.
 * Research, sources and confidence for every number: docs/vans/transit-148-mr.md.
 * Every value here is an estimate (ADR-0010). Emery's dimensions guide was opened and read in full; Cornerstone Ford,
 * Ford's own pages and spec PDF returned 403, and the Upfit Supply and thevansmith pages came back as page head and
 * scripts only. So nothing is `spec`, and a `ref` is set only where the page was actually read (Emery).
 * To promote a value: read it in a Ford table or Ford page and set `source: 'spec'` with that URL in `ref`,
 * or measure the real van and set `source: 'measured'` (owner only).
 *
 * The body is the regular 148 high roof's (docs/vans/transit-148-hr.md), and the same body as `transit-148-lr`;
 * only the roof differs. So the floor, wheel tub, door and pillar values are copied from `transit-148-hr`, and
 * `heightBare`, `curveStartBare` and `widthTopBare` are the roof-dependent ones.
 * Model years: 72.0" is the 2025 and 2026 figure. Ford's 2027 page lists 70.3" (seen as a search excerpt).
 * 2020 to 2024 were not checked year by year.
 */
const EMERY = 'https://emerycustombuilds.com/transit-van-conversions/dimensions/';
const INHERITED = 'Guess: copied from the regular 148 high roof, which is the same body under a different roof.';

export const transit148mr: VanProfile = {
  id: 'transit-148-mr',
  make: 'Ford',
  wheelbase: 148,
  roof: 'Medium roof',
  name: 'Ford Transit 148 medium roof',
  blurb: 'Cargo van, regular long body, medium roof: about 72 inches of factory cargo height, about 69 inches finished after the floor and ceiling go in. Whether you can stand depends on how tall you are and how thick your floor and ceiling are. The body is the same as the 148 high roof with a lower roof, so most numbers are copied from it. The sample build (the bunk, overhead cabinets, roof gear) may not fit under this roof; the checks say what does not. The 72 inch figure is for 2025 and 2026; a 2027 listing says 70.3 inches and 2020 to 2024 were not checked, so check your year. All numbers are estimates until measured.',
  params: {
    heightBare: { value: 72, min: 50, source: 'estimate', label: 'Floor rib tops to roof bows', note: 'Max cargo height for the 148 medium roof. Emery (page read) lists about 72\"; dealer and builder pages seen as excerpts (Cornerstone Ford 2025, thevansmith, Eurocampers) give 72.0\" for 2025 and 2026. Ford\'s 2027 page lists 70.3\" (excerpt only): not used, because the 2020 and later years were not checked. Upfit Supply lists 70\". Ford may measure from the floor, not the rib tops. See docs/vans/transit-148-mr.md.', ref: EMERY },
    widthLowBare: { value: 71.5, min: 50, source: 'estimate', label: 'Pillar face to pillar face, below the curve', note: `${INHERITED} Ford's 70.2\" interior width is to the trim, not the pillars.` },
    widthTopBare: { value: 64, min: 40, source: 'estimate', label: 'Pillar face to pillar face at the roof', note: `${INHERITED} Guessed for a high roof; a medium roof's top may be shaped differently. Measure.` },
    curveStartBare: { value: 45, max: 45, source: 'estimate', label: 'Height where the walls start curving in', note: 'Guess, no source. 51 (the high roof guess) scaled by 72 / 81.5 and rounded, the same made-up scaling the 130 medium roof uses. From the steel floor. Must stay under the roof height: the cap of 45 keeps it below the shortest roof Setup allows (50) less the ceiling build-up. Measure.' },
    wellsBare: { value: 54.8, source: 'estimate', label: 'Between the steel wheel tubs', note: 'Emery (page read) lists about 55\" and its FAQ says 54.8\"; dealer and builder pages seen as excerpts list 54.8\" for the Long / Medium Roof row. The same number is listed for every roof and length. Upfit Supply lists 54\". Single rear wheel.', ref: EMERY },
    wellStart: { value: 27, source: 'estimate', label: 'Wheel tub start, from the rear doors', note: `${INHERITED} The wheelbase and rear overhang are the same, so the wheel wells should be at the same place. Measure.` },
    wellLength: { value: 36, source: 'estimate', label: 'Wheel tub length', note: `${INHERITED} Upfit Supply lists 35.` },
    wellTub: { value: 12.625, source: 'estimate', label: 'Wheel tub height above the steel floor', note: `${INHERITED} Upfit Supply lists 11.` },
    doorOpening: { value: 61, source: 'estimate', label: 'Rear door opening width', note: `${INHERITED} Upfit Supply lists 61.5. Measure. The rear door is taller on a medium roof than on a low roof; its height is not a profile value.` },
    slideRear: { value: 90, min: 20, source: 'estimate', label: 'Sliding door opening, rear edge, from the rear doors', note: `${INHERITED} Passenger side. Nothing gets built across the opening. Measure it: it decides where a bathroom can go.` },
    slideWidth: { value: 51.2, min: 30, source: 'estimate', label: 'Sliding door opening width', note: 'Same value as the regular 148 high roof. A dealer lists a 63.0 x 51.2 opening on a high roof page, with no labels; Upfit Supply lists 48 on its 148 page. Not confirmed for the medium roof. Measure.' },
    floorAboveGround: { value: 27.875, source: 'estimate', label: 'Steel floor above the ground at the rear doors', note: `${INHERITED} Van loaded. Sets the cooking height of a rear slab. AWD vs RWD: Ford says its AWD does not raise the load floor (2020 brochure, excerpt only), so no AWD difference is applied here. See docs/vans/transit-awd-notes.md.` },
    floorRib: { value: 0.375, source: 'estimate', label: 'Height of the steel floor ribs', note: `${INHERITED} Lay a straightedge across two ribs and measure down to the valley.` },
    buildLength: { value: 111, min: 60, source: 'estimate', label: 'Rear doors to the back of the 2nd-row bench', note: 'Not the 143.7\" cargo floor length. A design choice, not a Ford figure: the same 111 as the regular 148 high roof. Measure.' },
    wallCavity: { value: 2.5, source: 'estimate', label: 'Pillar face to outer skin', note: `${INHERITED} Depth of the wall cavity that holds insulation, wires and pipes.` },
    pillarFirst: { value: 22, source: 'estimate', label: 'First wall pillar ahead of the rear door frame', note: `${INHERITED} Measure.` },
    pillarSpacing: { value: 24, min: 12, source: 'estimate', label: 'Spacing between wall pillars', note: `${INHERITED} Transit pillars are not evenly spaced. Measure each one and adjust.` },
  },
};
