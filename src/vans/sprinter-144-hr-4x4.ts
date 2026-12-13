import type { VanProfile } from '../engine/types';
import { MERCEDES_SPRINTER_PAINTS } from './paints';

/**
 * Mercedes-Benz Sprinter 144" wheelbase, high roof, cargo van with 4x4 (2019 to 2022, part-time, low range) or AWD (2023 and later,
 * full-time) (VS30). Single rear wheel. Bare steel numbers.
 * Same VS30 body as the 2WD van (src/vans/sprinter-144-hr.ts), so every interior value is copied from it, unchanged.
 * Only the floor height is about this van, and no 4x4 or AWD figure for it was found: it keeps the 2WD value, flagged in its note.
 * Every value here is an estimate: no Mercedes-Benz document could be read, so nothing is `spec` (ADR-0010).
 * Research, conflicting sources and open gaps: docs/vans/sprinter-144-hr-4x4.md.
 * To promote a value: read it in a published source and set `source: 'spec'` with that URL in `ref`,
 * or measure the real van and set `source: 'measured'` (owner only).
 * A `ref` on an estimate is the page where the number was read (V1 in the 2WD doc, a third-party planner site), not a Mercedes document.
 * Near-vertical walls, a tall roof and a narrow body.
 */
const VANOMETRY = 'https://vanometry.com/dimensions/sprinter-van-dimensions';
const GUESS = 'Guess: no source found. Measure it.';
const COPIED = 'Copied from the 2WD profile (sprinter-144-hr), same VS30 body.';

export const sprinter144hr4x4: VanProfile = {
  id: 'sprinter-144-hr-4x4',
  make: 'Mercedes-Benz',
  wheelbase: 144,
  roof: 'High roof 4x4/AWD',
  paints: MERCEDES_SPRINTER_PAINTS,
  name: 'Mercedes-Benz Sprinter 144 high roof 4x4/AWD',
  blurb: 'Cargo van (VS30, 2019 and later) with four-wheel drive: the part-time 4x4 with low range on 2019 to 2022 V6 diesels, and the full-time AWD on 2023 and later four-cylinder diesels. 144\" wheelbase, high roof, single rear wheel. It is the same body as the 2WD 144 high roof, so every interior number is copied from that profile, and a four-wheel-drive floor may sit higher off the ground but no figure for it was found: the floor height here is the 2WD value. Payload is lower than the 2WD van (about 3,781 lb against 4,134 lb on a 2500, 2023 and later, dealer pages) and is not a profile value. Every number is an estimate, and half of them are guesses.',
  params: {
    heightBare: { value: 79.1, min: 50, source: 'estimate', ref: VANOMETRY, label: 'Floor rib tops to roof bows', note: `${COPIED} The ref page says 79" (201 cm = 79.1"); dealer pages say 79.1" standing height; one upfit shop says 77.5". All are a published standing height, not floor-rib tops to roof bows. Measure it. See docs/vans/sprinter-144-hr-4x4.md.` },
    widthLowBare: { value: 70.4, min: 50, source: 'estimate', ref: VANOMETRY, label: 'Pillar face to pillar face, below the curve', note: `${COPIED} Dealer pages say 70.4" max width at the floor; the ref page rounds it to 70". That is the widest point of the box, probably not pillar face to pillar face. Measure it.` },
    widthTopBare: { value: 64, min: 40, source: 'estimate', label: 'Pillar face to pillar face at the roof', note: `${COPIED} ${GUESS} Copied from the Transit 148 high roof.` },
    curveStartBare: { value: 55, source: 'estimate', label: 'Height where the walls start curving in', note: `${COPIED} ${GUESS} About 70% of the roof height. From the steel floor.` },
    wellsBare: { value: 53.1, source: 'estimate', ref: VANOMETRY, label: 'Between the steel wheel tubs', note: `${COPIED} Every source says 53.1" (1350 mm) or about 53" between the wheel wells; the ref page says about 53". Single rear wheel only. Measure it.` },
    wellStart: { value: 27, source: 'estimate', label: 'Wheel tub start, from the rear doors', note: `${COPIED} ${GUESS} Copied from the Transit 148 high roof.` },
    wellLength: { value: 36, source: 'estimate', label: 'Wheel tub length', note: `${COPIED} One upfit shop (not opened) lists the wheel well as 36" W x 12" H x 9" D; W is read as the length along the van. Measure it.` },
    wellTub: { value: 12, source: 'estimate', label: 'Wheel tub height above the steel floor', note: `${COPIED} One upfit shop (not opened) lists the wheel well as 12" high, without saying where from. Measure it.` },
    doorOpening: { value: 61.2, source: 'estimate', label: 'Rear door opening width', note: `${COPIED} A dealer page (not opened) lists 61.2" and an upfit shop 61". Measure it.` },
    slideRear: { value: 80, min: 20, source: 'estimate', label: 'Sliding door opening, rear edge, from the rear doors', note: `${COPIED} Passenger side. Nothing gets built across the opening. Guess: the 133" floor less the 50" opening less about 3", assuming the opening runs near the front of the floor as on the Transit. No source. Measure it: it decides where a bathroom can go.` },
    slideWidth: { value: 50, min: 30, source: 'estimate', ref: VANOMETRY, label: 'Sliding door opening width', note: `${COPIED} The ref page says the side door opening is 50" wide. An upfit shop (not opened) lists 51.5". Measure it.` },
    slideHeight: { value: 72, min: 30, source: 'estimate', ref: VANOMETRY, label: 'Sliding door opening height', note: `${COPIED} The ref page says the side door opening is 72" tall (high roof section). From the steel floor. Measure it.` },
    floorAboveGround: { value: 27.4, source: 'estimate', label: 'Steel floor above the ground at the rear doors', note: 'No 4x4 or AWD figure was found, so this is the 2WD value, not a 4x4 one. The 2WD profile took 27.4" (unloaded, ground to cargo floor) from a dealer page (not opened). A four-wheel-drive van may be higher: one page (not opened) says 4x4/AWD vans sit about 3 to 4" higher overall, and some 2025 dealer pages list load heights of 29" and 31" without saying which drivetrain, but neither is a floor height for this van, so no lift is added. Measure it, loaded. See docs/vans/sprinter-144-hr-4x4.md.' },
    floorRib: { value: 0.25, source: 'estimate', label: 'Height of the steel floor ribs', note: `${COPIED} ${GUESS} Lay a straightedge across two ribs and measure down to the valley.` },
    buildLength: { value: 100, min: 60, source: 'estimate', label: 'Rear doors to the back of the seats you keep', note: `${COPIED} A design choice, not a Mercedes figure: the cargo floor is about 133" long (the ref page) less about 33", the margin the Transit 148 profile leaves. Do not use 133 here.` },
    wallCavity: { value: 2.5, source: 'estimate', label: 'Pillar face to outer skin', note: `${COPIED} ${GUESS} Depth of the wall cavity that holds insulation, wires and pipes.` },
    pillarFirst: { value: 22, source: 'estimate', label: 'First wall pillar ahead of the rear door frame', note: `${COPIED} ${GUESS} Centre of the first wall pillar, from the inside face of the closed rear doors. Copied from the Transit 148 high roof. No Mercedes figure found (docs/vans/sprinter-details.md).` },
    pillarSpacing: { value: 24, min: 12, source: 'estimate', label: 'Spacing between wall pillars', note: `${COPIED} ${GUESS} No source found for the real rib positions; roof bows and roof-rack points are separate things. Measure each pillar and adjust (docs/vans/sprinter-details.md).` },
  },
};
