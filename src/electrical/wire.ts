// Wire table: one row per catalog wire item the modules ask for.
// Spec: docs/specs/wiring-and-safety.md §4.2 (sources), §4.3 (rules), §5.2 (rows).
// Human-readable copy of every number here: docs/standards/wiring.md.
//
// Nothing imports this yet; the circuits() pass (WS-04) will.
//
// Every number is a NumDef. A `spec` value must carry an https `ref` to the page that was read;
// an `estimate` carries a `note` saying what is missing. The product pages (Amazon, Home Depot,
// Fisheries Supply, Signature Solar) refuse automated reads, the ABYC E-11 table is a PDF scan
// and the NEC Table 8 is a scanned text, so no cell below has been checked against its page
// image yet. Every value is therefore an `estimate`, whatever the spec calls it. Promote a value
// to `spec` only after someone has read its source page and put the link in `ref`.

import type { NumDef, Source } from '../engine/types';

export type WireUse = 'dc' | 'ac' | 'pv';

export interface Wire {
  /** Catalog item id */
  item: string;
  /** For display: '14 AWG', '2/0 AWG' */
  gauge: string;
  /** For ordering. Smaller is thicker: 14, 12, 10, 8, 4, 2, then 1/0 as 0 and 2/0 as -1. */
  awg: number;
  /** Conductors in one jacket. 2 for a red and black pair sold as one cable or as two spools. */
  conductors: 2 | 3;
  /** Insulation temperature rating, °C. Picks the column of the ampacity table. */
  insulationC: NumDef;
  use: WireUse;
  /** Ohms per 1,000 ft, stranded coated copper at 75 °C (N-RES, NEC 2017 Ch. 9 Table 8). */
  resistancePer1000ft: NumDef;
  /** Amps. A-AMP free-air value for the gauge, times 0.7 for a jacketed 2- or 3-conductor cable. */
  ampacity: NumDef;
}

// ---- Sources -------------------------------------------------------------------------------

const NEC_2017 = 'https://archive.org/details/gov.law.nfpa.nec.2017';
const ABYC_E11_2003 = 'https://law.resource.org/pub/us/cfr/ibr/inc/ansi/abyc.e-11.2003.pdf';

// ---- A-AMP: ABYC E-11 (2003) Table IV, 105 °C insulation, free air, outside engine spaces -----
// Amps by AWG. Spec §4.2. Only the gauges the catalog sells are kept.
const FREE_AIR_105C: Record<number, number> = {
  14: 35,
  12: 45,
  10: 60,
  8: 80,
  4: 160,
  2: 210,
  [-1]: 330, // 2/0
};

// ---- N-RES: NEC 2017 Ch. 9 Table 8, ohms per 1,000 ft, stranded coated copper, 75 °C ---------
const OHMS_PER_1000FT: Record<number, number> = {
  14: 3.26,
  12: 2.05,
  10: 1.29,
  8: 0.809,
  4: 0.321,
  2: 0.201,
  [-1]: 0.101, // 2/0
};

// ---- N-SMALL: NEC 2017 240.4(D), largest overcurrent device on small copper -------------------
const SMALL_WIRE_CAP: Record<number, number> = { 14: 15, 12: 20, 10: 30 };
// 240.4(D) lists 14 AWG at 15 A too, but a 120 V branch here is 12 AWG or 10 AWG only.
const SMALL_WIRE_CAP_AC: Record<number, number> = { 12: 20, 10: 30 };

/** 70% of the free-air value for two or three conductors in one jacket (A-AMP). */
const BUNDLED = 0.7;

const numOr = (n: number | undefined, what: string, awg: number): number => {
  if (n === undefined) throw new Error(`No ${what} for awg ${awg}`);
  return n;
};

const estimate = (value: number, label: string, note: string): NumDef => ({
  value,
  source: 'estimate' satisfies Source,
  label,
  note,
});

interface RowIn {
  item: string;
  gauge: string;
  awg: number;
  conductors: 2 | 3;
  use: WireUse;
  /** True for a jacketed multi-conductor cable (takes the bundled 70%); false for single cables. */
  jacketed: boolean;
  /** What is unconfirmed about the insulation temperature of this product. */
  insulationNote: string;
  /** Extra words for the ampacity note. */
  ampacityNote?: string;
}

function row(r: RowIn): Wire {
  const free = numOr(FREE_AIR_105C[r.awg], 'ampacity', r.awg);
  const ohms = numOr(OHMS_PER_1000FT[r.awg], 'resistance', r.awg);
  const ampacity = r.jacketed ? free * BUNDLED : free;
  return {
    item: r.item,
    gauge: r.gauge,
    awg: r.awg,
    conductors: r.conductors,
    use: r.use,
    insulationC: estimate(105, `${r.gauge} insulation rating, °C`, r.insulationNote),
    resistancePer1000ft: estimate(
      ohms,
      `${r.gauge} resistance, ohms per 1,000 ft`,
      `NEC 2017 Ch. 9 Table 8, stranded coated copper at 75 °C (N-RES). The value is copied from spec §4.2; the scanned page at ${NEC_2017} has not been proof-read cell by cell yet.`,
    ),
    ampacity: estimate(
      ampacity,
      `${r.gauge} ampacity, amps`,
      `ABYC E-11 (2003) Table IV, 105 °C insulation, free air, outside engine spaces (A-AMP; ${ABYC_E11_2003})` +
        (r.jacketed ? `, times ${BUNDLED} for a jacketed ${r.conductors}-conductor cable` : ', single conductor in free air') +
        '. ' +
        'The 105 °C column applies only if the product page confirms the rating, and that page could not be read, so this stays an estimate.' +
        (r.ampacityNote ? ` ${r.ampacityNote}` : ''),
    ),
  };
}

