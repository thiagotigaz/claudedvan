import { boxes } from '../engine/geom';
import { defineModule, type Anchor, type BayItem, type BomLine, type Check, type Contribution, type Ctx, type HowStep, type Solid } from '../engine/types';
import { fmtIn, numWord } from '../model/format';
import { roofGap } from './climate';
import { bayOf } from './electrical';

/** Panels per rating: long side, short side, thickness in inches, open-circuit volts and short-circuit amps. */
export const PANEL: Record<string, { w: number; long: number; short: number; thick: number; voc: number; isc: number; item: string }> = {
  // Renogy 100 W and 200 W, Rich Solar MEGA 400
  '100': { w: 100, long: 41.8, short: 20.9, thick: 1.38, voc: 24.3, isc: 5.21, item: 'panel-100' },
  '200': { w: 200, long: 58.7, short: 27.5, thick: 1.38, voc: 23.0, isc: 11.05, item: 'panel-200' },
  '400': { w: 400, long: 67.8, short: 44.7, thick: 1.2, voc: 37.1, isc: 13.7, item: 'panel-400' },
};
export const FLEX: Record<string, { w: number; long: number; short: number; thick: number; voc: number; isc: number; item: string }> = {
  // Renogy flexible 100 W and 200 W
  '100': { w: 100, long: 43.0, short: 22.9, thick: 0.1, voc: 24.4, isc: 5.16, item: 'flex-100' },
  '200': { w: 200, long: 63.2, short: 29.4, thick: 0.1, voc: 23.9, isc: 10.74, item: 'flex-200' },
};
/** The page each panel's Isc comes from: the link on its catalog row. */
const PANEL_SHEET: Record<string, string> = {
  'panel-100': 'https://www.campingworld.com/renogy-100w-monocrystalline-solar-panel-159710.html',
  'panel-200': 'https://www.campingworld.com/renogy-200-watt-12-volt-monocrystalline-solar-panel-159712.html',
  'panel-400': 'https://offgridstores.com/products/rich-solar-mega-400-watt-solar-panel',
  'flex-100': 'https://www.renogy.com/products/100-watt-12-volt-flexible-monocrystalline-solar-panel',
  'flex-200': 'https://www.amazon.com/dp/B0BF4VHWJP',
};
/** Charge controllers, smallest first: most panel watts each takes at 12V, the highest panel volts, and its size along, tall, out from the wall. */
export const MPPT = [
  { item: 'mppt-30', name: 'Victron SmartSolar 100/30', maxW: 440, maxV: 100, fuse: 40, size: [7.32, 5.12, 2.76] as [number, number, number] },
  { item: 'mppt-50', name: 'Victron SmartSolar 100/50', maxW: 700, maxV: 100, fuse: 60, size: [7.32, 5.12, 2.76] as [number, number, number] },
  { item: 'mppt-70', name: 'Victron SmartSolar 150/70', maxW: 1000, maxV: 150, fuse: 100, size: [9.84, 7.28, 3.74] as [number, number, number] },
];
/** The 60 A Blue Sea breaker is rated to 48 V DC; strings above that take the 250 V DIN breaker. */
const BREAKER_V = 48;

/** Clear space kept around the fan, the air conditioner and anything else on the roof. */
export const CLEAR = 2;
const GAP = 1;
/** PV wire this size carries this many amps with margin. */
const WIRE_AMPS = 30;

export interface Rect {
  x0: number;
  x1: number;
  d0: number;
  d1: number;
}

/**
 * Lay panels on the roof in rows from the rear doors forward. Each row takes whichever way round
 * fits more panels per inch of roof, in the free spans between the keep-out boxes, centered in
 * each span. Rows move forward until every panel is down or the roof runs out.
 */
