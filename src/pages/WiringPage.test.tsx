import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { compose } from '../engine/compose';
import { RECIPES } from '../recipes';
import { FUSE_BLOCK_ID, branchStatus, isEmptyOneLine, openPart } from '../components/OneLine';
import { tapTarget } from '../components/WiringDiagram';
import { layoutWiring, wiringGraph } from '../electrical/diagram';
import type { Branch } from '../electrical/circuits';
import { track } from '../analytics';
import { WiringPage, tapDiagram } from './WiringPage';

vi.mock('../analytics', async (orig) => ({ ...(await orig<typeof import('../analytics')>()), track: vi.fn() }));

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
const html = (p: ReturnType<typeof compose>) => renderToString(<WiringPage project={p} />);
const count = (s: string, needle: string) => s.split(needle).length - 1;

describe('WiringPage', () => {
  it('renders for every sample build without throwing', () => {
    for (const r of RECIPES) expect(() => html(compose(r)), r.id).not.toThrow();
  });

  it('shows every circuit of the one-line exactly once', () => {
    for (const r of RECIPES) {
      const p = compose(r);
      if (isEmptyOneLine(p.circuits)) continue;
      const out = html(p);
      const all = [...p.circuits.feeders, ...p.circuits.dc, ...(p.circuits.ac?.branches ?? [])];
      for (const b of all) expect(count(out, `data-run="${b.id}"`), `${r.id} ${b.id}`).toBe(1);
      expect(count(out, 'data-run="')).toBe(all.length);
    }
  });

  it('lists the 12 V rows as the feeders, then the fuse block in its run order', () => {
    const p = compose(RECIPES[0]);
    const out = html(p);
    const section = out.slice(out.indexOf('id="wiring-12v"'), out.indexOf('id="wiring-charging"'));
    const ids = [...section.matchAll(/data-run="([^"]+)"/g)].map((m) => m[1]);
    expect(ids).toEqual([...p.circuits.feeders, ...p.circuits.dc].map((b) => b.id));
    expect(ids.length).toBeGreaterThan(0);
  });

  it('links each row to its step and the checks line to Setup', () => {
    const p = compose(RECIPES[0]);
    const out = html(p);
    const b = p.circuits.dc[0];
    expect(out).toContain(`href="#build/${b.step}"`);
    expect(out).toContain('href="#setup"');
    expect(out).toContain('Electrical checks:');
  });

  it('shows the one-line message and no section when there is no electrical rough-in', () => {
    const { electrical: _gone, ...modules } = RECIPES[0].modules;
    const p = compose({ ...RECIPES[0], modules });
    expect(isEmptyOneLine(p.circuits)).toBe(true);
    const out = html(p);
    expect(out).toContain('No wiring in this build. Pick Electrical rough-in on Setup.');
    expect(out).not.toContain('<section');
    expect(out).not.toContain('data-run=');
    expect(out).not.toContain('<svg');
    expect(out).not.toContain('class="wd"');
  });
});

