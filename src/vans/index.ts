import type { VanProfile } from '../engine/types';

/**
 * Every van the tool knows: each `src/vans/<id>.ts` exports one VanProfile and is picked up here,
 * so adding a van never touches this file (parallel van PRs used to conflict on this list).
 * Order is stable: the Transit 148 high roof first (`vanById` falls back to it), the rest by id.
 */
const DEFAULT_VAN = 'transit-148-hr';

const isVan = (x: unknown): x is VanProfile =>
  typeof x === 'object' && x !== null && typeof (x as VanProfile).id === 'string' && 'params' in x;

const found = Object.values(import.meta.glob<Record<string, unknown>>(['./*.ts', '!./index.ts', '!./*.test.ts'], { eager: true }))
  .flatMap((mod) => Object.values(mod))
  .filter(isVan);

export const VANS: VanProfile[] = [...new Map(found.map((v) => [v.id, v])).values()].sort((a, b) =>
  a.id === DEFAULT_VAN ? -1 : b.id === DEFAULT_VAN ? 1 : a.id.localeCompare(b.id),
);
export const vanById = (id: string) => VANS.find((v) => v.id === id) ?? VANS[0];

export interface VanWheelbaseGroup {
  wheelbase: number;
  vans: VanProfile[];
}
export interface VanMakeGroup {
  make: string;
  wheelbases: VanWheelbaseGroup[];
}

const ROOF_ORDER = ['Low roof', 'Standard roof', 'Medium roof', 'High roof', 'Extended high roof'];

/** Vans grouped for the picker: make (first-seen order), then wheelbase (ascending), then roof (low to high). */
export function vanGroups(vans: VanProfile[] = VANS): VanMakeGroup[] {
  const out: VanMakeGroup[] = [];
  for (const v of vans) {
    let m = out.find((g) => g.make === v.make);
    if (!m) {
      m = { make: v.make, wheelbases: [] };
      out.push(m);
    }
    let w = m.wheelbases.find((g) => g.wheelbase === v.wheelbase);
    if (!w) {
      w = { wheelbase: v.wheelbase, vans: [] };
      m.wheelbases.push(w);
    }
    w.vans.push(v);
  }
  const rank = (v: VanProfile) => {
    const i = ROOF_ORDER.indexOf(v.roof);
    return i < 0 ? ROOF_ORDER.length : i;
  };
  for (const m of out) {
    m.wheelbases.sort((a, b) => a.wheelbase - b.wheelbase);
    for (const w of m.wheelbases) w.vans.sort((a, b) => rank(a) - rank(b)); // stable: unknown roofs keep list order
  }
  return out;
}
