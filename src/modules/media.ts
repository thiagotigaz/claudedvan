import { boxes } from '../engine/geom';
import { defineModule } from '../engine/types';
import { fmtIn } from '../model/format';

/** Catalog item and average draw per size. Watts are estimates for LED 12V sets (a 40" was measured at about 6.65 A by one reviewer while bright). */
const TV: Record<string, { item: string; mount: string; watts: number }> = {
  '24': { item: 'tv-12v', mount: 'tv-mount', watts: 25 },
  '32': { item: 'tv-12v-32', mount: 'tv-mount-large', watts: 40 },
  '40': { item: 'tv-12v-40', mount: 'tv-mount-large', watts: 60 },
};

/** Fabric parts that move out of the way of a folding screen: listed in the detail, never counted as a clash. */
const SOFT = new Set(['curtain']);

/**
 * A TV on a flip-down ceiling mount, just behind the 2nd-row seats, facing the beds.
 * Folded flat against the ceiling while you walk under it.
 */
export const CEILING_TV = defineModule({
  id: 'ceiling-tv',
  slot: 'media',
  name: 'Flip-down ceiling TV',
  blurb: 'A 12V TV, 24", 32" or 40", on a ceiling mount behind the 2nd-row seats. It folds flat while you walk under it and drops down facing both beds. Power is pulled now; the mount bolts to a roof bow through a plywood backer.',
  params: {
    size: {
      kind: 'choice', value: '24', label: 'TV size, diagonal',
      choices: [{ id: '24', label: '24"' }, { id: '32', label: '32"' }, { id: '40', label: '40"' }],
      note: 'A bigger screen hangs lower when it is down and weighs more on the mount and the roof bow.',
    },
    gapToSeat: { value: 8, min: 2, source: 'design', label: 'Mount distance in front of the bench back', note: 'Leave room for heads in the 2nd row.', step: 0.5 },
  },
  build: (ctx, v) => {
    const { g, p, solids } = ctx;
    const H = p.interiorHeight;
    const size = Number(v.size);
    const tv = TV[v.size] ?? TV['24'];
    const w = size * 0.87; // a 16:9 screen is 0.87 of its diagonal wide and 0.49 tall
    const h = size * 0.49;
    const at = g.shell.length - v.gapToSeat;
    const bow = g.shell.pillars.reduce((a, c) => (Math.abs(c - at) < Math.abs(a - at) ? c : a));
    const backer = { d0: Math.min(at - 4, bow - 2), d1: Math.max(at + 4, bow + 2) };
    const b = boxes('tv-backer');
    b.as({ layer: 'ceiling' });
    b.add('tv-backer', 'ply', -6, 6, H + 0.25, H + g.shell.ceilingBuild, backer.d0, backer.d1);
    b.at('tv');
    b.as({});
    b.add('tv-mount', 'metal', -4, 4, H - 1.5, H, at - 3, at + 3);
    // drawn dropped down, screen facing the beds
    b.add('tv', 'metal', -w / 2, w / 2, H - 2 - h, H - 2, at - 0.75, at + 0.25);
    // it folds up forward, over the 2nd row, so it clears anything on the ceiling behind it
    const fold = { d0: at - 1, d1: at + h + 1 };
    const overlap = solids.filter((s) => s.h1 >= H - 3 && s.h0 <= H && s.d1 > fold.d0 && s.d0 < fold.d1 && s.x1 > -w / 2 && s.x0 < w / 2 && s.part !== 'furring');
    const clash = overlap.filter((s) => !SOFT.has(s.part));
    const soft = [...new Set(overlap.filter((s) => SOFT.has(s.part)).map((s) => s.part))];
    const softNote = soft.length ? ` It also folds over the ${soft.join(', ')}, which moves aside.` : '';
    const fromBed = ctx.has('bed') ? at - (g.zone.d0 + g.zone.d1) / 2 : 0;
    return {
      solids: b.out,
      loads: [{ id: 'tv', label: 'TV', watts: tv.watts, hoursPerDay: 2, step: 'tv' }],
      fixtures: [{ id: 'tv-power', label: 'TV power, 12V', note: 'A 12V TV runs straight off the battery, no inverter.', system: 'dc', cable: tv.watts >= 40 ? 'wire-10-2' : 'wire-14-2', draw: { amps: tv.watts / 12, source: 'estimate', note: `The ${size}" set's average watts at 12 V; one reviewer measured a 40" at about 6.65 A while bright, so the peak may be higher.`, drop: 3 }, step: 'layout', x: 5, h: H, d: at + 2 }],
      checks: [
        { id: 'tv-clear', label: 'TV folds up clear of the ceiling', value: clash.length ? 'blocked' : 'clear', status: clash.length ? 'fail' : 'ok', detail: clash.length ? `Folded up, the screen hits: ${[...new Set(clash.map((s) => s.part))].join(', ')}. Move the TV or the other part.${softNote}` : `Folded flat it covers ${fmtIn(fold.d0)} to ${fmtIn(fold.d1)} on the ceiling.${softNote}` },
        ...(ctx.has('bed') ? [{ id: 'tv-distance', label: 'TV distance from the beds', value: fmtIn(fromBed), status: (fromBed <= 120 ? 'ok' : 'warn') as 'ok' | 'warn', detail: `From the middle of the beds. A ${size}" screen is comfortable up to about ${fmtIn(size * 4)}.` }] : []),
        { id: 'tv-head', label: 'Headroom under the TV when down', value: fmtIn(H - 2 - h), status: H - 2 - h >= 60 ? 'ok' : 'warn', detail: 'Only while it is down. Folded, it sits flat on the ceiling.' },
      ],
      extend: [{ step: 'layout', how: [{ text: `Mark the TV mount on the ceiling, ${fmtIn(at)} forward of the rear doors, on the center line.`, show: ['tv-mount'], view: 'side' }] }],
      steps: [
        {
          id: 'tv-backer', phase: 'close', order: 16, view: 'side', hours: 1, needs: ['furring'],
          tools: ['track-saw', 'socket-set'],
          title: 'Backer for the TV mount',
          how: [{ text: `Bolt a 12" wide piece of 3/4" plywood to the roof bow ${fmtIn(bow)} forward of the doors, reaching to the mount position, into two M6 rivnuts. It sits in the furring layer.`, show: ['tv-backer'] }],
        },
        {
          id: 'tv', phase: 'finish', order: 45, view: 'aisle', hours: 2, needs: ['ceiling-panels', 'tv-backer', 'wires'],
          tools: ['drill', 'helper'],
          title: 'Hang the TV',
          how: [
            { text: 'Screw the flip-down mount through the ceiling panel into the backer.', show: ['tv-mount', 'tv-backer'] },
            { text: 'Connect the 12V lead, hang the TV, and set the mount so the screen faces the beds when down.', show: ['tv', 'tv-power'] },
            'Fold it up and lock it before driving.',
          ],
        },
      ],
      bom: [
        { item: tv.item, qty: 1, step: 'tv', for: `${size}" screen` },
        { item: tv.mount, qty: 1, step: 'tv' },
      ],
      info: {
        tv: { name: `${size}" TV`, note: 'Shown dropped down, facing the beds.', items: [tv.item] },
        'tv-mount': { name: 'Flip-down ceiling mount', note: size > 24 ? 'Rated for the TV\'s weight, with room to spare: it hangs over heads.' : undefined, items: [tv.mount] },
        'tv-backer': { name: 'TV backer', note: '3/4" plywood bolted to a roof bow.', items: ['ply-birch-3-4'] },
      },
    };
  },
});
