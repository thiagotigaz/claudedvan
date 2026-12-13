import type { VanProfile } from '../engine/types';
import { FORD_TRANSIT_BEMM } from './fordTransitManual';
import { FORD_TRANSIT_PAINTS } from './paints';

/**
 * Ford Transit 130" wheelbase, regular length, low roof, cargo van.
 * Research, sources and confidence for every number: docs/vans/transit-130-lr.md.
 * `heightBare`, `wellsBare`, `doorOpening`, `slideWidth` and `slideHeight` are `spec`: read in Ford's Body Builder Layout Book
 * (MY2020, p. 19; same figures in MY2021). No other value in this profile has been read in a Ford document,
 * so the rest are estimates (ADR-0010). The Layout Book's dimension drawings were looked for again (see
 * SEARCHED) and could not be read, so that is not proof that Ford omits these values.
 * To promote a value: read it in a published source and set `source: 'spec'` with that URL in `ref`,
 * or measure the real van and set `source: 'measured'` (owner only).
 */
// Ford's own figures: read in the PDF, which Ford publishes on its upfit publications page (docs/vans/transit-148-hr.md, F3).
const FORD_PUBS = 'https://www.fordpro.com/en-us/upfit/publications/';
const BBLB = 'Ford Transit Body Builder Layout Book MY2020 (CHLC14-000000-BBLB-AA-01, rev. 2020-12-28), p. 19, Cargo Capacity table; the MY2021 book repeats it on p. 19';
const INHERITED = 'Guess: copied from the regular 148 high roof, no source for this body.';
const SEARCHED = 'Looked for in the Layout Book drawings again: Ford\'s upfit page returned 403 and its Wayback copy has no PDF links; a 2020 copy of the book on a Ford-linked document host was too large to open, so only search excerpts were seen (dimension labels, no values or drawings). Not read, so still an estimate.';
const SHIFT = 'Worked out from the regular 148 high roof profile (itself an estimate): the 130" body is 17.7" shorter between the wheels and has the same overhang behind them.';

export const transit130lr: VanProfile = {
  id: 'transit-130-lr',
  name: 'Ford Transit 130 low roof',
  make: 'Ford',
  wheelbase: 130,
  roof: 'Low roof',
  manual: FORD_TRANSIT_BEMM,
  paints: FORD_TRANSIT_PAINTS,
  blurb: 'Cargo van, regular length, low roof: about 57 inches of headroom inside, so nobody stands up. Published numbers cover 2015 to 2026 but were seen only on 2025 and 2026 pages, so check your year. The shortest and lowest Transit; most of the sample build (the bunk, overhead cabinets, roof gear) will not fit, and the checks say so. All numbers are estimates until measured.',
  params: {
    heightBare: { value: 56.9, min: 50, source: 'spec', ref: FORD_PUBS, label: 'Floor rib tops to roof bows', note: `${BBLB}: H505 Cargo Height Maximum 56.9" for the 130" wheelbase low roof van ("Medium" wheelbase, Low roof column). Ford gives the maximum height; from the floor rib tops to the underside of the roof bows can be a little less. Measure to confirm.` },
    widthLowBare: { value: 71.5, min: 50, source: 'estimate', label: 'Pillar face to pillar face, below the curve', note: `${INHERITED} Ford's 70.2" interior width is to the trim, not the pillars.` },
    widthTopBare: { value: 64, min: 40, source: 'estimate', label: 'Pillar face to pillar face at the roof', note: `${INHERITED} Guessed for a high roof; the low roof's top may be different. ${SEARCHED} Measure.` },
    curveStartBare: { value: 36, max: 45, source: 'estimate', label: 'Height where the walls start curving in', note: 'Guess, no source. The high roof guess of 51 would leave almost no curve under a 57" roof, so this is 51 scaled by 56.9 / 81.5 and rounded. From the steel floor. Must stay under the roof height. ' + SEARCHED + ' Measure.' },
    wellsBare: { value: 54.8, source: 'spec', ref: FORD_PUBS, label: 'Between the steel wheel tubs', note: `${BBLB}: W201 Cargo Width Between Wheelhouse 54.8" for the 130" wheelbase low roof van ("Medium" wheelbase, Low roof column).` },
    wellStart: { value: 27, source: 'estimate', label: 'Wheel tub start, from the rear doors', note: `${SHIFT} So the same 27 as the regular 148 high roof. ${SEARCHED} Measure.` },
    wellLength: { value: 36, source: 'estimate', label: 'Wheel tub length', note: `${INHERITED} Upfit Supply lists 35 for its 130 page.` },
    wellTub: { value: 12.625, source: 'estimate', label: 'Wheel tub height above the steel floor', note: `${INHERITED} Upfit Supply lists 11.` },
    doorOpening: { value: 61.7, source: 'spec', ref: FORD_PUBS, label: 'Rear door opening width', note: `${BBLB}: W203 Rear Cargo Door Opening Width 61.7" for the 130" wheelbase low roof van ("Medium" wheelbase, Low roof column). (59.8" in the same table is the passenger wagon.)` },
    slideRear: { value: 72.3, min: 20, source: 'estimate', label: 'Sliding door opening, rear edge, from the rear doors', note: 'Worked out: 90 on the regular 148 minus the 17.7 the 130 loses between the wheels. Assumes the sliding door sits at the same place behind the cab on both lengths; not checked. ' + SEARCHED + ' Passenger side. Nothing gets built across the opening. Measure it: it decides where a bathroom can go.' },
    slideWidth: { value: 51.2, min: 30, source: 'spec', ref: FORD_PUBS, label: 'Sliding door opening width', note: `${BBLB}: L508 Side Cargo Door Opening Width - Sliding 51.2" for the 130" wheelbase low roof van ("Medium" wheelbase, Low roof column).` },
    slideHeight: { value: 49.6, min: 30, source: 'spec', ref: FORD_PUBS, label: 'Sliding door opening height', note: `${BBLB}: H508 Side Cargo Door Opening Height 49.6" for the 130" wheelbase low roof van ("Medium" wheelbase, Low roof column). From the steel floor.` },
    floorAboveGround: { value: 27.875, source: 'estimate', label: 'Steel floor above the ground at the rear doors', note: `${INHERITED} Van loaded. Sets the cooking height of a rear slab. One dealer lists a 28.7 curb load height for the 148 low roof. AWD vs RWD: Ford says its AWD does not raise the load floor (2020 brochure, excerpt only), so no AWD difference is applied here. See docs/vans/transit-awd-notes.md.` },
    floorRib: { value: 0.375, source: 'estimate', label: 'Height of the steel floor ribs', note: `${INHERITED} Lay a straightedge across two ribs and measure down to the valley.` },
    buildLength: { value: 93.3, min: 60, source: 'estimate', label: 'Rear doors to the back of the 2nd-row bench', note: 'Not the 126.0" cargo floor length. Worked out: 111 on the regular 148 minus 17.7 (the 130 is shorter between the wheels), assuming the bench sits at the same place behind the front seats. ' + SEARCHED + ' Measure.' },
    wallCavity: { value: 2.5, source: 'estimate', label: 'Pillar face to outer skin', note: `${INHERITED} Depth of the wall cavity that holds insulation, wires and pipes.` },
    pillarFirst: { value: 22, source: 'estimate', label: 'First wall pillar ahead of the rear door frame', note: `${INHERITED} Measure.` },
    pillarSpacing: { value: 24, min: 12, source: 'estimate', label: 'Spacing between wall pillars', note: `${INHERITED} Transit pillars are not evenly spaced. Measure each one and adjust.` },
  },
};
