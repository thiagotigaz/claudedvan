// The one-line diagram's circuits: for every wired run, its wire, amps, fuse and voltage drop.
// Spec: docs/specs/wiring-and-safety.md §5.3, §5.4. Pure: nothing here changes a run, a fixture or a part.
// `compose` calls it after every module's `settle`; the checks (WS-05, WS-08) read its result.

import { VOLTS } from '../engine/energy';
import type { Fixture, Load, PowerPart, Run, VanManual } from '../engine/types';
import { FUSES, fuseFor, type FuseFamily } from './fuses';
import { maxFuse, WIRES, type Wire } from './wire';

export interface Branch {
  /** the run id: what is written on both ends of the wire */
  id: string;
  /** the fixture's label */
  label: string;
  system: 'dc' | 'ac' | 'main' | 'pv';
  from: 'fuse-block' | 'busbar' | 'ac-panel' | 'ccp' | 'pv';
  /** what a feeder reaches; set for the feeders, not for fuse block circuits or 120 V branches */
  to?: 'fuse-block' | 'inverter' | 'cupboard' | 'dcdc' | 'mppt' | 'appliance' | 'amp';
  /** catalog item */
  wire: string;
  /** "14 AWG" */
  gauge: string;
  /** run.ft, never recomputed */
  oneWayFt: number;
  /** the fixture's draw */
  amps: number;
  ampsSource: 'spec' | 'estimate';
  /** the maker's, or fuseFor(amps × 1.25) */
  fuse: number;
  fuseFrom: 'maker' | 'sized';
  /** what the wire allows */
  maxFuse: number;
  /** at `amps`, round trip */
  dropPct: number;
  dropLimit: 3 | 10;
  /** the step that pulls it */
  step: string;
}

/** Where a charging source comes in: the maker's connection point, the starter battery, the controller or the inlet. */
export interface Feed {
  label: string;
  amps?: number;
  /** the fuse or breaker at this end, amps */
  fuse?: number;
  /** the maker's manual page, for a van's connection point */
  page?: string;
  where?: string;
}

export interface OneLine {
  /** CCP2 or the starter battery; the solar controller; the shore inlet */
  charging: { alternator?: Feed; solar?: Feed; shore?: Feed };
  battery?: { label: string; ah: number; bmsAmps: number; mainFuse: number; switch: boolean; shunt: boolean };
  /** busbar to fuse block, inverter, DC-DC, MPPT, 12V air conditioner, amplifier */
  feeders: Branch[];
  /** the fuse block's circuits, in run order */
  dc: Branch[];
  ac?: {
    source: 'inverter' | 'inverter-charger' | 'shore' | 'none';
    transfer: 'internal' | 'separate' | 'none';
    panel: boolean;
    branches: Branch[];
  };
  /** "No battery picked yet: fuses are what to buy later." */
  notes: string[];
}

/** What `circuits` reads: a narrow slice of the project, so `compose` can call it before the `Project` exists. */
export interface CircuitsInput {
  runs: Run[];
  fixtures: Fixture[];
  power: PowerPart[];
  van: { manual?: Pick<VanManual, 'upfit'> };
  loads: Load[];
}

/** The inverter's DC-side efficiency at full power, for the current a run carries to it. */
export const INVERTER_EFFICIENCY = 0.85;
const AC_VOLTS = 120;
/** NEC 240.6(A) standard breaker sizes in amps, up to the 50 A of the largest 120V branch here. */
const AC_BREAKERS = [15, 20, 30, 40, 50];

/** Round-trip voltage drop in percent: 2 × one-way feet × ohms per 1,000 ft / 1,000 × amps ÷ volts × 100. */
export function voltageDropPct(wire: Wire, oneWayFt: number, amps: number, volts: number): number {
  return (((2 * oneWayFt * wire.resistancePer1000ft.value) / 1000) * amps) / volts * 100;
}

const part = (power: PowerPart[], ...kinds: PowerPart['kind'][]) => power.find((p) => kinds.includes(p.kind));

/** The fuse for a branch with no maker's fuse: the next standard size over 125% of its current. */
function sized(amps: number, wire: Wire): number {
  const need = amps * 1.25;
  if (wire.use === 'ac') return AC_BREAKERS.find((s) => s >= need) ?? AC_BREAKERS[AC_BREAKERS.length - 1];
  const family: FuseFamily = need <= 40 ? 'ato' : 'anl';
  return fuseFor(need, family) ?? FUSES.anl.sizes[FUSES.anl.sizes.length - 1];
}

/** The fuse block's circuits grouped by fuse size, smallest first, each with the labels on its fuse. */
export function fuseGroups(oneLine: OneLine): { fuse: number; labels: string[] }[] {
  const groups = new Map<number, string[]>();
  for (const b of oneLine.dc) groups.set(b.fuse, [...(groups.get(b.fuse) ?? []), b.label]);
  return [...groups.entries()].sort((a, b) => a[0] - b[0]).map(([fuse, labels]) => ({ fuse, labels }));
}

/** The fuse list for the connect step: "15 A: roof fan, reading lights; 30 A: fridge, water pump". Empty with no circuits. */
export function fuseListText(oneLine: OneLine): string {
  return fuseGroups(oneLine)
    .map((g) => `${g.fuse} A: ${g.labels.map((l) => l.charAt(0).toLowerCase() + l.slice(1)).join(', ')}`)
    .join('; ');
}

