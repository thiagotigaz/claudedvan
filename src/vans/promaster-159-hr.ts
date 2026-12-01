import type { VanProfile } from '../engine/types';

/**
 * Ram ProMaster 159" wheelbase, high roof. Bare steel numbers, all unverified.
 * Near-vertical walls and a low front-wheel-drive floor.
 */
export const promaster159hr: VanProfile = {
  id: 'promaster-159-hr',
  name: 'Ram ProMaster 159 high roof',
  blurb: 'Unverified numbers from brochures and owner reports. Near-vertical walls, wide enough to sleep across, but about 5" less headroom than a Transit high roof.',
  params: {
    heightBare: { value: 76.1, min: 50, source: 'estimate', label: 'Floor to roof bows', note: 'Commonly quoted as 76.1".' },
    widthLowBare: { value: 75.6, min: 50, source: 'estimate', label: 'Pillar face to pillar face, below the curve', note: 'Commonly quoted as 75.6".' },
    widthTopBare: { value: 73, min: 40, source: 'estimate', label: 'Pillar face to pillar face at the roof' },
    curveStartBare: { value: 62, source: 'estimate', label: 'Height where the walls start curving in' },
    wellsBare: { value: 49.6, source: 'estimate', label: 'Between the steel wheel tubs' },
    wellStart: { value: 30, source: 'estimate', label: 'Wheel tub start, from the rear doors' },
    wellLength: { value: 34, source: 'estimate', label: 'Wheel tub length' },
    wellTub: { value: 11, source: 'estimate', label: 'Wheel tub height above the steel floor' },
    doorOpening: { value: 61.6, source: 'estimate', label: 'Rear door opening width' },
    slideRear: { value: 92, min: 20, source: 'estimate', label: 'Sliding door opening, rear edge, from the rear doors' },
    slideWidth: { value: 49, min: 30, source: 'estimate', label: 'Sliding door opening width' },
    floorAboveGround: { value: 21, source: 'estimate', label: 'Steel floor above the ground at the rear doors' },
    floorRib: { value: 0.25, source: 'estimate', label: 'Height of the steel floor ribs' },
    buildLength: { value: 113, min: 60, source: 'estimate', label: 'Rear doors to the back of the seats you keep' },
    wallCavity: { value: 2.5, source: 'estimate', label: 'Pillar face to outer skin' },
    pillarFirst: { value: 20, source: 'estimate', label: 'First wall pillar ahead of the rear door frame' },
    pillarSpacing: { value: 24, min: 12, source: 'estimate', label: 'Spacing between wall pillars' },
  },
};
