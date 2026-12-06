/**
 * The energy budget: what the loads use in a day, what the battery holds, and what charging puts
 * back. Everything in amp-hours at 12.8 V, the voltage of a LiFePO4 bank at rest.
 */
import type { Charge, Check, Load } from './types';

export const VOLTS = 12.8;
/** share of a LiFePO4 battery's rated amp-hours you can use day after day */
export const LFP_USABLE = 0.9;
/** panels make about 75% of their rating once heat, dirt, angle and the controller take their share */
export const SOLAR_DERATE = 0.75;
/** off-grid days that count as enough for a long weekend without hookups */
export const DAYS_OK = 3;

const r0 = (n: number) => Math.round(n);
const r1 = (n: number) => Math.round(n * 10) / 10;

export const ahPerDay = (l: Pick<Load, 'watts' | 'hoursPerDay'>) => (l.watts * l.hoursPerDay) / VOLTS;
export const solarAhPerDay = (watts: number, sunHours: number) => (watts * sunHours * SOLAR_DERATE) / VOLTS;

export interface Budget {
  /** what every load uses in a day */
  useAh: number;
  /** what the battery gives from full without hurting it */
  usableAh: number;
  solarW: number;
  solarAh: number;
  /** from the alternator while driving */
  driveAh: number;
  /** days from a full battery until it is empty; Infinity when charging keeps up */
  days: number;
}

export function budget(o: { loads: Load[]; charges: Charge[]; usableAh: number; sunHours: number; driveHours: number; alternatorAmps: number }): Budget {
  const useAh = o.loads.reduce((s, l) => s + ahPerDay(l), 0);
  const solarW = o.charges.filter((c) => c.kind === 'solar').reduce((s, c) => s + c.watts, 0);
  const solarAh = solarAhPerDay(solarW, o.sunHours);
  const otherAlt = o.charges.filter((c) => c.kind === 'alternator').reduce((s, c) => s + c.watts / VOLTS, 0);
  const driveAh = (o.alternatorAmps + otherAlt) * o.driveHours;
  const short = useAh - solarAh - driveAh;
  return { useAh, usableAh: o.usableAh, solarW, solarAh, driveAh, days: short <= 0 ? Infinity : o.usableAh / short };
}

/** The loads that use the most, for the detail line: "air conditioner 188 Ah, fridge 35 Ah". */
export function biggest(loads: Load[], n = 4): string {
  const by = new Map<string, number>();
  for (const l of loads) by.set(l.label, (by.get(l.label) ?? 0) + ahPerDay(l));
  return [...by]
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([label, a]) => `${/^[A-Z][a-z]/.test(label) ? label[0].toLowerCase() + label.slice(1) : label} ${a < 1 ? r1(a) : r0(a)} Ah`)
    .join(', ');
}

const watts = (n: number) => `${n.toLocaleString('en-US')} W`;

/**
 * Splits off the loads that run through the inverter (they carry `acW`) and cannot run on this one:
 * no inverter, or one rated below their draw. Loads without `acW` always run. Gives the loads the
 * battery really serves, and an `inverter-size` check when there is any 120V load at all.
 * `ratedW` is the inverter's continuous watts, `undefined` for none. `choices` are what the builder
 * could pick instead, each with its continuous watts and a phrase to name it ("a 2,000 W inverter"),
 * to name the smallest that works.
 */
