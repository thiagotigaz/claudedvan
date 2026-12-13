import type { VanProfile } from '../engine/types';
import { FORD_TRANSIT_BEMM } from './fordTransitManual';
import { FORD_TRANSIT_PAINTS } from './paints';

/**
 * Ford Transit 148" wheelbase, high roof, regular length (the non-extended 148" body). Bare steel numbers.
 * `heightBare`, `wellsBare`, `doorOpening` and `slideWidth` are `spec`: read in Ford's Body Builder Layout Book
 * (MY2020, p. 19; same figures in MY2021). No other value in this profile has been read in a Ford document,
 * so the rest are estimates (ADR-0010). Each estimate's note says where Ford was looked for (FB-04, docs/vans/transit-148-hr.md).
 * Research, conflicting sources and open gaps: docs/vans/transit-148-hr.md.
 * To promote a value: read it in a published source and set `source: 'spec'` with that URL in `ref`,
 * or measure the real van and set `source: 'measured'` (owner only).
 */
// Ford's own figures: read in the PDF, which Ford publishes on its upfit publications page (docs/vans/transit-148-hr.md, F3).
const FORD_PUBS = 'https://www.fordpro.com/en-us/upfit/publications/';
const BBLB = 'Ford Transit Body Builder Layout Book MY2020 (CHLC14-000000-BBLB-AA-01, rev. 2020-12-28), p. 19, Cargo Capacity table; the MY2021 book repeats it on p. 19';

export const transit148hr: VanProfile = {
  id: 'transit-148-hr',
  name: 'Ford Transit 148 high roof',
  make: 'Ford',
  wheelbase: 148,
  roof: 'High roof',
  manual: FORD_TRANSIT_BEMM,
  paints: FORD_TRANSIT_PAINTS,
  blurb: '2015 and later. Passenger or cargo. Walls lean in toward the roof, so the top is narrower than the floor.',
  params: {
    heightBare: { value: 81.5, min: 50, source: 'spec', ref: FORD_PUBS, label: 'Floor rib tops to roof bows', note: `${BBLB}: H505 Cargo Height Maximum 81.5" for the 148" wheelbase high roof van ("Long" wheelbase, High roof column). Ford gives the maximum height; from the floor rib tops to the underside of the roof bows can be a little less. Measure to confirm.` },
    widthLowBare: { value: 71.5, min: 50, source: 'estimate', label: 'Pillar face to pillar face, below the curve', note: 'Inside faces of the steel pillars, floor to window line. Not published by Ford; guess. Measure it.' },
    widthTopBare: { value: 64, min: 40, source: 'estimate', label: 'Pillar face to pillar face at the roof', note: 'The body narrows toward the roof. Drives the upper bunk length. Not published by Ford; guess. Measure it.' },
    curveStartBare: { value: 51, source: 'estimate', label: 'Height where the walls start curving in', note: 'From the steel floor. Not published by Ford; guess. Measure it.' },
    wellsBare: { value: 54.8, source: 'spec', ref: FORD_PUBS, label: 'Between the steel wheel tubs', note: `${BBLB}: W201 Cargo Width Between Wheelhouse 54.8" for the 148" wheelbase high roof van ("Long" wheelbase, High roof column).` },
    wellStart: { value: 27, source: 'estimate', label: 'Wheel tub start, from the rear doors', note: 'Not in the BBLB p. 19 table or the BEMM (12/2020); a BBLB drawing page was not checked, so it may still show it. Guess. Measure it.' },
    wellLength: { value: 36, source: 'estimate', label: 'Wheel tub length', note: 'Not in the BBLB p. 19 table or the BEMM (12/2020); a BBLB drawing page was not checked, so it may still show it. Guess. Measure it.' },
    wellTub: { value: 12.625, source: 'estimate', label: 'Wheel tub height above the steel floor', note: 'Not in the BBLB p. 19 table or the BEMM (12/2020); a BBLB drawing page was not checked, so it may still show it. Guess. A builder page lists 11" for the wheel well height. Measure it.' },
    doorOpening: { value: 61.7, source: 'spec', ref: FORD_PUBS, label: 'Rear door opening width', note: `${BBLB}: W203 Rear Cargo Door Opening Width 61.7" for the 148" wheelbase high roof van ("Long" wheelbase, High roof column). (59.8" in the same table is the passenger wagon.)` },
    slideRear: { value: 90, min: 20, source: 'estimate', label: 'Sliding door opening, rear edge, from the rear doors', note: 'Passenger side. Nothing gets built across the opening. No Ford figure for the rear edge: not in the BBLB p. 19 table (which gives only the opening width) or the BEMM (12/2020). Guess. Measure it: it decides where a bathroom can go.' },
    slideWidth: { value: 51.2, min: 30, source: 'spec', ref: FORD_PUBS, label: 'Sliding door opening width', note: `${BBLB}: L508 Side Cargo Door Opening Width - Sliding 51.2" for the 148" wheelbase high roof van ("Long" wheelbase, High roof column).` },
    slideHeight: { value: 63.0, min: 30, source: 'spec', ref: FORD_PUBS, label: 'Sliding door opening height', note: `${BBLB}: H508 Side Cargo Door Opening Height 63.0" for the 148" wheelbase high roof van ("Long" wheelbase, High roof column). From the steel floor.` },
    floorAboveGround: { value: 27.875, source: 'estimate', label: 'Steel floor above the ground at the rear doors', note: 'Van loaded. Sets the cooking height of a rear slab. Not published by Ford; guess. Measure it. AWD vs RWD: Ford says its AWD does not raise the load floor (2020 brochure, excerpt only), so no AWD difference is applied here. See docs/vans/transit-awd-notes.md.' },
    floorRib: { value: 0.375, source: 'estimate', label: 'Height of the steel floor ribs', note: 'Not published by Ford; guess. Lay a straightedge across two ribs and measure down to the valley.' },
    buildLength: { value: 111, min: 60, source: 'estimate', label: 'Rear doors to the back of the 2nd-row bench', note: 'The part of the van this build covers. A passenger van keeps its factory bench. A design choice, not a Ford figure; guess.' },
    wallCavity: { value: 2.5, source: 'estimate', label: 'Pillar face to outer skin', note: 'Depth of the wall cavity that holds insulation, wires and pipes. Not published by Ford; guess. Measure it.' },
    pillarFirst: { value: 22, source: 'estimate', label: 'First wall pillar ahead of the rear door frame', note: 'Centre of the first wall pillar, from the inside face of the closed rear doors. No source found: the BEMM (12/2020) gives no pillar positions, the BBLB p. 19 table has none, and no builder measurement gives it. A guess. Measure it. See docs/vans/transit-148-hr-details.md.' },
    pillarSpacing: { value: 24, min: 12, source: 'estimate', label: 'Spacing between wall pillars', note: 'One even step standing in for pillars that are not evenly spaced. No source found for the real positions: the BEMM (12/2020) gives no pillar positions and the BBLB p. 19 table has none. A guess. The model also uses these as the roof bow positions (air conditioner and fan gaps), but bows and factory roof points are a separate thing. Measure each pillar and adjust. See docs/vans/transit-148-hr-details.md.' },
  },
};
