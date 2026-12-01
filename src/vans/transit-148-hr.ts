import type { VanProfile } from '../engine/types';

/**
 * Ford Transit 148" wheelbase, high roof, regular length (the non-extended 148" body). Bare steel numbers.
 * Every value here is an estimate: none has been read from a Ford document yet (ADR-0010).
 * Research, conflicting sources and open gaps: docs/vans/transit-148-hr.md.
 * To promote a value: read it in a published source and set `source: 'spec'` with that URL in `ref`,
 * or measure the real van and set `source: 'measured'` (owner only).
 */
export const transit148hr: VanProfile = {
  id: 'transit-148-hr',
  name: 'Ford Transit 148 high roof',
  make: 'Ford',
  wheelbase: 148,
  roof: 'High roof',
  blurb: '2015 and later. Passenger or cargo. Walls lean in toward the roof, so the top is narrower than the floor.',
  params: {
    heightBare: { value: 81.5, min: 50, source: 'estimate', label: 'Floor rib tops to roof bows', note: '81.5" is the commonly quoted cargo height for the 148 high roof; not yet read from a Ford document. Sources disagree (79" on one builder page). See docs/vans/transit-148-hr.md.' },
    widthLowBare: { value: 71.5, min: 50, source: 'estimate', label: 'Pillar face to pillar face, below the curve', note: 'Inside faces of the steel pillars, floor to window line. Not published by Ford; guess. Measure it.' },
    widthTopBare: { value: 64, min: 40, source: 'estimate', label: 'Pillar face to pillar face at the roof', note: 'The body narrows toward the roof. Drives the upper bunk length. Not published by Ford; guess. Measure it.' },
    curveStartBare: { value: 51, source: 'estimate', label: 'Height where the walls start curving in', note: 'From the steel floor. Not published by Ford; guess. Measure it.' },
    wellsBare: { value: 54.8, source: 'estimate', label: 'Between the steel wheel tubs', note: 'Was marked spec with no source. Other figures seen: 53.7" (2020 Ford brochure excerpt, column not confirmed) and 54" (builder page). Not read from a Ford document yet. See docs/vans/transit-148-hr.md.' },
    wellStart: { value: 27, source: 'estimate', label: 'Wheel tub start, from the rear doors', note: 'Not published by Ford; guess. Measure it.' },
    wellLength: { value: 36, source: 'estimate', label: 'Wheel tub length', note: 'Not published by Ford; guess. Measure it.' },
    wellTub: { value: 12.625, source: 'estimate', label: 'Wheel tub height above the steel floor', note: 'Not published by Ford; guess. A builder page lists 11" for the wheel well height. Measure it.' },
    doorOpening: { value: 61, source: 'estimate', label: 'Rear door opening width', note: 'Was marked spec with no source. Other figures seen: 59.8" (2020 Ford brochure excerpt) and 61.5" (builder page). Not read from a Ford document yet. See docs/vans/transit-148-hr.md.' },
    slideRear: { value: 90, min: 20, source: 'estimate', label: 'Sliding door opening, rear edge, from the rear doors', note: 'Passenger side. Nothing gets built across the opening. Not published by Ford; guess. Measure it: it decides where a bathroom can go.' },
    slideWidth: { value: 51.2, min: 30, source: 'estimate', label: 'Sliding door opening width', note: 'Was marked spec with no source. A builder page lists 48". Not read from a Ford document yet. See docs/vans/transit-148-hr.md.' },
    floorAboveGround: { value: 27.875, source: 'estimate', label: 'Steel floor above the ground at the rear doors', note: 'Van loaded. Sets the cooking height of a rear slab. Not published by Ford; guess. Measure it. AWD vs RWD: Ford says its AWD does not raise the load floor (2020 brochure, excerpt only), so no AWD difference is applied here. See docs/vans/transit-awd-notes.md.' },
    floorRib: { value: 0.375, source: 'estimate', label: 'Height of the steel floor ribs', note: 'Not published by Ford; guess. Lay a straightedge across two ribs and measure down to the valley.' },
    buildLength: { value: 111, min: 60, source: 'estimate', label: 'Rear doors to the back of the 2nd-row bench', note: 'The part of the van this build covers. A passenger van keeps its factory bench. A design choice, not a Ford figure; guess.' },
    wallCavity: { value: 2.5, source: 'estimate', label: 'Pillar face to outer skin', note: 'Depth of the wall cavity that holds insulation, wires and pipes. Not published by Ford; guess. Measure it.' },
    pillarFirst: { value: 22, source: 'estimate', label: 'First wall pillar ahead of the rear door frame', note: 'Centre of the first wall pillar, from the inside face of the closed rear doors. No source found: no Ford document could be opened and no builder measurement gives it. A guess. Measure it. See docs/vans/transit-148-hr-details.md.' },
    pillarSpacing: { value: 24, min: 12, source: 'estimate', label: 'Spacing between wall pillars', note: 'One even step standing in for pillars that are not evenly spaced. No source found for the real positions: a guess. The model also uses these as the roof bow positions (air conditioner and fan gaps), but bows and factory roof points are a separate thing. Measure each pillar and adjust. See docs/vans/transit-148-hr-details.md.' },
  },
};