export function layoutPanels(area: Rect, keepOut: Rect[], long: number, short: number, count: number, gap = GAP): Rect[] {
  const out: Rect[] = [];
  let d = area.d0;
  while (out.length < count && d < area.d1) {
    let best: { row: Rect[]; along: number; score: number } | undefined;
    for (const [across, along] of [[long, short], [short, long]]) {
      if (d + along > area.d1 + 1e-9) continue;
      const blocks = keepOut.filter((k) => k.d1 > d && k.d0 < d + along).map((k) => [k.x0, k.x1]).sort((a, b) => a[0] - b[0]);
      const spans: [number, number][] = [];
      let x = area.x0;
      for (const [a, b] of blocks) {
        if (a > x) spans.push([x, Math.min(a, area.x1)]);
        x = Math.max(x, b);
      }
      if (x < area.x1) spans.push([x, area.x1]);
      const row: Rect[] = [];
      for (const [a, b] of spans) {
        const room = Math.min(count - out.length - row.length, Math.floor((b - a + gap + 1e-9) / (across + gap)));
        if (room <= 0) continue;
        const start = a + (b - a - (room * across + (room - 1) * gap)) / 2;
        for (let i = 0; i < room; i++) row.push({ x0: start + i * (across + gap), x1: start + i * (across + gap) + across, d0: d, d1: d + along });
      }
      const score = row.length / along;
      if (row.length && (!best || score > best.score + 1e-9)) best = { row, along, score };
    }
    if (best) {
      out.push(...best.row);
      d += best.along + gap;
    } else d += 0.5;
  }
  return out;
}

/** Everything on the roof that panels must stay clear of, grown by the clearance. */
export function roofKeepOut(ctx: Pick<Ctx, 'g' | 'solids'>, clear = CLEAR): Rect[] {
  const roofTop = ctx.g.shell.roof + 2.5;
  return ctx.solids.filter((s) => s.h1 > roofTop + 0.01).map((s) => ({ x0: s.x0 - clear, x1: s.x1 + clear, d0: s.d0 - clear, d1: s.d1 + clear }));
}

/** Panels wired in parallel strings; pairs or threes in series once the current gets too high for 10 AWG. */
export function stringsFor(n: number, isc: number) {
  let series = 1;
  while (series < n && Math.ceil(n / series) * isc * 1.25 > WIRE_AMPS) series++;
  return { series, strings: Math.ceil(n / series) };
}

const AHEAD = { value: 24, min: 0, max: 60, step: 1, source: 'estimate' as const, label: 'Roof ahead of the build that panels can use', note: 'The flat roof goes on over the 2nd-row bench and the front seats. Measure it.' };
const COUNT = { value: 3, min: 1, max: 10, step: 1, source: 'design' as const, label: 'Number of panels' };

interface SolarOpts {
  flex: boolean;
  mount: 'rack' | 'rails' | 'glue';
  /** factory roof points per side */
  points: number;
  spec: (typeof PANEL)[string];
  count: number;
  width: number;
  ahead: number;
}

