import type { VanProfile } from '../engine/types';

/**
 * Ram ProMaster 159" wheelbase, standard body (not the extended), high roof, cargo van. Bare steel numbers.
 * Every value here is an estimate: none has been read from a Ram document yet (ADR-0010).
 * Research, conflicting sources and open gaps: docs/vans/promaster-159-hr.md.
 * 2014 to 2022 against 2023 to 2026 (the 2023 refresh found no change to this body): docs/vans/promaster-2023-changes.md.
 * To promote a value: read it in a published source and set `source: 'spec'` with that URL in `ref`,
 * or measure the real van and set `source: 'measured'` (owner only).
 * A `ref` on an estimate is the page where the number was read (V1 in the doc), not a Ram document.
 * Near-vertical walls and a low front-wheel-drive floor.
 */
const VANDIM = 'https://vandimensions.com/database/ram/promaster';
const PARKED = 'https://www.parkedinparadise.com/ram-promaster-dimensions-interior-and-exterior/';
const GUESS = 'Guess: no source found. Measure it.';

export const promaster159hr: VanProfile = {
  id: 'promaster-159-hr',
  name: 'Ram ProMaster 159 high roof',
  make: 'Ram',
  wheelbase: 159,
  roof: 'High roof',
  blurb: 'Cargo van, 159" standard body, high roof only. Published numbers cover about 2014 to 2026 but are not checked year by year. The 2023 refresh (new front end, plus a Super High Roof that is only on the 159 extended body, not this one) did not change this body as far as any source shows. The roof height reads 76.0, 77.1 or 77.6 depending on the source, and that spread is a source difference, not a model-year change. None comes from a Ram document yet: every value is an estimate, and the gap between the wheel wells is probably wrong. Near-vertical walls, wide enough to sleep across, but about 5" less headroom than a Transit high roof.',
  params: {
    heightBare: { value: 76.1, min: 50, source: 'estimate', ref: VANDIM, label: 'Floor to roof bows', note: 'Sources disagree: 76\" (the ref page, 1930 mm), 76.0\" (a dealer, 2020 to 2023), 77\" to 77.1\" (an upfit shop and Ram\'s own table, as excerpts) and 77.6\" (a dealer, 2026). No source gives 76.1\". Published figures are a max cargo height, not floor-rib tops to roof bows. Measure it. See docs/vans/promaster-159-hr.md.' },
    widthLowBare: { value: 75.6, min: 50, source: 'estimate', ref: VANDIM, label: 'Pillar face to pillar face, below the curve', note: 'Every source gives 75.6\" as the maximum cargo width. That is probably the widest point, not pillar face to pillar face, so it stays an estimate. Measure it.' },
    widthTopBare: { value: 73, min: 40, source: 'estimate', label: 'Pillar face to pillar face at the roof', note: GUESS },
    curveStartBare: { value: 62, source: 'estimate', label: 'Height where the walls start curving in', note: `${GUESS} From the steel floor.` },
    wellsBare: { value: 49.6, source: 'estimate', ref: VANDIM, label: 'Between the steel wheel tubs', note: 'Probably too narrow. The ref page says 55.8\" between the wheel arches, and every other source seen says 55.8\" or 56\"; nothing supports 49.6\". Left as is until it can be changed with the tests run and the family-four-promaster recipe checked. Measure it.' },
    wellStart: { value: 30, source: 'estimate', label: 'Wheel tub start, from the rear doors', note: GUESS },
    wellLength: { value: 34, source: 'estimate', label: 'Wheel tub length', note: 'Guess. One upfit shop (not opened) lists the wheel well as 35\" wide. Measure it.' },
    wellTub: { value: 11, source: 'estimate', label: 'Wheel tub height above the steel floor', note: 'Guess. One upfit shop (not opened) lists the wheel well as 17\" high, without saying where from. Measure it.' },
    doorOpening: { value: 61.6, source: 'estimate', label: 'Rear door opening width', note: 'Guess. One upfit shop (not opened) lists 61\". Measure it.' },
    slideRear: { value: 92, min: 20, source: 'estimate', label: 'Sliding door opening, rear edge, from the rear doors', note: 'Passenger side. Nothing gets built across the opening. No source found. Measure it: it decides where a bathroom can go.' },
    slideWidth: { value: 49, min: 30, source: 'estimate', label: 'Sliding door opening width', note: 'Guess. One upfit shop (not opened) lists 48.5\". Measure it.' },
    slideHeight: { value: 69.1, min: 30, source: 'estimate', ref: PARKED, label: 'Sliding door opening height', note: 'A third-party table lists 69.1 in an unlabelled column. From the steel floor. Same door as the 136 high roof. Measure it.' },
    floorAboveGround: { value: 21, source: 'estimate', label: 'Steel floor above the ground at the rear doors', note: 'A dealer-site table (not fully read) has a 21.0\" column, probably the unloaded load height. Loaded will be lower. Measure it, loaded.' },
    floorRib: { value: 0.25, source: 'estimate', label: 'Height of the steel floor ribs', note: `${GUESS} Lay a straightedge across two ribs and measure down to the valley.` },
    buildLength: { value: 113, min: 60, source: 'estimate', label: 'Rear doors to the back of the seats you keep', note: 'A design choice, not a Ram figure. The cargo floor is about 145.9\" long (the ref page); do not use that here.' },
    wallCavity: { value: 2.5, source: 'estimate', label: 'Pillar face to outer skin', note: `${GUESS} Depth of the wall cavity that holds insulation, wires and pipes.` },
    pillarFirst: { value: 20, source: 'estimate', label: 'First wall pillar ahead of the rear door frame', note: GUESS },
    pillarSpacing: { value: 24, min: 12, source: 'estimate', label: 'Spacing between wall pillars', note: `${GUESS} Measure each pillar and adjust.` },
  },
};
