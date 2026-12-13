import { describe, expect, it } from 'vitest';
import { compose } from '../engine/compose';
import { PHASES, type Recipe } from '../engine/types';
import { RECIPES } from '../recipes';
import { buildFacts, glance } from './facts';
import type { Row, Section } from './rows';

const recipe = (id: string): Recipe => RECIPES.find((r) => r.id === id)!;
const family = recipe('family-four-transit');
const couple = recipe('couple-transit');
const bare = recipe('bare-bones-transit');

const facts = (r: Recipe) => buildFacts(compose(r));
const rowOf = (s: Section[], sec: Section['id'], id: string): Row => s.find((x) => x.id === sec)!.rows.find((r) => r.id === id)!;
const labels = (s: Section[], sec: Section['id']) => s.find((x) => x.id === sec)!.rows.map((r) => r.label);

describe('buildFacts', () => {
  it('the six phases add up to what is bought now, on every sample', () => {
    for (const r of RECIPES) {
      const p = compose(r);
      const f = buildFacts(p);
      expect(f.byPhase, r.id).toHaveLength(PHASES.length);
      expect(f.byPhase.reduce((s, x) => s + x, 0), r.id).toBeCloseTo(p.totals.now, 1);
      expect(Math.abs(f.byPhase.reduce((s, x) => s + x, 0) - p.totals.now), r.id).toBeLessThanOrEqual(0.01);
      expect(f.now).toBe(p.totals.now);
      expect(f.spare).toBe(p.totals.contingency);
      expect(f.later).toBe(p.totals.later);
    }
  });

  // The task said 266 h and 60 steps; the family build has grown since (120V water heater, inverter
  // and battery picks, 2026-12-07; the bench bolted through the floor, 2026-12-03 decision), so today's numbers are 285 h and 65 steps.
  it("the family build: 4 seats, sleeps 4, 48 gal, 6 days for 4, 285 h, 65 steps (today's numbers)", () => {
    const f = facts(family);
    expect(f.seats).toBe(4);
    expect(f.sleeps).toBe(4);
    expect(f.freshGal).toBe(48);
    expect(f.waterDays).toBe(6);
    expect(f.hours).toBe(285);
    expect(f.steps).toBe(65);
    const g = glance([f]);
    expect(rowOf(g, 'glance', 'water').cells[0].text).toBe('48 gal, 6 days for 4');
    expect(rowOf(g, 'glance', 'work').cells[0].text).toBe('285 h · 65 steps');
  });

  it('gives the same facts the second time', () => {
    expect(facts(family)).toEqual(facts(family));
  });
});

describe('glance', () => {
  it('returns the two sections with their rows in order', () => {
    const g = glance([facts(family), facts(couple)]);
    expect(g.map((s) => [s.id, s.name])).toEqual([
      ['glance', 'At a glance'],
      ['phase', 'Cost by phase'],
    ]);
    expect(labels(g, 'glance')).toEqual([
      'Van',
      'Build now',
      'With spare money',
      'Bought later',
      'Seats',
      'Sleeps',
      'Fresh water',
      'Days off the grid',
      'Work',
      'Holes in the body',
      'Checks',
    ]);
    expect(labels(g, 'phase')).toEqual(['Prep', 'Floor', 'Rough-in', 'Close', 'Furniture', 'Finish']);
  });

  it("a build with no seats module says \"Van's own\"", () => {
    expect(recipe('bare-bones-transit').modules.seats).toBeUndefined();
    const g = glance([facts(family), facts(bare)]);
    expect(rowOf(g, 'glance', 'seats').cells.map((c) => c.text)).toEqual(['4', "Van's own"]);
  });

  it('a build with no power module says "No battery"', () => {
    expect(bare.modules.power).toBeUndefined();
    const g = glance([facts(bare)]);
    const c = rowOf(g, 'glance', 'power').cells[0];
    expect(c.text).toBe('No battery');
    expect(c.none).toBe(true);
  });

  it('powerDays of Infinity says "No limit"', () => {
    const f = { ...facts(family), powerDays: Infinity };
    expect(rowOf(glance([f]), 'glance', 'power').cells[0].text).toBe('No limit');
  });

  it('days off the grid print with one decimal', () => {
    const f = { ...facts(family), powerDays: 1.66 };
    expect(rowOf(glance([f]), 'glance', 'power').cells[0].text).toBe('1.7 days');
  });

  it('a build with no tank says "No tank"; no bed says "No bed"', () => {
    const f = { ...facts(family), freshGal: undefined, waterDays: undefined, sleeps: 0 };
    const g = glance([f]);
    expect(rowOf(g, 'glance', 'water').cells[0].text).toBe('No tank');
    expect(rowOf(g, 'glance', 'sleeps').cells[0].text).toBe('No bed');
  });

  it('checks say "All pass" when nothing fails or warns', () => {
    const f = { ...facts(family), fail: 0, warn: 0 };
    const c = rowOf(glance([f]), 'glance', 'checks').cells[0];
    expect(c.text).toBe('All pass');
    expect(c.status).toBe('ok');
    const bad = { ...f, fail: 1, warn: 2 };
    const d = rowOf(glance([bad]), 'glance', 'checks').cells[0];
    expect(d.text).toBe('1 fail · 2 warn');
    expect(d.status).toBe('fail');
  });

  it('shows the problems row on top only when a build has one', () => {
    expect(labels(glance([facts(family)]), 'glance')[0]).toBe('Van');
    const f = { ...facts(family), problems: ['Unknown module "x".'] };
    const g = glance([facts(family), f]);
    const first = g[0].rows[0];
    expect(first.id).toBe('problems');
    expect(first.cells[1].status).toBe('fail');
    expect(first.cells[1].list).toEqual(['Unknown module "x".']);
    expect(first.same).toBe(false);
  });

  it('the same build twice gives every row the same', () => {
    const g = glance([facts(family), facts(family)]);
    for (const s of g) for (const r of s.rows) expect(r.same, `${s.id}/${r.id}`).toBe(true);
  });

  it("column A's delta is empty and B's is B minus A, for money and counts", () => {
    const a = facts(family);
    const b = facts(couple);
    const g = glance([a, b]);
    for (const s of g) for (const r of s.rows) if (r.delta) expect(r.delta[0], `${s.id}/${r.id}`).toBeUndefined();
    const now = rowOf(g, 'glance', 'now');
    expect(now.cells.map((c) => c.money)).toEqual([a.now, b.now]);
    expect(now.delta![1]).toBeCloseTo(b.now - a.now, 2);
    expect(rowOf(g, 'glance', 'sleeps').delta![1]).toBe(b.sleeps - a.sleeps);
    expect(rowOf(g, 'glance', 'holes').delta![1]).toBe(b.holes - a.holes);
    PHASES.forEach((ph, i) => expect(rowOf(g, 'phase', ph.id).delta![1]).toBeCloseTo(b.byPhase[i] - a.byPhase[i], 2));
  });
});
