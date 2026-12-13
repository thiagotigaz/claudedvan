// The wiring drawing's model and layout (docs/specs/wiring-diagram.md §4, §5.3, §5.4).
// `wiringGraph` turns the one-line diagram and the power parts into nodes and edges; `layoutWiring` puts them in pixels.
// Pure: nothing here changes a run, a fixture or a part, and nothing here draws.

import type { PowerPart } from '../engine/types';
import type { Branch, Feed, OneLine } from './circuits';
import { branchStatus } from './status';

export type WStatus = 'ok' | 'warn' | 'fail';

export interface WNode {
  /** stable: 'alternator', 'dcdc', 'battery', 'busbar', 'fuse-block', … */
  id: string;
  kind: 'source' | 'charger' | 'battery' | 'protection' | 'busbar' | 'group' | 'load' | 'inverter' | 'panel';
  label: string;
  sub?: string;
  status: WStatus;
  section: '12v' | 'charging' | '120v';
  /** the run ids whose cards this box opens */
  runs: string[];
  /** the "No battery picked yet" box */
  dashed?: boolean;
}

export interface WEdge {
  from: string;
  to: string;
  /** amps, drawn as a fuse mark on the line */
  fuse?: number;
  gauge?: string;
  system: 'dc' | 'ac' | 'pv' | 'main';
  status: WStatus;
  /** the run id, when the edge is one wire with a card */
  run?: string;
  /** the battery line's protection: "switch", "shunt" */
  marks?: string[];
}

export interface WiringGraph {
  nodes: WNode[];
  edges: WEdge[];
}

const num = (n: number) => String(Math.round(n * 10) / 10);
const RANK: Record<WStatus, number> = { ok: 0, warn: 1, fail: 2 };
const worst = (list: WStatus[]): WStatus => list.reduce<WStatus>((a, b) => (RANK[b] > RANK[a] ? b : a), 'ok');
const statusOf = (b: Branch): WStatus => branchStatus(b).status;

/** "175 A · 175 A fuse · at the connection point (p. 73)", the feed without its label. */
function feedSub(f: Feed | undefined): string | undefined {
  if (!f) return undefined;
  const parts = [f.amps ? `${num(f.amps)} A` : '', f.fuse ? `${num(f.fuse)} A fuse` : '', f.where ?? '', f.page ? `(${f.page})` : ''].filter(Boolean);
  return parts.length ? parts.join(' · ') : undefined;
}

/** The sentence of the `transfer-switch` check (checks.ts) for shore power and a separate inverter with nothing between. */
const NO_TRANSFER = 'Shore power and a separate inverter would feed the same outlets with nothing to keep them apart.';

