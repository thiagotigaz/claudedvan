// The electrical checks: one per rule of docs/specs/wiring-and-safety.md §6, read from the one-line diagram.
// Pure: nothing here changes a run, a fixture or a part. `compose` calls it right after `circuits`.
// A check whose "when" does not hold returns no row. The detail of each names the circuits that miss it.

import { VOLTS } from '../engine/energy';
import { CITES, type Check, type Cite, type Fixture, type PowerPart } from '../engine/types';
import { INVERTER_EFFICIENCY, voltageDropPct, type Branch, type OneLine } from './circuits';
import { maxFuse, WIRES } from './wire';

// ---- Sources, by the ids of spec §4.2. `CITES` in types.ts holds the safety ids only. ----
const ABYC_URL = 'https://law.resource.org/pub/us/cfr/ibr/inc/ansi/abyc.e-11.2003.pdf';
const NEC_URL = 'https://archive.org/details/gov.law.nfpa.nec.2017';
const VICTRON_URL = 'https://www.victronenergy.com/upload/documents/Wiring-Unlimited.pdf';
const ABYC = 'ABYC E-11 (2003)';
const NEC = 'NFPA 70 (2017)';
const VICTRON = 'Victron, Wiring Unlimited';

const E_CITES = {
  'A-OCP': { name: ABYC, section: '11.12.1.4, 11.12.1.5.2', url: ABYC_URL },
  'A-AMP': { name: ABYC, section: 'Table IV', url: ABYC_URL },
  'A-FUSE7': { name: ABYC, section: '11.12.1.2', url: ABYC_URL },
  'A-DROP': { name: ABYC, section: '11.16.1.2.7–11.16.1.2.9, Tables X and XI', url: ABYC_URL },
  'A-XFER': { name: ABYC, section: '11.5.3.7', url: ABYC_URL },
  'N-SMALL': { name: NEC, section: '240.4(D)', url: NEC_URL },
  'N-125': { name: NEC, section: '210.20(A), 210.19(A)(1)', url: NEC_URL },
  'N-RES': { name: NEC, section: 'Chapter 9, Table 8', url: NEC_URL },
  'N-551': { name: NEC, section: '551.32, 551.33, 551.41(C), 551.42(C), 551.44(C), 551.46', url: NEC_URL },
  'N-551-GFCI': { name: NEC, section: '551.41(C)', url: NEC_URL },
  'N-551-XFER': { name: NEC, section: '551.33', url: NEC_URL },
  'N-551-INLET': { name: NEC, section: '551.42(C), 551.44(C), 551.46', url: NEC_URL },
  'V-FUSE': { name: VICTRON, section: 'p. 34, §4.6', url: VICTRON_URL },
  'V-DROP': { name: VICTRON, section: 'pp. 9–10, 23', url: VICTRON_URL },
  'V-AIC': { name: VICTRON, section: 'p. 36, §4.6.1', url: VICTRON_URL },
  'A-31': {
    name: 'ABYC A-31, as quoted by Panbo',
    section: '31.6.7.1.3',
    url: 'https://panbo.com/gfci-and-elci-breakers-can-be-confounding-but-heed-their-warning/',
  },
  'N-PV': {
    name: 'NFPA 70, 690.8 (via IAEI)',
    section: '690.8(A), (B)',
    url: 'https://iaeimagazine.org/columns/photovoltaic/dealing-with-currents-in-pv-systems-just-a-little-more-math/',
  },
  'F-CCP': { ...CITES['F-BEMM'], section: 'pp. 73, 78–79, 130–131' },
} satisfies Record<string, Cite>;
// B-5026 (the fuse block), the battery maker's BMS rating and the inverter's `Spec` are catalog rows with no web page:
// the details name the row instead of a source.

type CiteId = keyof typeof E_CITES;
const cites = (...ids: CiteId[]): Cite[] => ids.map((id) => E_CITES[id]);

