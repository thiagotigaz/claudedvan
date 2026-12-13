import type { VanProfile } from '../engine/types';
import { MERCEDES_SPRINTER_PAINTS } from './paints';

/**
 * Mercedes-Benz Sprinter 170" wheelbase, regular body (not the 170" extended), high roof, cargo van,
 * VS30 (2019 and later). Bare steel numbers.
 * Every value here is an estimate: none has been read from a Mercedes-Benz document yet (ADR-0010).
 * Research, conflicting sources and open gaps: docs/vans/sprinter-170-hr.md.
 * To promote a value: read it in a published source and set `source: 'spec'` with that URL in `ref`,
 * or measure the real van and set `source: 'measured'` (owner only).
 * A `ref` on an estimate is the page where the number was read (V1 in the doc), not a Mercedes document.
 * Near-vertical lower walls that lean in toward the roof.
 */
const VANOMETRY = 'https://vanometry.com/dimensions/sprinter-van-dimensions';
const GUESS = 'Guess: no source found. Measure it.';

export const sprinter170hr: VanProfile = {
  id: 'sprinter-170-hr',
  make: 'Mercedes-Benz',
  wheelbase: 170,
  roof: 'High roof',
  paints: MERCEDES_SPRINTER_PAINTS,
  name: 'Mercedes Sprinter 170 high roof',
  blurb: 'Cargo van, 170\" regular body (not the extended), high roof only, 2019 and later (VS30). No Mercedes document has been read: every value is an estimate. The main numbers come from one third-party site, and sources disagree on the headroom (78\" or 79\") and the gap between the wheel wells (53\" or 56\"). About 70\" wide with a 174\" cargo floor.',
  params: {
    heightBare: { value: 79, min: 50, source: 'estimate', ref: VANOMETRY, label: 'Floor rib tops to roof bows', note: 'Sources disagree: 79\" (the ref page, bare interior; also builder and dealer excerpts) and 78\" (a roof rack maker, from its page description). One excerpt says 72\", probably a different measuring point. Published figures are a max cargo height, not floor-rib tops to roof bows. Measure it. See docs/vans/sprinter-170-hr.md.' },
    widthLowBare: { value: 70, min: 50, source: 'estimate', ref: VANOMETRY, label: 'Pillar face to pillar face, below the curve', note: 'Every source gives 70\" as the widest point of the cargo area. That is probably not pillar face to pillar face, so it stays an estimate. Measure it.' },
    widthTopBare: { value: 62, min: 40, source: 'estimate', label: 'Pillar face to pillar face at the roof', note: `${GUESS} The body narrows toward the roof. Drives the upper bunk length.` },
    curveStartBare: { value: 45, source: 'estimate', label: 'Height where the walls start curving in', note: `${GUESS} From the steel floor.` },
    wellsBare: { value: 53, source: 'estimate', ref: VANOMETRY, label: 'Between the steel wheel tubs', note: 'Sources disagree: 53\" (the ref page; an upfit shop says 53.1\", a builder says 51 to 53\", as excerpts) and about 56\" (a builder, as an excerpt). Uses 53\", the narrower figure. Wheel tub covers or trim could narrow it further. Measure it.' },
    wellStart: { value: 40, source: 'estimate', label: 'Wheel tub start, from the rear doors', note: GUESS },
    wellLength: { value: 36, source: 'estimate', label: 'Wheel tub length', note: 'Guess. One upfit shop (not opened) lists the wheel well as 36\" wide. Measure it.' },
    wellTub: { value: 12, source: 'estimate', label: 'Wheel tub height above the steel floor', note: 'Guess. One upfit shop (not opened) lists the wheel well as 12\" high, without saying where from. Measure it.' },
    doorOpening: { value: 61, source: 'estimate', label: 'Rear door opening width', note: 'Guess. One upfit shop (not opened) lists 61\". Measure it.' },
    slideRear: { value: 114, min: 20, source: 'estimate', label: 'Sliding door opening, rear edge, from the rear doors', note: 'Passenger side. Nothing gets built across the opening. No source found: worked out from the 174\" floor, a guessed 10\" gap behind the front seats and the 50\" opening. Measure it: it decides where a bathroom can go.' },
    slideWidth: { value: 50, min: 30, source: 'estimate', ref: VANOMETRY, label: 'Sliding door opening width', note: 'The ref page lists the 170\" side door as 50\" wide. An upfit shop (not opened) lists 51.5\". Measure it.' },
    slideHeight: { value: 72, min: 30, source: 'estimate', ref: VANOMETRY, label: 'Sliding door opening height', note: 'The ref page lists the 170" high roof side door as 50" x 72", so 72" tall. From the steel floor. One third-party page. Measure it.' },
    floorAboveGround: { value: 27, source: 'estimate', label: 'Steel floor above the ground at the rear doors', note: 'A dealer page (not opened, 403) lists a 27\" load height for the 170\" high roof, probably unloaded. Loaded will be lower. Measure it, loaded.' },
    floorRib: { value: 0.25, source: 'estimate', label: 'Height of the steel floor ribs', note: `${GUESS} Lay a straightedge across two ribs and measure down to the valley.` },
    buildLength: { value: 141, min: 60, source: 'estimate', label: 'Rear doors to the back of the seats you keep', note: 'A design choice, not a Mercedes figure. The cargo floor is about 174\" long (the ref page); do not use that here.' },
    wallCavity: { value: 2.5, source: 'estimate', label: 'Pillar face to outer skin', note: `${GUESS} Depth of the wall cavity that holds insulation, wires and pipes.` },
    pillarFirst: { value: 20, source: 'estimate', label: 'First wall pillar ahead of the rear door frame', note: `${GUESS} Centre of the first wall pillar, from the inside face of the closed rear doors. No Mercedes figure found (docs/vans/sprinter-details.md).` },
    pillarSpacing: { value: 24, min: 12, source: 'estimate', label: 'Spacing between wall pillars', note: `${GUESS} No source found for the real rib positions; the 51.875" factory roof rail spacing is the roof-rack points, not wall pillars or bows. Measure each pillar and adjust (docs/vans/sprinter-details.md).` },
  },
};
