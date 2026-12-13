import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { compose } from '../engine/compose';
import { elevation } from '../engine/elevation';
import { RECIPES } from '../recipes';
import { AboveMap, LayoutMap, RearElevation } from './LayoutMap';

const count = (s: string, needle: string) => s.split(needle).length - 1;

/** Every element in a rendered tree, depth first (only plain elements: RearElevation has no child components). */
function walk(node: ReactNode, out: ReactElement<Record<string, unknown>>[] = []): ReactElement<Record<string, unknown>>[] {
  if (Array.isArray(node)) node.forEach((n) => walk(n, out));
  else if (isValidElement<Record<string, unknown>>(node)) {
    out.push(node);
    walk(node.props.children as ReactNode, out);
  }
  return out;
}

type Style = { transform?: string };
const moverGroups = (node: ReactNode) => walk(node).filter((e) => typeof e.props['data-mover'] === 'string');
const moveOf = (g: ReactElement<Record<string, unknown>>) => (g.props.style as Style).transform;

describe('LayoutMap, Closed / Open', () => {
  // +d and +h are up the page, so they are -y; the plan draws x and d, the rear view x and h
  const planMove = (t: { x?: number; d?: number }) => `translate(${t.x ?? 0}px, ${-(t.d ?? 0) || 0}px)`;
  const rearMove = (t: { x?: number; h?: number }) => `translate(${t.x ?? 0}px, ${-(t.h ?? 0) || 0}px)`;

  it('moves the group of each mover by exactly its travel when open and by nothing when closed, in both views', () => {
    let seen = 0;
    for (const r of RECIPES) {
      const p = compose(r);
      for (const open of [0, 1]) {
        const views = [
          { name: 'plan', groups: moverGroups(AboveMap({ project: p, open })), move: planMove },
          { name: 'rear', groups: moverGroups(RearElevation({ project: p, open })), move: rearMove },
        ];
        for (const v of views) {
          for (const g of v.groups) {
            const id = g.props['data-mover'] as string;
            const m = p.movers.find((x) => x.id === id);
            expect(m, `${r.id} ${v.name} ${id}`).toBeDefined();
            expect(moveOf(g), `${r.id} ${v.name} ${id} open ${open}`).toBe(open ? v.move(m!.travel) : 'translate(0px, 0px)');
            seen++;
          }
        }
      }
    }
    expect(seen).toBeGreaterThan(0);
  });

  it('puts each mover in one group in the plan view, and its boxes only there', () => {
    const p = compose({ ...RECIPES[0] });
    const groups = moverGroups(AboveMap({ project: p }));
    const ids = groups.map((g) => g.props['data-mover']);
    expect(groups.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
    expect(p.movers.length).toBeGreaterThan(0);
    for (const id of ids) expect(p.movers.some((m) => m.id === id)).toBe(true);
  });

  it('draws the same boxes closed and open, so only the transforms differ', () => {
    const p = compose({ ...RECIPES[0] });
    const strip = (s: string) => s.replace(/transform:[^"]*/g, '');
    expect(strip(renderToString(<AboveMap project={p} open={1} />))).toBe(strip(renderToString(<AboveMap project={p} open={0} />)));
    expect(strip(renderToString(<RearElevation project={p} open={1} />))).toBe(strip(renderToString(<RearElevation project={p} open={0} />)));
  });

  it('shows a Closed / Open switch with Closed pressed first, only with the tabs', () => {
    const p = compose({ ...RECIPES[0] });
    const tabbed = renderToString(<LayoutMap project={p} tabs />);
    expect(tabbed).toMatch(/aria-pressed="true"[^>]*>Closed</);
    expect(tabbed).toMatch(/aria-pressed="false"[^>]*>Open</);
    expect(renderToString(<LayoutMap project={p} />)).not.toContain('aria-pressed');
  });
});

describe('LayoutMap, Rear doors tab', () => {
  it('draws one area per elevation() area for every sample build', () => {
    for (const r of RECIPES) {
      const p = compose(r);
      const html = renderToString(<RearElevation project={p} onPick={() => {}} />);
      expect(count(html, 'data-area="'), r.id).toBe(elevation(p, 'rear', 0).areas.length);
    }
  });

  it('calls onPick with the under-bed slot when its area is clicked', () => {
    const p = compose({ ...RECIPES[0] });
    expect(p.modules.find((m) => m.slot === 'underbed')?.def.id).toBe('slab-drawers');
    const onPick = vi.fn();
    const area = walk(RearElevation({ project: p, onPick })).find((e) => e.props['data-area'] === 'underbed');
    expect(area).toBeDefined();
    (area!.props.onClick as () => void)();
    expect(onPick).toHaveBeenCalledWith('underbed');
  });

  it('shows the Above map first, with the tabs only when asked for', () => {
    const p = compose({ ...RECIPES[0] });
    const plain = renderToString(<LayoutMap project={p} />);
    expect(plain).not.toContain('role="tablist"');
    expect(plain).not.toContain('data-area=');
    const tabbed = renderToString(<LayoutMap project={p} tabs caption={(v) => <p>{`caption ${v}`}</p>} />);
    expect(tabbed).toContain('role="tablist"');
    expect(tabbed).toContain('id="lm-tab-rear"');
    expect(tabbed).toContain('Rear doors');
    expect(tabbed).toContain('caption above');
    expect(tabbed).not.toContain('data-area=');
    expect(tabbed).toContain('Floor plan of the build');
  });
});
