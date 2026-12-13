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
const BEHR_PAGE = 'https://www.behr.com/consumer/products/interior-paint/premium-plus-interior/premium-plus-interior-eggshell-enamel';
const CLEAR_PAGE =
  'https://www.lowes.com/pd/Varathane-Water-Based-Crystal-Clear-Ultimate-Polyurethane-Interior-Wood-Protection-Fast-Dry-Time-Easy-Clean-Up-Satin-Quart-2-Pack/9181681';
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
      value: 62.5,
      source: 'spec',
      label: 'Paint, one quart',
      note: 'Behr says Premium Plus eggshell covers 250 to 400 sq ft per gallon on its page. This is the low end, a quarter of 250.',
      ref: BEHR_PAGE,
    },
    coats: coats(2, 'Two coats of paint over primer.'),
    waste,
  },
  'paint-gallon': {
    group: 'finish-paint-gallon',
    item: 'paint-gallon',
    coverage: {
      value: 250,
      source: 'spec',
      label: 'Paint, one gallon',
      note: 'Behr says Premium Plus eggshell covers 250 to 400 sq ft per gallon on its page. This is the low end.',
      ref: BEHR_PAGE,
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
      value: 200,
      source: 'spec',
      label: 'Clear coat, 2 quarts',
      note: 'Varathane gives 100 to 125 sq ft per quart (up to 125 on the Lowe\'s page). This is the low end, 100 per quart, for the 2-quart pack.',
      ref: CLEAR_PAGE,
    },
    coats: coats(2, 'Two coats of clear on bare wood. A guess.'),
    waste,
  },
} satisfies Record<string, FinishCoverage>;

export type CoverageId = keyof typeof FINISH_COVERAGE;
