import type { VanProfile } from '../engine/types';

/**
 * Ram ProMaster 136" wheelbase, standard (low) roof, cargo van (1500, 2500, 3500 share the body).
 * Research, sources and confidence for every number: docs/vans/promaster-136-lr.md.
 * Every value here is an estimate (ADR-0010). Nothing was read in full: the height is the Ram Body Builder
 * chart's 136 low roof column as seen in a search excerpt only, and published figures disagree (65.4 to 68).
 * Everything else is copied from the 136 high roof, which is the same body under a taller roof, so it is as
 * good and as unsourced as that profile. The roof curve is a scaled guess.
 * 2014 to 2022 against 2023 to 2026 (the 2023 refresh found no change to this body): docs/vans/promaster-2023-changes.md.
 * Measure the real van and change `source` to `measured`.
 */
const RAM = 'https://www.ramtrucks.com/BodyBuilder/service/Image?imageId=MtQrP%2FFqLY5r%2Fest8MtGjGgHzAHGUTU0WB3rWuqSY7YmQ2vEhuBWBOxF6R12bStT%0A';
const JACK_POWELL = 'https://www.jackpowell.com/manufacturer-information/ram-promaster-dimensions/';
const UPFIT = 'https://upfitsupply.com/blogs/measurement-guides/ram-promaster-136-wb-interior-cargo-measurements';
const PARKED = 'https://www.parkedinparadise.com/ram-promaster-dimensions-interior-and-exterior/';
const INHERITED = 'Guess: copied from the 136 high roof, which is the same body under a taller roof and is itself an estimate.';

export const promaster136lr: VanProfile = {
  id: 'promaster-136-lr',
  make: 'Ram',
  wheelbase: 136,
  roof: 'Standard roof',
  name: 'Ram ProMaster 136 standard roof',
  blurb: 'Cargo van, 136 inch wheelbase, standard (low) roof: about 66 inches of headroom inside, so nobody stands up. The body is the same as the 136 high roof under a lower roof, so most numbers are copied from it. Most of the sample build (the bunk, overhead cabinets, roof gear) will not fit; the checks say so. Published heights disagree by source, not by a 2023 change: 65.4 on 2017 to 2023 pages and 66.9 on 2021, 2022, 2023 and 2026 pages, and Ram rounds it to 5 ft 6 in; nothing was found for 2014 to 2016. The 2023 refresh (new front end, a Super High Roof only on the 159 extended body) did not change this body. All numbers are estimates until measured.',
  params: {
    heightBare: { value: 66.3, min: 50, source: 'estimate', ref: RAM, label: 'Floor rib tops to roof bows', note: 'Ram\'s Body Builder chart lists 66.3" cargo height for the 136 standard roof (seen as a search excerpt only). Others list 65.4" (2017 to 2023 pages), 66.9" (2021, 2022 and 2026 pages), about 66" (Ram\'s site) and 68" (Upfit Supply). This is a cargo height, not floor rib tops to roof bows: Ram may measure from the floor. Measure. See docs/vans/promaster-136-lr.md.' },
    widthLowBare: { value: 75.6, min: 50, source: 'estimate', ref: RAM, label: 'Pillar face to pillar face, below the curve', note: 'Ram lists 75.6" cargo width at the floor. That is probably the widest point, not pillar face to pillar face. Same body as the 136 high roof. Measure.' },
    widthTopBare: { value: 73, min: 40, source: 'estimate', label: 'Pillar face to pillar face at the roof', note: `${INHERITED} Guessed for a high roof; the low roof's top may be different. Drives the upper bunk length. Measure.` },
    curveStartBare: { value: 53, max: 58, source: 'estimate', label: 'Height where the walls start curving in', note: 'Guess, no source. The 136 high roof guess of 62 would leave almost no curve under a 66" roof, so this is 62 scaled by 66.3 / 77.1 and rounded. From the steel floor. Must stay under the roof height. Measure.' },
    wellsBare: { value: 55.8, source: 'estimate', ref: JACK_POWELL, label: 'Between the steel wheel tubs', note: 'A dealer lists 55.8" as the minimum cargo width, which should be between the wheel wells. Others list 56.0". The wheel wells are body, so the 136 high roof figure is used (an inference). Promote to spec when Ram\'s own row is read.' },
    wellStart: { value: 30, source: 'estimate', label: 'Wheel tub start, from the rear doors', note: `${INHERITED} The wheelbase and rear overhang are the same. Measure.` },
    wellLength: { value: 34, source: 'estimate', label: 'Wheel tub length', note: `${INHERITED} One builder lists 35.` },
    wellTub: { value: 17, source: 'estimate', ref: UPFIT, label: 'Wheel tub height above the steel floor', note: 'A builder measures the well 35" long, 17" high and 9" deep, on the 136. Same body as the high roof. Measure.' },
    doorOpening: { value: 61.6, source: 'estimate', label: 'Rear door opening width', note: `${INHERITED} Builders list 61 to 61.5; one table lists 63.4. Measure.` },
    slideRear: { value: 68.8, min: 20, source: 'estimate', label: 'Sliding door opening, rear edge, from the rear doors', note: `${INHERITED} Worked out for the 136 body (92 on the 159 minus the 23.2" it is shorter). Passenger side. Nothing gets built across the opening. Measure it: it decides where a bathroom can go.` },
    slideWidth: { value: 49, min: 30, source: 'estimate', ref: PARKED, label: 'Sliding door opening width', note: 'A table lists 49 with no column label. Same door as the 136 high roof. One builder lists 43. Measure.' },
    slideHeight: { value: 58.5, min: 30, source: 'estimate', ref: RAM, label: 'Sliding door opening height', note: 'Ram\'s Body Builder chart, row H508 (side sliding doors opening height), second column (136 standard roof): 58.5". Seen as a search excerpt only, not opened. Ram\'s 2015 and 2018 brochures also give 58.5" (excerpts). From the steel floor. Measure it.' },
    floorAboveGround: { value: 21, source: 'estimate', label: 'Steel floor above the ground at the rear doors', note: `${INHERITED} One table lists 21.0 with no column label. Sets the cooking height of a rear slab.` },
    floorRib: { value: 0.25, source: 'estimate', label: 'Height of the steel floor ribs', note: `${INHERITED} Lay a straightedge across two ribs and measure down to the valley.` },
    buildLength: { value: 90, min: 60, source: 'estimate', label: 'Rear doors to the back of the seats you keep', note: 'Not the cargo body length. A design choice: the same 90 as the 136 high roof. Guess; measure.' },
    wallCavity: { value: 2.5, source: 'estimate', label: 'Pillar face to outer skin', note: `${INHERITED} Depth of the wall cavity that holds insulation, wires and pipes.` },
    pillarFirst: { value: 20, source: 'estimate', label: 'First wall pillar ahead of the rear door frame', note: `${INHERITED} Measure.` },
    pillarSpacing: { value: 24, min: 12, source: 'estimate', label: 'Spacing between wall pillars', note: `${INHERITED} Pillars may not be evenly spaced. Measure each one and adjust.` },
  },
};
