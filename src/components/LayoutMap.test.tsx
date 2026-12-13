import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { compose } from '../engine/compose';
import { elevation } from '../engine/elevation';
import { RECIPES } from '../recipes';
import { LayoutMap, RearElevation } from './LayoutMap';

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