/** The parts every solar module shares: layout, gland, wire, controller, checks and steps. */
function solar(ctx: Ctx, o: SolarOpts): Contribution {
  const { g, p } = ctx;
  const H = p.interiorHeight;
  const roofTop = g.shell.roof + 2.5;
  const half = o.width / 2;
  const area: Rect = { x0: -half, x1: half, d0: 3, d1: g.shell.length + o.ahead };
  const keep = roofKeepOut(ctx);
  const panels = layoutPanels(area, keep, o.spec.long, o.spec.short, o.count);
  const n = panels.length;
  const watts = n * o.spec.w;
  const power = ctx.has('power');
  const station = power === 'power-station';
  const { series, strings } = stringsFor(Math.max(1, n), o.spec.isc);
  const volts = series * o.spec.voc * 1.2;
  const mppt = MPPT.find((m) => m.maxW >= watts && m.maxV >= volts) ?? MPPT[MPPT.length - 1];

  // ---- two side rails on the factory roof points, two crossbars under each row of panels ----
  const footTop = roofTop + 1.5;
  const railTop = footTop + 1.625;
  const panelBottom = o.flex ? roofTop : railTop + 1.625;
  const b = boxes('rack-feet');
  const anchors: Anchor[] = [];
  const bars: Rect[] = [];
  const span = o.mount === 'rack' || !n ? { d0: area.d0, d1: area.d1 } : { d0: Math.min(...panels.map((q) => q.d0)) - 1, d1: Math.max(...panels.map((q) => q.d1)) + 1 };
  const perSide = Math.max(2, Math.min(o.points, Math.ceil((span.d1 - span.d0) / 24) + 1));
  if (!o.flex) {
    const rail = half - 0.8125;
    for (const s of [-1, 1]) b.add('roof-rack', 'metal', s * rail - 0.8125, s * rail + 0.8125, footTop, railTop, span.d0, span.d1);
    for (let i = 0; i < perSide; i++) {
      const d = span.d0 + 1.5 + ((span.d1 - span.d0 - 3) * i) / (perSide - 1);
      for (const s of [-1, 1]) {
        b.add('rack-foot', 'metal', s * rail - 1.5, s * rail + 1.5, roofTop, footTop, d - 1.5, d + 1.5);
        anchors.push({ type: 'roof-mount', step: 'rack-feet', x: s * rail, h: roofTop, d });
      }
    }
    // a quarter in from the front and back of each row; around the fan, only under each panel
    for (const d0 of [...new Set(panels.map((q) => q.d0))]) {
      const row = panels.filter((q) => q.d0 === d0);
      const d1 = row[0].d1;
      for (const d of [d0 + (d1 - d0) / 4, d1 - (d1 - d0) / 4]) {
        const band = { d0: d - 0.8125, d1: d + 0.8125 };
        if (!keep.some((k) => k.d1 > band.d0 && k.d0 < band.d1)) bars.push({ x0: -rail, x1: rail, ...band });
        else for (const q of row) bars.push({ x0: q.x0 + 1, x1: q.x1 - 1, ...band });
      }
    }
    for (const bar of bars) b.add('roof-rack', 'metal', bar.x0, bar.x1, railTop, panelBottom, bar.d0, bar.d1);
  }
  b.at('solar-panels');
  for (const q of panels) b.add('solar-panel', 'plate', q.x0, q.x1, panelBottom, panelBottom + o.spec.thick, q.d0, q.d1);

  // ---- the roof gland: between two roof bows, near the bay, on the driver side ----
  const bay = bayOf(ctx);
  const { at: gd } = roofGap(ctx, bay.d, 2);
  const gx = -(Math.min(half, g.halfAt(H)) - 5);
  b.at('solar-gland');
  b.add('solar-gland', 'metal', gx - 2, gx + 2, roofTop, roofTop + 1.5, gd - 1.5, gd + 1.5);

  // ---- the controller in the bay: packed by the battery bank, or drawn here when there is none ----
  const bayItems: BayItem[] = [];
  const solids: Solid[] = [...b.out];
  if (!station) {
    const item: BayItem = { part: 'mppt', label: mppt.name, step: 'solar-panels', size: mppt.size };
    if (power) bayItems.push(item);
    else solids.push({ part: 'mppt', kind: 'metal', step: 'solar-panels', x0: bay.x0, x1: bay.x0 + mppt.size[2], h0: 2, h1: 2 + mppt.size[1], d0: bay.d0, d1: bay.d0 + mppt.size[0] });
  }

  const config = series > 1 ? `in ${numWord(strings)} strings of ${numWord(series)} in series, the strings in parallel with MC4 branch connectors` : n > 1 ? 'in parallel with MC4 branch connectors' : 'to the PV pair with its own MC4 leads';
  const bom: BomLine[] = [
    ...(n ? [{ item: o.spec.item, qty: n, step: 'solar-panels', for: `${watts} W` }] : []),
    { item: 'solar-gland', qty: 1, step: 'solar-gland' },
    { item: 'butyl-tape', qty: 1, step: 'solar-gland' },
    { item: 'dicor', qty: 1, step: 'solar-gland', for: 'gland and rack feet' },
    { item: 'mc4-kit', qty: 1, step: 'solar-panels' },
    { item: volts > BREAKER_V ? 'pv-breaker-renogy' : 'pv-breaker', qty: 1, step: 'solar-panels', for: 'PV disconnect in the bay' },
    ...(station ? [] : [{ item: mppt.item, qty: 1, step: 'solar-panels', for: `${watts} W at 12V` }]),
    // the controller's output fuse and holder; the step names the size (`mppt.fuse`), the catalog row is a 70 A MRBF
    ...(station || !n ? [] : [{ item: 'solar-fuse', qty: 1, step: 'solar-panels', for: `fuse and holder on the controller's output to the busbars; the step names the ${mppt.fuse} A size` }]),
  ];
  if (o.mount === 'rack') bom.push({ item: 'rack-full', qty: 1, step: 'rack-feet', for: `${fmtIn(o.width)} wide, ${fmtIn(area.d1 - area.d0)} long` });
  if (o.mount === 'rails') {
    const inches = 2 * (span.d1 - span.d0) + bars.reduce((s, x) => s + (x.x1 - x.x0), 0);
    bom.push({ item: 'strut-rail', qty: Math.max(1, Math.ceil(inches / 120)), step: 'rack-feet', for: `two side rails and ${bars.length} crossbars, ${Math.ceil(inches / 12)} ft` });
    bom.push({ item: 'strut-feet', qty: anchors.length, step: 'rack-feet', for: 'one per factory roof point' });
  }
  if (!o.flex) bom.push({ item: 'panel-brackets', qty: Math.max(1, n * (o.spec.w >= 200 ? 2 : 1)), step: 'solar-panels', for: o.spec.w >= 200 ? 'two sets per panel' : 'one set per panel' });
  else bom.push({ item: 'flex-adhesive', qty: Math.max(1, n * Math.ceil(o.spec.w / 100)), step: 'solar-panels', for: 'about a tube per 100 W' });

  const checks: Check[] = [
    {
      id: 'solar-fit',
      label: 'Solar panels fit on the roof',
      value: `${n} of ${o.count}`,
      status: n >= o.count ? 'ok' : 'warn',
      detail: `${o.spec.w} W panels, ${fmtIn(o.spec.long)} x ${fmtIn(o.spec.short)}, on ${fmtIn(o.width)} x ${fmtIn(area.d1 - area.d0)} of roof, ${fmtIn(CLEAR)} clear of the fan and anything else up there.${
        n < o.count ? ` Only ${n} fit, ${watts} W. Try ${o.spec.w > 100 ? 'smaller' : 'bigger'} panels, a wider ${o.flex ? 'area' : 'rack'}, or move the fan or the air conditioner to one end.` : ` ${watts} W in all.`
      }`,
    },
  ];
  if (!station && n) {
    checks.push({
      id: 'solar-controller',
      group: 'electrical',
      label: 'Solar charge controller',
      value: mppt.name.replace('Victron SmartSolar ', ''),
      status: watts <= mppt.maxW && volts <= mppt.maxV ? 'ok' : 'warn',
      detail: `${watts} W at 12V, ${n > 1 ? `panels ${series > 1 ? `in ${numWord(strings)} strings of ${numWord(series)}` : 'in parallel'}` : 'one panel'}, up to ${Math.round(volts)} V on a cold morning. The ${mppt.name} takes ${mppt.maxW} W and ${mppt.maxV} V.${watts > mppt.maxW ? ' Too much for one controller: split the panels over two.' : ''}`,
    });
  }
  if (!power) checks.push({ id: 'solar-battery', group: 'electrical', label: 'Battery for the solar', value: 'none picked', status: 'warn', detail: 'Panels charge a battery. Pick one under Batteries and charging, or the controller has nothing to charge.' });

  const roofStep: HowStep[] = o.flex
    ? []
    : [
        { text: `Pop the rubber plugs off ${numWord(perSide)} factory roof points on each side and clear paint from the threads with an M8 x 1.25 tap. The drawing spaces them evenly; your van's points decide where the feet really go.`, show: ['@anchors:roof-mount'] },
        { text: 'Bolt a foot to each point on butyl tape, silicone on the bolt threads, then lap sealant over the foot. Only where a point you need is missing, drill and set an M8 rivnut in a roof rib.', show: ['rack-foot'] },
        { text: o.mount === 'rack' ? `Bolt the rack to the feet, ${fmtIn(o.width)} wide and ${fmtIn(span.d1 - span.d0)} long, and check it sits level.` : `Bolt two strut side rails, ${fmtIn(span.d1 - span.d0)} long, along the feet. Then ${numWord(bars.length)} crossbars across them, two under each row of panels, ${fmtIn(CLEAR)} or more from the fan and the air conditioner.`, show: ['roof-rack'] },
      ];
  const panelText = o.flex
    ? { text: `Clean the roof with isopropyl alcohol. Lay a bead of adhesive around the edge of each of the ${numWord(n)} panels and across the middle, press it down, then seal the edge with lap sealant.`, show: ['solar-panel'] }
    : { text: `Set the ${numWord(n)} panels on the crossbars, ${fmtIn(GAP)} apart, and clamp each one down with Z brackets.`, show: ['solar-panel', 'roof-rack'] };
  const bayText: HowStep = station
    ? { text: 'In the bay: the PV pair to the breaker, then into the power station\'s solar input with an MC4 adapter. Check its volt range first.', show: ['station', 'run-solar-in'] }
    : { text: `In the bay: mount the ${mppt.name} on the board. The PV pair goes to the breaker, then to the controller. Its output goes to the busbars through a ${mppt.fuse} A fuse. Connect the battery side first, then the panels.`, show: ['mppt', 'run-solar-in'] };

  return {
    solids,
    anchors,
    anchorTypes: o.flex ? [] : [{ type: 'roof-mount', label: 'Roof point', note: 'Factory M8 x 1.25 threaded point under a rubber plug. A rack foot bolts here on butyl.', color: '--a-foot' }],
    fixtures: [{ id: 'solar-in', label: 'Solar panels, 10 AWG PV pair', note: 'From the roof gland to the charge controller in the bay.', system: 'dc', cable: 'wire-pv-10', draw: { amps: Math.round(strings * o.spec.isc * 100) / 100, source: 'spec', ref: `${o.spec.item} row of the catalog, Isc ${o.spec.isc} A: ${PANEL_SHEET[o.spec.item] ?? 'its catalog link'}`, note: `Short-circuit current of ${numWord(strings)} parallel ${strings > 1 ? 'strings' : 'string'}; the controller takes more than this.`, drop: 3 }, step: 'layout', x: gx, h: H, d: gd }],
    charges: watts ? [{ id: 'solar', label: `${watts} W of panels`, kind: 'solar', watts }] : [],
    bay: bayItems,
    // the PV breaker (60 A Blue Sea, or the 63 A DIN breaker above 48 V) and the controller with its output fuse, for circuits()
    power: [
      ...(n ? [{ kind: 'pv-breaker' as const, id: 'pv-breaker', label: volts > BREAKER_V ? 'PV breaker, 63 A DC' : 'PV breaker, 60 A', item: volts > BREAKER_V ? 'pv-breaker-renogy' : 'pv-breaker', amps: volts > BREAKER_V ? 63 : 60, fuse: volts > BREAKER_V ? 63 : 60, wire: 'wire-pv-10' }] : []),
      ...(!station && n ? [{ kind: 'solar-controller' as const, id: 'mppt', label: mppt.name, item: mppt.item, watts, fuse: mppt.fuse }] : []),
    ],
    bom,
    checks,
    extend: [{ step: 'layout', how: [{ text: `Mark the solar gland on the ceiling, ${fmtIn(gd)} from the rear doors on the driver side, between two roof bows.`, show: ['solar-gland'], view: 'top' }] }],
    steps: [
      ...(o.flex
        ? []
        : [{
            id: 'rack-feet', phase: 'prep' as const, order: 37, view: 'top' as const, hours: o.mount === 'rack' ? 6 : 4, needs: ['layout', 'fan', 'ac-hole'],
            title: o.mount === 'rack' ? 'Mount the roof rack' : 'Bolt the solar rails to the roof',
            why: 'Every bolt into the roof is sealed and hose-tested while the ceiling is still open, so a leak shows before it can soak the insulation.',
            how: roofStep,
            check: 'Hose test the feet before the ceiling goes in.',
            tools: ['m8-tap', 'socket-set', 'torque-wrench', 'caulk-gun', 'ladder', 'helper'],
          }]),
      {
        id: 'solar-gland', phase: 'prep', order: 38, view: 'top', hours: 1, needs: ['layout'],
        title: 'Drill the solar cable hole and fit the roof gland',
        why: 'One hole for the panel wires, cut before the insulation goes up.',
        how: [
          { text: `Drill a 3/4" hole ${fmtIn(gd)} from the rear doors and ${fmtIn(-gx)} toward the driver side from center, between two roof bows. Look from inside first.`, show: ['solar-gland'] },
          { text: 'File and prime the edge. Bed the gland on butyl tape, screw it down and seal the screws and the edge with lap sealant.', show: ['solar-gland'] },
          { text: 'Push the PV pair through and leave 3 ft coiled on the roof in a bag. Inside, it is pulled to the bay with the other wires.', show: ['solar-in', 'solar-gland'] },
        ],
        check: 'Hose test before the insulation goes up.',
        tools: ['drill', 'step-drill', 'deburr', 'caulk-gun', 'ladder'],
      },
      {
        id: 'solar-panels', phase: 'finish', order: 35, view: 'top', hours: o.flex ? 4 : 3, needs: ['solar-gland', 'wires', 'ceiling-panels', ...(o.flex ? [] : ['rack-feet']), 'power-mount', 'station'],
        title: 'Fit the solar panels and connect them',
        how: [
          panelText,
          { text: n > 1 ? `Join the panels ${config}, then plug them into the PV pair at the gland.` : `Connect the panel ${config} at the gland.`, show: ['solar-panel', 'solar-gland'] },
          bayText,
        ],
        check: `In full sun, the ${station ? 'station' : 'controller'} shows close to the panel watts coming in. Write it down with the date.`,
        tools: ['mc4-crimper', 'wire-stripper', 'multimeter', 'ladder', 'helper', ...(o.flex ? ['caulk-gun'] : [])],
      },
    ],
    info: {
      'solar-panel': { name: `${o.spec.w} W ${o.flex ? 'flexible ' : ''}solar panel`, note: `${n} on the roof, ${watts} W.`, items: [o.spec.item] },
      ...(o.flex ? {} : { 'roof-rack': { name: o.mount === 'rack' ? 'Roof rack' : 'Strut rails and crossbars', items: [o.mount === 'rack' ? 'rack-full' : 'strut-rail', 'panel-brackets'] }, 'rack-foot': { name: 'Rack foot', note: 'On a factory M8 roof point, sealed.', items: [o.mount === 'rack' ? 'rack-full' : 'strut-feet', 'butyl-tape', 'dicor'] } }),
      'solar-gland': { name: 'Roof cable gland', note: 'Where the PV wires come in.', items: ['solar-gland'] },
      ...(station ? {} : { mppt: { name: mppt.name, note: 'Solar charge controller in the bay.', items: [mppt.item] } }),
    },
  };
}

