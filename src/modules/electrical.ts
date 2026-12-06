import { boxes, runFeet } from '../engine/geom';
import { defineModule, type BomLine, type Ctx, type Fixture, type Pt, type Run, type Solid } from '../engine/types';
import { fmtIn } from '../model/format';
import type { Params } from '../model/params';
import { router, sideName } from './route';

/** Feet per roll or kit, for the cables this module buys. */
const ROLL: Record<string, number> = { 'wire-14-2': 100, 'wire-10-2': 100, 'wire-12-3': 100, 'wire-2awg': 25, 'wire-speaker': 100, 'cable-4awg': 25, 'wire-pv-10': 50 };

/**
 * Where the batteries, fuses and inverter go later. Behind a rear wheel well, outboard of
 * anything under the bed, on the side `p.baySide` picks (driver by default). Every run starts here.
 */
export function bayOf({ g, has, solids }: Pick<Ctx, 'g' | 'has'> & Partial<Pick<Ctx, 'solids'>>) {
  const side = g.p.baySide > 0 ? 1 : -1;
  const [x0, x1] = side < 0 ? [-g.p.widthLow / 2, -g.p.betweenWells / 2] : [g.p.betweenWells / 2, g.p.widthLow / 2];
  const d0 = has('bed') ? g.post.rear.d1 + 0.5 : 4;
  // it ends at the wheel well, or sooner where a water tank over the well reaches back past it
  const tanks = (solids ?? []).filter((s) => s.part.startsWith('tank-') && Math.sign(s.x0 + s.x1) === side);
  const d1 = Math.min(g.well.d0, ...tanks.map((s) => s.d0)) - 0.5;
  const top = has('bed') ? g.lower.ledger.bottom - 1 : 16;
  const d = (d0 + d1) / 2;
  // wires leave the bay and climb inside the hollow pillar nearest to it, where nothing gets screwed
  const riser = g.shell.pillars.reduce((a, c) => (Math.abs(c - d) < Math.abs(a - d) ? c : a));
  return { side, x0, x1, d0, d1, top, center: [(x0 + x1) / 2, top / 2, d] as Pt, d, riser };
}

/** The walls the wire chase runs on: -1 driver, 1 passenger. */
export const chaseWalls = (p: Pick<Params, 'chaseSide'>): number[] => (p.chaseSide === 0 ? [-1, 1] : [p.chaseSide > 0 ? 1 : -1]);

/**
 * Route from the bay up its riser pillar into the wiring chase, along it, then to the fixture.
 * The run follows the chase on the fixture's own wall when there is one there. Getting to the
 * other wall, it goes up and over the ceiling, never under the floor: at the riser when the chase
 * is on the far wall, or at the fixture when the fixture is across from the chase. Along the
 * passenger wall it goes over the sliding door opening, never through it.
 */
export function wire(ctx: Ctx, chase: number, f: Pick<Fixture, 'x' | 'h' | 'd'>): Pt[] {
  const bay = bayOf(ctx);
  const H = ctx.p.interiorHeight;
  const walls = chaseWalls(ctx.p);
  const ceiling = f.h >= H - 1;
  const wall = f.x === 0 ? bay.side : Math.sign(f.x);
  const pick = (want: number) => (walls.includes(want) ? want : walls.includes(bay.side) ? bay.side : walls[0]);
  const chaseWall = pick(ceiling ? bay.side : wall);
  const r = router(ctx.g, H, { overDoor: true }).start(bay.side, bay.top - 2, bay.d, bay.center).along(bay.riser);
  if (chaseWall === bay.side) r.to(chase);
  else r.across(chase);
  r.along(f.d);
  const end: Pt = [f.x, f.h, f.d];
  if (ceiling) return r.overTo(f.x).end(end);
  if (wall === chaseWall) return r.to(f.h).end(end);
  return r.across(f.h).end(end);
}

/** Words for where the chase runs, for the instructions. */
export const chaseWords = (p: Pick<Params, 'chaseSide'>) => (p.chaseSide === 0 ? 'on both walls' : `on the ${sideName(p.chaseSide)} wall`);

export const rolls = (item: string, ft: number) => Math.max(1, Math.ceil(ft / (ROLL[item] ?? 100)));

/**
 * Every 12V and 120V wire, pulled now as home runs from one electrical bay. Nothing is connected:
 * each run ends in a labeled tail. Sockets and lights go in after the panels.
 */
