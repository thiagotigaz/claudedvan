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

export type Checked = { ok: true; recipe: Recipe } | { ok: false; error: string };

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
export function checkRecipe(raw: unknown, subject = 'The build'): Checked {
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

  if (raw.swaps !== undefined) {
    if (!isPlainObject(raw.swaps)) return fail(`${subject} has part swaps that are not a list of parts.`);
    for (const [from, to] of Object.entries(raw.swaps)) {
      if (!item(from)) return fail(`${subject} swaps a part this workbench does not know: "${from}".`);
      if (typeof to !== 'string' || !item(to)) return fail(`${subject} swaps "${from}" for a part this workbench does not know.`);
    }
  }

  if (raw.done !== undefined) {
    if (!Array.isArray(raw.done) || !raw.done.every(isShortText)) return fail(`${subject} has finished steps that are not a list of step ids.`);
  }

  return { ok: true, recipe: sanitizeRecipe(raw, RECIPES[0]) };
}
