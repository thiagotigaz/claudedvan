/**
 * One check for a build that comes from outside the app: a share link, a build file or the
 * gallery. Pure: no React and no DOM, so the tests run in plain node.
 *
 * `checkRecipe` never throws. It says why a build is refused, or hands back the recipe with the
 * defaults filled in by `sanitizeRecipe`.
 */
import { moduleById } from '../modules';
import { RECIPES } from '../recipes';
import { VANS, vanById } from '../vans';
import { MATERIALS, MAX_FINISH_LENGTH, parseFinish } from '../finishes';
import { item } from './catalog';
import { sanitizeRecipe } from './compose';
import { FINISH_GROUPS, SLOTS, type Recipe, type SlotId } from './types';

/**
 * `droppedSwaps` counts the swaps left out under `{ unknownSwaps: 'drop' }`; it is only there when
 * one was. `droppedFinishes` counts the finishes left out (an unknown material or colour, a material
 * that doesn't fit its group, an exterior code the van doesn't list), in every mode; it is only
 * there when one was.
 */
export type Checked = { ok: true; recipe: Recipe; droppedSwaps?: number; droppedFinishes?: number } | { ok: false; error: string };

/** Most finishes a build may hold (spec §7.1). */
const MAX_FINISHES = 200;
const FINISH_KEY = /^[a-z0-9-]{1,64}$/;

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
 * `swaps`, `finishes`, `done`, `id` and `blurb` are optional (share links leave them out); when present they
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

  let finishes: Record<string, string> | undefined;
  let droppedFinishes = 0;
  if (raw.finishes !== undefined) {
    if (!isPlainObject(raw.finishes)) return fail(`${subject} has colours that are not a list of finishes.`);
    const entries = Object.entries(raw.finishes);
    if (entries.length > MAX_FINISHES) return fail(`${subject} has ${entries.length} colours and finishes. A build can have at most ${MAX_FINISHES}.`);
    for (const [key, value] of entries) {
      if (!FINISH_KEY.test(key)) return fail(`${subject} has a colour for a part named in a way this workbench does not use.`);
      if (typeof value !== 'string' || value.length > MAX_FINISH_LENGTH) return fail(`${subject} has a colour that is not short text.`);
    }
    const paints = vanById(raw.van as string).paints;
    const kept: Record<string, string> = {};
    for (const [key, value] of entries) {
      const f = parseFinish(value);
      const group = FINISH_GROUPS.find((g) => g.id === key);
      const ok =
        f !== null &&
        (!group || MATERIALS[f.material].fits.includes(group.id)) &&
        (f.material !== 'factory' || !paints || paints.length === 0 || paints.some((p) => p.code === f.colour));
      if (ok) kept[key] = value as string;
      else droppedFinishes++;
    }
    finishes = kept;
  }

  if (raw.done !== undefined) {
    if (!Array.isArray(raw.done) || !raw.done.every(isShortText)) return fail(`${subject} has finished steps that are not a list of step ids.`);
  }

  const overrides: Record<string, unknown> = {};
  if (swaps !== undefined) overrides.swaps = swaps;
  if (finishes !== undefined) overrides.finishes = finishes;
  const recipe = sanitizeRecipe(Object.keys(overrides).length ? { ...raw, ...overrides } : raw, RECIPES[0]);
  return {
    ok: true,
    recipe,
    ...(droppedSwaps ? { droppedSwaps } : {}),
    ...(droppedFinishes ? { droppedFinishes } : {}),
  };
}
