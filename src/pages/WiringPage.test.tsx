import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { compose } from '../engine/compose';
import { RECIPES } from '../recipes';
import { branchStatus, isEmptyOneLine } from '../components/OneLine';
import type { Branch } from '../electrical/circuits';
import { WiringPage } from './WiringPage';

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
