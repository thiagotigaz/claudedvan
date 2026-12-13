import type { VanProfile } from '../engine/types';
import { MERCEDES_SPRINTER_PAINTS } from './paints';

/**
 * Mercedes-Benz Sprinter 144" wheelbase, standard roof, cargo van (VS30, 2019 and later). Single rear wheel. Bare steel numbers.
 * Every value here is an estimate: no Mercedes-Benz document could be read (the Body and Equipment Guideline PDF
 * answered 403), so nothing is `spec` (ADR-0010).
 * Research, conflicting sources and open gaps: docs/vans/sprinter-144-sr.md.
 * To promote a value: read it in a published source and set `source: 'spec'` with that URL in `ref`,
 * or measure the real van and set `source: 'measured'` (owner only).
 * A `ref` on an estimate is the page where the number was read (V1 in the doc, a third-party planner site), not a Mercedes document.
 * Same body and floor as the 144" high roof (src/vans/sprinter-144-hr.ts) under a roof about 11" lower, so most numbers are shared with it.
 */
const VANOMETRY = 'https://vanometry.com/dimensions/sprinter-van-dimensions';
const GUESS = 'Guess: no source found. Measure it.';
const SAME_BODY = 'Same body as the 144" high roof, so the same figure.';

export const sprinter144sr: VanProfile = {
  id: 'sprinter-144-sr',
  make: 'Mercedes-Benz',
  wheelbase: 144,
  roof: 'Standard roof',
  paints: MERCEDES_SPRINTER_PAINTS,
  name: 'Mercedes-Benz Sprinter 144 standard roof',
  blurb: 'Cargo van (VS30, 2019 and later), 144" wheelbase, standard roof, single rear wheel. Years were not checked one by one; the main source says its figures are unchanged since 2022. About 68" of headroom inside, so nobody stands up comfortably, and only about 70" wide and about 133" of floor. The sample build\'s bunk, overhead cabinets and roof gear will not all fit; the checks say what does not. No value comes from a Mercedes document yet: every number is an estimate, and about half of them are guesses.',
  params: {
    heightBare: { value: 68, min: 50, source: 'estimate', ref: VANOMETRY, label: 'Floor rib tops to roof bows', note: 'The ref page says 68" (173 cm) inside for the 144" standard roof. Dealer pages (search excerpts, not opened) say 67.7" standing height; one upfit shop says 66.5" inside roof height. All are a published inside height, not floor-rib tops to roof bows. Measure it. See docs/vans/sprinter-144-sr.md.' },
    widthLowBare: { value: 70.4, min: 50, source: 'estimate', ref: VANOMETRY, label: 'Pillar face to pillar face, below the curve', note: `${SAME_BODY} Dealer pages say 70.4" max width at the floor; the ref page rounds it to 70". That is the widest point of the box, probably not pillar face to pillar face. Measure it.` },
    widthTopBare: { value: 64, min: 40, source: 'estimate', label: 'Pillar face to pillar face at the roof', note: `${GUESS} Copied from the Sprinter 144 high roof guess; a lower roof may leave the walls less far in. Measure it.` },
    curveStartBare: { value: 47, max: 58, source: 'estimate', label: 'Height where the walls start curving in', note: `${GUESS} The high roof guess of 55 scaled by 68 / 79.1 and rounded. From the steel floor. Must stay under the roof height.` },
    wellsBare: { value: 53.1, source: 'estimate', ref: VANOMETRY, label: 'Between the steel wheel tubs', note: `${SAME_BODY} Every source says 53.1" or about 53" between the wheel wells; the ref page says 53" for the standard roof. Single rear wheel only. Measure it.` },
    wellStart: { value: 27, source: 'estimate', label: 'Wheel tub start, from the rear doors', note: `${GUESS} Copied from the Sprinter 144 high roof guess; the wheelbase and rear overhang are the same.` },
    wellLength: { value: 36, source: 'estimate', label: 'Wheel tub length', note: `${SAME_BODY} One upfit shop (not opened) lists the wheel well as 36" W x 12" H x 9" D; W is read as the length along the van. Its text covers 2006 to 2022. Measure it.` },
    wellTub: { value: 12, source: 'estimate', label: 'Wheel tub height above the steel floor', note: `${SAME_BODY} One upfit shop (not opened) lists the wheel well as 12" high, without saying where from. Measure it.` },
    doorOpening: { value: 61, source: 'estimate', label: 'Rear door opening width', note: `${SAME_BODY} An upfit shop lists 61" and a dealer page 61.2" (search excerpts, not opened). Measure it.` },
    slideRear: { value: 80, min: 20, source: 'estimate', label: 'Sliding door opening, rear edge, from the rear doors', note: 'Passenger side. Nothing gets built across the opening. Guess: copied from the Sprinter 144 high roof, which is the 133" floor less the opening less about 3". No source. Measure it: it decides where a bathroom can go.' },
    slideWidth: { value: 51, min: 30, source: 'estimate', ref: VANOMETRY, label: 'Sliding door opening width', note: 'The ref page says the standard roof side door opening is 51" wide and 60" tall. A dealer page (not opened) lists 51" and an upfit shop 51.5". Measure it.' },
    slideHeight: { value: 60, min: 30, source: 'estimate', ref: VANOMETRY, label: 'Sliding door opening height', note: 'The ref page gives the standard roof side door as 51" by 60", so 60" tall. From the steel floor. One third-party page. Measure it.' },
    floorAboveGround: { value: 27.5, source: 'estimate', label: 'Steel floor above the ground at the rear doors', note: 'A dealer page (not opened) lists 27.5" load height for the standard roof; other dealer pages say 28". Unloaded, so a loaded van is lower. Measure it, loaded.' },
    floorRib: { value: 0.25, source: 'estimate', label: 'Height of the steel floor ribs', note: `${GUESS} Same floor as the high roof. Lay a straightedge across two ribs and measure down to the valley.` },
    buildLength: { value: 100, min: 60, source: 'estimate', label: 'Rear doors to the back of the seats you keep', note: 'A design choice, not a Mercedes figure: the cargo floor is about 133" long (the ref page) less about 33", the same margin as the Sprinter 144 high roof. Do not use 133 here.' },
    wallCavity: { value: 2.5, source: 'estimate', label: 'Pillar face to outer skin', note: `${GUESS} Depth of the wall cavity that holds insulation, wires and pipes.` },
    pillarFirst: { value: 22, source: 'estimate', label: 'First wall pillar ahead of the rear door frame', note: `${GUESS} Centre of the first wall pillar, from the inside face of the closed rear doors. Copied from the Sprinter 144 high roof guess. No Mercedes figure found (docs/vans/sprinter-details.md).` },
    pillarSpacing: { value: 24, min: 12, source: 'estimate', label: 'Spacing between wall pillars', note: `${GUESS} No source found for the real rib positions; roof bows and roof-rack points are separate things. Measure each pillar and adjust (docs/vans/sprinter-details.md).` },
  },
};
