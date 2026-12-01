import type { VanProfile } from '../engine/types';

/**
 * Ford Transit 130" wheelbase, regular length, medium roof, cargo van.
 * Research, sources and confidence for every number: docs/vans/transit-130-mr.md.
 * Every value here is an estimate (ADR-0010). No Ford document could be opened as text, no dealer or builder
 * page could be read to the end (Cornerstone Ford returned 403, the Upfit Supply page came back as script
 * only), and every published figure was seen only in search excerpts, so nothing is `spec` and no `ref` is set.
 * To promote a value: read it in a published source and set `source: 'spec'` with that URL in `ref`,
 * or measure the real van and set `source: 'measured'` (owner only).
 *
 * The body is the 130 low roof's (docs/vans/transit-130-lr.md); only the roof differs. So the floor, wheel tub,
 * door and pillar values are the same as `transit-130-lr`, and `heightBare`, `curveStartBare` and
 * `widthTopBare` are the roof-dependent ones.
 * Open question, recorded in the doc: docs/vans/transit-lineup.md row C5 says Ford does not offer a 130" medium
 * roof in 2026, while builder pages and a 2025 dealer page list it. This profile follows the builder and dealer pages.
 */
const SEEN = 'https://www.cornerstoneford.com/2025-ford-transit-interior/';
const SHARED = 'Shared with the 130 low roof: same body, same value (docs/vans/transit-130-lr.md). Guess, no source for this body.';
const SHIFT = 'Worked out from the regular 148 high roof profile (itself an estimate): the 130\" body is 17.7\" shorter between the wheels and has the same overhang behind them.';

export const transit130mr: VanProfile = {
  id: 'transit-130-mr',
  make: 'Ford',
  wheelbase: 130,
  roof: 'Medium roof',
  name: 'Ford Transit 130 medium roof',
  blurb: 'Cargo van, regular length, medium roof: about 72 inches of headroom inside, taller than the low roof but well short of the 148 high roof. The cargo length is about 17.7 inches shorter than the regular 148, and the roof is lower than the high roof, so the sample build (the bunk, overhead cabinets, galley and tanks) may not fit; the checks say what does not. Numbers were seen only on 2025 and 2026 pages, not checked year by year, and a Ford lineup table says this body is not offered in 2026, so check your year. All numbers are estimates until measured.',
  params: {
    heightBare: { value: 72, min: 50, source: 'estimate', label: 'Floor rib tops to roof bows', note: `Dealer and builder pages list 72.0" max cargo height for the 130 medium roof (Cornerstone Ford 2025, thevansmith, Eurocampers; seen as search excerpts; ${SEEN}). Upfit Supply lists 70" (its own measurement). Ford may measure from the floor, not the rib tops. See docs/vans/transit-130-mr.md.` },
    widthLowBare: { value: 71.5, min: 50, source: 'estimate', label: 'Pillar face to pillar face, below the curve', note: `${SHARED} Ford's 70.2" interior width is to the trim, not the pillars.` },
    widthTopBare: { value: 64, min: 40, source: 'estimate', label: 'Pillar face to pillar face at the roof', note: 'Guess, no source. Copied from the 130 low roof and the 148 high roof, where it was itself a guess; a medium roof\'s top may be shaped differently. Measure.' },
    curveStartBare: { value: 45, max: 45, source: 'estimate', label: 'Height where the walls start curving in', note: 'Guess, no source. 51 (the 148 high roof guess) scaled by 72 / 81.5 and rounded, the same made-up scaling the low roof used. From the steel floor. Must stay under the roof height: the cap of 45 keeps it below the shortest roof Setup allows (50) less the ceiling build-up. Measure.' },
    wellsBare: { value: 54.8, source: 'estimate', label: 'Between the steel wheel tubs', note: `Dealer and builder pages list 54.8" between the wheelhouses for the regular length (Cornerstone Ford 2025, thevansmith; excerpts only; ${SEEN}). The same number is listed for every roof, so it is shared with the 130 low roof. Upfit Supply lists 53". Single rear wheel.` },
    wellStart: { value: 27, source: 'estimate', label: 'Wheel tub start, from the rear doors', note: `${SHIFT} So the same 27 as the regular 148 high roof and the 130 low roof. Measure.` },
    wellLength: { value: 36, source: 'estimate', label: 'Wheel tub length', note: `${SHARED} Upfit Supply lists 35 for its 130 page.` },
    wellTub: { value: 12.625, source: 'estimate', label: 'Wheel tub height above the steel floor', note: `${SHARED} Upfit Supply lists 11.` },
    doorOpening: { value: 61, source: 'estimate', label: 'Rear door opening width', note: `${SHARED} Upfit Supply lists 53 for its 130 page. Measure. The rear door is taller on a medium roof than on a low roof; its height is not a profile value.` },
    slideRear: { value: 72.3, min: 20, source: 'estimate', label: 'Sliding door opening, rear edge, from the rear doors', note: 'Worked out: 90 on the regular 148 minus the 17.7 the 130 loses between the wheels (same value as the 130 low roof). Assumes the sliding door sits at the same place behind the cab on both lengths; not checked. Passenger side. Nothing gets built across the opening. Measure it: it decides where a bathroom can go.' },
    slideWidth: { value: 51.2, min: 30, source: 'estimate', label: 'Sliding door opening width', note: 'Same value as the regular 148 high roof and the 130 low roof. A dealer lists a 63.0 x 51.2 opening on a high roof page, with no labels; Upfit Supply lists 36 on its 130 page. Not confirmed for the 130 medium roof. Measure.' },
    floorAboveGround: { value: 27.875, source: 'estimate', label: 'Steel floor above the ground at the rear doors', note: `${SHARED} Van loaded. Sets the cooking height of a rear slab. AWD vs RWD: Ford says its AWD does not raise the load floor (2020 brochure, excerpt only), so no AWD difference is applied here. See docs/vans/transit-awd-notes.md.` },
    floorRib: { value: 0.375, source: 'estimate', label: 'Height of the steel floor ribs', note: `${SHARED} Lay a straightedge across two ribs and measure down to the valley.` },
    buildLength: { value: 93.3, min: 60, source: 'estimate', label: 'Rear doors to the back of the 2nd-row bench', note: 'Not the 126.0" cargo floor length. Worked out: 111 on the regular 148 minus 17.7 (the 130 is shorter between the wheels), assuming the bench sits at the same place behind the front seats. Same value as the 130 low roof. Measure.' },
    wallCavity: { value: 2.5, source: 'estimate', label: 'Pillar face to outer skin', note: `${SHARED} Depth of the wall cavity that holds insulation, wires and pipes.` },
    pillarFirst: { value: 22, source: 'estimate', label: 'First wall pillar ahead of the rear door frame', note: `${SHARED} Measure.` },
    pillarSpacing: { value: 24, min: 12, source: 'estimate', label: 'Spacing between wall pillars', note: `${SHARED} Transit pillars are not evenly spaced. Measure each one and adjust.` },
  },
};
