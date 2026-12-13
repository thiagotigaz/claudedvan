// Safety rules on steps (docs/specs/wiring-and-safety.md §7.1, §7.4). Like the van maker's manual rules, a rule has a step,
// a `when` (a test on what the composed build has) and its text; unlike them, the source is not in the text but in `cite`.
// The text is the app's own words: it never names its source. `applySafety` (apply.ts) puts the rules that hold on the steps.

import { E_CITES } from '../electrical/checks';
import type { OneLine } from '../electrical/circuits';
import { CITES, type BomLine, type Cite, type FloorHole, type PowerPart, type Solid } from '../engine/types';

/** What the composed build has, read from its parts, lines and holes, never from module ids alone. */
export interface BuildFacts {
  /** a battery bank */
  battery: boolean;
  /** 120V branches */
  ac: boolean;
  /** a shore inlet and an inverter (or an inverter-charger) */
  shoreAndInverter: boolean;
  /** the build carries propane: a propane cylinder or a propane detector is bought */
  propane: boolean;
  /** a bed's parts are in the build */
  bed: boolean;
  /** a bench module's parts are in the build (the factory bench drawn for orientation does not count) */
  bench: boolean;
  /** a fuel heater or combi's parts are in the build */
  fuelHeater: boolean;
  /** the steps that drill through the floor */
  holeSteps: string[];
  /** the step that buys the propane detector */
  lpAlarmStep?: string;
  /** the step of the propane cylinder, or of a built-in cooktop */
  lpLockerStep?: string;
}

export interface SafetyRule {
  id: string;
  /** a step id, or the step ids this build puts it on */
  step: string | ((b: BuildFacts) => (string | undefined)[]);
  when: (b: BuildFacts) => boolean;
  /** plain words, the app's own: never names the source */
  text: string;
  cite: Cite[];
  show?: string[];
}

export interface BuildFactsInput {
  oneLine: Pick<OneLine, 'ac' | 'charging'>;
  power: PowerPart[];
  lines: BomLine[];
  solids: Solid[];
  holes: FloorHole[];
}

const BED_PARTS = new Set(['bed-deck', 'bed-beam', 'bunk-deck', 'bunk-frame']);
const BENCH_PARTS = new Set(['bench', 'bench-frame']);
const HEATER_PARTS = new Set(['heater', 'combi']);

export function buildFacts({ oneLine, power, lines, solids, holes }: BuildFactsInput): BuildFacts {
  const built = solids.filter((s) => s.kind !== 'future');
  const has = (parts: Set<string>) => built.some((s) => parts.has(s.part));
  const alarm = lines.find((l) => l.item === 'lp-co-alarm');
  const cylinder = lines.find((l) => l.item === 'propane-cylinder');
  const cooktop = lines.find((l) => l.item === 'cooktop-2');
  return {
    battery: power.some((p) => p.kind === 'battery'),
    ac: (oneLine.ac?.branches.length ?? 0) > 0,
    shoreAndInverter: !!oneLine.charging.shore && power.some((p) => p.kind === 'inverter' || p.kind === 'inverter-charger'),
    propane: !!(alarm || cylinder),
    bed: has(BED_PARTS),
    bench: has(BENCH_PARTS),
    fuelHeater: has(HEATER_PARTS),
    holeSteps: [...new Set(holes.map((h) => h.step))],
    lpAlarmStep: alarm?.step,
    lpLockerStep: (cylinder ?? cooktop)?.step,
  };
}

const e = E_CITES;

export const SAFETY_RULES: SafetyRule[] = [
  {
    id: 'lfp-mount', step: 'power-mount', when: (b) => b.battery,
    text: "Strap each battery in its tray so it can't move in a crash; leave 3/4\" of air on every side; no sealed box.",
    cite: [CITES['M-LFP1'], CITES['M-LFP2']],
  },
  {
    id: 'lfp-cold', step: 'power-connect', when: (b) => b.battery,
    text: 'LiFePO4 must not charge below freezing; check the BMS cuts charging in the cold, or keep the bay warm.',
    cite: [CITES['M-LFP1'], CITES['M-LFP2']],
  },
  {
    id: 'main-fuse-close', step: 'power-connect', when: (b) => b.battery,
    text: "The main fuse goes on the battery's positive post, within 7\" (72\" only if the cable is sheathed all the way); the battery switch next to it, where you can reach it.",
    cite: [e['A-FUSE7'], CITES['A-SW'], e['V-AIC']],
  },
  {
    id: 'ac-panel', step: 'power-connect', when: (b) => b.ac,
    text: 'Each 120V run lands on its own breaker; outlets are GFCI; the inverter is one listed for RV use.',
    cite: [e['N-SMALL'], e['N-551']],
  },
  {
    id: 'transfer', step: 'power-connect', when: (b) => b.shoreAndInverter,
    text: 'Shore power and the inverter meet only in the transfer switch or the inverter-charger, which switches neutral too; neutral and ground are bonded only at the source in use.',
    cite: [e['N-551-XFER'], e['A-XFER'], e['A-31']],
  },
  {
    id: 'alarm-test', step: 'safety-kit', when: () => true,
    text: 'Press test every alarm monthly; write the replace-by date on each (smoke 10 years, CO 10 years, propane 5 years).',
    cite: [CITES['M-SMOKE'], CITES['M-CO'], CITES['M-LP']],
  },
  {
    id: 'two-ways-out', step: 'safety-kit', when: (b) => b.bed,
    text: 'Show everyone, the kids too, how to open the sliding door and the rear doors from inside in the dark; keep the aisle clear at night.',
    cite: [CITES['N-ESC']],
  },
  {
    id: 'lp-low', step: (b) => [b.lpAlarmStep], when: (b) => b.propane,
    text: 'The propane detector goes 4" to 20" off the floor, near the appliance, not within 12" of a door or window.',
    cite: [CITES['M-LP']],
  },
  {
    id: 'lp-locker', step: (b) => [b.lpLockerStep], when: (b) => b.propane,
    text: 'The cylinder never rides inside the living space; it goes in a locker sealed from the inside and vented at its floor to the outside.',
    cite: [CITES['N-LPC']],
  },
  {
    id: 'exhaust-6in', step: () => ['heater-holes', 'combi-holes'], when: (b) => b.fuelHeater,
    text: 'Nothing that opens into the van within 6" of the exhaust outlet; seal every hole through the floor.',
    cite: [CITES['N-EXH'], CITES['M-HEAT']],
  },
  {
    id: 'bench-docs', step: 'bench', when: (b) => b.bench,
    text: "Keep the bench maker's test documents for the seat, belts and anchors with the van's papers.",
    cite: [CITES['F-207'], CITES['F-209'], CITES['F-210']],
  },
  {
    id: 'holes-from-below', step: (b) => b.holeSteps, when: (b) => b.holeSteps.length > 0,
    text: 'Look underneath before opening any hole; seal every hole and put a steel plate under every bolt.',
    cite: [{ ...CITES['F-BEMM'], section: 'pp. 148, 162' }, CITES['N-EXH']],
  },
];
