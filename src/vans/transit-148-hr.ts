import type { VanProfile } from '../engine/types';

/**
 * Ford Transit 148" wheelbase, high roof, regular length. Bare steel numbers.
 * Most are estimates: measure the real van and change `source` to `measured`.
 */
export const transit148hr: VanProfile = {
  id: 'transit-148-hr',
  name: 'Ford Transit 148 high roof',
  blurb: '2015 and later. Passenger or cargo. Walls lean in toward the roof, so the top is narrower than the floor.',
  params: {
    heightBare: { value: 81.5, min: 50, source: 'estimate', label: 'Floor rib tops to roof bows', note: 'Ford lists 81.5" cargo height for the high roof.' },
    widthLowBare: { value: 71.5, min: 50, source: 'estimate', label: 'Pillar face to pillar face, below the curve', note: 'Inside faces of the steel pillars, floor to window line.' },
    widthTopBare: { value: 64, min: 40, source: 'estimate', label: 'Pillar face to pillar face at the roof', note: 'The body narrows toward the roof. Drives the upper bunk length.' },
    curveStartBare: { value: 51, source: 'estimate', label: 'Height where the walls start curving in', note: 'From the steel floor.' },
    wellsBare: { value: 54.8, source: 'spec', label: 'Between the steel wheel tubs', note: 'Ford spec.' },
    wellStart: { value: 27, source: 'estimate', label: 'Wheel tub start, from the rear doors' },
    wellLength: { value: 36, source: 'estimate', label: 'Wheel tub length' },
    wellTub: { value: 12.625, source: 'estimate', label: 'Wheel tub height above the steel floor' },
    doorOpening: { value: 61, source: 'spec', label: 'Rear door opening width' },
    slideRear: { value: 90, min: 20, source: 'estimate', label: 'Sliding door opening, rear edge, from the rear doors', note: 'Passenger side. Nothing gets built across the opening. Measure it: it decides where a bathroom can go.' },
    slideWidth: { value: 51.2, min: 30, source: 'spec', label: 'Sliding door opening width', note: 'Ford spec.' },
    floorAboveGround: { value: 27.875, source: 'estimate', label: 'Steel floor above the ground at the rear doors', note: 'Van loaded. Sets the cooking height of a rear slab.' },
    floorRib: { value: 0.375, source: 'estimate', label: 'Height of the steel floor ribs', note: 'Lay a straightedge across two ribs and measure down to the valley.' },
    buildLength: { value: 111, min: 60, source: 'estimate', label: 'Rear doors to the back of the 2nd-row bench', note: 'The part of the van this build covers. A passenger van keeps its factory bench.' },
    wallCavity: { value: 2.5, source: 'estimate', label: 'Pillar face to outer skin', note: 'Depth of the wall cavity that holds insulation, wires and pipes.' },
    pillarFirst: { value: 22, source: 'estimate', label: 'First wall pillar ahead of the rear door frame' },
    pillarSpacing: { value: 24, min: 12, source: 'estimate', label: 'Spacing between wall pillars', note: 'Transit pillars are not evenly spaced. Measure each one and adjust.' },
  },
};