const UNREAD_PAGE = 'The catalog row does not state it and the product page could not be read, so 105 °C is an assumption, not a reading.';

export const WIRES: Record<string, Wire> = {
  'wire-14-2': row({ item: 'wire-14-2', gauge: '14 AWG', awg: 14, conductors: 2, use: 'dc', jacketed: true, insulationNote: UNREAD_PAGE }),
  'wire-10-2': row({ item: 'wire-10-2', gauge: '10 AWG', awg: 10, conductors: 2, use: 'dc', jacketed: true, insulationNote: UNREAD_PAGE }),
  'wire-12-3': row({ item: 'wire-12-3', gauge: '12 AWG', awg: 12, conductors: 3, use: 'ac', jacketed: true, insulationNote: UNREAD_PAGE }),
  // TODO(WS-06): wire-10-3 (10 AWG, 3 conductors, ac, the shore inlet run) is not in data/catalog.csv yet.
  // Add its row here once WS-06 adds the catalog item.
  'wire-2awg': row({
    item: 'wire-2awg',
    gauge: '2 AWG',
    awg: 2,
    conductors: 2,
    use: 'dc',
    jacketed: false,
    insulationNote: `Welding cable. ${UNREAD_PAGE}`,
    ampacityNote: 'Sold as a red and a black single conductor, so free air.',
  }),
  'cable-4awg': row({
    item: 'cable-4awg',
    gauge: '4 AWG',
    awg: 4,
    conductors: 2,
    use: 'dc',
    jacketed: false,
    insulationNote: `The catalog price is an estimate with a search-page link only. ${UNREAD_PAGE}`,
    ampacityNote: 'Sold as separate red and black conductors, so free air.',
  }),
  'cable-2-0': row({
    item: 'cable-2-0',
    gauge: '2/0 AWG',
    awg: -1,
    conductors: 2,
    use: 'dc',
    jacketed: false,
    insulationNote:
      'Spec §4.4: the insulation temperature of this welding cable is not in the catalog row, and the product page (https://www.amazon.com/dp/B01F4GHX5O) could not be read.',
    ampacityNote: 'Sold as separate red and black conductors, so free air. Check the insulation temperature before trusting 330 A.',
  }),
  'amp-kit-8awg': row({
    item: 'amp-kit-8awg',
    gauge: '8 AWG',
    awg: 8,
    conductors: 2,
    use: 'dc',
    jacketed: false,
    insulationNote: `The catalog price is an estimate with a search-page link only. ${UNREAD_PAGE}`,
    ampacityNote: 'An amplifier kit supplies separate red and black power conductors, so free air.',
  }),
  'wire-pv-10': row({
    item: 'wire-pv-10',
    gauge: '10 AWG',
    awg: 10,
    conductors: 2,
    use: 'pv',
    jacketed: false,
    insulationNote: `PV cable. ${UNREAD_PAGE}`,
    ampacityNote:
      'Sold as separate red and black conductors, so free air. The Signature Solar catalog row lists the cable as 30 A, which is lower than this value: read the product page before relying on it.',
  }),
};

/**
 * Largest fuse (DC), breaker (AC) or protective device (PV) the wire may sit behind, in amps.
 * Spec §4.3. Always at or under the wire's ampacity.
 *
 * - `dc`: the lower of the ampacity and the NEC 240.4(D) small-wire cap (14 AWG 15 A, 12 AWG 20 A,
 *   10 AWG 30 A). Bigger gauges get the ampacity alone: 100%, where ABYC E-11 allows 150%.
 * - `ac`: NEC 240.4(D), 12 AWG 20 A and 10 AWG 30 A, never above the ampacity. Other gauges get the ampacity.
 * - `pv`: spec §4.3 gives no fuse cap for PV wire. It only says a breaker larger than the wire is a
 *   disconnect, not protection, because the panels cannot push more than their short-circuit
 *   current. So the number here is the ampacity, which keeps "never above ampacity" true; the
 *   real PV check (156% of the panels' short-circuit current) belongs to circuits() in WS-04.
 */
export function maxFuse(wire: Wire): number {
  const amps = wire.ampacity.value;
  switch (wire.use) {
    case 'dc':
      return Math.min(amps, SMALL_WIRE_CAP[wire.awg] ?? Infinity);
    case 'ac':
      return Math.min(amps, SMALL_WIRE_CAP_AC[wire.awg] ?? Infinity);
    case 'pv':
      return amps;
  }
}
