import type { Solid } from '../engine/types';

/**
 * How far along the van (inches from the rear doors) the shell outline has to reach to sit under
 * every box: the shell length, or further when something (the roof rack, the bench) overhangs it.
 */
export function shellEnd(shellLength: number, solids: Pick<Solid, 'd1'>[]): number {
  return Math.max(shellLength, ...solids.map((s) => s.d1));
}