export const ELECTRICAL_STAR = defineModule({
  id: 'electrical-star',
  slot: 'electrical',
  name: 'Home runs from one bay',
  blurb: 'Every wire starts at one electrical bay behind a rear wheel well and runs alone to its socket, light or appliance. Easy to find, fuse and change. Uses more wire than chaining.',
  params: {
    side: {
      kind: 'choice', value: 'driver', label: 'Electrical bay side',
      choices: [{ id: 'driver', label: 'Driver side, behind the wheel well' }, { id: 'passenger', label: 'Passenger side, behind the wheel well' }],
      note: 'Put it on the side with the most power-hungry things, or across from the water tank.',
    },
    chaseWall: {
      kind: 'choice', value: 'bay', label: 'Wire chase on',
      choices: [{ id: 'bay', label: 'The same wall as the bay' }, { id: 'other', label: 'The other wall' }, { id: 'both', label: 'Both walls' }],
      note: 'A wire to the other wall crosses over the ceiling. With a chase on both walls it crosses once, next to the bay.',
    },
    chase: { value: 40, min: 20, source: 'design', label: 'Height of the wire chase', note: 'Wires run high, water runs low. Keep it above the bed.', step: 1 },
  },
  resolve: (v) => {
    const baySide = v.side === 'passenger' ? 1 : -1;
    return { wireChase: v.chase, baySide, chaseSide: v.chaseWall === 'both' ? 0 : v.chaseWall === 'other' ? -baySide : baySide };
  },
  build: (ctx, v) => {
    const { g, p } = ctx;
    const bay = bayOf(ctx);
    const baySide = sideName(bay.side);
    const b = boxes('layout');
    b.add('bay', 'future', bay.x0, bay.x1, 0, bay.top, bay.d0, bay.d1);

    const targets = ctx.fixtures.filter((f) => (f.system === 'dc' || f.system === 'ac' || f.system === 'main') && f.cable);
    const runs: Run[] = targets.map((f) => ({
      id: `run-${f.id}`, system: f.system, label: f.label, from: 'Electrical bay', to: f.label, step: 'wires', item: f.cable!, pts: wire(ctx, v.chase, f),
    }));
    const starter: Fixture = { id: 'starter', label: 'To the starter battery', note: 'Continues under the bench to the driver seat base, for a DC-DC charger later.', system: 'main', step: 'layout', x: -(p.widthLow / 2 - 4), h: 4, d: g.shell.length + 4 };
    runs.push({
      id: 'run-main', system: 'main', label: 'Charging cable, 2 AWG pair', from: 'Electrical bay', to: starter.label, step: 'wires', item: 'wire-2awg',
      pts: [...wire(ctx, v.chase - 2, { x: -(g.halfAt(6) - 0.25), h: 6, d: g.shell.length }).slice(0, -1), [starter.x, starter.h, starter.d]],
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
      extend: [{ step: 'layout', how: [{ text: `Tape the electrical bay on the ${baySide} side behind the wheel well: ${fmtIn(bay.x1 - bay.x0)} wide, ${fmtIn(bay.d1 - bay.d0)} long. Every wire starts here, and climbs inside the pillar ${fmtIn(bay.riser)} forward of the doors.`, show: ['bay'], view: 'top' }] }],
      steps: [
        {
          id: 'wires', phase: 'rough', order: 30, view: 'side', hours: 10, needs: ['insulate', 'rivnuts', 'fan'],
          title: 'Pull every wire',
          why: 'A wire pulled now costs a few dollars. After the panels go on it costs a weekend.',
          how: [
            { text: `${runs.length} runs, every one starting at the electrical bay. None of them gets connected yet.`, show: ['bay'] },
            { text: `From the bay, up inside the hollow pillar ${fmtIn(bay.riser)} from the rear doors, so no screw into the bed or a panel can reach them. Then along the chase at ${fmtIn(v.chase)} ${chaseWords(p)}, and on to each socket, light and appliance. To the other wall over the ceiling, never under the floor${chaseWalls(p).includes(1) ? ', and over the sliding door opening, never through it' : ''}.`, show: ['@runs:dc', '@runs:ac', '@runs:main'] },
            { text: 'Loom wherever a wire passes through a pillar hole, and a grommet in the hole.', show: ['pillar', '@runs:dc', '@runs:ac', '@runs:main'] },
            { text: 'Leave 3 ft of tail at both ends, coil it and tape it to the pillar.', show: ends },
            { text: 'Label both ends with the name in this list. Fix wires to the pillars with printed clips every 12".', show: ends },
            { text: 'Pull a spare string along the chase for whatever you forget.', show: ['run-main'] },
          ],
          check: 'Every run in the list has a labeled tail at both ends.',
          tools: ['drill', 'step-drill', 'fish-tape', 'label-maker', 'wire-stripper'],
        },
        {
          id: 'boxes', phase: 'close', order: 35, view: 'aisle', hours: 3, needs: ['wall-panels'],
          tools: ['jigsaw', 'drill'],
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

/** Where four speakers and a subwoofer go, and the wire from the bay to each: shared by both audio options. */
function speakerPlan(ctx: Ctx, height: number, withSub: boolean) {
  const { g } = ctx;
  const bed = ctx.has('bed');
  const dBed = bed ? g.zone.d0 + 10 : 20;
  const dAisle = g.shell.length - 30;
  const hBed = bed ? (g.lower.mattressTop + g.bunk.sleep.frameBottom) / 2 : 44;
  const spots: Fixture[] = [-1, 1].flatMap((s) => [
    { id: `spk-bed-${s}`, label: `Speaker, bed, ${s < 0 ? 'driver' : 'passenger'} side`, system: 'spk' as const, cable: 'wire-speaker', step: 'layout', x: s * (g.halfAt(hBed) - 0.25), h: hBed, d: dBed },
    { id: `spk-aisle-${s}`, label: `Speaker, aisle, ${s < 0 ? 'driver' : 'passenger'} side`, system: 'spk' as const, cable: 'wire-speaker', step: 'layout', x: s * (g.halfAt(height) - 0.25), h: height, d: dAisle },
  ]);
  // subwoofer: under the bed, behind the wheel well, across from the electrical bay
  const solids: Solid[] = [];
  const bay = bayOf(ctx);
  const subSide = -bay.side;
  const sub = { x0: -bay.x1, x1: -bay.x0, d0: bay.d0, d1: Math.min(bay.d1, bay.d0 + 16), h: Math.min(14, bay.top) };
  const subAt = { x: subSide * (g.halfAt(sub.h) - 0.25), d: (sub.d0 + sub.d1) / 2 };
  if (withSub) {
    spots.push({ id: 'sub', label: 'Subwoofer signal', system: 'spk', cable: 'wire-speaker', step: 'layout', x: subAt.x, h: sub.h, d: subAt.d });
    const box = boxes('speaker-wire');
    box.add('subwoofer', 'future', sub.x0, sub.x1, 0, sub.h - 1, sub.d0, sub.d1);
    solids.push(...box.out);
  }
  const runs: Run[] = spots.map((f) => ({ id: `run-${f.id}`, system: 'spk', label: f.label, from: 'Electrical bay', to: f.label, step: 'speaker-wire', item: 'wire-speaker', pts: wire(ctx, ctx.p.wireChase + 4, f) }));
  return { spots, solids, runs, sub, subSide, subAt, ft: runs.reduce((s, r) => s + runFeet(r), 0) };
}

const SPK_HEIGHT = { value: 66, source: 'design' as const, label: 'Aisle speaker height', step: 1 };

/** Speaker wire from the bay, where a small amplifier can go later, to four speakers. */
export const SPEAKERS = defineModule({
  id: 'speakers-4',
  slot: 'audio',
  name: 'Four speakers and a subwoofer',
  blurb: 'A pair beside the bed, a pair over the aisle and a subwoofer under the bed, wired from the electrical bay. Speakers can be bought later. The wire cannot.',
  requires: ['electrical'],
  params: {
    height: SPK_HEIGHT,
    sub: { kind: 'choice', value: 'yes', label: 'Subwoofer', choices: [{ id: 'yes', label: 'Yes, under the bed' }, { id: 'no', label: 'No' }], note: 'A powered subwoofer needs a signal wire and its own 12V feed.' },
  },
  build: (ctx, v) => {
    const { g } = ctx;
    const { spots, solids, runs, sub, subSide, subAt, ft } = speakerPlan(ctx, v.height, v.sub === 'yes');
    const power: Fixture[] = v.sub === 'yes'
      ? [{ id: 'sub-power', label: 'Subwoofer 12V power', note: 'Fused at the bay. A remote-on wire can share the speaker cable.', system: 'dc', cable: 'wire-10-2', draw: { amps: 10, source: 'estimate', note: 'A compact powered 8in subwoofer at full volume; the catalog row names no model and gives no current.', drop: 3 }, step: 'layout', x: subSide * (g.halfAt(sub.h - 2) - 0.25), h: sub.h - 2, d: subAt.d + 2 }]
      : [];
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
      info: { subwoofer: { name: 'Subwoofer', note: `Under the bed, ${sideName(subSide)} side. Bought later; its wires go in now.`, items: ['subwoofer'] } },
      steps: [
        {
          id: 'speaker-wire', phase: 'rough', order: 40, view: 'side', hours: 2, needs: ['insulate'],
          tools: ['wire-stripper', 'label-maker'],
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

/** Amplifier and DSP size along the van, tall, out from the wall, inches (a compact 5-channel class D). */
const AMP: [number, number, number] = [10, 2.25, 7];

/**
 * A whole sound system on the house battery: a head unit (or the van's radio), a DSP amplifier in
 * the electrical bay driving four speakers and a passive subwoofer, tuned for where you sit.
 */
export const SOUND_SYSTEM = defineModule({
  id: 'sound-dsp',
  slot: 'audio',
  name: 'Full sound system with a DSP amplifier',
  blurb: 'A marine Bluetooth head unit on the house battery, a 5-channel DSP amplifier in the electrical bay, four marine speakers and a 10" subwoofer in a sealed box under the bed, tuned for the bed and the bench. Or feed it from the van\'s own radio.',
  requires: ['electrical'],
  params: {
    height: SPK_HEIGHT,
    source: {
      kind: 'choice', value: 'marine', label: 'What plays the music',
      choices: [{ id: 'marine', label: 'Marine Bluetooth head unit, house battery' }, { id: 'factory', label: 'The van\'s own radio' }],
      note: 'A head unit on the house battery plays with the engine off. The van\'s radio needs the key on, and its speaker wires feed the amplifier\'s speaker-level inputs.',
    },
    headHeight: { value: 48, min: 20, source: 'design', label: 'Head unit height', step: 1, note: 'On the wall over the aisle, where you reach it from the bench and the bed.' },
  },
  build: (ctx, v) => {
    const { g } = ctx;
    const L = g.shell.length;
    const { spots, solids, runs, ft } = speakerPlan(ctx, v.height, true);
    const marine = v.source === 'marine';
    const head: Fixture = marine
      ? { id: 'head-unit', label: 'Head unit', note: 'Fused 12V, ground and the remote-on wire from the bay, plus the line-out cable to the amplifier.', system: 'dc', cable: 'wire-14-2', draw: { amps: 5, source: 'estimate', note: 'A marine stereo with its built-in amplifier at volume; the catalog row gives no current.', drop: 3 }, step: 'layout', x: -(g.halfAt(v.headHeight) - 0.25), h: v.headHeight, d: L - 18 }
      : { id: 'head-unit', label: 'Van radio speaker wires', note: 'Tapped behind the driver seat; they feed the amplifier\'s speaker-level inputs.', system: 'spk', cable: 'wire-speaker', step: 'layout', x: -(ctx.p.widthLow / 2 - 4), h: 6, d: L + 4 };
    const signal: Run = { id: 'run-head-signal', system: 'spk', label: marine ? 'Line out, head unit to amplifier' : 'Van radio to amplifier', from: 'Electrical bay', to: head.label, step: 'speaker-wire', item: marine ? 'rca-cable' : 'wire-speaker', pts: wire(ctx, ctx.p.wireChase + 4, head) };
    const sigFt = runFeet(signal);
    return {
      solids,
      fixtures: [...spots, head],
      runs: [...runs, signal],
      bay: [{ part: 'amp', label: 'DSP amplifier, 5 channels', step: 'sound', size: AMP }],
      loads: [{ id: 'audio', label: 'Sound system', watts: marine ? 55 : 45, hoursPerDay: 3, step: 'sound' }],
      checks: [
        {
          id: 'sound-source', group: 'electrical', label: 'Music with the engine off', value: marine ? 'yes' : 'key on only', status: marine ? 'ok' : 'warn',
          detail: marine
            ? 'The head unit and amplifier run on the house battery; the amplifier\'s remote wire turns it off with the head unit.'
            : 'The van\'s radio needs the key on, and Ford\'s battery saver cuts it after a while. For music in camp, pick the marine head unit.',
        },
      ],
      bom: [
        { item: 'wire-speaker', qty: rolls('wire-speaker', ft + (marine ? 0 : sigFt)), step: 'speaker-wire', for: `${Math.round(ft + (marine ? 0 : sigFt))} ft in ${runs.length + (marine ? 0 : 1)} runs` },
        ...(marine ? [{ item: 'rca-cable', qty: 1, step: 'speaker-wire', for: `${sigFt} ft, head unit to amplifier` }] : []),
        { item: 'amp-kit-8awg', qty: 1, step: 'speaker-wire', for: 'amplifier power, ground, fuse and remote wire' },
        { item: 'speakers', qty: 2, step: 'sound', for: 'two pairs' },
        { item: 'sub-10-sealed', qty: 1, step: 'sound' },
        { item: 'dsp-amp', qty: 1, step: 'sound' },
        ...(marine ? [{ item: 'head-unit-marine', qty: 1, step: 'sound' }] : []),
      ],
      info: {
        subwoofer: { name: 'Subwoofer', note: 'A 10" driver in a sealed box, passive, driven by the amplifier\'s fifth channel.', items: ['sub-10-sealed'] },
        amp: { name: 'DSP amplifier', note: 'In the electrical bay: four speaker channels and one for the subwoofer, with crossovers, delay and EQ.', items: ['dsp-amp', 'amp-kit-8awg'] },
        ...(marine ? { 'head-unit': { name: 'Marine head unit', note: 'Bluetooth, radio and USB, on the house battery.', items: ['head-unit-marine'] } } : {}),
      },
      steps: [
        {
          id: 'speaker-wire', phase: 'rough', order: 40, view: 'side', hours: 3, needs: ['insulate'],
          tools: ['wire-stripper', 'label-maker'],
          title: 'Speaker and amplifier wiring',
          how: [
            { text: `${runs.length} speaker runs from the electrical bay, where the amplifier goes, beside the power wires but not bundled with them, to stop hum.`, show: ['@runs:spk'] },
            { text: 'The subwoofer pair runs to the spot under the bed; the passive subwoofer needs no power of its own.', show: ['subwoofer', 'sub'] },
            marine
              ? { text: `To the head unit, ${fmtIn(v.headHeight)} up on the driver wall over the aisle: fused 12V and ground on the 14/2, a thin remote-on wire, and the line-out cable to the amplifier, pulled together.`, show: ['head-unit', 'run-head-signal'] }
              : { text: 'From the van\'s radio: tap the front door speaker wires behind the driver seat (never cut them without a plug-in adapter) and run the pair to the amplifier\'s speaker-level inputs.', show: ['head-unit', 'run-head-signal'] },
            { text: 'Leave room at the bay for the amplifier\'s own 8 AWG power and ground: it gets its own fuse at the busbar, not the 12V fuse block.', show: ['bay'] },
            { text: 'At each speaker spot, glue a printed ring to the pillar or a plywood backer between pillars so the panel has something to hold the speaker.', show: spots.map((f) => f.id) },
            { text: 'Label both ends: which speaker, which side, + and −.', show: ['bay', ...spots.map((f) => f.id)] },
          ],
        },
        {
          id: 'sound', phase: 'finish', order: 48, view: 'side', hours: 5, needs: ['speaker-wire', 'wall-panels', 'power-connect'],
          tools: ['wire-stripper', 'multimeter', 'drill'],
          title: 'Fit and tune the sound system',
          how: [
            { text: 'Mount the amplifier in the bay where air can reach it. 8 AWG power from the busbar through its fuse, within 7" of the busbar, and a short 8 AWG ground to the negative bus.', show: ['amp', 'bay'] },
            { text: 'Set the subwoofer box under the bed and strap it down. Fit the four speakers in their rings.', show: ['subwoofer', ...spots.map((f) => f.id)] },
            ...(marine ? [{ text: 'Fit the head unit in the wall panel and connect its power, remote-on wire and line-out cable.', show: ['head-unit'] }] : []),
            { text: 'Turn every gain down. Play a test tone at the volume you listen loud at, and raise each channel\'s gain until just before it distorts.', show: ['amp'] },
            { text: 'In the amplifier\'s DSP app: speakers high-passed at 80 Hz, the subwoofer low-passed at 80 Hz. Delay the nearer speakers so the sound arrives together where you sit most (the bed, or the bench), then flatten the worst peaks with the EQ.', show: ['amp'] },
            { text: 'Listen with the engine off and running. A whine that follows the engine is a ground problem: check the amplifier ground and the line-out cable\'s route.', show: ['amp'] },
          ],
          check: 'The amplifier turns off with the head unit, nothing distorts at full volume, and the bass sounds like it comes from the front.',
        },
      ],
    };
  },
});
