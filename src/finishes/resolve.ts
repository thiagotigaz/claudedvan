import type { FinishGroupId } from '../engine/types';
import { FINISH_DEFAULTS, MATERIALS, MATERIAL_IDS, type MaterialId } from './materials';
import { interiorSwatch, stainTone } from './palette';

/** The longest finish string we accept (spec §7.1). */
export const MAX_FINISH_LENGTH = 48;

const HEX = /^#[0-9a-fA-F]{6}$/;
const CODE = /^[A-Za-z0-9._-]+$/;
/** shown for a van paint whose colour we don't know */
const NEUTRAL_HEX = '#9a9a9a';

export interface Finish {
  material: MaterialId;
  /** a lowercase `#rrggbb`, a palette id, or the maker's paint code; none for `clear` and `natural` */
  colour?: string;
}

/** Read `paint/#2f4f4f`, `paint/navy`, `stain/walnut`, `clear`, `natural` or `factory/YZ`. Anything else is null. */
export function parseFinish(s: unknown): Finish | null {
  if (typeof s !== 'string' || s.length === 0 || s.length > MAX_FINISH_LENGTH) return null;
  const slash = s.indexOf('/');
  const name = slash < 0 ? s : s.slice(0, slash);
  const rest = slash < 0 ? undefined : s.slice(slash + 1);
  const material = MATERIAL_IDS.find((id) => id === name);
  if (!material) return null;
  const kind = MATERIALS[material].colour;
  if (kind === 'none') return rest === undefined ? { material } : null;
  if (rest === undefined || rest === '') return null;
  if (kind === 'code') return CODE.test(rest) ? { material, colour: rest } : null;
  if (HEX.test(rest)) return { material, colour: rest.toLowerCase() };
  const swatch = material === 'stain' ? stainTone(rest) : interiorSwatch(rest);
  return swatch ? { material, colour: swatch.id } : null;
}

/** The inverse of `parseFinish`. */
export const formatFinish = (f: Finish): string => (f.colour ? `${f.material}/${f.colour}` : f.material);

/** A van paint, as far as resolving needs it. */
export interface PaintRef {
  code: string;
  name?: string;
  hex?: string;
}

export interface ResolvedFinish {
  material: MaterialId;
  colour?: string;
  /** the display colour; none for `clear` and `natural`, which keep the look of the part's kind */
  hex?: string;
  label: string;
  from: 'part' | 'group' | 'default';
}

export interface ResolveInput {
  finishes: Record<string, string> | undefined;
  part?: string;
  group: FinishGroupId;
  /** the van's paint list; an empty or missing list accepts every `factory` code */
  paints?: readonly PaintRef[];
}

function describeFinish(f: Finish, paints: readonly PaintRef[] | undefined): Pick<ResolvedFinish, 'hex' | 'label'> {
  const { material, colour } = f;
  if (material === 'clear' || material === 'natural') return { label: MATERIALS[material].name };
  if (material === 'factory') {
    const paint = paints?.find((p) => p.code === colour);
    return { hex: paint?.hex ?? NEUTRAL_HEX, label: `${MATERIALS.factory.name}, ${paint?.name ?? colour}` };
  }
  const swatch = colour && !colour.startsWith('#') ? (material === 'stain' ? stainTone(colour) : interiorSwatch(colour)) : undefined;
  return { hex: swatch ? swatch.hex : colour, label: `${MATERIALS[material].name}, ${swatch ? swatch.name : colour}` };
}

/**
 * The finish for one part: `finishes[part]` if valid for the group, else `finishes[group]`, else the
 * group's default. An invalid or non-fitting entry is ignored and its key listed, never an error.
 */
export function resolveFinish({ finishes, part, group, paints }: ResolveInput): { finish: ResolvedFinish | undefined; ignored: string[] } {
  const ignored: string[] = [];
  const keys: [string, 'part' | 'group'][] = [];
  if (part && part !== group) keys.push([part, 'part']);
  keys.push([group, 'group']);
  for (const [key, from] of keys) {
    if (!finishes || !Object.prototype.hasOwnProperty.call(finishes, key)) continue;
    const f = parseFinish(finishes[key]);
    const ok =
      f !== null &&
      MATERIALS[f.material].fits.includes(group) &&
      (f.material !== 'factory' || !paints || paints.length === 0 || paints.some((p) => p.code === f.colour));
    if (!ok) {
      ignored.push(key);
      continue;
    }
    return { finish: { material: f.material, colour: f.colour, ...describeFinish(f, paints), from }, ignored };
  }
  const material = FINISH_DEFAULTS[group];
  if (!material) return { finish: undefined, ignored };
  return { finish: { material, ...describeFinish({ material }, paints), from: 'default' }, ignored };
}
