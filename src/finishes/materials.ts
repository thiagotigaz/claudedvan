import type { FinishGroupId } from '../engine/types';

/** How a surface is finished. */
export type MaterialId = 'paint' | 'stain' | 'clear' | 'natural' | 'factory';

/** The products a finish is made of. Each maps to the coverage entries in `coverage.ts`, which hold the coats. */
export type BuyRole = 'primer' | 'paint' | 'stain' | 'clear';

/**
 * What a material buys: a product role. How many coats, and how far a container goes, come from
 * `FINISH_COVERAGE`; the engine picks quarts or gallons by cost.
 */
export interface BuyRule {
  role: BuyRole;
}

export interface MaterialDef {
  id: MaterialId;
  name: string;
  /** the finish groups this material can be put on */
  fits: FinishGroupId[];
  /** none: no colour part; free: `#rrggbb` or a palette id; code: the maker's paint code */
  colour: 'none' | 'free' | 'code';
  buys: readonly BuyRule[];
}

const INTERIOR_GROUPS: FinishGroupId[] = ['walls', 'ceiling', 'cabinet-boxes', 'cabinet-fronts', 'bed-frame'];
const WOOD_GROUPS: FinishGroupId[] = ['walls', 'ceiling', 'cabinet-boxes', 'cabinet-fronts', 'counters', 'bed-frame'];

/** Counters take no paint: a butcher block counter is food-contact wood, and paint wears through. */
export const MATERIALS: Record<MaterialId, MaterialDef> = {
  paint: { id: 'paint', name: 'Paint', fits: INTERIOR_GROUPS, colour: 'free', buys: [{ role: 'primer' }, { role: 'paint' }] },
  stain: { id: 'stain', name: 'Stain', fits: WOOD_GROUPS, colour: 'free', buys: [{ role: 'stain' }, { role: 'clear' }] },
  clear: { id: 'clear', name: 'Clear coat', fits: WOOD_GROUPS, colour: 'none', buys: [{ role: 'clear' }] },
  natural: { id: 'natural', name: 'Natural', fits: WOOD_GROUPS, colour: 'none', buys: [] },
  factory: { id: 'factory', name: 'Van paint', fits: ['exterior'], colour: 'code', buys: [] },
};

export const MATERIAL_IDS = Object.keys(MATERIALS) as MaterialId[];

/** What a group gets when the recipe says nothing. The exterior has none: the van keeps its own paint. */
export const FINISH_DEFAULTS: Record<FinishGroupId, MaterialId | undefined> = {
  walls: 'natural',
  ceiling: 'natural',
  'cabinet-boxes': 'clear',
  'cabinet-fronts': 'clear',
  counters: 'clear',
  'bed-frame': 'clear',
  exterior: undefined,
};
