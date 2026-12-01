/**
 * Bought parts whose size decides the geometry: drawer slides, fridges, the fresh tank.
 * Sizes are the maker's outside dimensions in inches; the catalog rows hold the prices.
 */

/** Ball-bearing full-extension slides the catalog sells, by length. Light drawers: galley, cabinets. */
export const SLIDES_BB = [14, 16, 18, 20, 22];
/** 500 lb locking slides the catalog sells, by length. Heavy drawers under the bed. */
export const SLIDES_LOCK = [18, 20, 22, 24, 26, 28, 30, 36, 40, 48];

/** The longest stock slide that fits a drawer box of this length, and its catalog id. */
export function slideFor(boxLen: number, kind: 'bb' | 'lock'): { len: number; item: string } | undefined {
  const lens = kind === 'bb' ? SLIDES_BB : SLIDES_LOCK;
  const len = [...lens].reverse().find((l) => l <= boxLen + 1e-9);
  if (len === undefined) return undefined;
  return { len, item: kind === 'bb' ? `slides-bb-${len}` : `slides-${len}` };
}

/** Thickness of one slide, the gap it takes on each side of a drawer box. */
export const SLIDE_T = { bb: 0.5, lock: 0.75 } as const;

export interface FridgeModel {
  item: string;
  liters: number;
  /** chest: length along the counter, width across it. Upright: width along the counter, depth across. */
  l: number;
  w: number;
  h: number;
}

/** 12V compressor fridges the catalog sells, by the default model's size (Dometic CFX5 and CRX Pro); a swapped brand may differ by an inch. Chest ones open on top and ride a slide; upright ones open at the front. */
export const FRIDGES: Record<'chest' | 'upright', FridgeModel[]> = {
  chest: [
    { item: 'fridge-chest-35', liters: 36, l: 27.32, w: 15.67, h: 16.02 },
    { item: 'fridge-chest-45', liters: 46, l: 27.32, w: 15.67, h: 18.74 },
    { item: 'fridge-chest-55', liters: 55, l: 28.35, w: 17.91, h: 18.9 },
  ],
  upright: [
    { item: 'fridge-upright-50', liters: 46, l: 14.96, w: 18.94, h: 21.02 },
    { item: 'fridge-upright-65', liters: 57, l: 17.64, w: 21.46, h: 20.67 },
  ],
};

/** The smallest fridge of a kind that holds at least this much, or the biggest one there is. */
export function fridgeFor(kind: 'chest' | 'upright', liters: number): { model: FridgeModel; enough: boolean } {
  const list = FRIDGES[kind];
  const ok = list.find((f) => f.liters >= liters - 1);
  return ok ? { model: ok, enough: true } : { model: list[list.length - 1], enough: false };
}

/** Clearance a compressor fridge needs around it to breathe, each side and at the back. */
export const FRIDGE_AIR = 1.5;

/** The fresh tank under the sink: a 20 gal rectangular tank, length x width x height. */
export const TANK = { l: 22.5, w: 17, h: 13 } as const;

/** A drop-in RV galley sink (RecPro RP-1116): rim 15 x 15, bowl 11 x 9 and 6 deep. */
export const SINK = { l: 15, w: 15, bowl: 6, bowlL: 11 } as const;

/** A two-burner stove: drop-in cooktop cutout, or a portable camp stove with its lid closed. */
export const COOKTOP = { l: 20, w: 13, below: 4 } as const;
