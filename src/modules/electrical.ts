import { boxes, runFeet } from '../engine/geom';
import { defineModule, type BomLine, type Ctx, type Fixture, type Pt, type Run, type Solid } from '../engine/types';
import { fmtIn } from '../model/format';
import { router } from './route';

/** Feet per roll or kit, for the cables this module buys. */
const ROLL: Record<string, number> = { 'wire-14-2': 100, 'wire-10-2': 100, 'wire-12-3': 100, 'wire-2awg': 25, 'wire-speaker': 100, 'cable-4awg': 25, 'wire-pv-10': 50 };

/**
 * Where the batteries, fuses and inverter go later. Driver side, behind the wheel well,
 * outboard of anything under the bed. Every run starts here.
 */
export function bayOf({ g, has }: Pick<Ctx, 'g' | 'has'>) {
  const x1 = -g.p.betweenWells / 2;
  const x0 = -g.p.widthLow / 2;
  const d0 = has('bed') ? g.post.rear.d1 + 0.5 : 4;
  const d1 = g.well.d0 - 0.5;
  const top = has('bed') ? g.lower.ledger.bottom - 1 : 16;
  const d = (d0 + d1) / 2;
  // wires leave the bay and climb inside the hollow pillar nearest to it, where nothing gets screwed
  const riser = g.shell.pillars.reduce((a, c) => (Math.abs(c - d) < Math.abs(a - d) ? c : a));
  return { x0, x1, d0, d1, top, center: [(x0 + x1) / 2, top / 2, d] as Pt, d, riser };
}

/** Route from the bay up into the wiring chase, along it, then to the fixture. */
export function wire(ctx: Ctx, chase: number, f: Pick<Fixture, 'x' | 'h' | 'd'>): Pt[] {
  const bay = bayOf(ctx);
  const H = ctx.p.interiorHeight;
  const r = router(ctx.g, H).start(-1, bay.top - 2, bay.d, bay.center).along(bay.riser).to(chase).along(f.d);
  const end: Pt = [f.x, f.h, f.d];
  if (f.h >= H - 1) return r.overTo(f.x).end(end);
  if (f.x < 0) return r.to(f.h).end(end);
  return r.across(f.h).end(end);
}

export const rolls = (item: string, ft: number) => Math.max(1, Math.ceil(ft / (ROLL[item] ?? 100)));

/**
 * Every 12V and 120V wire, pulled now as home runs from one electrical bay. Nothing is connected:
 * each run ends in a labeled tail. Sockets and lights go in after the panels.
 */