// ---- Numbers the rules use ----
/** A fuse holds a continuous load at 125% of it (N-125, V-FUSE). */
const HOLD = 1.25;
/** PV wire carries 125% × 125% of the panels' short-circuit current (N-PV). */
const PV_FACTOR = 1.56;
/** The Blue Sea 5026 fuse block: 100 A per block (catalog `Spec`, B-5026). */
const BLOCK_AMPS = 100;
/** Ford's CCP2 connection point (F-CCP). */
const CCP_AMPS = 175;
/** The charging pair's drop limit, percent (A-DROP, main feeders). */
const CCP_DROP = 3;
const AC_VOLTS = 120;
/** The 30 A shore inlet needs wire that takes a 30 A breaker: 10 AWG (N-SMALL). */
const INLET_AMPS = 30;
/** NFPA 1192 / NEC 551.46: the inlet within 15 ft of the rear, in inches. */
const INLET_MAX_D = 15 * 12;

export interface ElectricalOptions {
  /**
   * Until WS-07 (#230) the modules buy no AC panel and no 10 AWG shore cable, so E-AC1 (no panel) and E-AC4 (30 A on
   * 12 AWG) warn instead of fail (owner decision, 2026-12-07). WS-07 flips this so both fail.
   */
  strict?: boolean;
}

// ---- Words ----
const num = (n: number) => String(Math.round(n * 10) / 10);
const list = (items: string[]) => (items.length <= 1 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);
/** What a branch's draw is, with the word "estimated" when the fixture states no maker's figure. */
const draw = (b: Branch) => `${num(b.amps)} A${b.ampsSource === 'estimate' ? ' (estimated draw)' : ''}`;
/** "15 A on 14 AWG", plus how many more miss the rule. */
const worst = (first: string, count: number) => (count > 1 ? `${first} and ${count - 1} more` : first);

const check = (id: string, label: string, status: Check['status'], value: string, detail: string, sources: Cite[] = []): Check => ({
  id,
  group: 'electrical',
  label,
  value,
  status,
  detail,
  ...(sources.length ? { sources } : {}),
});

const part = (power: PowerPart[], ...kinds: PowerPart['kind'][]) => power.find((p) => kinds.includes(p.kind));

/** The thinnest wire of the same use that carries the branch within its drop limit, for the voltage-drop detail. */
function fitting(b: Branch): string {
  const use = WIRES[b.wire]?.use;
  const volts = b.system === 'ac' ? AC_VOLTS : VOLTS;
  const fit = Object.values(WIRES)
    .filter((w) => w.use === use && w.ampacity.value >= b.amps)
    .sort((x, y) => y.awg - x.awg)
    .find((w) => voltageDropPct(w, b.oneWayFt, b.amps, volts) <= b.dropLimit);
  return fit ? `${fit.gauge} (${fit.item}) would fit.` : 'No wire in the catalog fits: shorten the run.';
}

/** The inverter's current from the battery at full power: watts over volts and efficiency. */
const inverterAmps = (inv: PowerPart | undefined) => (inv?.watts ? Math.ceil(inv.watts / (VOLTS * INVERTER_EFFICIENCY)) : 0);