describe('WiringPage drawing', () => {
  beforeEach(() => vi.mocked(track).mockClear());

  it('draws one box per graph node, each with its label lines and a link name', () => {
    const p = compose(RECIPES[0]);
    const graph = wiringGraph(p.circuits, p.power);
    const out = html(p);
    expect(graph.nodes.length).toBeGreaterThan(0);
    expect(count(out, 'data-node="')).toBe(graph.nodes.length);
    expect(out).toContain('role="group"');
    expect(out).toContain(`Wiring diagram: ${graph.nodes.length} parts. The circuits are listed below.`);
    for (const box of layoutWiring(graph, 358).boxes) {
      expect(out, box.id).toContain(`data-node="${box.id}"`);
      for (const line of [...box.label, ...box.sub]) expect(out, `${box.id} ${line}`).toContain(`>${esc(line)}<`);
    }
    // a box reads its label, sub and status: "Fuse block, 17 circuits, 2 warnings"
    expect(out).toMatch(/aria-label="Fuse block, \d+ circuits?, [^"]+"/);
  });

  it('puts the drawing after the lede and before the segments, and keeps data-run on the rows only', () => {
    const out = html(compose(RECIPES[0]));
    expect(out.indexOf('class="lede"')).toBeLessThan(out.indexOf('class="wd"'));
    expect(out.indexOf('class="wd"')).toBeLessThan(out.indexOf('class="wseg"'));
    expect(out.slice(out.indexOf('<svg'), out.indexOf('</svg>'))).not.toContain('data-run=');
  });

  it('sends the fuse block box to the fuse block list, and a wire to its card', () => {
    const p = compose(RECIPES[0]);
    const graph = wiringGraph(p.circuits, p.power);
    const block = graph.nodes.find((n) => n.id === 'fuse-block')!;
    expect(tapTarget(block)).toEqual({ section: '12v', hashId: FUSE_BLOCK_ID, rows: true });
    expect(renderToString(<WiringPage project={p} />)).toContain(`id="${FUSE_BLOCK_ID}"`);
    expect(tapTarget({ run: 'run-x' })).toEqual({ section: '12v', hashId: 'wiring-12v', run: 'run-x' });
    expect(tapTarget({})).toBeNull();
    const source = graph.nodes.find((n) => n.kind === 'source' || n.kind === 'charger');
    if (source) expect(tapTarget(source)).toEqual({ section: 'charging', hashId: 'wiring-charging' });
  });

  it('opens the worst row of the group and scrolls to it, leaving the address alone', () => {
    const rows = (s: string) => ({ 'details.warn': warnRow, details: firstRow }[s] ?? null);
    const firstRow = { open: false };
    const warnRow = { open: false };
    const scrollIntoView = vi.fn();
    const list = { querySelector: rows };
    const heading = { querySelector: () => null, nextElementSibling: list, scrollIntoView };
    const doc = { getElementById: (id: string) => (id === FUSE_BLOCK_ID ? heading : null), querySelector: () => null } as unknown as Document;
    openPart({ section: '12v', hashId: FUSE_BLOCK_ID, rows: true }, doc);
    expect(warnRow.open).toBe(true);
    expect(firstRow.open).toBe(false);
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'start' });
  });

  it('opens a card by its data-run', () => {
    const card = { open: false, scrollIntoView: vi.fn() };
    const doc = { getElementById: () => null, querySelector: (s: string) => (s === '[data-run="run-x"]' ? card : null) } as unknown as Document;
    openPart({ section: '12v', hashId: 'wiring-12v', run: 'run-x' }, doc);
    expect(card.open).toBe(true);
    expect(card.scrollIntoView).toHaveBeenCalledWith({ block: 'start' });
  });

  it('sends wiring_viewed with from: diagram, and keeps the row that opens from counting again', () => {
    const sent = new Set<'12v' | 'charging' | '120v'>();
    const heading = { querySelector: () => null, nextElementSibling: null, scrollIntoView: vi.fn() };
    const doc = { getElementById: (id: string) => (id === FUSE_BLOCK_ID ? heading : null), querySelector: () => null } as unknown as Document;
    tapDiagram({ section: '12v', hashId: FUSE_BLOCK_ID, rows: true }, sent, doc);
    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith('wiring_viewed', { section: '12v', from: 'diagram' });
    expect(sent.has('12v')).toBe(true);
  });
});

describe('branchStatus', () => {
  const base: Branch = {
    id: 'run-x', label: 'X', system: 'dc', from: 'fuse-block', wire: 'wire-14awg', gauge: '14 AWG', oneWayFt: 10, amps: 5,
    ampsSource: 'spec', fuse: 10, fuseFrom: 'sized', maxFuse: 15, dropPct: 1, dropLimit: 3, step: 'wires',
  };
  it('passes a branch inside its limits', () => {
    expect(branchStatus(base)).toEqual({ status: 'ok', reasons: [] });
  });
  it('fails a fuse bigger than the wire allows', () => {
    const s = branchStatus({ ...base, fuse: 30 });
    expect(s.status).toBe('fail');
    expect(s.reasons[0]).toContain('30 A fuse');
  });
  it('warns on a drop over its limit and says what to do', () => {
    const s = branchStatus({ ...base, dropPct: 10 });
    expect(s.status).toBe('warn');
    expect(s.reasons[0]).toMatch(/^10% drop: (use |shorten)/);
  });
  it('leaves the PV string and the shore run alone', () => {
    expect(branchStatus({ ...base, system: 'pv', fuse: 99, dropPct: 50 }).status).toBe('ok');
    expect(branchStatus({ ...base, id: 'run-shore', system: 'ac', fuse: 99 }).status).toBe('ok');
  });
});