export function circuits(input: CircuitsInput): OneLine {
  const { runs, fixtures, power, van } = input;
  const upfit = van.manual?.upfit;
  const battery = part(power, 'battery');
  const station = part(power, 'station');
  const mainFuse = part(power, 'main-fuse');
  const dcdc = part(power, 'dcdc');
  const inverter = part(power, 'inverter', 'inverter-charger');
  const controller = part(power, 'solar-controller');

  const feeders: Branch[] = [];
  const dc: Branch[] = [];
  const acBranches: Branch[] = [];

  for (const run of runs) {
    const wire = WIRES[run.item];
    if (!wire || run.ft === undefined) continue; // pipes and hoses; a run whose length compose has not set
    const fixture = fixtures.find((f) => run.id === `run-${f.id}`);

    let system: Branch['system'];
    let from: Branch['from'];
    let list: Branch[];
    let to: Branch['to'];
    // what the run carries when its fixture states no draw, and the part that fuses it
    let amps = fixture?.draw?.amps;
    const ampsSource: Branch['ampsSource'] = fixture?.draw?.source ?? 'estimate';
    let makerFuse = fixture?.draw?.fuse;

    if (run.system === 'dc' && wire.use === 'pv') {
      system = 'pv';
      from = 'pv';
      to = 'mppt';
      list = feeders;
      makerFuse ??= part(power, 'pv-breaker')?.fuse;
    } else if (run.system === 'dc' && run.item === 'amp-kit-8awg') {
      // the amplifier's feeder, recognised from its run: the sound module publishes no power part
      system = 'dc';
      from = 'busbar';
      to = 'amp';
      list = feeders;
    } else if (run.system === 'dc') {
      system = 'dc';
      from = 'fuse-block';
      list = dc;
    } else if (run.system === 'ac') {
      system = 'ac';
      from = 'ac-panel';
      list = acBranches;
    } else if (run.system === 'main') {
      system = 'main';
      list = feeders;
      if (run.id === 'run-main') {
        // the charging pair to CCP2 or the starter battery, carrying what the DC-DC charger takes
        from = 'ccp';
        to = 'dcdc';
        amps ??= dcdc?.amps ?? (dcdc?.watts ? Math.round(dcdc.watts / VOLTS) : undefined);
        makerFuse ??= dcdc?.fuse;
      } else if (run.id === 'run-cupboard') {
        // the battery pair to the bay: what the inverter pulls at full power, through its own 150 A fuse
        from = 'busbar';
        to = 'cupboard';
        amps ??= inverter?.watts ? Math.ceil(inverter.watts / (VOLTS * INVERTER_EFFICIENCY)) : (battery?.bmsAmps ?? undefined);
        makerFuse ??= power.find((p) => p.kind === 'feeder' && p.id === 'cupboard-fuse')?.fuse;
      } else {
        // a 12V appliance on its own heavy cable, such as the 12V air conditioner
        from = 'busbar';
        to = 'appliance';
        makerFuse ??= power.find((p) => p.kind === 'feeder' && p.wire === run.item)?.fuse;
      }
    } else {
      continue; // spk, cold, hot, fill: not circuits
    }

    const a = amps ?? 0;
    const volts = system === 'ac' ? AC_VOLTS : VOLTS; // PV pairs run at their string's voltage, which is higher: 12.8 V overstates the drop
    list.push({
      id: run.id,
      label: fixture?.label ?? run.label,
      system,
      from,
      ...(to ? { to } : {}),
      wire: wire.item,
      gauge: wire.gauge,
      oneWayFt: run.ft,
      amps: a,
      ampsSource,
      fuse: makerFuse ?? sized(a, wire),
      fuseFrom: makerFuse === undefined ? 'sized' : 'maker',
      maxFuse: maxFuse(wire),
      dropPct: voltageDropPct(wire, run.ft, a, volts),
      dropLimit: fixture?.draw?.drop ?? 3,
      step: run.step,
    });
  }

  // ---- charging sources ----
  const charging: OneLine['charging'] = {};
  if (dcdc || runs.some((r) => r.id === 'run-main')) {
    charging.alternator = upfit
      ? { label: upfit.label, amps: upfit.amps, page: upfit.page, where: upfit.where }
      : { label: 'the starter battery' };
  }
  if (controller || part(power, 'pv-breaker')) {
    charging.solar = { label: controller?.label ?? 'Solar controller', fuse: controller?.fuse };
  }
  const shoreFixture = fixtures.find((f) => f.id === 'shore');
  const hasShore = !!shoreFixture || !!part(power, 'shore-charger', 'inverter-charger');
  if (hasShore) charging.shore = { label: 'Shore inlet', amps: shoreFixture?.draw?.amps };

  // ---- the AC side ----
  // A shore inlet feeding a separate inverter reports no transfer switch unless the part list holds a `transfer`
  // part: only that makes it 'separate' (spec §6 E-AC3, §11). The panel is there when an `ac-panel` part is.
  const source: NonNullable<OneLine['ac']>['source'] = inverter
    ? inverter.kind === 'inverter-charger'
      ? 'inverter-charger'
      : 'inverter'
    : hasShore
      ? 'shore'
      : 'none';
  const transfer: NonNullable<OneLine['ac']>['transfer'] =
    inverter?.kind === 'inverter-charger' ? 'internal' : part(power, 'transfer') ? 'separate' : 'none';

  const notes: string[] = [];
  if (!battery && !station) notes.push('No battery picked yet: fuses are what to buy later.');

  const result: OneLine = { charging, feeders, dc, notes };
  if (battery) {
    result.battery = {
      label: battery.label,
      ah: battery.ah ?? 0,
      bmsAmps: battery.bmsAmps ?? 0,
      mainFuse: mainFuse?.fuse ?? 0,
      switch: !!part(power, 'switch'),
      shunt: !!part(power, 'shunt'),
    };
  }
  if (acBranches.length > 0 || source !== 'none') {
    result.ac = { source, transfer, panel: !!part(power, 'ac-panel'), branches: acBranches };
  }
  return result;
}
