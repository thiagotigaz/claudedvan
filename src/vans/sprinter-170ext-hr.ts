import type { VanProfile } from '../engine/types';
import { MERCEDES_SPRINTER_PAINTS } from './paints';

/**
 * Mercedes-Benz Sprinter 170" wheelbase, extended body (170 EXT), high roof, cargo van,
 * VS30 (2019 and later). Bare steel numbers.
 * Research, conflicting sources and open gaps: docs/vans/sprinter-170ext-hr.md.
 * Every value here is an estimate: no Mercedes-Benz document has been read yet (ADR-0010).
 * To promote a value: read it in a published source and set `source: 'spec'` with that URL in `ref`,
 * or measure the real van and set `source: 'measured'` (owner only).
 * A `ref` on an estimate is the page where the number was read or seen (V1 and U1 in the doc),
 * not a Mercedes document.
 * The extended body is the regular 170 plus 15" of floor behind the rear axle: `wellStart`,
 * `slideRear` and `buildLength` are the 170 profile's numbers plus 15.
 */
const VANOMETRY = 'https://vanometry.com/dimensions/sprinter-van-dimensions';
const UPFIT = 'https://upfitsupply.com/blogs/measurement-guides/mercedes-benz-sprinter-170-wb-ext-interior-cargo-measurements';
const INHERITED = 'Guess: copied from the regular 170 high roof, no source for the extended body.';

export const sprinter170exthr: VanProfile = {
  id: 'sprinter-170ext-hr',
  make: 'Mercedes-Benz',
  wheelbase: 170,
  roof: 'Extended high roof',
  paints: MERCEDES_SPRINTER_PAINTS,
  name: 'Mercedes Sprinter 170 extended high roof',
  blurb: 'Cargo van, 170\" wheelbase with the extended body, high roof only, 2019 and later (VS30). No Mercedes document has been read: every value is an estimate, from one third-party site and search excerpts. About 15 inches more floor behind the rear wheels than the regular 170, so a 189\" cargo floor, 70\" wide.',
  params: {
    heightBare: { value: 79, min: 50, source: 'estimate', ref: VANOMETRY, label: 'Floor rib tops to roof bows', note: 'Sources disagree: 79\" (the ref page, bare interior) and about 78\" (a roof rack maker, excerpt). An upfit shop excerpt says 72\", probably a different measuring point, not used. Published figures are a max cargo height, not floor-rib tops to roof bows. Measure it. See docs/vans/sprinter-170ext-hr.md.' },
    widthLowBare: { value: 70, min: 50, source: 'estimate', ref: VANOMETRY, label: 'Pillar face to pillar face, below the curve', note: 'Every source gives 70\" as the widest point of the cargo area. That is probably not pillar face to pillar face, so it stays an estimate. Measure it.' },
    widthTopBare: { value: 62, min: 40, source: 'estimate', label: 'Pillar face to pillar face at the roof', note: `${INHERITED} The body narrows toward the roof. Drives the upper bunk length.` },
    curveStartBare: { value: 45, source: 'estimate', label: 'Height where the walls start curving in', note: `${INHERITED} From the steel floor.` },
    wellsBare: { value: 53, source: 'estimate', ref: VANOMETRY, label: 'Between the steel wheel tubs', note: 'Sources disagree: 53\" (the ref page; an upfit shop says 53.1\" and a dealer 53\", as excerpts; a builder says 51 to 53\") and about 56\" (a builder, excerpt). Uses 53\", the narrower figure. Wheel tub covers or trim could narrow it further. Measure it.' },
    wellStart: { value: 55, source: 'estimate', label: 'Wheel tub start, from the rear doors', note: 'Worked out: 40 on the regular 170 (itself a guess) plus the 15 the extended body adds behind the axle. Measure.' },
    wellLength: { value: 36, source: 'estimate', ref: UPFIT, label: 'Wheel tub length', note: 'An upfit shop lists the well as 36 W x 12 H x 9 D, single rear wheel only (seen as a search excerpt); reading 36 as the length along the van. Measure.' },
    wellTub: { value: 12, source: 'estimate', ref: UPFIT, label: 'Wheel tub height above the steel floor', note: 'An upfit shop lists 12 high (search excerpt), without saying where from. Measure.' },
    doorOpening: { value: 61, source: 'estimate', ref: UPFIT, label: 'Rear door opening width', note: 'An upfit shop lists 61 (search excerpt); a dealer excerpt says 61 too. Measure at the narrowest point.' },
    slideRear: { value: 129, min: 20, source: 'estimate', label: 'Sliding door opening, rear edge, from the rear doors', note: 'Worked out: 114 on the regular 170 (itself a guess) plus 15, because the sliding door does not move and the rear doors do. Passenger side. Nothing gets built across the opening. An upfit shop excerpt lists 124.5\" of passenger-side wall space, which may put the true edge about 4.5\" nearer. Measure it: it decides where a bathroom can go.' },
    slideWidth: { value: 50, min: 30, source: 'estimate', ref: VANOMETRY, label: 'Sliding door opening width', note: 'The ref page lists the 170\" EXT side door as 50\" wide. An upfit shop lists 51.5\" and a dealer 51\" (excerpts). Same door as the regular 170. Measure it.' },
    slideHeight: { value: 72, min: 30, source: 'estimate', ref: VANOMETRY, label: 'Sliding door opening height', note: 'The ref page lists the 170" EXT high roof side door as 50" x 72", so 72" tall. From the steel floor. Same door as the regular 170. Measure it.' },
    floorAboveGround: { value: 27, source: 'estimate', label: 'Steel floor above the ground at the rear doors', note: 'Guess: 27\" is a dealer load height for the regular 170 high roof (probably unloaded). No figure found for the extended body; same wheelbase, so assumed equal. Loaded will be lower. Measure it, loaded.' },
    floorRib: { value: 0.25, source: 'estimate', label: 'Height of the steel floor ribs', note: `${INHERITED} Lay a straightedge across two ribs and measure down to the valley.` },
    buildLength: { value: 156, min: 60, source: 'estimate', label: 'Rear doors to the back of the seats you keep', note: 'A design choice, not a Mercedes figure. Worked out: 141 on the regular 170 plus 15. The cargo floor is about 189\" long (the ref page); do not use that here.' },
    wallCavity: { value: 2.5, source: 'estimate', label: 'Pillar face to outer skin', note: `${INHERITED} Depth of the wall cavity that holds insulation, wires and pipes.` },
    pillarFirst: { value: 20, source: 'estimate', label: 'First wall pillar ahead of the rear door frame', note: `${INHERITED} Centre of the first wall pillar, from the inside face of the closed rear doors. No Mercedes figure found (docs/vans/sprinter-details.md). Measure.` },
    pillarSpacing: { value: 24, min: 12, source: 'estimate', label: 'Spacing between wall pillars', note: `${INHERITED} The extra 15 inches of body may have its own spacing. No source found; roof bows and roof-rack points are separate things. Measure each pillar and adjust (docs/vans/sprinter-details.md).` },
  },
};
