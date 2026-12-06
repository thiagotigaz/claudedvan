import { boxes, mattressFor, MATTRESS, sheetsFor, SIDES } from '../engine/geom';
import { defineModule, type Anchor, type BomLine, type Check, type Fixture, type PartRow, type Status } from '../engine/types';
import { deckSheetName } from '../model/derive';
import { fmtIn, numWord } from '../model/format';
import { DECK_SPAN, STOCK } from '../model/params';

const grade = (v: number, ok: number, warn: number): Status => (v >= ok ? 'ok' : v >= warn ? 'warn' : 'fail');

/**
 * A fixed bed for two adults with nothing above it. The same wall ledgers, beams and deck as the
 * lower bed of the bunk, without posts or a lift: the beams rest on 2x4 ledgers bolted to the
 * pillars, and whatever is under the bed holds up the middle beam.
 * Sleep across the van where it is wide enough, or front to back where it is not.
 */
export const PLATFORM_BED = defineModule({
  id: 'platform-bed',
  slot: 'bed',
  name: 'Fixed platform bed for two',
  sleeps: 2,
  blurb: 'A fixed bed for two adults, no bunk. Beams on 2x4 wall ledgers bolted to the pillars, a 3/4" plywood deck, nothing through the floor. Sleep across the van, or front to back where the van is too narrow.',
  params: {
    orientation: {
      kind: 'choice',
      value: 'across',
      choices: [
        { id: 'across', label: 'Across the van' },
        { id: 'along', label: 'Front to back' },
      ],
      label: 'Which way you sleep',
      note: 'Across keeps the bed short and leaves more van ahead of it, but needs 72" wall to wall at bed height. A Transit only gets there with the flare into the walls.',
    },
    zoneDepth: { value: 56, min: 30, source: 'design', label: 'Bed depth, rear edge to front edge', note: 'Sleeping across, this is how wide the bed is for two: 52" to 60". Sleeping front to back, it is your length: 75" or more.', step: 0.5 },
    lowerDeck: { value: 30, min: 12, source: 'design', label: 'Deck top above the floor', note: 'Each inch higher is an inch more room underneath and an inch less sit-up room.', step: 0.5 },
    lowerMattress: { value: 4, min: 1, source: 'design', label: 'Mattress thickness', step: 0.5 },
    flareDepth: { value: 1.75, source: 'design', label: 'Bed flare past the finished wall, each side', note: 'How far the bed reaches into the wall between pillars. Sleeping across a Transit needs it.', step: 0.25 },
    rearGap: { value: 1.5, source: 'design', label: 'Rear door face to the bed', step: 0.25 },
  },
  // the same lower-bed numbers the bunk sets, so derive builds the same ledgers, beams and deck;
  // no posts, so the rear and front beams go right to the edges of the bed
  resolve: (v) => ({ zoneDepth: v.zoneDepth, lowerDeck: v.lowerDeck, lowerMattress: v.lowerMattress, flareDepth: v.flareDepth, rearGap: v.rearGap, beamInset: 0 }),
  build: (ctx, v) => {
    const { p, g } = ctx;
    const { zone, lower, well } = g;
    const across = v.orientation === 'across';
    const H = p.interiorHeight;
    const steel = -g.floor.top;
    const n = lower.beams.length;
    const sheets = lower.deckPieces.length;
    const center = (x: { d0: number; d1: number }) => (x.d0 + x.d1) / 2;
    /** how far the deck reaches past the pillar faces, where it is notched around each pillar */
    const notch = p.flareDepth - p.wallBuild;
    const b = boxes('layout');

    // ---- layout marks on the steel ----
    const mk = 0.06;
    b.as({ until: 'floor-insulate' });
    for (const s of SIDES) b.add('mark-bed', 'mark', s * (lower.half - 1), s * lower.half, steel, steel + mk, zone.d0, zone.d1);
    for (const d of [zone.d0, zone.d1]) b.add('mark-bed', 'mark', -lower.half, lower.half, steel, steel + mk, d - 0.5, d + 0.5);

    // ---- ledgers, beams, deck ----
    b.at('ledgers');
    b.as({ finish: 'bed-frame' });
    for (const s of SIDES) b.add('ledger', 'lumber', s * lower.ledger.x0, s * lower.ledger.x1, lower.ledger.bottom, lower.ledger.top, lower.ledger.d0, lower.ledger.d1);
    b.at('beams');
    b.as({ finish: 'bed-frame' });
    for (const bm of lower.beams) b.add('bed-beam', 'lumber', -lower.beamLen / 2, lower.beamLen / 2, lower.beamBottom, lower.beamTop, bm.d0, bm.d1);
    b.at('deck');
    b.as({ finish: 'bed-frame' });
    for (const dp of lower.deckPieces) b.add('bed-deck', 'ply', -lower.half, lower.half, lower.beamTop, lower.deckTop, dp.d0, dp.d1);
    b.at('mattresses');
    b.add('lower-mattress', 'mattress', -lower.half, lower.half, lower.deckTop, lower.mattressTop, zone.d0, zone.d1);

    // ---- fastening points ----
    const wall = g.anchors.filter((x) => x.type === 'wall');
    const anchors: Anchor[] = [
      ...wall.map((x) => ({ ...x, step: 'ledgers' })),
      // the ledger bolts need their M8 rivnuts set with the rest, while the walls are open
      ...wall.map((x) => ({ ...x, type: 'rivnut-m8', step: 'rivnuts', x: Math.sign(x.x) * lower.ledger.x1 })),
      // an angle bracket ties each beam end down to its ledger
      ...lower.beams.flatMap((bm) => SIDES.map((s) => ({ type: 'beam-end', step: 'beams', x: s * (lower.ledger.x0 + STOCK.ledger.t / 2), h: lower.beamBottom + 1, d: center(bm) }))),
    ];

    // ---- what the bed asks the wiring for: a socket for both, a light each, at the head end ----
    const usbH = lower.mattressTop + 5;
    const lightH = lower.mattressTop + 16;
    const side = (s: number, h: number) => s * (g.halfAt(h) - 0.25);
    const head = zone.d1 - 10;
    const fixtures: Fixture[] = across
      ? [
          { id: 'usb-bed', label: 'USB, bed', system: 'dc', cable: 'wire-14-2', fitting: 'usb-socket', draw: { amps: 3, source: 'estimate', note: 'A dual fast-charge USB socket at about 36 W; the catalog row gives no input current.', drop: 3 }, step: 'layout', x: side(-1, usbH), h: usbH, d: center(zone) },
          { id: 'light-bed-rear', label: 'Reading light, bed, rear', system: 'dc', cable: 'wire-14-2', draw: { amps: 0.5, source: 'estimate', note: 'An LED reading light of a few watts; 0.5 A leaves room.', drop: 10 }, step: 'layout', x: side(-1, lightH), h: lightH, d: zone.d0 + lower.depth / 4 },
          { id: 'light-bed-front', label: 'Reading light, bed, front', system: 'dc', cable: 'wire-14-2', draw: { amps: 0.5, source: 'estimate', note: 'An LED reading light of a few watts; 0.5 A leaves room.', drop: 10 }, step: 'layout', x: side(-1, lightH), h: lightH, d: zone.d1 - lower.depth / 4 },
        ]
      : [
          { id: 'usb-bed', label: 'USB, bed', system: 'dc', cable: 'wire-14-2', fitting: 'usb-socket', draw: { amps: 3, source: 'estimate', note: 'A dual fast-charge USB socket at about 36 W; the catalog row gives no input current.', drop: 3 }, step: 'layout', x: side(-1, usbH), h: usbH, d: head - 6 },
          { id: 'light-bed-driver', label: 'Reading light, bed, driver side', system: 'dc', cable: 'wire-14-2', draw: { amps: 0.5, source: 'estimate', note: 'An LED reading light of a few watts; 0.5 A leaves room.', drop: 10 }, step: 'layout', x: side(-1, lightH), h: lightH, d: head },
          { id: 'light-bed-passenger', label: 'Reading light, bed, passenger side', system: 'dc', cable: 'wire-14-2', draw: { amps: 0.5, source: 'estimate', note: 'An LED reading light of a few watts; 0.5 A leaves room.', drop: 10 }, step: 'layout', x: side(1, lightH), h: lightH, d: head },
        ];

    // ---- what to buy ----
    const ledgerBolts = wall.length;
    const deckSheets = sheetsFor(lower.deckPieces.map((dp) => [lower.length, dp.d1 - dp.d0]));
    const mat = mattressFor([lower.length, lower.depth], ['mattress-full-4', 'mattress-queen-4', 'mattress-king-4']);
    const size = (id: string) => `${MATTRESS[id][0]} x ${MATTRESS[id][1]}`;
    const bedSize = `${fmtIn(lower.length)} x ${fmtIn(lower.depth)}`;
    const bom: BomLine[] = [
      { item: 'rivnut-m8', qty: ledgerBolts + 4, step: 'rivnuts', for: `${ledgerBolts} ledger bolts plus spares` },
      { item: 'a35', qty: 2 * n, step: 'beams', for: 'beam ends to the ledgers' },
      { item: 'screws-glue', qty: 1, step: 'beams' },
      { item: 'ply-pine-3-4', qty: deckSheets.sheets, step: 'deck', for: `bed deck, ${sheets} panels` },
      { item: 'finish', qty: 1, step: 'deck', for: 'seal the deck' },
      { item: mat.id, qty: 1, step: 'mattresses', for: `cut from ${size(mat.id)} to ${bedSize}` },
      { item: 'sandbags', qty: 10, step: 'load-test', for: '500 lb on the bed' },
    ];

    // ---- cut list ----
    const row = (id: string) => g.parts.find((x) => x.id === id)!;
    const parts: PartRow[] = [
      { ...row('ledger'), group: 'Bed', step: 'ledgers' },
      { id: 'bed-beam', group: 'Bed', name: 'Bed beams', stock: STOCK.beam.name, item: 'lumber-2x4', step: 'beams', qty: n, size: fmtIn(lower.beamLen), len: lower.beamLen, note: 'On edge, across the van, pillar face to pillar face. Ends sit on the ledgers. Whatever is under the bed holds up the middle one.' },
      ...lower.deckPieces.map((dp, i) => ({
        id: 'bed-deck', group: 'Bed', name: `Deck, ${deckSheetName(i, sheets)} sheet`, stock: STOCK.deck.name, step: 'deck', qty: 1, size: `${fmtIn(lower.length)} x ${fmtIn(dp.d1 - dp.d0)}`,
        note: i === 0 ? `${notch > 0 ? `Notch ${fmtIn(notch)} deep around each wall pillar it reaches. ` : ''}Drill 1 1/2" vent holes on a 6" grid so the mattress breathes.` : `Meets the ${deckSheetName(i - 1, sheets)} sheet over a beam.`,
      })),
      { ...row('flare'), group: 'Bed', step: 'wall-panels' },
      { id: 'lower-mattress', group: 'Bed', name: 'Mattress', stock: 'foam', step: 'mattresses', qty: 1, size: `${bedSize} x ${fmtIn(p.lowerMattress)}`, note: `Cut from a ${size(mat.id)} mattress.` },
    ];

    // ---- checks ----
    const length = across ? lower.length : lower.depth;
    const width = across ? lower.depth : lower.length;
    const sitUp = H - lower.mattressTop;
    const overWells = zone.d1 > well.d0 && zone.d0 < well.d1;
    const wellGap = lower.ledger.bottom - well.h;
    const ahead = g.shell.length - zone.d1;
    const checks: Check[] = [
      {
        id: 'bedlen', label: 'Bed length', value: fmtIn(length), status: grade(length, 72, 70),
        detail: across ? 'Wall to wall at bed height, including both flares. You sleep across the van, so this is how tall you can be.' : 'Rear edge to front edge. You sleep front to back, so this is how tall you can be.',
      },
      { id: 'bedwidth', label: 'Bed width for two', value: fmtIn(width), status: grade(width, 52, 48), detail: 'Side to side for two adults. A full mattress is 54".' },
      { id: 'situp', label: 'Sit-up room', value: fmtIn(sitUp), status: grade(sitUp, 34, 30), detail: 'Mattress top to the ceiling.' },
      overWells
        ? { id: 'ledgerwell', label: 'Ledgers above the wheel wells', value: fmtIn(wellGap), status: grade(wellGap, 0.5, 0), detail: 'Ledger bottom to the top of the wheel well boxes. Raise the deck if they clash.' }
        : { id: 'ledgerwell', label: 'Ledgers above the wheel wells', value: 'clear', status: 'ok', detail: 'The bed does not reach the wheel wells.' },
      { id: 'ahead', label: 'Van ahead of the bed', value: fmtIn(ahead), status: grade(ahead, 36, 24), detail: 'Front edge of the bed to the seats. Room for the aisle and a galley.' },
      {
        id: 'mattress-bed', label: 'Mattress covers the bed', value: size(mat.id), status: mat.covers ? 'ok' : 'fail',
        detail: mat.covers ? `Bought ${size(mat.id)} and cut down to ${bedSize}.` : `No stock size covers ${bedSize}. Order custom-cut foam.`,
      },
      ctx.has('underbed')
        ? { id: 'midbeam', label: 'Middle beam held up', value: 'yes', status: 'ok', detail: 'Whatever is under the bed holds up the middle of the middle beam.' }
        : { id: 'midbeam', label: 'Middle beam held up', value: 'no', status: 'warn', detail: 'Nothing under the bed holds the middle beam. Add a leg at its center or pick something for under the bed.' },
    ];

    return {
      solids: b.out,
      anchors,
      anchorTypes: [
        { type: 'rivnut-m8', label: 'M8 rivnut', note: 'In a pillar, for a ledger bolt.', color: '--a-wall' },
        { type: 'wall', label: 'Ledger to pillar', note: 'One M8 bolt into a rivnut at every pillar. This is what holds the bed.', color: '--a-wall' },
        { type: 'beam-end', label: 'Beam to ledger', note: 'An A35 angle at each beam end, screwed into the ledger.', color: '--a-beam' },
      ],
      fixtures,
      loads: fixtures.map((f) => (f.fitting === 'usb-socket' ? { id: f.id, label: 'USB charging', watts: 10, hoursPerDay: 2 } : { id: f.id, label: 'Reading lights', watts: 3, hoursPerDay: 2 })),
      parts,
      bom,
      checks,
      extend: [
        {
          step: 'layout',
          how: [
            { text: `Tape the outline of the bed: ${fmtIn(lower.length)} across the van, ${fmtIn(p.zoneDepth)} deep, starting ${fmtIn(p.rearGap)} forward of the rear doors.`, show: ['mark-bed'], view: 'top' },
            across
              ? { text: 'You sleep across it with your heads on the driver side. The USB socket goes there between you, a reading light over each pillow.', show: ['@fixtures'], view: 'aisle' }
              : { text: 'You sleep front to back with your heads toward the cab. The USB socket and a reading light go on each wall at the head end.', show: ['@fixtures'], view: 'aisle' },
          ],
        },
      ],
      steps: [
        {
          id: 'ledgers', phase: 'close', order: 20, view: 'side', hours: 4, needs: ['rivnuts', 'rough-check'],
          tools: ['laser-level', 'miter-saw', 'drill', 'socket-set'],
          title: 'Bolt the bed ledgers to the pillars',
          why: 'The ledgers carry the whole bed. Both walls must be dead level with each other, or the bed rocks.',
          how: [
            { text: `Snap a level line on each wall at ${fmtIn(lower.ledger.top)}, using a laser or a water level across the van.`, show: ['ledger'] },
            `Cut two 2x4 ledgers ${fmtIn(p.zoneDepth)} long. Drill each one at the M8 rivnuts: ${ledgerBolts / 2} per wall.`,
            { text: 'Bolt them on edge against the pillar faces with fender washers. Snug, not crushed.', show: ['ledger', '@anchors:wall'] },
          ],
          check: 'A level across the van from ledger to ledger reads level at both ends.',
        },
        {
          id: 'beams', phase: 'furniture', order: 30, view: 'aisle', hours: 3, needs: ['floor-vinyl', 'wall-panels', 'ledgers', 'carcass', 'center-legs'],
          tools: ['miter-saw', 'drill', 'clamps'],
          title: `${numWord(n, true)} beams across the van`,
          how: [
            { text: `Cut ${numWord(n)} 2x4 beams ${fmtIn(lower.beamLen)} long, pillar face to pillar face less 1/8" at each end. Set them on edge on the ledgers.`, show: ['bed-beam'] },
            { text: `Rear one flush with the rear edge of the bed, front one flush with the front edge. Centers at ${lower.beams.map((bm) => fmtIn(center(bm))).join(', ')} from the rear doors, so the deck never spans more than ${fmtIn(DECK_SPAN)}.`, show: ['bed-beam'], view: 'top' },
            ctx.has('underbed') ? { text: `The middle beam, ${fmtIn(center(lower.middle))} from the rear doors, sits on whatever is under the bed. Screw it down.`, show: ['bed-beam'] } : 'The middle beam needs support at its center: nothing under the bed holds it.',
            { text: 'Fix each beam end to the ledger with an angle bracket.', show: ['@anchors:beam-end'] },
          ],
          check: 'A straightedge laid front to back touches every beam.',
        },
        {
          id: 'deck', phase: 'furniture', order: 40, view: 'aisle', hours: 3, needs: ['beams'],
          tools: ['track-saw', 'jigsaw', 'hole-saw', 'drill', 'impact-driver', 'sander'],
          title: 'Bed deck',
          how: [
            { text: sheets === 2 ? `Two sheets of 3/4" plywood that meet over the middle beam, ${fmtIn(lower.length)} wide.` : `${numWord(sheets, true)} sheets of 3/4" plywood that meet over beams, ${fmtIn(lower.length)} wide.`, show: ['bed-deck'] },
            ...(notch > 0 ? [`Notch them ${fmtIn(notch)} deep around each wall pillar they reach.`] : []),
            'Drill 1 1/2" vent holes on a 6" grid so the mattress breathes. Seal both faces.',
            'Screw down to the beams.',
          ],
        },
        {
          id: 'mattresses', phase: 'finish', order: 10, view: 'aisle', hours: 1, needs: ['deck'],
          tools: ['carving-knife', 'tape-measure'],
          title: 'Mattress',
          how: [{ text: `Cut a ${size(mat.id)} mattress to ${bedSize}. An electric carving knife cuts foam cleanly.`, show: ['lower-mattress'] }],
        },
        {
          id: 'load-test', phase: 'finish', order: 20, view: 'aisle', hours: 1, needs: ['mattresses'],
          tools: ['socket-set'],
          title: 'Load test with sandbags',
          how: [
            'Put 500 lb of sandbags on the bed, half of it in the middle. Leave it overnight.',
            { text: 'Check every ledger bolt and beam end. Retighten.', show: ['@anchors:wall', '@anchors:beam-end'] },
          ],
          check: 'Nothing moved, nothing creaks, the deck does not sag between beams.',
        },
      ],
      info: {
        'mark-bed': { name: 'Bed outline', note: 'Tape on the steel floor where the bed will stand.' },
        ledger: { name: 'Wall ledger', note: 'A 2x4 on edge, bolted to the pillars. The beam ends sit on it.', items: ['lumber-2x4', 'rivnut-m8'] },
        'bed-beam': { name: 'Bed beam', note: 'A 2x4 on edge across the van, its ends on the ledgers.', items: ['lumber-2x4', 'a35'] },
        'bed-deck': { name: 'Bed deck', note: '3/4" plywood, vent holes on a 6" grid.', items: ['ply-pine-3-4', 'finish'] },
      },
    };
  },
});