export function inverterLoads(loads: Load[], ratedW: number | undefined, choices: { label: string; ratedW: number }[]): { runs: Load[]; checks: Check[] } {
  const ac = loads.filter((l) => l.acW);
  if (!ac.length) return { runs: loads, checks: [] };
  const left = ac.filter((l) => !ratedW || l.acW! > ratedW);
  const runs = loads.filter((l) => !left.includes(l));
  const sorted = [...choices].sort((a, b) => a.ratedW - b.ratedW);
  const status = left.length ? ('warn' as const) : ('ok' as const);
  const detail = left.length
    ? `${left
        .map((l) => {
          const fits = sorted.find((c) => c.ratedW >= l.acW!);
          return `The ${l.label.toLowerCase()} draws ${watts(l.acW!)} at 120V, so it needs ${fits ? fits.label : 'more than any choice here gives'}`;
        })
        .join('. ')}. ${ratedW ? `This one gives ${watts(ratedW)}` : 'There is no inverter'}, so ${left.length > 1 ? 'they are' : 'it is'} left out of the daily energy above (${r0(left.reduce((s, l) => s + ahPerDay(l), 0))} Ah a day).`
    : `The ${ac.map((l) => l.label.toLowerCase()).join(' and the ')} can run on the ${watts(ratedW!)} of 120V output, and ${ac.length > 1 ? 'are' : 'is'} counted in the daily energy.`;
  return {
    runs,
    checks: [{ id: 'inverter-size', label: 'Inverter for the 120V loads', value: ratedW ? `${watts(Math.max(...ac.map((l) => l.acW!)))} on ${watts(ratedW)}` : 'no inverter', status, detail }],
  };
}

/** Daily use against the battery, days off the grid, and hours of air conditioning when there is one. */
export function energyChecks(b: Budget, loads: Load[], o: { battery: string; sunHours: number; driveHours: number; alternator: string }): Check[] {
  const checks: Check[] = [];
  const use = r0(b.useAh);
  checks.push({
    id: 'energy-day',
    label: 'One day of use from the battery',
    value: `${use} of ${r0(b.usableAh)} Ah`,
    status: b.usableAh >= b.useAh ? 'ok' : 'warn',
    detail: `Every load together uses about ${use} Ah a day at 12.8 V: ${biggest(loads) || 'nothing yet'}. ${o.battery} gives ${r0(b.usableAh)} Ah.${b.usableAh < b.useAh ? ' Not enough for one day without charging: add battery or use less.' : ''}`,
  });
  const into = r0(b.solarAh + b.driveAh);
  checks.push({
    id: 'energy-days',
    label: 'Days off the grid',
    value: b.days === Infinity ? 'no limit' : `${r1(b.days)} days`,
    status: b.days >= DAYS_OK ? 'ok' : 'warn',
    detail: `Back in each day: ${b.solarW ? `solar ${b.solarW} W x ${o.sunHours} sun hours x ${SOLAR_DERATE} = ${r0(b.solarAh)} Ah` : 'no solar'}, ${b.driveAh ? `${o.alternator} x ${o.driveHours} h of driving = ${r0(b.driveAh)} Ah` : 'no charging while driving'}. ${
      b.days === Infinity
        ? `${into} Ah in covers the ${use} Ah out, so the battery stays full on a sunny day.`
        : `${into} Ah in, ${use} Ah out: the battery runs down ${r0(b.useAh - b.solarAh - b.driveAh)} Ah a day. Aim for ${DAYS_OK} days or a campground with power.`
    }`,
  });
  const ac = loads.find((l) => l.id === 'ac');
  if (ac) {
    const acAh = ahPerDay(ac);
    const rest = b.useAh - acAh;
    const amps = ac.watts / VOLTS;
    const hours = Math.max(0, b.usableAh - rest) / amps;
    checks.push({
      id: 'ac-battery',
      label: 'Battery to run the air conditioner',
      value: `${r1(hours)} of ${ac.hoursPerDay} h`,
      status: hours >= ac.hoursPerDay ? 'ok' : 'warn',
      detail: `${ac.hoursPerDay} h at ${r0(amps)} A takes ${r0(acAh)} Ah. From a full battery, after the other loads' ${r0(rest)} Ah, it runs about ${r1(hours)} h.${hours < ac.hoursPerDay ? ` For ${ac.hoursPerDay} h, plan about ${Math.ceil((acAh + rest) / LFP_USABLE / 10) * 10} Ah of LiFePO4.` : ''}`,
    });
  }
  return checks;
}
