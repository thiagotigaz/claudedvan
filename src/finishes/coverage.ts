import type { NumDef } from '../engine/types';

/**
 * How far one container of finish goes, for the default catalog item of each size.
 * Nothing reads this yet; the finish materials will, when they start buying things.
 *
 * `coverage` is square feet for one container (one coat). `coats` is how many coats go on.
 * `waste` is the share added for spills, the cut in and the roller tray, as a fraction (0.1 is 10%).
 * A `spec` coverage was read on the maker's or the store's page for the default item.
 * Anything not read there is an `estimate` and says so in its note.
 */
export interface FinishCoverage {
  /** catalog Group of the options that can stand in for this size */
  group: string;
  /** catalog id of the default item, the first row of the group */
  item: string;
  coverage: NumDef;
  coats: NumDef;
  waste: NumDef;
}

const KILZ_PAGE = 'https://www.kilz.com/primer/kilz-2';
const STAIN_PAGE = 'https://www.homedepot.com/p/Varathane-1-qt-Natural-Premium-Fast-Dry-Interior-Wood-Stain-271147/203946652';

const waste: NumDef = { value: 0.1, source: 'design', label: 'Waste', note: 'Spills, cutting in and the tray. A tenth extra.' };

const coats = (value: number, note: string): NumDef => ({ value, source: 'design', label: 'Coats', note });

export const FINISH_COVERAGE = {
  'primer-quart': {
    group: 'finish-primer-quart',
    item: 'primer-quart',
    coverage: {
      value: 75,
      source: 'spec',
      label: 'Primer, one quart',
      note: 'KILZ 2 covers 300 to 400 sq ft per gallon. This is the low end, a quarter of 300, for rough plywood.',
      ref: KILZ_PAGE,
    },
    coats: coats(1, 'One coat of primer under paint.'),
    waste,
  },
  'primer-gallon': {
    group: 'finish-primer-gallon',
    item: 'primer-gallon',
    coverage: {
      value: 300,
      source: 'spec',
      label: 'Primer, one gallon',
      note: 'KILZ 2 covers 300 to 400 sq ft per gallon. This is the low end, for rough plywood.',
      ref: KILZ_PAGE,
    },
    coats: coats(1, 'One coat of primer under paint.'),
    waste,
  },
  'paint-quart': {
    group: 'finish-paint-quart',
    item: 'paint-quart',
    coverage: {
      value: 100,
      source: 'estimate',
      label: 'Paint, one quart',
      note: 'A guess: a quarter of the 400 sq ft per gallon Home Depot gives on another colour of the same Behr paint. Not read on the default item page.',
    },
    coats: coats(2, 'Two coats of paint over primer.'),
    waste,
  },
  'paint-gallon': {
    group: 'finish-paint-gallon',
    item: 'paint-gallon',
    coverage: {
      value: 400,
      source: 'estimate',
      label: 'Paint, one gallon',
      note: 'A guess: Home Depot gives up to 400 sq ft per gallon on another colour of the same Behr paint. Not read on the default item page.',
    },
    coats: coats(2, 'Two coats of paint over primer.'),
    waste,
  },
  'stain-quart': {
    group: 'finish-stain-quart',
    item: 'stain-quart',
    coverage: {
      value: 275,
      source: 'spec',
      label: 'Stain, one quart',
      note: 'Varathane Premium Fast Dry covers up to 275 sq ft per quart on the Home Depot page.',
      ref: STAIN_PAGE,
    },
    coats: coats(1, 'The page says one coat gives the colour.'),
    waste,
  },
  'clear-pack': {
    group: 'finish-clear',
    item: 'finish',
    coverage: {
      value: 250,
      source: 'estimate',
      label: 'Clear coat, 2 quarts',
      note: 'A guess of about 125 sq ft per quart. The coverage was not read on the Varathane page.',
    },
    coats: coats(2, 'Two coats of clear on bare wood. A guess.'),
    waste,
  },
} satisfies Record<string, FinishCoverage>;

export type CoverageId = keyof typeof FINISH_COVERAGE;