export const ELECTRICAL_STAR = defineModule({
  id: 'electrical-star',
  slot: 'electrical',
  name: 'Home runs from one bay',
  blurb: 'Every wire starts at one electrical bay behind the driver-side wheel well and runs alone to its socket, light or appliance. Easy to find, fuse and change. Uses more wire than chaining.',
  params: {
    chase: { value: 40, min: 20, source: 'design', label: 'Height of the wire chase on the driver wall', note: 'Wires run high, water runs low. Keep it above the bed.', step: 1 },
  },
  resolve: (v) => ({ wireChase: v.chase }),
  build: (ctx, v) => {
    const { g, p } = ctx;
    const bay = bayOf(ctx);
    const b = boxes('layout');
    b.add('bay', 'future', bay.x0, bay.x1, 0, bay.top, bay.d0, bay.d1);

    const targets = ctx.fixtures.filter((f) => (f.system === 'dc' || f.system === 'ac' || f.system === 'main') && f.cable);
    const runs: Run[] = targets.map((f) => ({
      id: `run-${f.id}`, system: f.system, label: f.label, from: 'Electrical bay', to: f.label, step: 'wires', item: f.cable!, pts: wire(ctx, v.chase, f),
    }));
    const starter: Fixture = { id: 'starter', label: 'To the starter battery', note: 'Continues under the bench to the driver seat base, for a DC-DC charger later.', system: 'main', step: 'layout', x: -(p.widthLow / 2 - 4), h: 4, d: g.shell.length + 4 };
    runs.push({
      id: 'run-main', system: 'main', label: 'Charging cable, 2 AWG pair', from: 'Electrical bay', to: starter.label, step: 'wires', item: 'wire-2awg',
      pts: router(g, p.interiorHeight).start(-1, bay.top - 2, bay.d, bay.center).along(bay.riser).to(v.chase - 2).along(g.shell.length).to(6).end([starter.x, starter.h, starter.d]),
    });

    // wire to buy, per cable
    const ft = new Map<string, number>();
    for (const r of runs) {
      ft.set(r.item, (ft.get(r.item) ?? 0) + runFeet(r));
    }
    const bom: BomLine[] = [...ft].map(([item, n]) => ({ item, qty: rolls(item, n), step: 'wires', for: `${n} ft in ${runs.filter((r) => r.item === item).length} runs` }));
    const total = [...ft.values()].reduce((s, n) => s + n, 0);
    bom.push(
      { item: 'split-loom', qty: Math.max(25, Math.ceil(total / 4)), step: 'wires', for: 'where wires pass through pillars' },
      { item: 'wire-labels', qty: 1, step: 'wires', for: 'both ends of every run' },
      { item: 'petg', qty: 3, step: 'wires', for: 'printed wire clips and socket bezels' },
    );
    const fittings = new Map<string, number>();
    for (const f of targets) if (f.fitting) fittings.set(f.fitting, (fittings.get(f.fitting) ?? 0) + 1);
    for (const [item, n] of fittings) bom.push({ item, qty: n, step: 'boxes', for: targets.filter((f) => f.fitting === item).map((f) => f.label).join(', ') });
    // what the instructions point at: both ends of every run, and every socket box
    const ends = ['bay', starter.id, ...targets.map((f) => f.id)];
    const sockets = targets.filter((f) => f.fitting).map((f) => f.id);

    return {
      solids: b.out,
      runs,
      fixtures: [starter],
      bom,
      extend: [{ step: 'layout', how: [{ text: `Tape the electrical bay on the driver side behind the wheel well: ${fmtIn(bay.x1 - bay.x0)} wide, ${fmtIn(bay.d1 - bay.d0)} long. Every wire starts here, and climbs inside the pillar ${fmtIn(bay.riser)} forward of the doors.`, show: ['bay'], view: 'top' }] }],
      steps: [
        {
          id: 'wires', phase: 'rough', order: 30, view: 'side', hours: 10, needs: ['insulate', 'rivnuts', 'fan'],
          title: 'Pull every wire',
          why: 'A wire pulled now costs a few dollars. After the panels go on it costs a weekend.',
          how: [
            { text: `${runs.length} runs, every one starting at the electrical bay. None of them gets connected yet.`, show: ['bay'] },
            { text: `From the bay, up inside the hollow pillar ${fmtIn(bay.riser)} from the rear doors, so no screw into the bed or a panel can reach them. Then along the chase at ${fmtIn(v.chase)} on the driver wall, and on to each socket, light and appliance. To the other wall over the ceiling, never under the floor.`, show: ['@runs:dc', '@runs:ac', '@runs:main'] },
            { text: 'Loom wherever a wire passes through a pillar hole, and a grommet in the hole.', show: ['pillar', '@runs:dc', '@runs:ac', '@runs:main'] },
            { text: 'Leave 3 ft of tail at both ends, coil it and tape it to the pillar.', show: ends },
            { text: 'Label both ends with the name in this list. Fix wires to the pillars with printed clips every 12".', show: ends },
            { text: 'Pull a spare string along the chase for whatever you forget.', show: ['run-main'] },
          ],
          check: 'Every run in the list has a labeled tail at both ends.',
          tools: ['Wire fish tape', 'Label maker', 'Step drill'],
        },
        {
          id: 'boxes', phase: 'close', order: 35, view: 'aisle', hours: 3, needs: ['wall-panels'],
          title: 'Cut the socket holes',
          how: [
            { text: 'Find each tail behind the panel from your photos and the small pilot hole.', show: ['@fixtures'] },
            { text: 'Cut the hole for each socket and outlet box, pull the tail through, and fit the box.', show: sockets },
            { text: 'Leave the sockets uninstalled until the electrical system goes in, or fit them now and leave them unconnected.', show: sockets },
          ],
        },
      ],
      info: {
        bay: { name: 'Electrical bay', note: 'Batteries, fuses and inverter go here later. Every wire starts here.' },
      },
    };
  },
});

