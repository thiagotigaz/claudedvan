/**
 * Share a build as a link. The recipe's van, modules, changed values and spare money are packed
 * into the URL hash as url-safe base64 of UTF-8 JSON. Pure functions: no React and no DOM, so the
 * tests run in plain node.
 *
 * A link comes from anyone, so `decodeShare` checks everything (the build itself through
 * `checkRecipe`, shared with build files and the gallery) and never throws.
 */
import type { Recipe } from './types';
import { checkRecipe, type Checked } from './validate';

export const SHARE_PREFIX = '#share/';
const VERSION = 1;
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

/** The hash that opens this build for someone else: `#share/<payload>`. */
export function shareHash(recipe: Recipe): string {
  const payload = { v: VERSION, name: recipe.name, van: recipe.van, modules: recipe.modules, values: recipe.values, contingency: recipe.contingency };
  return SHARE_PREFIX + toBase64Url(JSON.stringify(payload));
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
  if (raw.v !== VERSION) return fail('The link was made by a different version of the workbench.');

  // Only what a link carries is checked and kept: a shared build starts with its own id, nothing
  // done and no swaps, whatever else someone typed into the payload.
  const checked = checkRecipe({ name: raw.name, van: raw.van, modules: raw.modules, values: raw.values, contingency: raw.contingency }, 'The link');
  if (!checked.ok) return checked;
  return { ok: true, recipe: { ...checked.recipe, id: 'shared' } };
}
