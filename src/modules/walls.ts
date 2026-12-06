import { boxes, SIDES, sheets } from '../engine/geom';
import { defineModule, type Anchor, type BomLine, type PartRow, type Surface } from '../engine/types';
import { STOCK, WELL_SIDE } from '../model/params';
import { fmtIn } from '../model/format';

/** Furring rows are never further apart than this, so 1/4" panels stay flat. */
const MAX_GAP = 16;

/**
 * Heights of the horizontal wall furring rows, bottom edge. A row near the floor, rows where
 * things fasten (the post tops), one just under the ceiling, and enough in between.
 */
export function furringRows(H: number, w: number, fixed: number[]): number[] {
  const rows = [1.5, H - w - 1.5, ...fixed].filter((h) => h >= 0 && h + w <= H - 1).sort((a, b) => a - b);
  const out: number[] = [];
  for (const h of rows) {
    const last = out[out.length - 1];
    if (last !== undefined && h - last < w + 2) continue;
    if (last !== undefined && h - last > MAX_GAP) {
      const n = Math.ceil((h - last) / MAX_GAP);
      for (let i = 1; i < n; i++) out.push(last + ((h - last) * i) / n);
    }
    out.push(h);
  }
  return out;
}

/**
 * Rivnuts in the pillars, insulation in the cavity, 1x3 furring, 1/4 plywood panels.
 * The same build-up on the ceiling.
 */
