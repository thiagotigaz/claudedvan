import type { VanProfile } from '../engine/types';

/**
 * Every van the tool knows: each `src/vans/<id>.ts` exports one VanProfile and is picked up here,
 * so adding a van never touches this file (parallel van PRs used to conflict on this list).
 * Order is stable: the Transit 148 high roof first (`vanById` falls back to it), the rest by id.
 */
const DEFAULT_VAN = 'transit-148-hr';

const isVan = (x: unknown): x is VanProfile =>
  typeof x === 'object' && x !== null && typeof (x as VanProfile).id === 'string' && 'params' in x;

const found = Object.values(import.meta.glob<Record<string, unknown>>('./*.ts', { eager: true }))
  .flatMap((mod) => Object.values(mod))
  .filter(isVan);

export const VANS: VanProfile[] = [...new Map(found.map((v) => [v.id, v])).values()].sort((a, b) =>
  a.id === DEFAULT_VAN ? -1 : b.id === DEFAULT_VAN ? 1 : a.id.localeCompare(b.id),
);
export const vanById = (id: string) => VANS.find((v) => v.id === id) ?? VANS[0];