export function wiringGraph(oneLine: OneLine, power: PowerPart[]): WiringGraph {
  const nodes: WNode[] = [];
  const edges: WEdge[] = [];
  const part = (...kinds: PowerPart['kind'][]) => power.find((p) => kinds.includes(p.kind));
  const has = (id: string) => nodes.some((n) => n.id === id);
  const add = (n: Omit<WNode, 'runs' | 'status'> & { runs?: string[]; status?: WStatus }) => {
    nodes.push({ runs: [], status: 'ok', ...n });
  };
  const edge = (from: string, to: string, b?: Branch, system: WEdge['system'] = 'dc', extra: Partial<WEdge> = {}) => {
    edges.push(
      b
        ? { from, to, system: b.system, fuse: b.fuse, gauge: b.gauge, run: b.id, status: statusOf(b), ...extra }
        : { from, to, system, status: 'ok', ...extra },
    );
  };

  const { charging, battery, feeders, dc, ac } = oneLine;
  const ccp = feeders.filter((b) => b.to === 'dcdc');
  const pv = feeders.filter((b) => b.to === 'mppt');
  const dcdcPart = part('dcdc');
  const mpptPart = part('solar-controller');
  const chargerPart = part('shore-charger');
  const invPart = part('inverter', 'inverter-charger');
  const station = part('station');
  const stationCase = !battery && !!station;

  // ---- sources ----
  if (charging.alternator) {
    add({ id: 'alternator', kind: 'source', label: charging.alternator.label, sub: feedSub(charging.alternator), section: 'charging', status: worst(ccp.map(statusOf)) });
  }
  if (charging.solar || pv.length) {
    add({ id: 'solar', kind: 'source', label: 'Solar panels', sub: feedSub(charging.solar), section: 'charging', status: worst(pv.map(statusOf)) });
  }
  if (charging.shore) add({ id: 'shore', kind: 'source', label: charging.shore.label, sub: feedSub(charging.shore), section: 'charging' });

  // ---- chargers ----
  if (dcdcPart || ccp.length) {
    add({ id: 'dcdc', kind: 'charger', label: dcdcPart?.label ?? 'DC-DC charger', sub: dcdcPart?.amps ? `${num(dcdcPart.amps)} A` : undefined, section: 'charging', status: worst(ccp.map(statusOf)) });
  }
  if (mpptPart || pv.length) {
    add({ id: 'mppt', kind: 'charger', label: mpptPart?.label ?? 'Solar controller', sub: mpptPart?.amps ? `${num(mpptPart.amps)} A` : undefined, section: 'charging', status: worst(pv.map(statusOf)) });
  }
  if (chargerPart) {
    add({ id: 'shore-charger', kind: 'charger', label: chargerPart.label, sub: chargerPart.amps ? `${num(chargerPart.amps)} A` : undefined, section: 'charging' });
  }

  // ---- battery, or the power station in its place, or the dashed box ----
  let batteryId: string;
  if (battery) {
    batteryId = 'battery';
    add({ id: 'battery', kind: 'battery', label: battery.label, sub: `${num(battery.ah)} Ah · BMS ${num(battery.bmsAmps)} A`, section: '12v' });
  } else if (station) {
    batteryId = 'station';
    add({ id: 'station', kind: 'battery', label: station.label, sub: 'in place of a battery', section: '12v' });
  } else {
    batteryId = 'no-battery';
    const note = oneLine.notes.find((n) => /^No battery/i.test(n));
    const [head, tail] = note ? note.split(/:\s*/, 2) : [];
    add({
      id: 'no-battery',
      kind: 'battery',
      label: head || 'No battery picked yet',
      sub: tail ? tail.replace(/\.$/, '') : 'fuses are what to buy later',
      section: '12v',
      dashed: true,
    });
  }

  // ---- busbar (a power station has none) ----
  const hub = stationCase ? 'station' : 'busbar';
  if (!stationCase) add({ id: 'busbar', kind: 'busbar', label: 'Busbar', section: '12v' });

  // ---- what the busbar feeds ----
  const blockFeeders = feeders.filter((b) => b.to === 'fuse-block');
  if (dc.length || blockFeeders.length) {
    const own = [...blockFeeders, ...dc];
    add({
      id: 'fuse-block',
      kind: 'group',
      label: 'Fuse block',
      sub: `${dc.length} circuit${dc.length === 1 ? '' : 's'}`,
      section: '12v',
      runs: own.map((b) => b.id),
      status: worst(own.map(statusOf)),
    });
  }
  for (const b of feeders) {
    if (b.to === 'cupboard') {
      add({ id: 'cupboard', kind: 'load', label: 'Power cupboard', sub: `${num(b.amps)} A`, section: '12v', runs: [b.id], status: statusOf(b) });
    } else if (b.to === 'appliance' || b.to === 'amp') {
      add({ id: b.id, kind: 'load', label: b.label, sub: `${num(b.amps)} A`, section: '12v', runs: [b.id], status: statusOf(b) });
    }
  }
  const inverterNeeded = !!invPart || ac?.source === 'inverter' || ac?.source === 'inverter-charger' || feeders.some((b) => b.to === 'inverter');
  const invCharger = invPart?.kind === 'inverter-charger' || ac?.source === 'inverter-charger';
  if (inverterNeeded) {
    add({
      id: 'inverter',
      kind: 'inverter',
      label: invPart?.label ?? 'Inverter',
      sub: invCharger ? 'charger and transfer switch inside' : invPart?.watts ? `${num(invPart.watts)} W` : undefined,
      section: '120v',
      runs: feeders.filter((b) => b.to === 'inverter').map((b) => b.id),
      status: worst(feeders.filter((b) => b.to === 'inverter').map(statusOf)),
    });
  }

  // ---- the 120 V side ----
  const needsTransfer = !!charging.shore && ac?.source === 'inverter';
  if (needsTransfer) {
    const bad = ac?.transfer === 'none';
    add({
      id: 'transfer',
      kind: 'protection',
      label: bad ? 'No transfer switch' : 'Transfer switch',
      sub: bad ? NO_TRANSFER : 'keeps shore power and the inverter apart',
      section: '120v',
      status: bad ? 'fail' : 'ok',
    });
  }
  if (ac && (ac.panel || ac.branches.length)) {
    const n = ac.branches.length;
    const notes = [`${n} circuit${n === 1 ? '' : 's'}`];
    if (ac.source === 'none') notes.push('spare until an inverter or shore power is added');
    else if (!ac.panel) notes.push('no breaker panel yet');
    add({ id: 'ac-panel', kind: 'panel', label: '120 V panel', sub: notes.join(' · '), section: '120v', runs: ac.branches.map((b) => b.id), status: worst(ac.branches.map(statusOf)) });
  }

  // ---- edges ----
  if (has('alternator') && has('dcdc')) {
    if (ccp.length) for (const b of ccp) edge('alternator', 'dcdc', b);
    else edge('alternator', 'dcdc', undefined, 'main');
  }
  if (has('solar') && has('mppt')) {
    if (pv.length) for (const b of pv) edge('solar', 'mppt', b);
    else edge('solar', 'mppt', undefined, 'pv');
  }
  for (const id of ['dcdc', 'mppt', 'shore-charger']) if (has(id)) edge(id, batteryId);
  if (!stationCase) {
    const marks = [battery?.switch ? 'switch' : '', battery?.shunt ? 'shunt' : ''].filter(Boolean);
    edge(batteryId, 'busbar', undefined, 'main', { ...(battery?.mainFuse ? { fuse: battery.mainFuse } : {}), ...(marks.length ? { marks } : {}) });
  }
  if (has('fuse-block')) {
    const b = blockFeeders[0];
    const fuse = part('fuse-block')?.fuse;
    if (b) edge(hub, 'fuse-block', b);
    else edge(hub, 'fuse-block', undefined, 'dc', fuse ? { fuse } : {});
  }
  for (const b of feeders) {
    if (b.to === 'cupboard') edge(hub, 'cupboard', b);
    else if (b.to === 'appliance' || b.to === 'amp') edge(hub, b.id, b);
  }
  if (has('inverter')) {
    const b = feeders.find((f) => f.to === 'inverter');
    if (b) edge(hub, 'inverter', b);
    else edge(has('cupboard') ? 'cupboard' : hub, 'inverter');
  }
  if (has('shore')) {
    if (has('shore-charger')) edge('shore', 'shore-charger', undefined, 'ac');
    if (invCharger && has('inverter')) edge('shore', 'inverter', undefined, 'ac');
    if (has('transfer')) edge('shore', 'transfer', undefined, 'ac');
    else if (ac?.source === 'shore' && has('ac-panel')) edge('shore', 'ac-panel', undefined, 'ac');
  }
  if (has('inverter') && has('ac-panel')) edge('inverter', has('transfer') ? 'transfer' : 'ac-panel', undefined, 'ac');
  if (has('transfer') && has('ac-panel')) edge('transfer', 'ac-panel', undefined, 'ac');

  return { nodes, edges: edges.filter((e) => has(e.from) && has(e.to)) };
}

