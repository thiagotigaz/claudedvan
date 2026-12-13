import type { VanProfile } from '../engine/types';

/**
 * Ram ProMaster 136" wheelbase, high roof, cargo van (1500, 2500, 3500 share the body).
 * Research, sources and confidence for every number: docs/vans/promaster-136-hr.md.
 * Every value here is an estimate (ADR-0010 and docs/vans/README.md section 4: `spec` needs a manufacturer
 * page that someone opened and read). `heightBare` points at Ram's Body Builder chart in `ref`, but the chart
 * was seen as a search excerpt only, so it stays `estimate` until the chart is opened. Everything else is a
 * builder or dealer figure, a value copied from the 159 HR profile (itself all estimates), or shifted by the
 * 23.2" the 136 body is shorter.
 * 2014 to 2022 against 2023 to 2026 (the 2023 refresh found no change to this body): docs/vans/promaster-2023-changes.md.
 * Measure the real van and change `source` to `measured`.
 */
const RAM = 'https://www.ramtrucks.com/BodyBuilder/service/Image?imageId=MtQrP%2FFqLY5r%2Fest8MtGjGgHzAHGUTU0WB3rWuqSY7YmQ2vEhuBWBOxF6R12bStT%0A';
const JACK_POWELL = 'https://www.jackpowell.com/manufacturer-information/ram-promaster-dimensions/';
const UPFIT = 'https://upfitsupply.com/blogs/measurement-guides/ram-promaster-136-wb-interior-cargo-measurements';
const PARKED = 'https://www.parkedinparadise.com/ram-promaster-dimensions-interior-and-exterior/';
const INHERITED = 'Guess: copied from the 159 high roof, which is itself an estimate. No source for the 136.';

export const promaster136hr: VanProfile = {
  id: 'promaster-136-hr',
  make: 'Ram',
  wheelbase: 136,
  roof: 'High roof',
  name: 'Ram ProMaster 136 high roof',
  blurb: 'Cargo van, 136 inch wheelbase, high roof. Sources cover model years 2017 to 2026. The 2023 refresh (new front end, plus a Super High Roof that is only on the 159 extended body) did not change this body: no source shows a different cargo size for 2023. Published height reads 76.0 to 77.1 on 2017 to 2023 pages and 77.6 on the 2026 listing, so check your year. No value has been read from a Ram document yet: the height matches Ram\'s Body Builder chart only as a search excerpt, and the wheel tub and sliding door positions and most wall numbers are still estimates. Near-vertical walls, about 23 inches shorter than the 159.',
  params: {
    heightBare: { value: 77.1, min: 50, source: 'estimate', ref: RAM, label: 'Floor rib tops to roof bows', note: 'Ram\'s Body Builder chart lists 77.1" cargo height for the 136 high roof (seen as a search excerpt only; the chart was not opened). Older years and some dealers list 76.0", and 2026 lists 77.6". Ram may measure from the floor, not the rib tops.' },
    widthLowBare: { value: 75.6, min: 50, source: 'estimate', ref: RAM, label: 'Pillar face to pillar face, below the curve', note: 'Ram lists 75.6" cargo width at the floor. That is probably the widest point, not pillar face to pillar face. Measure.' },
    widthTopBare: { value: 73, min: 40, source: 'estimate', label: 'Pillar face to pillar face at the roof', note: `${INHERITED} Drives the upper bunk length.` },
    curveStartBare: { value: 62, source: 'estimate', label: 'Height where the walls start curving in', note: `${INHERITED} From the steel floor.` },
    wellsBare: { value: 55.8, source: 'estimate', ref: JACK_POWELL, label: 'Between the steel wheel tubs', note: 'A dealer lists 55.8" as the minimum cargo width, which should be between the wheel wells. Others list 56.0". Promote to spec when Ram\'s own row is read.' },
    wellStart: { value: 30, source: 'estimate', label: 'Wheel tub start, from the rear doors', note: `${INHERITED} The body behind the axle is likely the same length as the 159. Measure.` },
    wellLength: { value: 34, source: 'estimate', label: 'Wheel tub length', note: `${INHERITED} One builder lists 35.` },
    wellTub: { value: 17, source: 'estimate', ref: UPFIT, label: 'Wheel tub height above the steel floor', note: 'A builder measures the well 35" long, 17" high and 9" deep. The 159 profile uses 11", which has no source. Measure.' },
    doorOpening: { value: 61.6, source: 'estimate', label: 'Rear door opening width', note: `${INHERITED} Builders list 61 to 61.5; one table lists 63.4. Measure.` },
    slideRear: { value: 68.8, min: 20, source: 'estimate', label: 'Sliding door opening, rear edge, from the rear doors', note: 'Worked out: 92 on the 159 minus the 23.2 the 136 cargo body is shorter (146.0 against 122.8). The cab and sliding door do not move. Passenger side. Nothing gets built across the opening. Measure it: it decides where a bathroom can go.' },
    slideWidth: { value: 49, min: 30, source: 'estimate', ref: PARKED, label: 'Sliding door opening width', note: 'A table lists 49 with no column label. Same door as the 159. One builder lists 43. Measure.' },
    slideHeight: { value: 69.1, min: 30, source: 'estimate', ref: PARKED, label: 'Sliding door opening height', note: 'A third-party table lists 69.1 in an unlabelled column. From the steel floor. Same door as the 159. Measure it.' },
    floorAboveGround: { value: 21, source: 'estimate', label: 'Steel floor above the ground at the rear doors', note: `${INHERITED} One table lists 21.0 with no column label. Sets the cooking height of a rear slab.` },
    floorRib: { value: 0.25, source: 'estimate', label: 'Height of the steel floor ribs', note: `${INHERITED} Lay a straightedge across two ribs and measure down to the valley.` },
    buildLength: { value: 90, min: 60, source: 'estimate', label: 'Rear doors to the back of the seats you keep', note: 'Not the 122.8" cargo body length. Worked out: 113 on the 159 minus 23.2, about 90. A design choice. Guess; measure.' },
    wallCavity: { value: 2.5, source: 'estimate', label: 'Pillar face to outer skin', note: `${INHERITED} Depth of the wall cavity that holds insulation, wires and pipes.` },
    pillarFirst: { value: 20, source: 'estimate', label: 'First wall pillar ahead of the rear door frame', note: `${INHERITED} Measure.` },
    pillarSpacing: { value: 24, min: 12, source: 'estimate', label: 'Spacing between wall pillars', note: `${INHERITED} Pillars may not be evenly spaced. Measure each one and adjust.` },
  },
};
