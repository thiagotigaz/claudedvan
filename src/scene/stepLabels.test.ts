import { describe as suite, expect, it } from 'vitest';
import { compose, type Project } from '../engine/compose';
import { describe } from '../engine/describe';
import { howOf } from '../engine/types';
import { RECIPES } from '../recipes';
import { stepLabels } from './stepLabels';
import { stepParts } from './stepParts';

const family = RECIPES[0];
const project = compose(family);
const OPTS = { only: false, seeThrough: false, showAnchors: false, cam: { side: 0 as const, above: false } };

/** the labels the Build page would show for a step, with `sub` the instruction picked (null: the whole step) */
function labelsFor(p: Project, stepId: string, sub: number | null) {
  const cur = p.stepIndex.get(stepId)!;
  const subs = p.steps[cur].how.map(howOf);
  const show = sub !== null ? subs[sub]?.show : undefined;
  const parts = stepParts(p, cur, { ...OPTS, show });
  const ids = new Set<string>();
  for (const s of p.solids) if (s.step === stepId) ids.add(s.part);
  for (const r of p.runs) if (r.step === stepId) ids.add(r.id);
  const stepThings = [...ids].map((id) => ({ id }));
  return { labels: stepLabels(p, parts, { stepId, show, sub, stepThings }), parts, show, subs };
}

suite('stepLabels', () => {
  it("the layout step's labels name real parts", () => {
    const { labels } = labelsFor(project, 'layout', null);
    expect(labels.length).toBeGreaterThan(0);
    for (const l of labels) {
      // a label key is `part:side`, or a run or fixture id
      const id = l.key.split(':')[0];
      expect(describe(project, id), `${l.key} (${l.text})`).not.toBeNull();
      expect(l.text.length).toBeGreaterThan(0);
    }
  });

  it('tag keys are unique on every step', () => {
    for (const step of project.steps) {
      const { labels } = labelsFor(project, step.id, null);
      const keys = labels.map((l) => l.key);
      expect(new Set(keys).size, step.id).toBe(keys.length);
    }
  });

  it('names a run by its own label, with its length', () => {
    const run = project.runs.find((r) => r.ft);
    expect(run).toBeDefined();
    const parts = stepParts(project, project.stepIndex.get(run!.step)!, { ...OPTS, show: ['@runs'] });
    const labels = stepLabels(project, parts, { stepId: run!.step, show: ['@runs'], sub: 0, stepThings: [] });
    const mine = labels.find((l) => l.key === run!.id);
    // grouped by system when many are lit; otherwise each run is tagged by its own id
    if (mine) {
      expect(mine.text).toBe(run!.label);
      expect(mine.sub).toBe(`${run!.ft} ft`);
    } else {
      expect(labels.some((l) => l.key.startsWith('sys:'))).toBe(true);
    }
  });

  it('groups runs by system when more than 8 are lit', () => {
    // the first step that lights more than 8 runs when every run is pointed at
    const step = project.steps.find((s) => {
      const parts = stepParts(project, project.stepIndex.get(s.id)!, { ...OPTS, show: ['@runs'] });
      return parts.runs.length > 8;
    });
    expect(step, 'a step with more than 8 runs').toBeDefined();
    const { labels, parts } = (() => {
      const cur = project.stepIndex.get(step!.id)!;
      const parts = stepParts(project, cur, { ...OPTS, show: ['@runs'] });
      return { parts, labels: stepLabels(project, parts, { stepId: step!.id, show: ['@runs'], sub: 0, stepThings: [] }) };
    })();
    const systems = new Set(parts.runs.map((r) => r.system));
    const groups = labels.filter((l) => l.key.startsWith('sys:'));
    expect(groups.map((l) => l.key).sort()).toEqual([...systems].map((s) => `sys:${s}`).sort());
    // no single run is tagged on its own
    expect(labels.some((l) => parts.runs.some((r) => r.id === l.key))).toBe(false);
    for (const gl of groups) expect(gl.sub).toMatch(/^\d+ of them$/);
  });

  it('with a show list, tags only what it points at', () => {
    const fx = project.fixtures[0];
    expect(fx).toBeDefined();
    const show = [fx.id];
    const cur = project.stepIndex.get(fx.step)!;
    const parts = stepParts(project, cur, { ...OPTS, show });
    const labels = stepLabels(project, parts, { stepId: fx.step, show, sub: 0, stepThings: [] });
    expect(labels.map((l) => l.key)).toEqual([fx.id]);
    expect(labels[0].text).toBe(fx.label);
  });

  it('follows the show list of each instruction of a step, and tags only what it points at', () => {
    const step = project.steps.find((s) => s.how.some((h) => howOf(h).show?.length));
    expect(step).toBeDefined();
    const subs = step!.how.map(howOf);
    subs.forEach((sub, i) => {
      if (!sub.show?.length) return;
      const { labels, parts } = labelsFor(project, step!.id, i);
      for (const l of labels) {
        const id = l.key.replace(/^a:/, '').replace(/^sys:/, '').split(':')[0];
        const named =
          parts.shown.some((s) => s.part === id) || parts.surfaces.some((s) => s.part === id) || parts.runs.some((r) => r.id === id || r.system === id) || parts.fixtures.some((f) => f.id === id) || parts.anchors.some((a) => a.type === id);
        expect(named, `${step!.id} #${i}: ${l.key}`).toBe(true);
      }
    });
  });

  it('with no show list and no things in the step, gives no labels', () => {
    const cur = project.stepIndex.get(project.steps[0].id)!;
    const parts = stepParts(project, cur, { ...OPTS });
    expect(stepLabels(project, parts, { stepId: project.steps[0].id, show: undefined, sub: null, stepThings: [] })).toEqual([]);
  });
});
