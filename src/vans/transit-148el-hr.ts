import type { VanProfile } from '../engine/types';
import { FORD_TRANSIT_BEMM } from './fordTransitManual';
import { FORD_TRANSIT_PAINTS } from './paints';

/**
 * Ford Transit 148" wheelbase, extended length (Long-EL), high roof, cargo van.
 * Research, sources and confidence for every number: docs/vans/transit-148el-hr.md.
 * `heightBare`, `wellsBare`, `doorOpening` and `slideWidth` are `spec`: read in Ford's Body Builder Layout Book
 * (MY2020, p. 19; same figures in MY2021). Ford publishes no other value in this profile, so the rest are
 * estimates (ADR-0010).
 * Measure the real van and change `source` to `measured`.
 */
// Ford's own figures: read in the PDF, which Ford publishes on its upfit publications page (docs/vans/transit-148-hr.md, F3).
const FORD_PUBS = 'https://www.fordpro.com/en-us/upfit/publications/';
const BBLB = 'Ford Transit Body Builder Layout Book MY2020 (CHLC14-000000-BBLB-AA-01, rev. 2020-12-28), p. 19, Cargo Capacity table; the MY2021 book repeats it on p. 19';
const INHERITED = 'Guess: copied from the regular 148 high roof, no source for the extended length.';

export const transit148elhr: VanProfile = {
  id: 'transit-148el-hr',
  name: 'Ford Transit 148 extended high roof',
  make: 'Ford',
  wheelbase: 148,
  roof: 'Extended high roof',
  manual: FORD_TRANSIT_BEMM,
  paints: FORD_TRANSIT_PAINTS,
  blurb: 'Cargo van, long extended body, high roof only. Published numbers cover 2015 to 2026 but were checked only against 2026 sources, so every number is an estimate. About 28 inches longer behind the rear wheels than the regular 148. Walls lean in toward the roof.',
  params: {
    heightBare: { value: 81.5, min: 50, source: 'spec', ref: FORD_PUBS, label: 'Floor rib tops to roof bows', note: `${BBLB}: H505 Cargo Height Maximum 81.5" for the 148" extended high roof van ("Jumbo" wheelbase, High roof column). Ford gives the maximum height; from the floor rib tops to the underside of the roof bows can be a little less. Measure to confirm.` },
    widthLowBare: { value: 71.5, min: 50, source: 'estimate', label: 'Pillar face to pillar face, below the curve', note: `${INHERITED} Ford's 70.2" interior width is to the trim, not the pillars.` },
    widthTopBare: { value: 64, min: 40, source: 'estimate', label: 'Pillar face to pillar face at the roof', note: `${INHERITED} Drives the upper bunk length.` },
    curveStartBare: { value: 51, source: 'estimate', label: 'Height where the walls start curving in', note: `${INHERITED} From the steel floor.` },
    wellsBare: { value: 54.8, source: 'spec', ref: FORD_PUBS, label: 'Between the steel wheel tubs', note: `${BBLB}: W201 Cargo Width Between Wheelhouse 1392 mm = 54.8" (the inch row leaves this column blank; 1154 mm is the dual rear wheel van) for the 148" extended high roof van ("Jumbo" wheelbase, High roof column).` },
    wellStart: { value: 55.5, source: 'estimate', label: 'Wheel tub start, from the rear doors', note: 'Worked out: 27 on the regular 148 plus the 28.5 the extended body adds behind the axle (28.5 is the cargo floor length difference in Ford\'s table, excerpt only). Measure.' },
    wellLength: { value: 36, source: 'estimate', label: 'Wheel tub length', note: `${INHERITED} One builder lists 35.` },
    wellTub: { value: 12.625, source: 'estimate', label: 'Wheel tub height above the steel floor', note: `${INHERITED} One builder lists 11.` },
    doorOpening: { value: 61.7, source: 'spec', ref: FORD_PUBS, label: 'Rear door opening width', note: `${BBLB}: W203 Rear Cargo Door Opening Width 61.7" for the 148" extended high roof van ("Jumbo" wheelbase, High roof column). (59.8" in the same table is the passenger wagon.)` },
    slideRear: { value: 118.5, min: 20, source: 'estimate', label: 'Sliding door opening, rear edge, from the rear doors', note: 'Worked out: 90 on the regular 148 plus 28.5, because the sliding door does not move and the rear doors do. Passenger side. Nothing gets built across the opening. Measure it: it decides where a bathroom can go.' },
    slideWidth: { value: 51.2, min: 30, source: 'spec', ref: FORD_PUBS, label: 'Sliding door opening width', note: `${BBLB}: L508 Side Cargo Door Opening Width - Sliding 51.2" for the 148" extended high roof van ("Jumbo" wheelbase, High roof column).` },
    slideHeight: { value: 63.0, min: 30, source: 'spec', ref: FORD_PUBS, label: 'Sliding door opening height', note: `${BBLB}: H508 Side Cargo Door Opening Height 63.0" for the 148" extended high roof van ("Jumbo" wheelbase, High roof column). From the steel floor.` },
    floorAboveGround: { value: 27.875, source: 'estimate', label: 'Steel floor above the ground at the rear doors', note: `${INHERITED} Van loaded. Sets the cooking height of a rear slab. AWD vs RWD: Ford says its AWD does not raise the load floor (2020 brochure, excerpt only), so no AWD difference is applied here. See docs/vans/transit-awd-notes.md.` },
    floorRib: { value: 0.375, source: 'estimate', label: 'Height of the steel floor ribs', note: `${INHERITED} Lay a straightedge across two ribs and measure down to the valley.` },
    buildLength: { value: 139.5, min: 60, source: 'estimate', label: 'Rear doors to the back of the 2nd-row bench', note: 'Not the 172.2" cargo floor length. Worked out: 111 on the regular 148 plus 28.5, assuming the bench sits at the same place behind the front seats. Measure.' },
    wallCavity: { value: 2.5, source: 'estimate', label: 'Pillar face to outer skin', note: `${INHERITED} Depth of the wall cavity that holds insulation, wires and pipes.` },
    pillarFirst: { value: 22, source: 'estimate', label: 'First wall pillar ahead of the rear door frame', note: `${INHERITED} Measure.` },
    pillarSpacing: { value: 24, min: 12, source: 'estimate', label: 'Spacing between wall pillars', note: `${INHERITED} Transit pillars are not evenly spaced. Measure each one and adjust.` },
  },
};
