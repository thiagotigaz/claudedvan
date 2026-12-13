import type { VanProfile } from '../engine/types';
import { FORD_TRANSIT_PAINTS } from './paints';

/**
 * Ford Transit Trail, 148" wheelbase, high roof, regular length (cargo van, AWD, raised suspension, flared body).
 * Research, sources and confidence for every number: docs/vans/transit-trail-148-hr.md.
 * Every value here is an estimate (ADR-0010 and docs/vans/README.md section 4: `spec` needs a manufacturer
 * page that someone opened and read). No Ford page could be opened, and the two Trail pages that report the
 * suspension lift were fetched but cut off in the page head (CarBuzz failed), so no value carries a `ref`.
 * Every value is copied from the regular 148 HR profile (src/vans/transit-148-hr.ts), except `floorAboveGround`,
 * which adds the reported 3.5" lift to the regular van's guess (a derived guess, not a published floor height).
 * Measure the real van and change `source` to `measured` (owner only).
 */
const INHERITED = 'Guess: copied from transit-148-hr, no Trail-specific source found.';

export const transitTrail148hr: VanProfile = {
  id: 'transit-trail-148-hr',
  name: 'Ford Transit Trail 148 high roof',
  make: 'Ford',
  wheelbase: 148,
  // Not 'High roof': the regular Transit 148 high roof already uses that label (the picker needs a unique make, wheelbase and roof).
  roof: 'High roof (Trail)',
  paints: FORD_TRANSIT_PAINTS,
  blurb: '2023 and later (sources checked for 2023 only). Transit Trail: AWD, raised suspension and a flared body on the regular-length 148 high roof. Interior numbers are copied from the regular 148 high roof, so every number is an estimate. Walls lean in toward the roof.',
  params: {
    heightBare: { value: 81.5, min: 50, source: 'estimate', label: 'Floor rib tops to roof bows', note: `${INHERITED} 81.5" is the commonly quoted cargo height for the regular 148 high roof; one page lists the same interior height next to the Trail, not read in full. The lift does not change the inside height.` },
    widthLowBare: { value: 71.5, min: 50, source: 'estimate', label: 'Pillar face to pillar face, below the curve', note: `${INHERITED} A page lists 87.5" interior cargo width for the Trail; that is not a pillar-to-pillar width and is not used. Measure it.` },
    widthTopBare: { value: 64, min: 40, source: 'estimate', label: 'Pillar face to pillar face at the roof', note: `${INHERITED} Drives the upper bunk length. Measure it.` },
    curveStartBare: { value: 51, source: 'estimate', label: 'Height where the walls start curving in', note: `${INHERITED} From the steel floor. Measure it.` },
    wellsBare: { value: 54.8, source: 'estimate', label: 'Between the steel wheel tubs', note: `${INHERITED} No source says the Trail's tubs differ. The Trail's track is reported 2.75" wider, which should not change the interior. Measure it.` },
    wellStart: { value: 27, source: 'estimate', label: 'Wheel tub start, from the rear doors', note: `${INHERITED} Measure it.` },
    wellLength: { value: 36, source: 'estimate', label: 'Wheel tub length', note: `${INHERITED} Measure it.` },
    wellTub: { value: 12.625, source: 'estimate', label: 'Wheel tub height above the steel floor', note: `${INHERITED} Measure it.` },
    doorOpening: { value: 61, source: 'estimate', label: 'Rear door opening width', note: `${INHERITED} Measure it.` },
    slideRear: { value: 90, min: 20, source: 'estimate', label: 'Sliding door opening, rear edge, from the rear doors', note: `${INHERITED} Passenger side. Nothing gets built across the opening. Measure it: it decides where a bathroom can go.` },
    slideWidth: { value: 51.2, min: 30, source: 'estimate', label: 'Sliding door opening width', note: `${INHERITED} Measure it.` },
    slideHeight: { value: 63.0, min: 30, source: 'estimate', label: 'Sliding door opening height', note: `${INHERITED} Ford's Body Builder Layout Book table has no Trail column; 63.0" is its H508 figure for the regular 148 high roof. From the steel floor. Measure it.` },
    floorAboveGround: { value: 31.375, source: 'estimate', label: 'Steel floor above the ground at the rear doors', note: 'Worked out, not published: 27.875 (a guess on the regular 148 HR) plus 3.5" for the Trail\'s reported ride height increase (2.25" suspension lift and 1.25" taller tire). The lift figure was not read in full on the source page. Not a Ford floor height. Van loaded. Sets the cooking height of a rear slab. Measure it.' },
    floorRib: { value: 0.375, source: 'estimate', label: 'Height of the steel floor ribs', note: `${INHERITED} Lay a straightedge across two ribs and measure down to the valley.` },
    buildLength: { value: 111, min: 60, source: 'estimate', label: 'Rear doors to the back of the 2nd-row bench', note: 'The part of the van this build covers. A design choice, not a Ford figure; copied from transit-148-hr.' },
    wallCavity: { value: 2.5, source: 'estimate', label: 'Pillar face to outer skin', note: `${INHERITED} Depth of the wall cavity that holds insulation, wires and pipes.` },
    pillarFirst: { value: 22, source: 'estimate', label: 'First wall pillar ahead of the rear door frame', note: `${INHERITED} Centre of the first wall pillar, from the inside face of the closed rear doors. Measure it.` },
    pillarSpacing: { value: 24, min: 12, source: 'estimate', label: 'Spacing between wall pillars', note: `${INHERITED} Transit pillars are not evenly spaced. Measure each one and adjust.` },
  },
};
