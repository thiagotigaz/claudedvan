import { boxes, sheetsFor } from '../engine/geom';
import { defineModule, type Anchor, type BomLine, type Check, type Fixture, type How, type PartRow, type Status } from '../engine/types';
import { fmtIn, numWord } from '../model/format';
import { STOCK } from '../model/params';
import { GALLEY_PARTS } from './galley';

const grade = (v: number, ok: number, warn: number): Status => (v >= ok ? 'ok' : v >= warn ? 'warn' : 'fail');

/** Parts that live in the wall or ceiling build-up, or move with the bunk: never a reason to stop a cabinet. */
const NOT_IN_THE_WAY = new Set(['furring', 'backer', 'tv-backer', 'roof-bow', 'cabinet-rail']);
/** Shortest piece of cabinet worth building. */
const MIN_RUN = 10;
/** Widest flip-up door. */
const DOOR_MAX = 24;
const PLY_T = 0.5;

type Run = { d0: number; d1: number };

/**
 * Cabinets along the top of the walls, under the ceiling. Their back steps in with the wall
 * curve. They hang on a 1x3 rail at their bottom edge and screw up into the ceiling furring.
 */
export const OVERHEAD_CABINETS = defineModule({
  id: 'overhead-cabinets',
  slot: 'storage',
  name: 'Overhead cabinets',
  blurb: 'Plywood cabinets along the top of one or both walls, with flip-up doors or as open shelves with a lip. They hang from the wall furring and the ceiling strips, and stop short of the sliding door, the fan, the air conditioner and the TV.',
  requires: ['walls'],
  params: {
    walls: {
      kind: 'choice', value: 'both', label: 'Which walls',
      choices: [
        { id: 'both', label: 'Both walls' },
        { id: 'driver', label: 'Driver side' },
        { id: 'passenger', label: 'Passenger side' },
      ],
    },
    start: { value: 0, min: 0, source: 'design', label: 'Start, from the rear doors (0 = the front edge of the bed)', step: 1 },
    end: { value: 0, min: 0, source: 'design', label: 'End, from the rear doors (0 = 1" behind the bench)', step: 1 },
    depth: { value: 12, min: 6, max: 20, source: 'design', label: 'Depth out from the wall, at the bottom', step: 0.5 },
    height: { value: 14, min: 8, max: 24, source: 'design', label: 'Height, down from the ceiling', step: 0.5 },
    doors: {
      kind: 'choice', value: 'flip', label: 'Front',
      choices: [
        { id: 'flip', label: 'Flip-up doors with a latch' },
        { id: 'open', label: 'Open shelf with a lip' },
      ],
      note: 'Doors keep things in on a hard stop and look tidy. An open shelf is cheaper and lighter, and a bungee across it holds soft things.',
    },
    doorTop: { value: 61.5, min: 40, source: 'estimate', label: 'Top of the sliding door opening, above the finished floor', note: 'Ford lists a 63" opening on the Transit high roof, less about 1 1/2" of new floor. A ProMaster high roof is about 70". Measure it: a cabinet lower than this would hang in the door opening, so it stops at the door.', step: 0.5 },
  },
  build: (ctx, v) => {
    const { g, p } = ctx;
    const H = p.interiorHeight;
    const bottom = H - v.height;
    const sides = v.walls === 'both' ? [-1, 1] : v.walls === 'driver' ? [-1] : [1];
    const bed = !!ctx.has('bed');
    const start = v.start > 0 ? v.start : bed ? g.zone.d1 + 1 : 12;
    const end = Math.min(g.shell.length - 1, v.end > 0 ? v.end : g.shell.length - 1);
    /** inner face, out from the center line: plumb, set by the depth at the bottom */
    const inner = (s: number) => s * (g.halfAt(bottom) - v.depth);
    const sideName = (s: number) => (s < 0 ? 'driver' : 'passenger');
    const { slider } = g.shell;
    const intoDoor = bottom < v.doorTop + 1;

    const b = boxes('cabinets');
    b.as({ finish: 'cabinet-boxes' });
    const rail = boxes('furring');
    rail.as({ layer: 'wall' });
    const panels: [number, number][] = [];
    const parts: PartRow[] = [];
    const anchors: Anchor[] = [];
    const fixtures: Fixture[] = [];
    const stoppedFor = new Set<string>();
    const runs: { s: number; run: Run; doors: number }[] = [];
    let railCount = 0;

    for (const s of sides) {
      const xin = inner(s);
      // what hangs where this cabinet would go
      const blocked: (Run & { why: string })[] = [];
      if (s > 0 && intoDoor) blocked.push({ d0: slider.d0, d1: slider.d1, why: 'sliding door' });
      for (const q of ctx.solids) {
        if (q.layer || q.move || q.kind === 'mark' || NOT_IN_THE_WAY.has(q.part)) continue;
        if (q.h1 <= bottom - 0.5 || q.h0 >= H) continue;
        const reaches = s > 0 ? q.x1 > xin - 1 : q.x0 < xin + 1;
        if (!reaches) continue;
        blocked.push({ d0: q.d0 - 1, d1: q.d1 + 1, why: q.part });
      }
      let free: Run[] = [{ d0: start, d1: end }];
      for (const k of blocked) {
        const before = free.reduce((n, r) => n + r.d1 - r.d0, 0);
        free = free.flatMap((r) => (k.d1 <= r.d0 || k.d0 >= r.d1 ? [r] : [{ d0: r.d0, d1: k.d0 }, { d0: k.d1, d1: r.d1 }]));
        free = free.filter((r) => r.d1 - r.d0 > 0.01);
        if (free.reduce((n, r) => n + r.d1 - r.d0, 0) < before - 0.01) stoppedFor.add(k.why);
      }
      free = free.filter((r) => r.d1 - r.d0 >= MIN_RUN);

      // a 1x3 rail behind the bottom edge, unless a furring row is already there
      const rows = ctx.solids.filter((q) => q.part === 'furring' && q.layer === 'wall' && Math.sign(q.x0 + q.x1) === s && q.h0 >= bottom - 0.5 && q.h0 <= bottom + 4);
      for (const run of free) {
        const len = run.d1 - run.d0;
        const n = Math.max(1, Math.ceil(len / DOOR_MAX));
        runs.push({ s, run, doors: n });
        // the box, in slices that step in with the wall
        const slices = 3;
        for (let i = 0; i < slices; i++) {
          const h0 = bottom + (i * v.height) / slices;
          const h1 = bottom + ((i + 1) * v.height) / slices;
          const out = s * (g.halfAt(h1) - 0.125);
          if (Math.abs(out) - Math.abs(xin) < 1) continue;
          b.add('cabinet', 'ply', xin, out, h0, h1, run.d0, run.d1);
        }
        const backTop = g.halfAt(H) - Math.abs(xin);
        panels.push([len, v.depth], [len, Math.max(2, backTop)], [v.depth, v.height], [v.depth, v.height]);
        for (let j = 1; j < n; j++) panels.push([v.depth, v.height]);
        // the front: doors, drawn flipped up when open, or a lip
        if (v.doors === 'flip') {
          b.as({ finish: 'cabinet-fronts' });
          for (let j = 0; j < n; j++) {
            const q0 = run.d0 + (j * len) / n + 0.0625;
            const q1 = run.d0 + ((j + 1) * len) / n - 0.0625;
            if (ctx.open) b.add('cabinet-door', 'drawer', xin, xin - s * (v.height - 0.5), H - 1.25, H - 1.25 + PLY_T, q0, q1);
            else b.add('cabinet-door', 'drawer', xin, xin - s * PLY_T, bottom + 0.25, H - 0.25, q0, q1);
            panels.push([len / n, v.height - 0.5]);
          }
          b.as({ finish: 'cabinet-boxes' });
        } else {
          b.add('cabinet-lip', 'ply', xin, xin - s * PLY_T, bottom, bottom + 2.5, run.d0, run.d1);
          panels.push([len, 2.5]);
        }
        if (!rows.some((q) => q.d0 <= run.d0 + 1 && q.d1 >= run.d1 - 1)) {
          railCount++;
          const mid = bottom + STOCK.furring.w / 2;
          const pa = g.shell.pillarAt(mid);
          rail.add('cabinet-rail', 'lumber', s * (pa - STOCK.furring.t), s * pa, bottom, bottom + STOCK.furring.w, run.d0, run.d1);
          parts.push({ id: 'cabinet-rail', group: 'Overhead cabinets', name: `Cabinet rail, ${sideName(s)} side`, stock: STOCK.furring.name, item: 'pine-1x3', step: 'furring', qty: 1, size: fmtIn(len), len, note: 'A furring row at the bottom of the cabinet, bolted to every pillar it crosses.' });
          for (const d of g.shell.pillars.filter((d) => d >= run.d0 - 1 && d <= run.d1 + 1)) anchors.push({ type: 'cabinet-rivnut', step: 'rivnuts', x: s * pa, h: mid, d });
        }
        for (const d of g.shell.pillars.filter((d) => d > run.d0 && d < run.d1)) {
          anchors.push({ type: 'cabinet-fix', step: 'cabinets', x: s * (g.halfAt(H) - 1.5), h: H, d });
          anchors.push({ type: 'cabinet-fix', step: 'cabinets', x: s * (g.halfAt(bottom + 1.25) - 0.25), h: bottom + 1.25, d });
        }
      }
      // a light strip under the longest run
      const longest = free.reduce<Run | undefined>((a, r) => (!a || r.d1 - r.d0 > a.d1 - a.d0 ? r : a), undefined);
      if (longest) {
        const h = bottom + 2;
        fixtures.push({ id: `light-cab-${sideName(s)}`, label: `Light under the cabinets, ${sideName(s)} side`, note: 'An LED strip under the front edge.', system: 'dc', cable: 'wire-14-2', draw: { amps: 1, source: 'estimate', note: 'A few feet of 12V LED strip, about 12 W; no strip is named in the catalog.', drop: 10 }, step: 'layout', x: s * (g.halfAt(h) - 0.25), h, d: (longest.d0 + longest.d1) / 2 });
      }
    }

    // ---- checks ----
    const total = runs.reduce((n, r) => n + r.run.d1 - r.run.d0, 0);
    const doors = v.doors === 'flip' ? runs.reduce((n, r) => n + r.doors, 0) : 0;
    const edge = Math.abs(inner(1));
    const checks: Check[] = [
      {
        id: 'cab-length',
        label: 'Overhead cabinet length',
        value: fmtIn(total),
        status: total > 0 ? 'ok' : 'fail',
        detail: total > 0
          ? runs.map((r) => `${sideName(r.s)} side ${fmtIn(r.run.d0)} to ${fmtIn(r.run.d1)}`).join('; ') + `, about ${Math.round((total * v.depth * v.height * 0.8) / 1728 * 10) / 10} cu ft.`
          : 'No stretch of wall is free for a cabinet. Change the start and end, or the walls.',
      },
      {
        id: 'cab-head',
        label: 'Headroom under the cabinets, aisle edge',
        value: fmtIn(bottom),
        status: grade(bottom, 64, 58),
        detail: `The cabinet bottom is ${fmtIn(bottom)} above the floor, and its front edge is ${fmtIn(edge)} out from the center line. Most adults clear 64" walking past; below 58" you duck. A shallower or shorter cabinet raises it.`,
      },
    ];
    if (sides.includes(1)) {
      const atDoor = runs.some((r) => r.s > 0 && r.run.d1 > slider.d0 && r.run.d0 < slider.d1);
      checks.push({
        id: 'cab-slider',
        label: 'Cabinets and the sliding door',
        value: intoDoor ? 'stops at the door' : atDoor ? 'runs over the door' : 'clear',
        status: 'ok',
        detail: intoDoor
          ? `The cabinet bottom, ${fmtIn(bottom)}, is below the door opening top, ${fmtIn(v.doorTop)}, so the passenger side stops at ${fmtIn(slider.d0)}.`
          : `The cabinet bottom, ${fmtIn(bottom)}, is above the door opening top, ${fmtIn(v.doorTop)}, so it may run over the door. Measure the opening.`,
      });
    }
    const others = [...stoppedFor].filter((x) => x !== 'sliding door');
    if (others.length) checks.push({ id: 'cab-stops', label: 'Cabinets stop short of', value: others.join(', '), status: 'ok', detail: 'Each run ends 1" before anything that hangs in its way, and starts again after it.' });

    // the bunk: raised, its mattress must stay under the cabinets, or the cabinets must not reach over it
    if (ctx.solids.some((q) => q.part === 'bunk-deck')) {
      const { bunk } = g;
      const over = runs.filter((r) => r.run.d1 > bunk.d0 && r.run.d0 < bunk.d1 && Math.abs(inner(r.s)) < bunk.half);
      const room = bottom - bunk.raised.mattressTop;
      checks.push({
        id: 'cab-bunk',
        label: 'Raised bunk clears the cabinets',
        value: over.length ? fmtIn(room) : 'not over the bunk',
        status: over.length ? (room >= 0 ? 'ok' : 'fail') : 'ok',
        detail: over.length
          ? room >= 0
            ? `The raised bunk mattress tops out at ${fmtIn(bunk.raised.mattressTop)}, under the cabinets at ${fmtIn(bottom)}.`
            : `Raised, the bunk mattress reaches ${fmtIn(bunk.raised.mattressTop)} but the cabinets hang down to ${fmtIn(bottom)} over it. Start them at the front of the bed, ${fmtIn(g.zone.d1)}, or make them shorter.`
          : `The cabinets start at ${fmtIn(start)}, ahead of the bunk, which ends at ${fmtIn(bunk.d1)}.`,
      });
    }
    // over the galley: room to work under them
    const counters = ctx.solids.filter((q) => GALLEY_PARTS.has(q.part) && q.part !== 'faucet' && runs.some((r) => Math.sign(q.x0 + q.x1) === r.s && q.d1 > r.run.d0 && q.d0 < r.run.d1));
    if (counters.length) {
      const top = Math.max(...counters.map((q) => q.h1));
      checks.push({ id: 'cab-counter', label: 'Room over the galley counter', value: fmtIn(bottom - top), status: grade(bottom - top, 18, 14), detail: `From the counter or the stove on it, ${fmtIn(top)}, up to the cabinets. 18" is a kitchen standard.` });
    }
    // speakers the cabinets would cover
    const hidden = ctx.fixtures.filter((f) => f.system === 'spk' && f.h + 3 > bottom && runs.some((r) => Math.sign(f.x) === r.s && f.d > r.run.d0 - 3 && f.d < r.run.d1 + 3));
    if (hidden.length) {
      checks.push({ id: 'cab-speakers', label: 'Speakers behind the cabinets', value: hidden.map((f) => f.label.replace(/^Speaker, /, '')).join(', '), status: 'warn', detail: `They sit at ${fmtIn(hidden[0].h)}, behind the cabinets that start at ${fmtIn(bottom)}. Lower the speakers below ${fmtIn(bottom - 4)}, or mount them in the cabinet bottoms.` });
    }
    const unheld = runs.filter((r) => !g.shell.pillars.some((d) => d > r.run.d0 && d < r.run.d1));
    checks.push({
      id: 'cab-mount',
      label: 'Cabinets fastened to the van',
      value: unheld.length ? `${unheld.length} run without a roof bow` : 'rail and ceiling strips',
      status: unheld.length ? 'warn' : 'ok',
      detail: unheld.length
        ? 'A short run that crosses no roof bow has no ceiling strip above it. Hang it from the rail and a wall furring row only, and keep it light.'
        : `Each run hangs on ${railCount ? 'a 1x3 rail at its bottom edge' : 'a furring row at its bottom edge'} and screws up into the ceiling strip on every roof bow it crosses.`,
    });

    // ---- what to buy ----
    const sh = panels.length ? sheetsFor(panels) : { sheets: 0, split: false };
    const bom: BomLine[] = [];
    if (runs.length) {
      bom.push({ item: 'ply-birch-1-2', qty: sh.sheets, step: 'cabinets', for: `overhead cabinets, ${panels.length} panels` });
      bom.push({ item: 'screws-glue', qty: 1, step: 'cabinets', for: 'overhead cabinets' });
      bom.push({ item: 'edge-banding', qty: 1, step: 'cabinets', for: 'cabinet front edges' });
    }
    if (doors) {
      const doorLen = runs.reduce((n, r) => n + r.run.d1 - r.run.d0, 0);
      bom.push({ item: 'hinge-piano', qty: Math.ceil(doorLen / 48), step: 'cabinets', for: `cut to the ${doors} doors` });
      bom.push({ item: 'lid-stay', qty: Math.ceil(doors / 2), step: 'cabinets', for: `one per door, ${doors} doors` });
      bom.push({ item: 'push-latch', qty: doors, step: 'cabinets', for: 'cabinet doors' });
    }
    const rivnuts = anchors.filter((a) => a.type === 'cabinet-rivnut').length;
    if (railCount) {
      bom.push({ item: 'rivnut-m6', qty: 1, step: 'rivnuts', for: `${rivnuts} for the cabinet rails` });
      bom.push({ item: 'bolt-m6', qty: 1, step: 'furring', for: 'cabinet rails' });
    }
    if (runs.length) {
      parts.push({ id: 'cabinet', group: 'Overhead cabinets', name: 'Bottoms, tops, ends and dividers', stock: STOCK.bunkDeck.name, step: 'cabinets', qty: panels.length - (v.doors === 'flip' ? doors : runs.length), size: `${fmtIn(v.depth)} deep, ${fmtIn(v.height)} tall`, note: 'Make the end panels from a cardboard template of the wall curve.' });
      parts.push(v.doors === 'flip'
        ? { id: 'cabinet-door', group: 'Overhead cabinets', name: 'Flip-up doors', stock: STOCK.bunkDeck.name, step: 'cabinets', qty: doors, size: `up to ${fmtIn(DOOR_MAX)} x ${fmtIn(v.height - 0.5)}`, note: 'Piano hinge along the top, a lid stay and a push latch.' }
        : { id: 'cabinet-lip', group: 'Overhead cabinets', name: 'Front lips', stock: STOCK.bunkDeck.name, step: 'cabinets', qty: runs.length, size: `2 1/2" x each run`, note: 'Glued and screwed along the front of the bottom.' });
    }

    // ---- steps ----
    const front = v.doors === 'flip' ? 'cabinet-door' : 'cabinet-lip';
    const how: How[] = [
      { text: `Make a cardboard template of the wall curve from ${fmtIn(bottom)} up to the ceiling, ${fmtIn(v.depth)} out at the bottom. Cut the end panels and dividers from it in 1/2" birch.`, show: ['cabinet'] },
      { text: `Build each run as a box: bottom, top cleat, ends and a divider every ${fmtIn(DOOR_MAX)} or less, glued and screwed. No back: the wall panel is the back.`, show: ['cabinet'] },
      { text: `Lift it onto the rail at ${fmtIn(bottom)} and screw through the bottom into the rail, and up through the top cleat and the ceiling panel into the ceiling strip on each roof bow.`, show: ['cabinet', '@anchors:cabinet-fix'] },
      v.doors === 'flip'
        ? { text: `Hang ${numWord(doors)} flip-up doors on piano hinge along the top, a lid stay on each to hold it open, and a push-button latch so it stays shut on the road.`, show: [front] }
        : { text: 'Glue and screw a 2 1/2" lip along the front of the bottom, so nothing slides off. A bungee across holds soft things.', show: [front] },
    ];
    return {
      solids: [...rail.out, ...b.out],
      anchors,
      anchorTypes: [
        { type: 'cabinet-rivnut', label: 'M6 rivnut, cabinet rail', note: 'In a pillar, where the cabinet rail bolts on.', color: '--a-top' },
        { type: 'cabinet-fix', label: 'Cabinet to the van', note: 'Screws up into a ceiling strip and through the bottom into the rail.', color: '--a-top' },
      ],
      fixtures,
      parts,
      bom,
      checks,
      extend: railCount
        ? [
            { step: 'rivnuts', how: [{ text: `Set M6 rivnuts for the overhead cabinet rails at ${fmtIn(bottom + STOCK.furring.w / 2)}, one in every pillar they cross.`, show: ['@anchors:cabinet-rivnut'] }] },
            { step: 'furring', how: [{ text: `Bolt a 1x3 rail at ${fmtIn(bottom)} along each overhead cabinet, so the cabinet bottom has something solid behind the panel.`, show: ['cabinet-rail'] }] },
          ]
        : [],
      steps: runs.length
        ? [
            {
              id: 'cabinets', phase: 'furniture', order: 75, view: 'aisle', hours: 4 + 3 * runs.length, needs: ['wall-panels', 'ceiling-panels'],
              tools: ['track-saw', 'jigsaw', 'table-saw', 'clamps', 'drill', 'helper'],
              title: v.doors === 'flip' ? 'Overhead cabinets' : 'Overhead shelves',
              how,
              check: 'Hang on the front edge with your full weight. Nothing moves or creaks.',
            },
          ]
        : [],
      info: {
        cabinet: { name: 'Overhead cabinet', note: `1/2" birch plywood, ${fmtIn(v.depth)} deep, ${fmtIn(v.height)} tall, stepped to the wall curve.`, items: ['ply-birch-1-2'] },
        'cabinet-door': { name: 'Flip-up door', items: ['ply-birch-1-2', 'hinge-piano', 'lid-stay', 'push-latch'] },
        'cabinet-lip': { name: 'Shelf lip', items: ['ply-birch-1-2'] },
        'cabinet-rail': { name: 'Cabinet rail', note: '1x3 bolted to the pillars behind the wall panel.', items: ['pine-1x3', 'rivnut-m6', 'bolt-m6'] },
      },
    };
  },
});
