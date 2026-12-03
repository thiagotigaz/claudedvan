/**
 * One check for a build that comes from outside the app: a share link, a build file or the
 * gallery. Pure: no React and no DOM, so the tests run in plain node.
 *
 * `checkRecipe` never throws. It says why a build is refused, or hands back the recipe with the
 * defaults filled in by `sanitizeRecipe`.
 */
import { moduleById } from '../modules';
import { RECIPES } from '../recipes';
import { VANS } from '../vans';
import { item } from './catalog';
import { sanitizeRecipe } from './compose';
import { SLOTS, type Recipe, type SlotId } from './types';

/**
 * `droppedSwaps` counts the swaps left out under `{ unknownSwaps: 'drop' }`; it is only there when
 * one was.
 */
export type Checked = { ok: true; recipe: Recipe; droppedSwaps?: number } | { ok: false; error: string };

export interface CheckOptions {
  /**
   * What to do with a swap whose part is no longer in the catalog (renamed or removed), or whose
   * stand-in is from another group. `refuse` (the default, for share links and the gallery) refuses
   * the build; `drop` (for build files, #108) leaves the swap out and counts it, so a file saved
   * before a catalog change still opens. Unknown vans and modules are refused either way.
   */
  unknownSwaps?: 'refuse' | 'drop';
}

/** Longest text a value, a swap or a done step may hold. Real ones are ids of a few dozen characters. */
export const MAX_TEXT = 200;

/** Keys that could reach an object's prototype if a later step copies them by assignment. */
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const isPlainObject = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const isShortText = (x: unknown): x is string => typeof x === 'string' && x.length <= MAX_TEXT;
const isFiniteNumber = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);

/** The first forbidden key anywhere inside `raw`, looked for without recursion so deep nesting cannot overflow the stack. */
function forbiddenKey(raw: unknown): string | undefined {
  const stack: unknown[] = [raw];
  while (stack.length) {
    const x = stack.pop();
    if (typeof x !== 'object' || x === null) continue;
    for (const key of Object.keys(x)) {
      if (FORBIDDEN_KEYS.has(key)) return key;
      stack.push((x as Record<string, unknown>)[key]);
    }
  }
  return undefined;
}

/**
 * Check a build read from anywhere outside the app. `subject` starts every message, so a share
 * link says "The link …" and a file can say "The file …".
 *
 * `swaps`, `done`, `id` and `blurb` are optional (share links leave them out); when present they
 * are checked too.
 */
export function checkRecipe(raw: unknown, subject = 'The build', options: CheckOptions = {}): Checked {
  const fail = (error: string): Checked => ({ ok: false, error });

  if (!isPlainObject(raw)) return fail(`${subject} does not hold a build.`);
  const bad = forbiddenKey(raw);
  if (bad) return fail(`${subject} has a key named "${bad}", which a build never uses.`);

  if (typeof raw.name !== 'string') return fail(`${subject} has no build name.`);
  if (raw.id !== undefined && !isShortText(raw.id)) return fail(`${subject} has an id that is not short text.`);
  if (raw.blurb !== undefined && typeof raw.blurb !== 'string') return fail(`${subject} has a description that is not text.`);
  if (typeof raw.van !== 'string' || !VANS.some((v) => v.id === raw.van)) return fail(`${subject} names a van this workbench does not know.`);

  if (!isPlainObject(raw.modules)) return fail(`${subject} has no modules.`);
  const slots = new Set<string>(SLOTS.map((s) => s.id));
  for (const [slot, id] of Object.entries(raw.modules)) {
    if (!slots.has(slot)) return fail(`${subject} has an unknown slot "${slot}".`);
    if (typeof id !== 'string') return fail(`${subject} has a module that is not an id.`);
    const def = moduleById(id);
    if (!def) return fail(`${subject} names a module this workbench does not know: "${id}".`);
    if (def.slot !== (slot as SlotId)) return fail(`${subject} puts "${id}" in the wrong slot.`);
  }

  if (!isPlainObject(raw.values)) return fail(`${subject} has no values.`);
  for (const v of Object.values(raw.values)) {
    if (!isFiniteNumber(v) && typeof v !== 'string') return fail(`${subject} has a value that is not a number or text.`);
    if (typeof v === 'string' && v.length > MAX_TEXT) return fail(`${subject} has a value that is too long.`);
  }

  if (!isFiniteNumber(raw.contingency) || raw.contingency < 0 || raw.contingency > 100) return fail(`${subject} has an invalid spare money percentage.`);

  let swaps = raw.swaps;
  let droppedSwaps = 0;
  if (swaps !== undefined) {
    if (!isPlainObject(swaps)) return fail(`${subject} has part swaps that are not a list of parts.`);
    const kept: Record<string, string> = {};
    for (const [from, to] of Object.entries(swaps)) {
      if (typeof to !== 'string') return fail(`${subject} swaps "${from}" for a part this workbench does not know.`);
      if (options.unknownSwaps === 'drop') {
        const a = item(from);
        const b = item(to);
        if (a && b && a.group !== '' && a.group === b.group) kept[from] = to;
        else droppedSwaps++;
        continue;
      }
      if (!item(from)) return fail(`${subject} swaps a part this workbench does not know: "${from}".`);
      if (!item(to)) return fail(`${subject} swaps "${from}" for a part this workbench does not know.`);
      kept[from] = to;
    }
    swaps = kept;
  }

  if (raw.done !== undefined) {
    if (!Array.isArray(raw.done) || !raw.done.every(isShortText)) return fail(`${subject} has finished steps that are not a list of step ids.`);
  }

  const recipe = sanitizeRecipe(swaps === undefined ? raw : { ...raw, swaps }, RECIPES[0]);
  return droppedSwaps ? { ok: true, recipe, droppedSwaps } : { ok: true, recipe };
}
