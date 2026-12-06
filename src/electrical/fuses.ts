// Standard fuse and breaker sizes, by family. Spec: docs/specs/wiring-and-safety.md §4.2 (L-ATO), §5.2.
// Human-readable copy: docs/standards/wiring.md.
//
// Each list is the maker's own list of ratings, from the datasheet or product-line page named in
// `ref`. A size the maker's page does not show is left out, never guessed.
//
// Nothing imports this yet; the circuits() pass (WS-04) will.

export type FuseFamily = 'ato' | 'anl' | 'classT' | 'breaker';

export interface FuseFamilyDef {
  label: string;
  /** Standard ratings in amps, ascending. */
  sizes: number[];
  /** https link to the maker's page the sizes were read from. */
  ref: string;
  note?: string;
}

export const FUSES: Record<FuseFamily, FuseFamilyDef> = {
  ato: {
    label: 'ATO blade fuse (Littelfuse 287 series, 32 V DC)',
    // The ATO / ATOF datasheet lists 1 to 40 A. ATC fuses share the same body and the same
    // ratings, but no ATC datasheet was read, so this list is cited to the ATO one only.
    sizes: [1, 2, 3, 4, 5, 7.5, 10, 15, 20, 25, 30, 35, 40],
    ref: 'https://www.littelfuse.com/assetdocs/littelfuse_datasheet_287_atof_r2.7.pdf?assetguid=43dcdce8-8ca2-426f-8998-7e566f048d40',
    note: 'Read from search excerpts of the datasheet ratings table; 0.5 A is not in it.',
  },
  anl: {
    label: 'ANL fuse (Blue Sea Systems, 80 V DC, 6,000 A interrupt)',
    sizes: [35, 40, 50, 60, 80, 100, 130, 150, 175, 200, 250, 300, 350, 400, 500, 600, 750],
    ref: 'https://www.bluesea.com/products/category/15/43/Fuses/ANL_Fuses',
    note: '600 A and 750 A are not ignition protected; the maker marks 35 to 500 A only.',
  },
  classT: {
    label: 'Class T fuse (Blue Sea Systems, 20,000 A interrupt)',
    sizes: [110, 125, 150, 175, 200, 225, 250, 300, 350, 400],
    ref: 'https://www.bluesea.com/products/5119/Class_T_Fuse_-_300_Amp/FAQ',
    note: '110 to 200 A and 225 to 400 A use different fuse blocks.',
  },
  breaker: {
    label: 'Thermal circuit breaker (Blue Sea Systems 187 series, surface mount, 48 V DC)',
    // The 187-series page lists 25 A to 120 A. 35 A (7137) is marked discontinued. The same line
    // also sells larger sizes, but only retailer pages show them, so they are left out.
    sizes: [25, 30, 40, 50, 60, 70, 80, 90, 100, 120],
    ref: 'https://www.bluesea.com/products/7136/187-Series_Circuit_Breaker_-_Surface_Mount_30A',
  },
  // MRBF (marine rated battery fuse): left out. The catalog has no MRBF row yet; WS-06 adds the
  // catalog row, and the sizes come from the maker's datasheet then.
};

/**
 * The smallest standard size in `family` at or above `amps`.
 *
 * Returns `undefined` when `amps` is above the largest size in the family (or is not a number):
 * the caller must pick another family or split the circuit, never round down.
 */
export function fuseFor(amps: number, family: FuseFamily): number | undefined {
  if (Number.isNaN(amps)) return undefined;
  return FUSES[family].sizes.find((s) => s >= amps);
}
