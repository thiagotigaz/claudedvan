import type { VanProfile } from '../engine/types';

/**
 * Ram ProMaster 159" wheelbase, extended body (159 EXT), high roof, cargo van.
 * Research, sources and confidence for every number: docs/vans/promaster-159ext-hr.md.
 * `spec` only where a published source is in `ref` (Ram's body builder chart, seen as a search excerpt).
 * Everything else is an estimate: a dealer or builder number, copied from the regular 159 HR profile,
 * or shifted by the 14.4" the extended body adds behind the rear axle.
 * Measure the real van and change `source` to `measured`.
 */
const RAM = 'https://www.ramtrucks.com/BodyBuilder/service/Image?imageId=MtQrP%2FFqLY5r%2Fest8MtGjGgHzAHGUTU0WB3rWuqSY7YmQ2vEhuBWBOxF6R12bStT%0A';
const PARKED = 'https://www.parkedinparadise.com/ram-promaster-dimensions-interior-and-exterior/';
const UPFIT = 'https://upfitsupply.com/blogs/measurement-guides/ram-promaster-159-ext-wb-interior-cargo-measurements';
const INHERITED = 'Guess: copied from the regular 159 high roof, no source for the extended body.';

export const promaster159exthr: VanProfile = {
  id: 'promaster-159ext-hr',
  make: 'Ram',
  wheelbase: 159,
  roof: 'Extended high roof',
  name: 'Ram ProMaster 159 extended high roof',
  blurb: 'Cargo van, extended body, high roof. Published numbers cover 2020 to 2026 but were checked only as search excerpts; most are still estimates. About 14 inches longer behind the rear wheels than the regular 159. Near-vertical walls, wide enough to sleep across.',
  params: {
    heightBare: { value: 77.1, min: 50, source: 'estimate', ref: PARKED, label: 'Floor to roof bows', note: 'A dealer table lists 77.1\" cargo height for the 2020 to 2022 extended high roof; 2026 shows 77.6 and older or 2500 rows show 76.0. Published height may not be measured from the rib tops. Measure.' },
    widthLowBare: { value: 75.6, min: 50, source: 'estimate', ref: PARKED, label: 'Pillar face to pillar face, below the curve', note: 'Published maximum cargo width is 75.6\". That is the widest point, not necessarily pillar face to pillar face. Measure.' },
    widthTopBare: { value: 73, min: 40, source: 'estimate', label: 'Pillar face to pillar face at the roof', note: `${INHERITED} Drives the upper bunk length.` },
    curveStartBare: { value: 62, source: 'estimate', label: 'Height where the walls start curving in', note: `${INHERITED} From the steel floor.` },
    wellsBare: { value: 56, source: 'spec', ref: RAM, label: 'Between the steel wheel tubs', note: 'Ram body builder chart: width between wheel wells at the floor, 56.0\". The regular 159 HR profile has 49.6, which has no source.' },
    wellStart: { value: 44.4, source: 'estimate', ref: RAM, label: 'Wheel tub start, from the rear doors', note: 'Worked out: 30 on the regular 159 plus the 14.4 the extended body adds behind the axle. Measure.' },
    wellLength: { value: 35, source: 'estimate', ref: UPFIT, label: 'Wheel tub length', note: 'A builder lists the well as 35 x 17 x 9; reading 35 as the length along the van. Measure.' },
    wellTub: { value: 17, source: 'estimate', ref: UPFIT, label: 'Wheel tub height above the steel floor', note: 'A builder lists 17 high, which may include ribs or trim. The regular 159 HR profile has 11. Kept tall so parts clear it. Measure.' },
    doorOpening: { value: 61, source: 'estimate', ref: UPFIT, label: 'Rear door opening width', note: 'A builder lists 61. Other pages say 60 and 63.4. Measure at the narrowest point.' },
    slideRear: { value: 106.4, min: 20, source: 'estimate', ref: RAM, label: 'Sliding door opening, rear edge, from the rear doors', note: 'Worked out: 92 on the regular 159 plus 14.4, because the sliding door does not move and the rear doors do. Passenger side. Nothing gets built across the opening. Measure it: it decides where a bathroom can go.' },
    slideWidth: { value: 49.2, min: 30, source: 'spec', ref: RAM, label: 'Sliding door opening width', note: 'Ram body builder chart: side sliding door opening width, 1250 mm = 49.2\". One builder measured 48.5.' },
    floorAboveGround: { value: 21, source: 'estimate', ref: PARKED, label: 'Steel floor above the ground at the rear doors', note: 'Published load floor height is 21.0\", unloaded. Van loaded sits a little lower, which sets the cooking height of a rear slab. Measure.' },
    floorRib: { value: 0.25, source: 'estimate', label: 'Height of the steel floor ribs', note: `${INHERITED} Lay a straightedge across two ribs and measure down to the valley.` },
    buildLength: { value: 127.4, min: 60, source: 'estimate', ref: RAM, label: 'Rear doors to the back of the seats you keep', note: 'Not the 160.2\" cargo floor length. Worked out: 113 on the regular 159 plus 14.4, assuming the seats sit at the same place behind the front of the van. Measure.' },
    wallCavity: { value: 2.5, source: 'estimate', label: 'Pillar face to outer skin', note: `${INHERITED} Depth of the wall cavity that holds insulation, wires and pipes.` },
    pillarFirst: { value: 20, source: 'estimate', label: 'First wall pillar ahead of the rear door frame', note: `${INHERITED} Measure.` },
    pillarSpacing: { value: 24, min: 12, source: 'estimate', label: 'Spacing between wall pillars', note: `${INHERITED} The extra 14.4 inches of body may have its own spacing. Measure each pillar and adjust.` },
  },
};