export const WALLS_PLY = defineModule({
  id: 'walls-ply',
  slot: 'walls',
  name: 'Furring and plywood panels',
  blurb: 'Insulation against the steel, 1x3 furring bolted to the pillars with rivnuts, 1/4" plywood panels. Pick the insulation and the ceiling finish.',
  params: {
    insulation: {
      kind: 'choice', value: 'thinsulate', label: 'Insulation',
      choices: [
        { id: 'thinsulate', label: '3M Thinsulate SM600L' },
        { id: 'wool', label: 'Havelock wool' },
      ],
      note: 'Thinsulate is clean and light. Wool is cheaper and handles moisture well, but sheds a little.',
    },
    ceiling: {
      kind: 'choice', value: 'ply', label: 'Ceiling finish',
      choices: [
        { id: 'ply', label: '1/4" plywood, painted' },
        { id: 'tg', label: 'Tongue and groove pine' },
      ],
    },
    panel: { value: 0.25, source: 'design', label: 'Panel thickness', step: 0.125 },
  },
  resolve: (v) => ({ wallBuild: STOCK.furring.t + v.panel, ceilingBuild: STOCK.furring.t + v.panel }),
  build: (ctx, v) => {
    const { g, p, has } = ctx;
    const { shell, well, zone, lower } = g;
    const L = shell.length;
    const H = p.interiorHeight;
    const f = STOCK.furring;
    const bed = has('bed');

    // ---- wall furring: horizontal rows, broken around the wheel wells and the bed ledger ----
    const fur = boxes('furring');
    fur.as({ layer: 'wall' });
    const parts: PartRow[] = [];
    let m6 = 0;
    const rivnuts: Anchor[] = [];
    const segs: { h: number; d0: number; d1: number }[] = [];
    const rows = furringRows(H, f.w, bed ? [p.postTop - f.w - 1] : []);
    for (const h of rows) {
      let spans: [number, number][] = [[0, L]];
      const cut = (a: number, b: number) => {
        spans = spans.flatMap(([s, e]) => (b <= s || a >= e ? [[s, e] as [number, number]] : [[s, a], [b, e]].filter(([x, y]) => y - x > 6) as [number, number][]));
      };
      if (h < well.h + 1) cut(well.d0, well.d1);
      if (bed && h + f.w > lower.flare.bottom && h < lower.flare.top) cut(zone.d0 - 1, zone.d1);
      for (const [d0, d1] of spans) segs.push({ h, d0, d1 });
    }
    for (const s of SIDES) {
      for (const sg of segs) {
        const mid = sg.h + f.w / 2;
        fur.add('furring', 'lumber', s * (g.halfAt(mid) + v.panel), s * shell.pillarAt(mid), sg.h, sg.h + f.w, sg.d0, sg.d1);
        for (const d of shell.pillars.filter((d) => d >= sg.d0 && d <= sg.d1)) {
          m6++;
          rivnuts.push({ type: 'rivnut', step: 'rivnuts', x: s * shell.pillarAt(mid), h: mid, d });
        }
      }
    }
    // ceiling strips run across the van on every roof bow, three rivnuts each
    fur.as({ layer: 'ceiling' });
    const ceilW = 2 * g.halfAt(H) - 1;
    for (const d of shell.pillars) {
      fur.add('furring', 'lumber', -ceilW / 2, ceilW / 2, H + v.panel, H + shell.ceilingBuild, Math.max(0, d - f.w / 2), d + f.w / 2);
      for (const x of [-ceilW / 2 + 4, 0, ceilW / 2 - 4]) {
        m6++;
        rivnuts.push({ type: 'rivnut', step: 'rivnuts', x, h: H + shell.ceilingBuild, d });
      }
    }
    // one cut-list row per distinct length, so the boards are packed from real cuts
    const byLen = new Map<number, number>();
    for (const sg of segs) {
      const len = Math.round((sg.d1 - sg.d0) * 8) / 8;
      byLen.set(len, (byLen.get(len) ?? 0) + 2);
    }
    for (const [len, qty] of [...byLen].sort((a, b) => b[0] - a[0])) {
      parts.push({ id: 'furring', group: 'Walls and ceiling', name: 'Wall furring', stock: f.name, item: 'pine-1x3', step: 'furring', qty, size: fmtIn(len), len, note: len > 96 ? 'Longer than a board: join two over a pillar.' : undefined });
    }
    parts.push({ id: 'furring', group: 'Walls and ceiling', name: 'Ceiling furring', stock: f.name, item: 'pine-1x3', step: 'furring', qty: shell.pillars.length, size: fmtIn(ceilW), len: ceilW, note: 'Across the van on each roof bow.' });

    // ---- deadener patches, one per bay between pillars ----
    const dead = boxes('deadener');
    dead.as({ layer: 'wall', until: 'insulate' });
    for (const s of SIDES) {
      for (let i = 0; i < shell.pillars.length; i++) {
        const a = shell.pillars[i] + shell.pillarW / 2;
        const b = (shell.pillars[i + 1] ?? L) - shell.pillarW / 2;
        if (b - a < 8) continue;
        const w = Math.min(14, b - a - 4);
        const c = (a + b) / 2;
        dead.add('deadener', 'deadener', s * (shell.skinAt(20) - 0.12), s * shell.skinAt(20), 10, 40, c - w / 2, c + w / 2);
      }
    }
    const wallSqft = dead.out.reduce((sum, q) => sum + (q.h1 - q.h0) * (q.d1 - q.d0), 0) / 144;

    // floor: patches on the flat panels between the ribs, about 60% of the floor, under the foam
    const steel = -g.floor.top;
    const floorDead = boxes('deadener');
    floorDead.as({ until: 'floor-insulate' });
    const PATCH = { w: 16, l: 18 };
    const half = p.widthLow / 2 - 3;
    for (let x = -half; x + PATCH.w <= half; x += PATCH.w + 4) {
      for (let d = 3; d + PATCH.l <= L - 2; d += PATCH.l + 6) {
        const onWell = Math.max(Math.abs(x), Math.abs(x + PATCH.w)) > well.x0 && d + PATCH.l > well.d0 && d < well.d1;
        if (!onWell) floorDead.add('deadener-floor', 'deadener', x, x + PATCH.w, steel, steel + 0.08, d, d + PATCH.l);
      }
    }
    const floorSqft = (floorDead.out.length * PATCH.w * PATCH.l) / 144;

    // wheel tubs: all of the top and the inboard face, the loudest panels in the van
    const tubDead = boxes('deadener');
    tubDead.as({ until: 'wells' });
    const tubX0 = well.x0 + WELL_SIDE;
    const tubX1 = shell.pillarAt(0);
    for (const s of SIDES) {
      tubDead.add('deadener-tub', 'deadener', s * tubX0, s * tubX1, well.tubTop, well.tubTop + 0.08, well.d0 + 1, well.d1 - 1);
      tubDead.add('deadener-tub', 'deadener', s * (tubX0 - 0.08), s * tubX0, steel, well.tubTop, well.d0 + 1, well.d1 - 1);
    }
    const tubSqft = (2 * ((tubX1 - tubX0) + (well.tubTop - steel)) * (well.d1 - well.d0 - 2)) / 144;
    const deadSqft = wallSqft + floorSqft + tubSqft;

    // ---- surfaces: insulation in the cavity, panels on the furring ----
    const surfaces: Surface[] = [];
    for (const side of SIDES) {
      surfaces.push({ part: 'insulation', kind: 'insul', step: 'insulate', side, h0: 0, h1: H, d0: 0, d1: L, offset: shell.wallBuild + shell.cavity - 0.8 });
      const panel = (h0: number, h1: number, d0: number, d1: number) => surfaces.push({ part: 'wall-panel', kind: 'panel', step: 'wall-panels', side, h0, h1, d0, d1, offset: 0, finish: 'walls' });
      if (bed) {
        panel(0, lower.flare.bottom, 0, zone.d1);
        panel(lower.flare.top, H, 0, zone.d1);
        panel(0, H, zone.d1, L);
      } else panel(0, H, 0, L);
    }
    surfaces.push({ part: 'insulation', kind: 'insul', step: 'insulate', side: 0, h0: 0, h1: 0, d0: 0, d1: L, offset: shell.ceilingBuild + 1.2 });
    surfaces.push({ part: 'ceiling-panel', kind: 'panel', step: 'ceiling-panels', side: 0, h0: 0, h1: 0, d0: 0, d1: L, offset: 0, finish: 'ceiling' });

    // ---- what to buy ----
    const wallArea = 2 * L * H + p.doorOpening * (H - 4); // both walls plus the rear doors
    const ceilArea = L * p.widthTop;
    const sqft = (wallArea + ceilArea) / 144;
    const bom: BomLine[] = [
      { item: 'kilmat', qty: Math.ceil(deadSqft / 36), step: 'deadener', for: `${Math.round(deadSqft)} sq ft: walls ${Math.round(wallSqft)}, floor ${Math.round(floorSqft)}, wheel tubs ${Math.round(tubSqft)}` },
      { item: 'rivnut-tool', qty: 1, step: 'rivnuts' },
      { item: 'rivnut-m6', qty: Math.ceil((m6 * 1.1) / 50), step: 'rivnuts', for: `${m6} for the furring plus spares` },
      { item: 'bolt-m6', qty: Math.ceil((m6 * 1.1) / 100), step: 'furring', for: `${m6} for the furring, plus M6 washers` },
      { item: 'ply-quarter', qty: sheets([[wallArea, 1]], 1.15) + (v.ceiling === 'ply' ? sheets([[ceilArea, 1]], 1.15) : 0), step: 'wall-panels', for: v.ceiling === 'ply' ? 'walls and ceiling' : 'walls' },
    ];
    if (v.insulation === 'thinsulate') {
      const ft = Math.ceil((sqft / 5) * 1.25); // 60" wide roll is 5 sq ft per foot, plus a quarter for waste and stuffing pillars
      bom.push({ item: 'thinsulate', qty: ft, step: 'insulate', for: `${Math.round(sqft)} sq ft of wall, doors and ceiling` });
      bom.push({ item: 'adhesive-90', qty: Math.ceil(ft / 11), step: 'insulate', for: 'Thinsulate to the steel' });
    } else {
      bom.push({ item: 'havelock-wool', qty: Math.ceil((sqft * 1.2) / 100), step: 'insulate', for: `${Math.round(sqft)} sq ft at about 100 sq ft a bag` });
    }
    if (v.ceiling === 'tg') bom.push({ item: 'tg-ceiling', qty: 1, step: 'ceiling-panels', for: `${Math.round(ceilArea / 144)} sq ft` });

    const insulName = v.insulation === 'thinsulate' ? 'Thinsulate' : 'Havelock wool';
    return {
      solids: [...fur.out, ...dead.out, ...floorDead.out, ...tubDead.out],
      anchors: rivnuts,
      anchorTypes: [{ type: 'rivnut', label: 'M6 rivnut', note: 'In a pillar or roof bow, where a furring strip bolts on.', color: '--a-top' }],
      surfaces,
      parts,
      bom,
      steps: [
        {
          id: 'deadener', phase: 'prep', order: 30, view: 'side', hours: 3, needs: ['clean'],
          title: 'Sound deadener on the walls, floor and wheel wells',
          why: 'Road noise comes in through the floor and the wheel tubs more than anywhere. Deadener only goes on bare steel, so it has to happen before the floor and the insulation.',
          how: [
            { text: 'Knock on each wall panel. Where it booms, roll on a patch of butyl deadener, about a third of the panel. More just adds weight. Do the rear doors too.', show: ['deadener'] },
            { text: `Floor: a ${PATCH.w}" x ${PATCH.l}" patch on each flat panel between the ribs, about 60% of the floor. Roll it hard into the valleys so no air stays under it.`, show: ['deadener-floor'] },
            { text: 'Wheel wells: cover the whole top and the inboard face of each steel wheel tub. They are the loudest panels in the van.', show: ['deadener-tub', 'wheel-tub'] },
            { text: 'Wipe the steel with isopropyl alcohol first, and warm the deadener with a heat gun on a cold day so it sticks.', show: ['deadener', 'deadener-floor', 'deadener-tub'] },
          ],
          check: 'Knock again: the panels thud instead of ringing.',
          tools: ['hard-roller', 'heat-gun', 'utility-knife'],
        },
        {
          id: 'rivnuts', phase: 'rough', order: 10, view: 'side', hours: 5, needs: ['layout', 'clean'],
          tools: ['drill', 'step-drill', 'rivnut-tool'],
          title: 'Rivnuts in every pillar',
          why: 'Every furring strip, ledger and pulley block bolts into one. They are much easier to set before insulation.',
          how: [
            { text: `Set an M6 rivnut wherever a furring row crosses a pillar (${m6} in this build) and in the roof bows for the ceiling strips.`, show: ['@anchors:rivnut'] },
            { text: 'Set the M8 rivnuts for anything structural, like bed ledgers, at the heights marked in the layout.', show: ['@anchors:rivnut-m8'] },
            { text: 'Drill with a step bit, paint the bare edge, let it dry, then set the rivnut.', show: ['@anchors:rivnut', '@anchors:rivnut-m8'] },
          ],
          check: 'Every rivnut holds a bolt torqued snug without spinning.',
        },
        {
          id: 'insulate', phase: 'rough', order: 20, view: 'side', hours: 10, needs: ['rivnuts', 'fan', 'deadener'],
          tools: ['utility-knife'],
          title: `${insulName} on the walls and ceiling`,
          how: [
            { text: v.insulation === 'thinsulate'
              ? 'Spray adhesive on the steel, press Thinsulate on with the scrim side facing in. Cut around every rivnut.'
              : 'Tuck wool into the wall cavities and hold it with a few strips of tape. Hold the ceiling wool with string between the bows.', show: ['insulation'] },
            { text: 'Stuff scraps into the hollow pillars.', show: ['pillar'] },
            { text: 'Leave the pillar faces bare: the furring sits on them.', show: ['pillar'] },
            { text: 'No plastic vapor barrier. The walls need to dry.', show: ['insulation'] },
          ],
        },
        {
          id: 'furring', phase: 'close', order: 10, view: 'side', hours: 6, needs: ['rough-check'],
          tools: ['miter-saw', 'drill', 'socket-set'],
          title: 'Furring on the walls and ceiling',
          how: [
            { text: `Bolt 1x3 furring to the rivnuts: ${rows.length} rows on each wall, and a strip across the ceiling on each of the ${shell.pillars.length} roof bows.`, show: ['furring'] },
            { text: 'Shim behind a strip where the pillars are not in line, so the panels go on flat.', show: ['furring', 'pillar'] },
            { text: 'Keep the wires behind the furring, never pinched under it.', show: ['furring', '@runs'] },
          ],
        },
        {
          id: 'wall-panels', phase: 'close', order: 30, view: 'aisle', hours: 10, needs: ['furring', 'ledgers'],
          tools: ['track-saw', 'jigsaw', 'drill', 'impact-driver'],
          title: 'Wall panels',
          how: [
            { text: 'Make each panel from a cardboard template.', show: ['wall-panel'] },
            { text: 'Mark every wire tail on the panel before it goes on, and drill a small hole to pull it through.', show: ['@fixtures'] },
            ...(bed ? [{ text: `Leave the panel open from ${fmtIn(lower.flare.bottom)} to ${fmtIn(lower.flare.top)} along the bed, so the ledgers and the bed sit in the recess.`, show: ['wall-panel', 'ledger'] }] : []),
            { text: 'Screw panels to the furring with trim-head screws.', show: ['wall-panel'] },
          ],
        },
        {
          id: 'ceiling-panels', phase: 'close', order: 40, view: 'aisle', hours: 8, needs: ['furring', 'block-backers'],
          tools: ['impact-driver', 'ladder', 'helper'],
          title: v.ceiling === 'ply' ? 'Ceiling panels' : 'Tongue and groove ceiling',
          how: [
            { text: 'Pull the light and fan wires through as each panel goes up.', show: ['ceiling-panel', 'fan-power'] },
            { text: 'Mark where the pulley backers are before covering them.', show: ['backer', 'ceiling-panel'] },
            { text: v.ceiling === 'ply' ? 'Two people and a T-brace hold a ceiling panel while you screw it.' : 'Start at one wall, blind-nail through the tongue into the furring.', show: ['ceiling-panel'] },
          ],
        },
      ],
      info: {
        furring: { name: '1x3 furring', note: 'Bolted to the pillars. The panels screw into it.', items: ['pine-1x3', 'rivnut-m6', 'bolt-m6'] },
        deadener: { name: 'Deadener patch', note: 'Butyl patch on the outer skin.', items: ['kilmat'] },
        'deadener-floor': { name: 'Floor deadener', note: 'Butyl patches on the floor steel between the ribs, under the foam.', items: ['kilmat'] },
        'deadener-tub': { name: 'Wheel tub deadener', note: 'Butyl over the top and inboard face of the steel wheel tub.', items: ['kilmat'] },
      },
    };
  },
});