/** Speaker wire from the bay, where a small amplifier can go later, to four speakers. */
export const SPEAKERS = defineModule({
  id: 'speakers-4',
  slot: 'audio',
  name: 'Four speakers and a subwoofer',
  blurb: 'A pair beside the bed, a pair over the aisle and a subwoofer under the bed, wired from the electrical bay. Speakers can be bought later. The wire cannot.',
  requires: ['electrical'],
  params: {
    height: { value: 66, source: 'design', label: 'Aisle speaker height', step: 1 },
    sub: { kind: 'choice', value: 'yes', label: 'Subwoofer', choices: [{ id: 'yes', label: 'Yes, under the bed' }, { id: 'no', label: 'No' }], note: 'A powered subwoofer needs a signal wire and its own 12V feed.' },
  },
  build: (ctx, v) => {
    const { g } = ctx;
    const bed = ctx.has('bed');
    const dBed = bed ? g.zone.d0 + 10 : 20;
    const dAisle = g.shell.length - 30;
    const hBed = bed ? (g.lower.mattressTop + g.bunk.sleep.frameBottom) / 2 : 44;
    const spots: Fixture[] = [-1, 1].flatMap((s) => [
      { id: `spk-bed-${s}`, label: `Speaker, bed, ${s < 0 ? 'driver' : 'passenger'} side`, system: 'spk' as const, cable: 'wire-speaker', step: 'layout', x: s * (g.halfAt(hBed) - 0.25), h: hBed, d: dBed },
      { id: `spk-aisle-${s}`, label: `Speaker, aisle, ${s < 0 ? 'driver' : 'passenger'} side`, system: 'spk' as const, cable: 'wire-speaker', step: 'layout', x: s * (g.halfAt(v.height) - 0.25), h: v.height, d: dAisle },
    ]);
    // subwoofer: passenger side under the bed, behind the wheel well, across from the electrical bay
    const solids: Solid[] = [];
    const power: Fixture[] = [];
    if (v.sub === 'yes') {
      const bay = bayOf(ctx);
      const sub = { x0: -bay.x1, x1: -bay.x0, d0: bay.d0, d1: Math.min(bay.d1, bay.d0 + 16), h: Math.min(14, bay.top) };
      const c = { x: (sub.x0 + sub.x1) / 2, d: (sub.d0 + sub.d1) / 2 };
      spots.push({ id: 'sub', label: 'Subwoofer signal', system: 'spk', cable: 'wire-speaker', step: 'layout', x: g.halfAt(sub.h) - 0.25, h: sub.h, d: c.d });
      power.push({ id: 'sub-power', label: 'Subwoofer 12V power', note: 'Fused at the bay. A remote-on wire can share the speaker cable.', system: 'dc', cable: 'wire-10-2', step: 'layout', x: g.halfAt(sub.h - 2) - 0.25, h: sub.h - 2, d: c.d + 2 });
      const box = boxes('speaker-wire');
      box.add('subwoofer', 'future', sub.x0, sub.x1, 0, sub.h - 1, sub.d0, sub.d1);
      solids.push(...box.out);
    }
    const runs: Run[] = spots.map((f) => ({ id: `run-${f.id}`, system: 'spk', label: f.label, from: 'Electrical bay', to: f.label, step: 'speaker-wire', item: 'wire-speaker', pts: wire(ctx, ctx.p.wireChase + 4, f) }));
    const ft = runs.reduce((s, r) => s + runFeet(r), 0);
    return {
      solids,
      fixtures: [...spots, ...power],
      loads: [{ id: 'audio', label: 'Speakers', watts: v.sub === 'yes' ? 30 : 10, hoursPerDay: 2, step: 'speaker-wire' }],
      runs,
      bom: [
        { item: 'wire-speaker', qty: rolls('wire-speaker', ft), step: 'speaker-wire', for: `${ft} ft in ${runs.length} runs` },
        { item: 'speakers', qty: 2, step: 'speaker-wire', later: true, for: 'two pairs' },
        ...(v.sub === 'yes' ? [{ item: 'subwoofer', qty: 1, step: 'speaker-wire', later: true }] : []),
      ],
      info: { subwoofer: { name: 'Subwoofer', note: 'Under the bed, passenger side. Bought later; its wires go in now.', items: ['subwoofer'] } },
      steps: [
        {
          id: 'speaker-wire', phase: 'rough', order: 40, view: 'side', hours: 2, needs: ['insulate'],
          title: 'Speaker wire',
          how: [
            { text: `${runs.length} runs from the electrical bay, beside the power wires but not bundled with them, to stop hum.`, show: ['@runs:spk'] },
            ...(v.sub === 'yes' ? [{ text: 'For the subwoofer under the bed: the signal pair, plus a 10/2 power feed pulled with the other 12V wires.', show: ['subwoofer', 'sub', 'sub-power'] }] : []),
            { text: 'At each speaker spot, glue a printed ring to the pillar or a plywood backer between pillars so the panel has something to hold the speaker.', show: spots.map((f) => f.id) },
            { text: 'Label both ends: which speaker, which side, + and −.', show: ['bay', ...spots.map((f) => f.id)] },
          ],
        },
      ],
    };
  },
});