// ======================================================================================================
// Layout
// ======================================================================================================

export type Pt = [number, number];

export interface LBox {
  id: string;
  kind: WNode['kind'];
  status: WStatus;
  dashed?: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
  /** the label's lines, 14 px */
  label: string[];
  /** the sub's lines, 12 px */
  sub: string[];
  labelSize: number;
  subSize: number;
}

export interface LLabel {
  text: string;
  x: number;
  y: number;
  w: number;
  h: number;
  size: number;
}

export interface LLine {
  /** the index into `graph.edges` */
  edge: number;
  from: string;
  to: string;
  system: WEdge['system'];
  status: WStatus;
  run?: string;
  points: Pt[];
  label?: LLabel;
}

export interface Layout {
  width: number;
  height: number;
  boxes: LBox[];
  lines: LLine[];
}

export const LABEL_SIZE = 14;
export const SUB_SIZE = 12;
export const LINE_LABEL_SIZE = 12;
/** a character is 0.6 em wide, at any size */
export const CHAR_EM = 0.6;
export const MIN_BOX_W = 104;
/** padding inside a box, and the width kept free on its right for the status mark */
export const BOX_PAD = 6;
export const MARK_W = 14;
const GAP_X = 12;
const MIN_BOX_H = 44;
const LABEL_LH = 17;
const SUB_LH = 15;
const BAND = 24;
const LANE = 10;
const MARGIN = 10;

