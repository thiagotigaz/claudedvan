/**
 * Share a build as a link. The recipe's van, modules, changed values, spare money, swapped parts
 * and colours are packed into the URL hash as url-safe base64 of UTF-8 JSON. Finished steps stay
 * on the device. Pure functions: no React and no DOM, so the tests run in plain node.
 *
 * A link comes from anyone, so `decodeShare` checks everything (the build itself through
 * `checkRecipe`, shared with build files and the gallery) and never throws.
 */
import type { Recipe } from './types';
import { checkRecipe, type Checked } from './validate';

export const SHARE_PREFIX = '#share/';
/** The version `shareHash` writes. `decodeShare` reads 1 as well: those links live on and are never regenerated. */
const VERSION = 2;
/** A real build packs to a few KB; anything past this is not one. */
export const MAX_PAYLOAD = 16_000;

export type Decoded = Checked;

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(payload: string): string {
  const std = payload.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(std + '='.repeat((4 - (std.length % 4)) % 4));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

/**
 * The hash that opens this build for someone else: `#share/<payload>`. Version 2: swaps and
 * finishes are left out when empty, and finished steps are never written.
 */
export function shareHash(recipe: Recipe): string {
  const payload: Record<string, unknown> = { v: VERSION, name: recipe.name, van: recipe.van, modules: recipe.modules, values: recipe.values, contingency: recipe.contingency };
  if (recipe.swaps && Object.keys(recipe.swaps).length > 0) payload.swaps = recipe.swaps;
  if (recipe.finishes && Object.keys(recipe.finishes).length > 0) payload.finishes = recipe.finishes;
  return SHARE_PREFIX + toBase64Url(JSON.stringify(payload));
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** The banner's extra line when a link held colours or swaps this version doesn't know, or null when nothing was dropped. */
export function droppedLine(d: { droppedSwaps?: number; droppedFinishes?: number }): string | null {
  const colours = d.droppedFinishes ?? 0;
  const parts = d.droppedSwaps ?? 0;
  const total = colours + parts;
  if (total <= 0) return null;
  const what = [colours > 0 ? plural(colours, 'colour', 'colours') : '', parts > 0 ? plural(parts, 'part', 'parts') : ''].filter(Boolean).join(' and ');
  return total === 1 ? `${what} in this build isn't known here, so it uses the default.` : `${what} in this build aren't known here, so they use the defaults.`;
}

const isPlainObject = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const fail = (error: string): Decoded => ({ ok: false, error });

/** Read a `#share/…` hash back into a recipe, or say why it cannot be. */
export function decodeShare(hash: string): Decoded {
  if (typeof hash !== 'string' || !hash.startsWith(SHARE_PREFIX)) return fail('Not a share link.');
  const payload = hash.slice(SHARE_PREFIX.length);
  if (!payload) return fail('The link has no build in it.');
  if (payload.length > MAX_PAYLOAD) return fail('The link is too long to be a build.');
  if (!/^[A-Za-z0-9_-]+$/.test(payload)) return fail('The link has characters a build never uses.');

  let raw: unknown;
  try {
    raw = JSON.parse(fromBase64Url(payload));
  } catch {
    return fail('The link is damaged.');
  }
  if (!isPlainObject(raw)) return fail('The link does not hold a build.');
  if (typeof raw.v === 'number' && raw.v > VERSION) return fail('This link was made by a newer version of the workbench. Reload the page.');
  if (raw.v !== 1 && raw.v !== 2) return fail('The link was made by a different version of the workbench.');

  // Only what a link carries is checked and kept: a shared build starts with its own id and
  // nothing done, whatever else someone typed into the payload. Version 1 carries no swaps or
  // colours. Version 2 may; a swap this version doesn't know is dropped, not fatal, because a link
  // lives for years and the catalog moves.
  const base = { name: raw.name, van: raw.van, modules: raw.modules, values: raw.values, contingency: raw.contingency };
  const checked = raw.v === 1 ? checkRecipe(base, 'The link') : checkRecipe({ ...base, swaps: raw.swaps, finishes: raw.finishes }, 'The link', { unknownSwaps: 'drop' });
  if (!checked.ok) return checked;
  return {
    ok: true,
    recipe: { ...checked.recipe, id: 'shared' },
    ...(checked.droppedSwaps ? { droppedSwaps: checked.droppedSwaps } : {}),
    ...(checked.droppedFinishes ? { droppedFinishes: checked.droppedFinishes } : {}),
  };
}
