// A branch's status, shared by the cards (OneLine.tsx) and the wiring drawing (diagram.ts).
// Spec: docs/specs/wiring-diagram.md §4. Pure.

import { VOLTS } from '../engine/energy';
import { voltageDropPct, type Branch } from './circuits';
import { WIRES } from './wire';

const AC_VOLTS = 120;

const num = (n: number) => String(Math.round(n * 10) / 10);

export interface BranchStatus {
  status: 'ok' | 'warn' | 'fail';
  /** why, one short line each, empty when the row passes */
  reasons: string[];
}

/** The thinnest wire of the same use that carries the branch within its drop limit. */
function fittingGauge(b: Branch): string | undefined {
  const use = WIRES[b.wire]?.use;
  const volts = b.system === 'ac' ? AC_VOLTS : VOLTS;
  return Object.values(WIRES)
    .filter((w) => w.use === use && w.ampacity.value >= b.amps)
    .sort((x, y) => y.awg - x.awg)
    .find((w) => voltageDropPct(w, b.oneWayFt, b.amps, volts) <= b.dropLimit)?.gauge;
}

/**
 * A row's status, derived the way the checks decide it: a fuse over what the wire allows fails
 * (the shore run is protected by the panel, a PV string by its own rules); a drop over its limit warns.
 */
export function branchStatus(b: Branch): BranchStatus {
  const reasons: string[] = [];
  let status: BranchStatus['status'] = 'ok';
  const pv = b.system === 'pv';
  if (!pv && b.id !== 'run-shore' && b.fuse > b.maxFuse) {
    status = 'fail';
    reasons.push(`${num(b.fuse)} A ${b.system === 'ac' ? 'breaker' : 'fuse'}, but the wire takes ${num(b.maxFuse)} A`);
  }
  if (!pv && b.dropPct > b.dropLimit) {
    if (status === 'ok') status = 'warn';
    const fit = fittingGauge(b);
    reasons.push(`${num(b.dropPct)}% drop: ${fit ? `use ${fit}` : 'shorten the run'}`);
  }
  return { status, reasons };
}