function wrap(text: string, size: number, textW: number): string[] {
  const max = Math.max(1, Math.floor((textW + 1e-6) / (CHAR_EM * size)));
  const out: string[] = [];
  let cur = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    let w = word;
    while (w.length > max) {
      if (cur) {
        out.push(cur);
        cur = '';
      }
      out.push(w.slice(0, max));
      w = w.slice(max);
    }
    if (!cur) cur = w;
    else if (cur.length + 1 + w.length <= max) cur += ` ${w}`;
    else {
      out.push(cur);
      cur = w;
    }
  }
  if (cur) out.push(cur);
  return out;
}

/** The row of each node: one more than its deepest source, sources pulled down to their first target, then rows over `perRow` pushed down. */
function rankNodes(graph: WiringGraph, perRow: number): number[] {
  const n = graph.nodes.length;
  const at = new Map(graph.nodes.map((node, i) => [node.id, i]));
  const es = graph.edges.map((e) => [at.get(e.from)!, at.get(e.to)!] as const).filter(([a, b]) => a !== undefined && b !== undefined);
  const hasIn = new Array<boolean>(n).fill(false);
  const hasOut = new Array<boolean>(n).fill(false);
  for (const [a, b] of es) {
    hasOut[a] = true;
    hasIn[b] = true;
  }
  const minRank = new Array<number>(n).fill(0);
  let rank = minRank.slice();
  for (let guard = 0; guard < 200; guard++) {
    rank = minRank.slice();
    for (let pass = 0; pass <= n; pass++) {
      let changed = false;
      for (const [a, b] of es) {
        if (rank[b] < rank[a] + 1) {
          rank[b] = rank[a] + 1;
          changed = true;
        }
      }
      if (!changed) break;
    }
    for (let i = 0; i < n; i++) {
      if (!hasIn[i] && hasOut[i]) {
        const first = Math.min(...es.filter(([a]) => a === i).map(([, b]) => rank[b]));
        rank[i] = Math.max(rank[i], first - 1);
      }
    }
    let deepest = -1;
    for (let i = 0; i < n; i++) if (hasIn[i] || hasOut[i]) deepest = Math.max(deepest, rank[i]);
    for (let i = 0; i < n; i++) if (!hasIn[i] && !hasOut[i]) rank[i] = Math.max(rank[i], deepest + 1);

    let moved = false;
    const rows = new Map<number, number[]>();
    for (let i = 0; i < n; i++) rows.set(rank[i], [...(rows.get(rank[i]) ?? []), i]);
    for (const [r, list] of rows) {
      for (let j = perRow; j < list.length; j++) {
        minRank[list[j]] = Math.max(minRank[list[j]], r + 1);
        moved = true;
      }
    }
    if (!moved) break;
  }
  // dense: no empty rows
  const used = [...new Set(rank)].sort((a, b) => a - b);
  return rank.map((r) => used.indexOf(r));
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
const hit = (a: Rect, b: Rect, pad: number) => a.x < b.x + b.w + pad && b.x < a.x + a.w + pad && a.y < b.y + b.h + pad && b.y < a.y + a.h + pad;
const segRect = (p: Pt, q: Pt): Rect => ({ x: Math.min(p[0], q[0]), y: Math.min(p[1], q[1]), w: Math.abs(p[0] - q[0]), h: Math.abs(p[1] - q[1]) });

export function layoutWiring(graph: WiringGraph, width: number): Layout {
  const n = graph.nodes.length;
  if (!n) return { width, height: 0, boxes: [], lines: [] };

  // ---- rows, and the gutter the long wires run down ----
  let gutter = 0;
  let rank: number[] = [];
  for (let it = 0; it < 12; it++) {
    const perRow = Math.max(1, Math.floor((width - gutter + GAP_X) / (MIN_BOX_W + GAP_X)));
    rank = rankNodes(graph, perRow);
    const at = new Map(graph.nodes.map((node, i) => [node.id, i]));
    const long = graph.edges.filter((e) => rank[at.get(e.to)!] - rank[at.get(e.from)!] >= 2).length;
    const need = long ? LANE * long + 8 : 0;
    if (need <= gutter) break;
    gutter = need;
  }
  const W = width - gutter;
  const at = new Map(graph.nodes.map((node, i) => [node.id, i]));
  const rowCount = Math.max(...rank) + 1;

  // ---- order inside rows: under the average of the sources' centres, sources with none to the right ----
  const centre = new Array<number>(n).fill(0);
  const rows: number[][] = [];
  const boxes: LBox[] = new Array<LBox>(n);
  const rowH: number[] = [];
  for (let r = 0; r < rowCount; r++) {
    const list: number[] = [];
    for (let i = 0; i < n; i++) if (rank[i] === r) list.push(i);
    const key = (i: number) => {
      const from = graph.edges.filter((e) => at.get(e.to) === i && rank[at.get(e.from)!] < r).map((e) => centre[at.get(e.from)!]);
      return from.length ? from.reduce((a, b) => a + b, 0) / from.length : Infinity;
    };
    const keyed = list.map((i) => ({ i, k: key(i) }));
    keyed.sort((a, b) => (a.k === b.k ? a.i - b.i : a.k - b.k));
    const ordered = keyed.map((x) => x.i);
    rows.push(ordered);
    const m = ordered.length;
    const w = (W - (m - 1) * GAP_X) / m;
    let h = MIN_BOX_H;
    ordered.forEach((i, j) => {
      const node = graph.nodes[i];
      const textW = w - 2 * BOX_PAD - MARK_W;
      const label = wrap(node.label, LABEL_SIZE, textW);
      const sub = node.sub ? wrap(node.sub, SUB_SIZE, textW) : [];
      h = Math.max(h, 2 * BOX_PAD + label.length * LABEL_LH + sub.length * SUB_LH + (sub.length ? 2 : 0));
      const x = j * (w + GAP_X);
      boxes[i] = { id: node.id, kind: node.kind, status: node.status, ...(node.dashed ? { dashed: true } : {}), x, y: 0, w, h: 0, label, sub, labelSize: LABEL_SIZE, subSize: SUB_SIZE };
      centre[i] = x + w / 2;
    });
    rowH.push(h);
  }

  // ---- bands: each wire takes a band in the gap under its source row and, if long, in the gap above its target row ----
  const bands = new Array<number>(Math.max(0, rowCount - 1)).fill(0);
  const plan = graph.edges.map((e) => {
    const rs = rank[at.get(e.from)!];
    const rt = rank[at.get(e.to)!];
    const src = bands[rs]++;
    const long = rt - rs >= 2;
    const tgt = long ? bands[rt - 1]++ : src;
    return { rs, rt, src, tgt, long };
  });
  const gapH = bands.map((k) => Math.max(28, BAND * k + 12));
  const rowY: number[] = [];
  const gapTop: number[] = [];
  let y = 0;
  for (let r = 0; r < rowCount; r++) {
    rowY.push(y);
    y += rowH[r];
    gapTop.push(y);
    if (r < rowCount - 1) y += gapH[r];
  }
  const height = y;
  rows.forEach((list, r) => list.forEach((i) => {
    boxes[i].y = rowY[r];
    boxes[i].h = rowH[r];
  }));
  const bandY = (g: number, i: number) => gapTop[g] + BAND * (i + 1);

  // ---- routes ----
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  let lane = 0;
  const routes = graph.edges.map((e, k) => {
    const a = boxes[at.get(e.from)!];
    const b = boxes[at.get(e.to)!];
    const p = plan[k];
    const top = a.y + a.h;
    let points: Pt[];
    let anchor: number;
    let labelY: number;
    if (p.long) {
      const xs = a.x + a.w / 2;
      const xt = b.x + b.w / 2;
      const xl = W + 6 + LANE * lane++;
      const y1 = bandY(p.rs, p.src);
      const y2 = bandY(p.rt - 1, p.tgt);
      points = [[xs, top], [xs, y1], [xl, y1], [xl, y2], [xt, y2], [xt, b.y]];
      anchor = xt;
      labelY = y2;
    } else {
      const yh = bandY(p.rs, p.src);
      const lo = Math.max(a.x, b.x) + MARGIN;
      const hi = Math.min(a.x + a.w, b.x + b.w) - MARGIN;
      labelY = yh;
      if (lo <= hi) {
        const x = (lo + hi) / 2;
        points = [[x, top], [x, b.y]];
        anchor = x;
      } else {
        const xs = clamp(b.x + b.w / 2, a.x + MARGIN, a.x + a.w - MARGIN);
        const xt = clamp(xs, b.x + MARGIN, b.x + b.w - MARGIN);
        if (Math.abs(xs - xt) < 0.5) {
          points = [[xs, top], [xs, b.y]];
          anchor = xs;
        } else {
          points = [[xs, top], [xs, yh], [xt, yh], [xt, b.y]];
          anchor = xt;
        }
      }
    }
    return { points, anchor, labelY };
  });

  // ---- labels: on the side of the wire with room ----
  const obstacles: Rect[] = boxes.map((b) => ({ x: b.x, y: b.y, w: b.w, h: b.h }));
  for (const r of routes) for (let i = 0; i + 1 < r.points.length; i++) obstacles.push(segRect(r.points[i], r.points[i + 1]));
  const placed: Rect[] = [];
  const lines: LLine[] = graph.edges.map((e, k) => {
    const { points, anchor, labelY } = routes[k];
    const text = [e.fuse ? `${num(e.fuse)} A` : '', e.gauge ?? '', ...(e.marks ?? [])].filter(Boolean).join(' · ');
    let label: LLabel | undefined;
    if (text) {
      const w = Math.ceil(text.length * CHAR_EM * LINE_LABEL_SIZE) + 4;
      const h = 15;
      const ly = labelY - 20;
      const cands: number[] = [anchor + 5, anchor - 5 - w];
      for (let j = 1; j < 80; j++) cands.push(anchor + 5 + 8 * j, anchor - 5 - w - 8 * j);
      const ok = cands.filter((x) => x >= 0 && x + w <= width);
      const free = ok.find((x) => {
        const r = { x, y: ly, w, h };
        return !obstacles.some((o) => hit(r, o, 2)) && !placed.some((o) => hit(r, o, 2));
      });
      const x = free ?? ok[0] ?? 0;
      placed.push({ x, y: ly, w, h });
      label = { text, x, y: ly, w, h, size: LINE_LABEL_SIZE };
    }
    return { edge: k, from: e.from, to: e.to, system: e.system, status: e.status, ...(e.run ? { run: e.run } : {}), points, ...(label ? { label } : {}) };
  });

  return { width, height, boxes, lines };
}
