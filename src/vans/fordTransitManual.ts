import type { VanManual } from '../engine/types';

/**
 * Ford's Transit Body and Equipment Mounting Manual (BEMM), North America, published 12/2020, read on
 * 2026-12-02. Every rule and number has its page; the full notes are in docs/vans/transit-ford-manuals.md.
 * Ford publishes it on its upfit publications page. The PDF itself stays out of git (Ford's copyright).
 */
export const FORD_TRANSIT_BEMM: VanManual = {
  name: 'Ford BEMM 12/2020',
  ref: 'https://www.fordpro.com/en-us/upfit/publications/',
  // Ford's CCP2 (Customer Connection Point 2): the connection the maker provides for upfitter charging and power.
  // The spec's F-CCP row gives pp. 73, 78-79 and 130-131; the 175 A and §5.3 cite pp. 130-131.
  upfit: { id: 'CCP2', label: 'Ford CCP2', amps: 175, page: 'pp. 130–131', where: "on the driver's seat pedestal" },
  drillCare:
    'Ford: look underneath before drilling, use a drill stop and a drill shield, never point a screw or bolt down toward the tank or its lines, and finish with acorn nuts.',
  // Figure E185647C, standard 25.1 gal tank: from 40" ahead of the B pillar center line (K 32" + J 8") to
  // 63" behind it (H 8" + G 55"); across, from 5" passenger side of the center line (E) to 20" driver side
  // (C 25"), and a filler strip 16" long at the B pillar (J + H) out to the driver side sill (D 20").
  // The driver side is read from callout 4, "Fuel & DEF - Driver's side 'B' pillar".
  noDrill: [
    { id: 'fuel-tank', label: 'Fuel tank zone', page: 'p. 148', x0: -20, x1: 5, d0: -63, d1: 40 },
    { id: 'fuel-filler', label: 'Fuel filler zone', page: 'p. 148', x0: -45, x1: -20, d0: -8, d1: 8 },
    // p. 149: the 31 gal (115 L) extended range tank reaches G 71" behind the B pillar
    {
      id: 'fuel-tank-ext', label: 'Extended tank zone', page: 'p. 149', x0: -20, x1: 5, d0: -71, d1: -63,
      optional: 'Only with the 31 gal extended range tank; look under the van to see which tank you have.',
    },
  ],
  rules: [
    {
      step: 'strip', page: 'p. 146',
      text: 'Never drill or weld Ford\'s boron steel: the A and B pillars, the front of the roof rail, the top of the rear corner pillars at the door frame, and the front frame rails and cross members under the floor.',
      show: ['pillar'],
    },
    {
      step: 'layout', page: 'p. 52',
      text: 'Ford\'s own wiring runs inside the walls: along the top under the roof rail, along the bottom of the wall above the floor and over the wheel arch, and up the pillars beside the rear doors and the sliding door. Mark those runs and keep every rivnut and screw out of them, self-tapping screws included.',
      show: ['pillar'],
    },
    {
      step: 'rivnuts', page: 'pp. 52 and 162',
      text: 'Before each rivnut hole, look behind the steel for Ford\'s harnesses. Anything that carries load bolts through the lining into the body with a spreader plate; nothing that carries load hangs on the lining alone.',
    },
    {
      step: 'wires', page: 'p. 51',
      text: 'Every wire through sheet metal goes through a sealed grommet set in windscreen sealer, never tape or glue alone. Keep wires 0.4" (10 mm) from fixed parts, 1.2" (30 mm) from moving parts and 9.8" (250 mm) from the exhaust, and never along the ABS or traction control wiring.',
    },
    {
      step: 'wires', page: 'pp. 78 and 130',
      text: 'On a Transit the charging pair ends at CCP2, the 175 A Customer Connection Point on the driver\'s seat pedestal, under a cover. Not at the starter battery and never at the 60 A CCP1: Ford says a house battery needs more than 60 A and must be switched by CCP2, its Programmable Battery Guard or a relay on the load-shedding signal. Twin-battery vans have CCP2; for the others a Ford dealer fits kit KU5T-14D089-B.',
      show: ['run-main', 'starter'],
    },
    {
      step: 'power-connect', page: 'pp. 73, 78 and 131',
      text: 'At CCP2: disconnect the van battery\'s ground first. M8 stud, 8.85 ft-lb (12 N·m), a self-locking crimp hex nut (no split or nylon washers), and no more than two eyelets on the stud. Never wire one load to both CCP1 and CCP2. With the engine running and the DC-DC charger at full current, the van must stay above 13.0 V.',
      show: ['dcdc', 'run-main'],
    },
    {
      step: 'power-connect', page: 'p. 141',
      text: 'If the house negative goes to the body, use one of Ford\'s ground points, never a new screw into the body. The studs on the CCP cassette are not grounds.',
    },
    {
      step: 'floor-ply', page: 'p. 169',
      text: 'Ford says the same: do not drill the floor to hold the floor panels. If you want them held down mechanically, use the factory tie-down points.',
    },
    {
      step: 'cabinets', page: 'p. 162',
      text: 'Ford\'s upper wall fixing points are not structural: 30 kg (66 lb) each at most. Keep each cabinet, loaded, under that on every upper fixing, spread over as many pillars as it crosses; anything heavier stands on the floor.',
      show: ['cabinet*'],
    },
    {
      step: 'heater-holes', page: 'p. 51',
      text: 'Route the exhaust at least 9.8" (250 mm) from any wiring under the van.',
    },
    {
      step: 'posts', page: 'p. 162',
      text: 'This is what Ford asks of any frame: rigid, self-supporting and bolted through the floor with reinforcement underneath.',
      show: ['@anchors:post-foot'],
    },
  ],
};
