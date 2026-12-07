import { boxes } from '../engine/geom';
import { liftMoving, screenAt, viewOf, type NamedBox, type View } from '../engine/sightline';
import { defineModule, type Check } from '../engine/types';
import { fmtIn } from '../model/format';

// ---- where the eyes are, for the sightline check ----
/** Head height above the mattress when sitting up: the 34" the `situp` check in model/derive.ts grades against (line 327). */
const SIT_UP_HEAD = 34;
/** Less than this and nobody sits up: the `situp` check's own warn line (derive.ts, 30"). */
const SIT_UP_LEAST = 30;
/** The eyes sit a little below the top of the head. */
const EYE_BELOW_HEAD = 4;
/** Eye height above the mattress lying with the head raised on a pillow. */
const LYING_EYE = 12;
/** How far in from the rear edge of the bed the head is, whether lying or sitting. */
const HEAD_IN = 12;
/** Eyes stay this far under whatever is overhead. */
const OVERHEAD_GAP = 3;

/** Parts that are the screen or hold it up: never in the way of it. */
const THE_TV = new Set(['tv', 'tv-mount', 'tv-pole', 'tv-backer']);
/** Soft things that open or push aside while you watch. Listed in the detail, never counted. */
const SOFT = new Set(['curtain']);
/** Part ids in plain words, for the detail. */
const NAMES: Record<string, string> = {
  curtain: 'the toilet curtain',
  'ac-grille': 'the AC unit',
  fan: 'the roof fan',
  'bunk-frame': 'the bunk',
  'bunk-deck': 'the bunk',
  'bunk-mattress': 'the bunk',
};
const plain = (part: string) => NAMES[part] ?? `the ${part.replace(/-/g, ' ')}`;
const joined = (words: string[]) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}` : words[0] ?? '');
const listOf = (parts: string[]) => {
  const words = [...new Set(parts.map(plain))];
  return { text: joined(words), many: words.length > 1 };
};

/** Catalog item and average draw per size. Watts are estimates for LED 12V sets (a 40" was measured at about 6.65 A by one reviewer while bright). */
const TV: Record<string, { item: string; mount: string; watts: number }> = {
  '24': { item: 'tv-12v', mount: 'tv-mount', watts: 25 },
  '32': { item: 'tv-12v-32', mount: 'tv-mount-large', watts: 40 },
  '40': { item: 'tv-12v-40', mount: 'tv-mount-large', watts: 60 },
};

/**
 * The metal that lowers the screen: a long-arm flip-down mount (Mount-It! MI-4225XL, 44 lb rated, a longer arm than the MI-4225).
 * It takes the place of the stock mount, so it is never bought on top of it. The rating is at least twice the
 * heaviest 40" listing (17.7 lb, the 40" SYLVOX item weight), as NFPA 1192 treats loads: 44 lb against 35.4 lb needed.
 * Printed parts never carry the TV.
 */
const DROP_MOUNT = 'tv-drop-mount';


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
    drop: { value: 0, min: 0, max: 16, source: 'design', label: 'Extra drop below the stock mount, inches', note: 'How much lower the screen hangs when down. Above 0 it takes a long-arm metal mount rated for the TV, and it lowers the headroom under the TV by the same amount.', step: 1 },
  },
  build: (ctx, v) => {
    const { g, p, solids } = ctx;
    const H = p.interiorHeight;
    const size = Number(v.size);
    const tv = TV[v.size] ?? TV['24'];
    const drop = Math.max(0, Number(v.drop ?? 0));
    const mountItem = drop > 0 ? DROP_MOUNT : tv.mount;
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
    // `drop` inches lower than the stock mount puts it; the arm reaches down to the top of the TV
    if (drop > 0) b.add('tv-pole', 'metal', -1, 1, H - 2 - drop, H - 1.5, at - 1, at + 1);
    b.add('tv', 'metal', -w / 2, w / 2, H - 2 - drop - h, H - 2 - drop, at - 0.75, at + 0.25);
    // it folds up forward, over the 2nd row, so it clears anything on the ceiling behind it; a longer arm swings it out further
    const fold = { d0: at - 1, d1: at + drop + h + 1 };
    const headroom = H - 2 - drop - h;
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
        { id: 'tv-head', label: 'Headroom under the TV when down', value: fmtIn(headroom), status: headroom >= 60 ? 'ok' : 'warn', detail: drop > 0 ? `Only while it is down, ${fmtIn(drop)} lower than the stock mount hangs it. Folded, it sits flat on the ceiling.` : 'Only while it is down. Folded, it sits flat on the ceiling.' },
      ],
      // The beds' neighbours (cabinets, AC, fan) are added after this module builds, so the view is judged once everything is in.
      settle: (all) => {
        if (!ctx.has('bed')) return {};
        const bunk = g.bunk;
        const hasBunk = all.solids.some((s) => s.part === 'bunk-mattress');
        const screen = screenAt(-w / 2, w / 2, H - 2 - drop - h, H - 2 - drop, at - 0.75);
        const seen = all.solids.filter((s) => !THE_TV.has(s.part) && s.kind !== 'mark' && s.kind !== 'deadener' && !s.layer);
        const ignored = [...new Set(seen.filter((s) => SOFT.has(s.part)).map((s) => s.part))];
        const solid: (NamedBox & { move?: boolean })[] = seen.filter((s) => !SOFT.has(s.part));
        // The bunk is down for anyone lying and up for anyone sitting up on the lower bed.
        const now = bunk.pos(ctx.t).deckTop;
        const down = hasBunk ? bunk.sleep.deckTop - now : 0;
        const up = hasBunk ? bunk.raised.deckTop - now : 0;
        const places = [
          { bed: 'lower bed', top: g.lower.mattressTop, half: g.lower.half, d0: g.zone.d0, ceiling: hasBunk ? bunk.raised.frameBottom : H },
          ...(hasBunk ? [{ bed: 'upper bunk', top: bunk.sleep.mattressTop, half: bunk.half, d0: bunk.d0, ceiling: H }] : []),
        ];
        const rows: { bed: string; pose: string; side: string; view: View }[] = [];
        const noSitUp: string[] = [];
        for (const pl of places) {
          const room = pl.ceiling - pl.top;
          for (const sit of [false, true]) {
            if (sit && room < SIT_UP_LEAST) { noSitUp.push(`${pl.bed} (${fmtIn(room)} of room)`); continue; }
            const eye = Math.min(sit ? SIT_UP_HEAD - EYE_BELOW_HEAD : LYING_EYE, room - OVERHEAD_GAP);
            const lift = pl.bed === 'lower bed' && sit ? up : down;
            const set = liftMoving(solid, lift);
            for (const [side, k] of [['left', -0.5], ['middle', 0], ['right', 0.5]] as const) {
              const head = { x: k * pl.half, h: pl.top + eye, d: pl.d0 + HEAD_IN };
              rows.push({ bed: pl.bed, pose: sit ? 'sitting up' : 'lying with the head raised', side, view: viewOf(head, screen, set) });
            }
          }
        }
        const hidden = rows.filter((r) => r.view.centre.length);
        const cut = rows.filter((r) => !r.view.centre.length && r.view.corners.length);
        // one sentence for each part, bed and pose, naming the sides it is seen from
        const said = new Map<string, string[]>();
        for (const r of [...hidden, ...cut]) {
          const centre = r.view.centre.length > 0;
          const { text, many } = listOf(centre ? r.view.centre : r.view.corners);
          const key = `${text} ${many ? 'hide' : 'hides'} ${centre ? 'the screen' : 'part of the screen'} from the @ of the ${r.bed}, ${r.pose}`;
          said.set(key, [...(said.get(key) ?? []), r.side]);
        }
        const status: Check['status'] = hidden.length ? 'fail' : cut.length ? 'warn' : 'ok';
        const detail = [
          said.size
            ? `${[...said].map(([key, sides]) => key.replace('@', joined(sides))).join('; ')}.`
            : `Nothing stands between the screen and the eyes at ${rows.length} places: left, middle and right of each bed, lying with the head raised and sitting up.`,
          ignored.length ? `Ignored because it opens or hangs soft: ${listOf(ignored).text}.` : '',
          noSitUp.length ? `Not checked sitting up on the ${noSitUp.join(' and the ')}.` : '',
        ].filter(Boolean).join(' ');
        const tvView: Check = {
          id: 'tv-view', label: 'Nothing blocks the TV from the beds', group: 'fit',
          value: hidden.length ? `blocked from ${hidden.length} of ${rows.length}` : cut.length ? `partly hidden from ${cut.length} of ${rows.length}` : 'clear',
          status, detail,
        };
        return { checks: [tvView] };
      },
      extend: [{ step: 'layout', how: [{ text: `Mark the TV mount on the ceiling, ${fmtIn(at)} forward of the rear doors, on the center line.${drop > 0 ? ` The long arm hangs the screen ${fmtIn(drop)} lower than the stock mount, so the TV top ends ${fmtIn(2 + drop)} under the ceiling.` : ''}`, show: ['tv-mount'], view: 'side' }] }],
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
            { text: drop > 0 ? 'Screw the long-arm flip-down mount (rated 44 lb, over twice the TV\'s weight) through the ceiling panel into the backer.' : 'Screw the flip-down mount through the ceiling panel into the backer.', show: ['tv-mount', 'tv-backer'] },
            ...(drop > 0 ? [{ text: `Set the arm so the top of the TV hangs ${fmtIn(2 + drop)} under the ceiling (${fmtIn(drop)} lower than the stock mount). The maker does not publish how far its arm drops the TV: measure it on the mount before drilling, and if it cannot reach this drop, stop and re-check the view.`, show: ['tv-pole', 'tv'] }] : []),
            { text: 'Connect the 12V lead, hang the TV, and set the mount so the screen faces the beds when down.', show: ['tv', 'tv-power'] },
            'Fold it up and engage the mount\'s own steel lock before driving. The lock holds the TV up, not anything printed.',
            ...(drop > 0 ? [
              'Optional 3D-printed parts, all in PETG or ASA (never PLA: it softens in a hot van). None of them carries or holds the TV; the metal mount and its steel lock do all of that.',
              'Rattle stops: two 2 x 2 x 1/2\" pads, glued to the ceiling panel behind the folded screen, that only stop the folded screen from rattling. They do not hold the TV up: the mount\'s steel lock, set before driving, does.',
              'Cable cover: a 1-1/2\" wide x 1\" deep half-round channel, printed in 6\" lengths, that clips over the 12V lead along the arm.',
            ] : []),
          ],
        },
      ],
      bom: [
        { item: tv.item, qty: 1, step: 'tv', for: `${size}" screen` },
        // a long-arm mount takes the place of the stock one: never both
        drop > 0 ? { item: mountItem, qty: 1, step: 'tv', for: `${fmtIn(drop)} drop` } : { item: mountItem, qty: 1, step: 'tv' },
      ],
      info: {
        tv: { name: `${size}" TV`, note: 'Shown dropped down, facing the beds.', items: [tv.item] },
        'tv-mount': { name: drop > 0 ? 'Long-arm flip-down ceiling mount' : 'Flip-down ceiling mount', note: size > 24 ? 'Rated for the TV\'s weight, with room to spare: it hangs over heads.' : undefined, items: [mountItem] },
        ...(drop > 0 ? { 'tv-pole': { name: 'Mount arm', note: `The metal arm of the long-arm mount, ${fmtIn(drop)} lower than the stock one. Printed parts are only rattle stops and a cable cover: none carries or holds the TV.` } } : {}),
        'tv-backer': { name: 'TV backer', note: '3/4" plywood bolted to a roof bow.', items: ['ply-birch-3-4'] },
      },
    };
  },
});