/** Rigid panels on crossbars or a full roof rack. */
export const SOLAR_RIGID = defineModule({
  id: 'solar-rigid',
  slot: 'solar',
  name: 'Rigid solar panels on the roof',
  blurb: 'Glass panels on strut crossbars or a full roof rack, laid out around the fan and the air conditioner. They last for decades and stay cool with air underneath. A charge controller goes in the electrical bay.',
  requires: ['electrical'],
  params: {
    panel: {
      kind: 'choice', value: '100', label: 'Panel size',
      choices: [{ id: '100', label: '100 W, about 42" x 21"' }, { id: '200', label: '200 W, about 59" x 28"' }, { id: '400', label: '400 W, about 68" x 45", sold by the pallet' }],
    },
    count: COUNT,
    mount: {
      kind: 'choice', value: 'rails', label: 'Mounted on',
      choices: [{ id: 'rails', label: 'Strut crossbars, two per row' }, { id: 'rack', label: 'A full roof rack' }],
      note: 'Crossbars are cheap and light. A rack also carries boxes and a deck, and costs far more.',
    },
    width: { value: 56, min: 30, max: 70, step: 1, source: 'estimate', label: 'Rail or rack width', note: 'Between the factory roof points. A Front Runner rack for the Transit 148 high roof is 58" wide outside.' },
    points: { value: 4, min: 2, max: 8, step: 1, source: 'estimate', label: 'Factory roof points per side', note: 'Threaded M8 points under rubber plugs. The Transit 148 and ProMaster 159 high roofs have about four a side.' },
    ahead: AHEAD,
  },
  build: (ctx, v) => solar(ctx, { flex: false, mount: v.mount === 'rack' ? 'rack' : 'rails', spec: PANEL[v.panel] ?? PANEL['100'], count: Math.round(v.count), width: v.width, points: Math.round(v.points), ahead: v.ahead }),
});

/** Thin flexible panels glued straight to the roof. */
export const SOLAR_FLEX = defineModule({
  id: 'solar-flex',
  slot: 'solar',
  name: 'Flexible panels glued to the roof',
  blurb: 'Thin panels glued flat to the roof: no rack, no holes for feet, nearly invisible, no wind noise. They run hot without air under them, so they make less and wear out sooner than glass panels.',
  requires: ['electrical'],
  params: {
    panel: { kind: 'choice', value: '100', label: 'Panel size', choices: [{ id: '100', label: '100 W, about 43" x 23"' }, { id: '200', label: '200 W, about 63" x 29"' }] },
    count: COUNT,
    width: { value: 50, min: 30, max: 70, step: 1, source: 'estimate', label: 'Flat roof width to glue on', note: 'Between the raised roof ribs. Measure your roof.' },
    ahead: AHEAD,
  },
  build: (ctx, v) => solar(ctx, { flex: true, mount: 'glue', spec: FLEX[v.panel] ?? FLEX['100'], count: Math.round(v.count), width: v.width, points: 0, ahead: v.ahead }),
});