export function electricalChecks(
  oneLine: OneLine,
  build: { power: PowerPart[]; fixtures: Fixture[] },
  opts: ElectricalOptions = {},
): Check[] {
  const strict = opts.strict ?? false;
  const { power, fixtures } = build;
  const out: Check[] = [];
  const dcLike = [...oneLine.feeders, ...oneLine.dc];
  const ac = oneLine.ac;
  const all = [...dcLike, ...(ac?.branches ?? [])];
  const inverter = part(power, 'inverter', 'inverter-charger');

  // ---- E-DC1: a DC fuse no bigger than its wire allows. The PV breaker is a disconnect (E-PV1 covers it). ----
  {
    const set = dcLike.filter((b) => b.system !== 'pv');
    if (set.length) {
      const bad = set.filter((b) => b.fuse > b.maxFuse);
      out.push(
        check(
          'fuse-protects-wire',
          'Every fuse protects its wire',
          bad.length ? 'fail' : 'ok',
          bad.length ? worst(`${num(bad[0].fuse)} A fuse on ${bad[0].gauge}`, bad.length) : `${set.length} fuses within their wire`,
          bad.length
            ? `A fuse bigger than its wire allows lets the wire burn before the fuse blows: ${list(bad.map((b) => `${b.label}, a ${num(b.fuse)} A fuse on ${b.gauge} that takes at most ${num(b.maxFuse)} A (draw ${draw(b)})`))}. Use thicker wire or a smaller fuse.`
            : `All ${set.length} DC fuses are at or under what their wire allows.`,
          cites('A-OCP', 'A-AMP', 'V-FUSE', 'N-SMALL'),
        ),
      );
    }
  }

  // ---- E-DC2: a fuse that holds the load ----
  {
    const set = all.filter((b) => b.amps > 0);
    if (set.length) {
      const bad = set.filter((b) => b.fuse < b.amps * HOLD - 1e-9);
      out.push(
        check(
          'fuse-holds-load',
          'Every fuse holds its load',
          bad.length ? 'warn' : 'ok',
          bad.length ? worst(`${num(bad[0].fuse)} A fuse for ${num(bad[0].amps)} A`, bad.length) : `${set.length} fuses at 125% or more`,
          bad.length
            ? `A fuse should be at least 125% of the draw, or it blows in normal use: ${list(bad.map((b) => `${b.label}, a ${num(b.fuse)} A fuse for ${draw(b)}, which needs ${num(b.amps * HOLD)} A`))}.`
            : `Every fuse is at least 125% of its circuit's draw.`,
          cites('N-125', 'V-FUSE'),
        ),
      );
    }
  }

  // ---- E-DC3: voltage drop within the limit. PV pairs run at the string's voltage, so 12.8 V would overstate theirs. ----
  {
    const set = all.filter((b) => b.system !== 'pv');
    if (set.length) {
      const bad = set.filter((b) => b.dropPct > b.dropLimit);
      out.push(
        check(
          'voltage-drop',
          'Voltage drop in every wire',
          bad.length ? 'warn' : 'ok',
          bad.length ? worst(`${num(bad[0].dropPct)}% on ${bad[0].gauge}, limit ${bad[0].dropLimit}%`, bad.length) : `${set.length} circuits within their limit`,
          bad.length
            ? `Too much voltage is lost along the wire (round trip): ${list(bad.map((b) => `${b.label}, ${num(b.dropPct)}% on ${num(b.oneWayFt)} ft of ${b.gauge} at ${draw(b)}, over ${b.dropLimit}%. ${fitting(b)}`))}`
            : `Every circuit loses no more than its limit (3% for feeders, electronics and fans, 10% for other circuits).`,
          cites('A-DROP', 'N-RES', 'V-DROP'),
        ),
      );
    }
  }

  // ---- E-DC4: the main fuse protects the battery cable and carries the inverter plus the fuse block ----
  const battery = oneLine.battery;
  const invAmps = inverterAmps(inverter);
  const blockAmps = oneLine.dc.reduce((s, b) => s + b.amps, 0);
  if (battery) {
    const cable = WIRES['cable-2-0'];
    const cap = cable ? maxFuse(cable) : Infinity;
    const load = invAmps + blockAmps;
    const over = battery.mainFuse > cap;
    const under = battery.mainFuse < load;
    out.push(
      check(
        'main-fuse',
        'Main fuse on the battery',
        over ? 'fail' : under ? 'warn' : 'ok',
        battery.mainFuse ? `${num(battery.mainFuse)} A on ${cable?.gauge ?? 'the battery cable'}` : 'no main fuse',
        over
          ? `The ${num(battery.mainFuse)} A main fuse is bigger than the ${cable?.gauge} battery cable takes (${num(cap)} A), so the cable could burn first.`
          : under
            ? `${battery.mainFuse ? `The ${num(battery.mainFuse)} A main fuse is` : 'There is no main fuse, which is'} less than the ${num(load)} A the battery can feed at full load (${invAmps} A for the inverter and ${num(blockAmps)} A for the fuse block's circuits). It will blow when you use everything at once.`
            : `The ${num(battery.mainFuse)} A main fuse is within what the ${cable?.gauge} cable takes (${num(cap)} A) and above the ${num(load)} A of full load (${invAmps} A for the inverter and ${num(blockAmps)} A for the fuse block's circuits). Mount it within 7" of the battery terminal, or 72" if the cable is sheathed all the way.`,
        cites('A-FUSE7', 'A-AMP', 'V-AIC'),
      ),
    );
  }

  // ---- E-DC5: the fuse block's circuits within its 100 A (the Blue Sea 5026 `Spec` in the catalog) ----
  {
    const block = part(power, 'fuse-block');
    if (block) {
      const feed = block.fuse;
      const overLoad = blockAmps > BLOCK_AMPS;
      const overFeed = feed !== undefined && feed > BLOCK_AMPS;
      out.push(
        check(
          'fuse-block-total',
          'Fuse block rating',
          overLoad || overFeed ? 'warn' : 'ok',
          `${num(blockAmps)} of ${BLOCK_AMPS} A`,
          overLoad || overFeed
            ? `The fuse block (Blue Sea 5026, 100 A per block) is over its rating:${overLoad ? ` its circuits draw ${num(blockAmps)} A together.` : ''}${overFeed ? ` Its feed fuse is ${num(feed!)} A.` : ''} Split the circuits over a second block.`
            : `The fuse block's circuits draw ${num(blockAmps)} A together, within the 100 A of the Blue Sea 5026 (catalog row).`,
        ),
      );
    }
  }

  // ---- E-DC6: the battery's BMS covers the inverter at full power plus the DC draws (id kept from power.ts) ----
  if (battery) {
    const need = invAmps + blockAmps;
    const bms = battery.bmsAmps;
    const bad = bms < need;
    out.push(
      check(
        'inverter-current',
        'Battery current for the inverter',
        bad ? 'warn' : 'ok',
        `${num(need)} of ${num(bms)} A`,
        `At full power ${invAmps ? `the inverter pulls about ${invAmps} A at 12 V` : 'there is no inverter'}${invAmps ? ' and' : ', and'} the fuse block's circuits add ${num(blockAmps)} A: ${num(need)} A in all. The battery gives ${num(bms)} A before the BMS cuts out (the battery maker's rating in the catalog).${bad ? ' Pick a battery with a bigger BMS, or add one in parallel.' : ''} ${invAmps ? 'Use 2/0 cable and keep it under 6 ft.' : ''}`.trim(),
      ),
    );
  }

  // ---- E-DC7: the DC-DC charger's feed from CCP2 ----
  {
    const ccp = oneLine.charging.alternator?.amps;
    const feed = oneLine.feeders.find((b) => b.id === 'run-main');
    if (ccp && feed) {
      const problems: string[] = [];
      if (feed.amps > CCP_AMPS) problems.push(`it takes ${draw(feed)}, over the ${CCP_AMPS} A of the van's connection point`);
      if (feed.fuse > feed.maxFuse) problems.push(`its ${num(feed.fuse)} A fuse is over the ${num(feed.maxFuse)} A that ${feed.gauge} takes`);
      if (feed.fuse <= feed.amps) problems.push(`its ${num(feed.fuse)} A fuse is not above its ${draw(feed)}`);
      if (feed.dropPct > CCP_DROP) problems.push(`the pair loses ${num(feed.dropPct)}% over ${num(feed.oneWayFt)} ft, over ${CCP_DROP}%`);
      out.push(
        check(
          'charging-feed',
          'Charging feed from the van',
          problems.length ? 'warn' : 'ok',
          `${num(feed.amps)} A of ${CCP_AMPS} A`,
          problems.length
            ? `${feed.label}: ${list(problems)}.`
            : `${feed.label} takes ${draw(feed)} of the ${CCP_AMPS} A at ${oneLine.charging.alternator?.label}, behind a ${num(feed.fuse)} A fuse on ${feed.gauge}, losing ${num(feed.dropPct)}%.`,
          cites('F-CCP', 'A-OCP', 'A-DROP'),
        ),
      );
    }
  }

  // ---- E-PV1: PV wire carries 156% of the panels' short-circuit current; the breaker is a disconnect ----
  {
    const set = oneLine.feeders.filter((b) => b.system === 'pv');
    if (set.length) {
      const bad = set.filter((b) => (WIRES[b.wire]?.ampacity.value ?? Infinity) < PV_FACTOR * b.amps);
      const breaker = part(power, 'pv-breaker');
      const big = set.filter((b) => breaker?.fuse !== undefined && breaker.fuse > (WIRES[b.wire]?.ampacity.value ?? Infinity));
      const note = big.length
        ? ` The ${num(breaker!.fuse!)} A PV breaker is bigger than the wire. It is a disconnect, not protection: the panels cannot push more than their short-circuit current.`
        : '';
      out.push(
        check(
          'pv-wire',
          'Solar wire carries the panels',
          bad.length ? 'warn' : 'ok',
          bad.length
            ? worst(`${num(PV_FACTOR * bad[0].amps)} A needed on ${bad[0].gauge}`, bad.length)
            : `${set.length} PV ${set.length > 1 ? 'runs' : 'run'} within the wire`,
          bad.length
            ? `PV wire must carry 156% of the panels' short-circuit current: ${list(bad.map((b) => `${b.label}, ${draw(b)} short-circuit needs ${num(PV_FACTOR * b.amps)} A but ${b.gauge} takes ${num(WIRES[b.wire]?.ampacity.value ?? 0)} A`))}.${note}`
            : `${list(set.map((b) => `${b.label}: ${num(PV_FACTOR * b.amps)} A needed, ${b.gauge} takes ${num(WIRES[b.wire]?.ampacity.value ?? 0)} A`))}.${note}`,
          cites('N-PV'),
        ),
      );
    }
  }

  // ---- the 120V side ----
  if (ac) {
    // E-AC1: a breaker per branch at or under its wire's rating. The shore inlet's run belongs to E-AC4.
    const branches = ac.branches.filter((b) => b.id !== 'run-shore');
    if (branches.length && ac.source !== 'none') {
      const bad = branches.filter((b) => b.fuse > b.maxFuse);
      const noPanel = !ac.panel;
      // With no panel there is no breaker to be too big: the sized rating is only what the panel would need, so the
      // finding rides on the missing panel (warn until WS-07, fail with `strict`). With a panel, a breaker over its wire fails.
      const status: Check['status'] = noPanel ? (strict ? 'fail' : 'warn') : bad.length ? 'fail' : 'ok';
      const parts: string[] = [];
      if (noPanel) parts.push('The build has no 120V breaker panel, so these circuits have no breaker.' + (strict ? '' : ' WS-07 adds the panel.'));
      if (bad.length) {
        parts.push(
          `${noPanel ? 'The breakers the panel would need are over' : 'Breakers over'} what the wire allows: ${list(bad.map((b) => `${b.label}, a ${num(b.fuse)} A breaker on ${b.gauge} that takes at most ${num(b.maxFuse)} A (draw ${draw(b)})`))}.`,
        );
      }
      out.push(
        check(
          'ac-breakers',
          '120V circuits have breakers',
          status,
          noPanel ? 'no panel' : bad.length ? worst(`${num(bad[0].fuse)} A on ${bad[0].gauge}`, bad.length) : `${branches.length} breakers within their wire`,
          parts.length ? parts.join(' ') : `All ${branches.length} circuits sit on a breaker at or under what their wire takes.`,
          cites('N-SMALL', 'N-551'),
        ),
      );
    }

    // E-AC2: GFCI on the 120V outlets (a fixture fitted `gfci` is one; the modules buy plain outlets until WS-07)
    const outlets = fixtures.filter((f) => f.system === 'ac' && (f.fitting === 'ac-outlet' || f.fitting === 'gfci'));
    if (outlets.length) {
      const plain = outlets.filter((f) => f.fitting !== 'gfci');
      out.push(
        check(
          'gfci',
          '120V outlets are GFCI',
          plain.length ? 'warn' : 'ok',
          plain.length ? `${plain.length} of ${outlets.length} not GFCI` : `${outlets.length} GFCI`,
          plain.length
            ? `Outlets near the sink, in the bathroom or outside need GFCI protection: ${list(plain.map((f) => f.label))} are plain outlets. WS-07 adds a GFCI receptacle in their place.`
            : `All ${outlets.length} outlets are GFCI.`,
          cites('N-551-GFCI'),
        ),
      );
    }

    // E-AC3: shore power and an inverter never feed the outlets at once
    if (oneLine.charging.shore && (ac.source === 'inverter' || ac.source === 'inverter-charger')) {
      const bad = ac.transfer === 'none';
      out.push(
        check(
          'transfer-switch',
          'Shore power and inverter never together',
          bad ? 'fail' : 'ok',
          bad ? 'no transfer switch' : ac.transfer === 'internal' ? 'inverter-charger' : 'transfer switch',
          bad
            ? 'Shore power and a separate inverter would feed the same outlets with nothing to keep them apart. Add a transfer switch that opens the neutral too (an inverter-charger such as the Victron MultiPlus has one inside: its catalog Spec lists a 50 A transfer switch). WS-07 adds it.'
            : ac.transfer === 'internal'
              ? 'The inverter-charger switches between shore power and the inverter inside, so the two never feed the outlets at once.'
              : 'A transfer switch keeps shore power and the inverter from feeding the outlets at once.',
          cites('N-551-XFER', 'A-XFER', 'A-31'),
        ),
      );
    }

    // E-AC4: the inlet's run sized for it, on the driver side within 15 ft of the rear
    const shoreBranch = ac.branches.find((b) => b.id === 'run-shore');
    if (shoreBranch) {
      const inlet = fixtures.find((f) => f.id === 'shore');
      const thin = shoreBranch.maxFuse < INLET_AMPS;
      const problems: string[] = [];
      if (thin) {
        problems.push(
          `The ${INLET_AMPS} A inlet runs on ${shoreBranch.gauge} (${shoreBranch.wire}), which takes a breaker of at most ${num(shoreBranch.maxFuse)} A. It needs 10 AWG, wire-10-3.${strict ? '' : ' WS-07 adds it.'}`,
        );
      }
      const place: string[] = [];
      if (inlet && inlet.x >= 0) place.push('on the passenger side');
      if (inlet && inlet.d > INLET_MAX_D) place.push(`${num(inlet.d / 12)} ft from the rear`);
      if (place.length) problems.push(`The inlet should be on the driver (road) side within 15 ft of the rear, not ${list(place)}.`);
      out.push(
        check(
          'shore-inlet',
          'Shore power inlet',
          thin ? (strict ? 'fail' : 'warn') : place.length ? 'warn' : 'ok',
          `${INLET_AMPS} A on ${shoreBranch.gauge}`,
          problems.length
            ? `${problems.join(' ')}${shoreBranch.ampsSource === 'estimate' ? ' The inlet rating is an estimated draw.' : ''}`
            : `The ${INLET_AMPS} A inlet runs on ${shoreBranch.gauge}, which takes a breaker of ${num(shoreBranch.maxFuse)} A, on the driver side within 15 ft of the rear.`,
          cites('N-SMALL', 'N-551-INLET'),
        ),
      );
    }

    // E-AC5: the 120V loads that run together fit the inverter's continuous watts (its catalog `Spec`)
    const loads = ac.branches.filter((b) => b.id !== 'run-shore' && b.amps > 0);
    if (inverter?.watts && loads.length) {
      const watts = Math.round(loads.reduce((s, b) => s + b.amps, 0) * AC_VOLTS);
      const bad = watts > inverter.watts;
      out.push(
        check(
          'inverter-load',
          'Inverter covers the 120V loads',
          bad ? 'warn' : 'ok',
          `${watts} of ${inverter.watts} W`,
          bad
            ? `If everything runs at once the 120V circuits draw ${watts} W (${list(loads.map((b) => `${b.label} ${draw(b)}`))}), over the ${inverter.watts} W the inverter gives continuously (its catalog Spec). Run fewer things together, or pick a bigger inverter.`
            : `The 120V circuits draw ${watts} W together, within the ${inverter.watts} W of the inverter.`,
        ),
      );
    }
  }

  return out;
}
