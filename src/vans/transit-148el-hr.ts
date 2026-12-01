import type { VanProfile } from '../engine/types';

/**
 * Ford Transit 148" wheelbase, extended length (Long-EL), high roof, cargo van.
 * Research, sources and confidence for every number: docs/vans/transit-148el-hr.md.
 * Every value here is an estimate (ADR-0010 and docs/vans/README.md section 4: `spec` needs a manufacturer
 * page that someone opened and read). `heightBare` and `wellsBare` point at a dealer-hosted copy of Ford's
 * spec table in `ref`, but that PDF came back as binary and was never read (the figures are search excerpts),
 * so they stay `estimate` until the table is opened. Everything else is copied from the regular 148 HR
 * profile, or shifted by the 28.5" the EL adds behind the rear axle (those derived values carry no `ref`).
 * Measure the real van and change `source` to `measured`.
 */
const FORD = 'https://jimriehlcommercial.com/brochures/ford-transit.pdf';
const INHERITED = 'Guess: copied from the regular 148 high roof, no source for the extended length.';

export const transit148elhr: VanProfile = {
  id: 'transit-148el-hr',
  name: 'Ford Transit 148 extended high roof',
  make: 'Ford',
  wheelbase: 148,
  roof: 'Extended high roof',
  blurb: 'Cargo van, long extended body, high roof only. Published numbers cover 2015 to 2026 but were checked only against 2026 sources, so every number is an estimate. About 28 inches longer behind the rear wheels than the regular 148. Walls lean in toward the roof.',
  params: {
    heightBare: { value: 81.5, min: 50, source: 'estimate', ref: FORD, label: 'Floor rib tops to roof bows', note: 'Ford\'s spec table (a dealer-hosted PDF that was not read; excerpt only) lists 81.5" max cargo height for the high roof. Ford may measure from the floor, not the rib tops. Promote to spec when the table is opened and read.' },
    widthLowBare: { value: 71.5, min: 50, source: 'estimate', label: 'Pillar face to pillar face, below the curve', note: `${INHERITED} Ford's 70.2" interior width is to the trim, not the pillars.` },
    widthTopBare: { value: 64, min: 40, source: 'estimate', label: 'Pillar face to pillar face at the roof', note: `${INHERITED} Drives the upper bunk length.` },
    curveStartBare: { value: 51, source: 'estimate', label: 'Height where the walls start curving in', note: `${INHERITED} From the steel floor.` },
    wellsBare: { value: 54.8, source: 'estimate', ref: FORD, label: 'Between the steel wheel tubs', note: 'Ford\'s spec table (a dealer-hosted PDF that was not read; excerpt only) lists 54.8 for the single rear wheel cargo van. Other pages agree; Upfit Supply measured 52. Promote to spec when the table is opened and read.' },
    wellStart: { value: 55.5, source: 'estimate', label: 'Wheel tub start, from the rear doors', note: 'Worked out: 27 on the regular 148 plus the 28.5 the extended body adds behind the axle (28.5 is the cargo floor length difference in Ford\'s table, excerpt only). Measure.' },
    wellLength: { value: 36, source: 'estimate', label: 'Wheel tub length', note: `${INHERITED} One builder lists 35.` },
    wellTub: { value: 12.625, source: 'estimate', label: 'Wheel tub height above the steel floor', note: `${INHERITED} One builder lists 11.` },
    doorOpening: { value: 61, source: 'estimate', label: 'Rear door opening width', note: `${INHERITED} One builder lists 53. Measure.` },
    slideRear: { value: 118.5, min: 20, source: 'estimate', label: 'Sliding door opening, rear edge, from the rear doors', note: 'Worked out: 90 on the regular 148 plus 28.5, because the sliding door does not move and the rear doors do. Passenger side. Nothing gets built across the opening. Measure it: it decides where a bathroom can go.' },
    slideWidth: { value: 51.2, min: 30, source: 'estimate', label: 'Sliding door opening width', note: 'A dealer lists the opening as 63.0 x 51.2; which is width is not labelled. Same door as the regular 148.', ref: 'https://jenkinsandwynnefordpro.com/p/transit-roof-height' },
    floorAboveGround: { value: 27.875, source: 'estimate', label: 'Steel floor above the ground at the rear doors', note: `${INHERITED} Van loaded. Sets the cooking height of a rear slab. AWD vs RWD: Ford says its AWD does not raise the load floor (2020 brochure, excerpt only), so no AWD difference is applied here. See docs/vans/transit-awd-notes.md.` },
    floorRib: { value: 0.375, source: 'estimate', label: 'Height of the steel floor ribs', note: `${INHERITED} Lay a straightedge across two ribs and measure down to the valley.` },
    buildLength: { value: 139.5, min: 60, source: 'estimate', label: 'Rear doors to the back of the 2nd-row bench', note: 'Not the 172.2" cargo floor length. Worked out: 111 on the regular 148 plus 28.5, assuming the bench sits at the same place behind the front seats. Measure.' },
    wallCavity: { value: 2.5, source: 'estimate', label: 'Pillar face to outer skin', note: `${INHERITED} Depth of the wall cavity that holds insulation, wires and pipes.` },
    pillarFirst: { value: 22, source: 'estimate', label: 'First wall pillar ahead of the rear door frame', note: `${INHERITED} Measure.` },
    pillarSpacing: { value: 24, min: 12, source: 'estimate', label: 'Spacing between wall pillars', note: `${INHERITED} Transit pillars are not evenly spaced. Measure each one and adjust.` },
  },
};
