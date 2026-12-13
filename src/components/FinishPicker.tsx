import { useMemo } from 'react';
import { track as sendEvent } from '../analytics';
import { describe } from '../engine/describe';
import type { Project } from '../engine/compose';
import { FINISH_GROUPS, type FinishGroupId, type Recipe } from '../engine/types';
import { FINISH_DEFAULTS, MATERIALS, type MaterialId } from '../finishes/materials';
import { INTERIOR_SWATCHES, STAIN_TONES, interiorSwatch, stainTone, type Swatch } from '../finishes/palette';
import { formatFinish, parseFinish, type Finish } from '../finishes/resolve';
import { usd } from '../model/format';
import { priceWithFinish } from './whatIf';

export type Finishes = Record<string, string>;

const GROUP_IDS: string[] = FINISH_GROUPS.map((g) => g.id);
const HEX = /^#[0-9a-f]{6}$/;

/** The finish groups that have parts in this build, in the order the spec lists them. */
export const groupsInBuild = (project: Pick<Project, 'solids' | 'surfaces'>) => {
  const used = new Set<string>();
  for (const s of project.solids) if (s.finish) used.add(s.finish);
  for (const s of project.surfaces) if (s.finish) used.add(s.finish);
  return FINISH_GROUPS.filter((g) => used.has(g.id));
};

/** The part keys of a recipe's finishes: every key that is not a group id. */
export const partKeys = (finishes: Finishes | undefined) => Object.keys(finishes ?? {}).filter((k) => !GROUP_IDS.includes(k));

const swatchesFor = (material: MaterialId): readonly Swatch[] => (material === 'stain' ? STAIN_TONES : INTERIOR_SWATCHES);

/** What the group has now: its own valid entry, else its default material (none for the exterior). */
export function groupFinish(finishes: Finishes | undefined, group: FinishGroupId): Finish | undefined {
  const f = finishes && Object.prototype.hasOwnProperty.call(finishes, group) ? parseFinish(finishes[group]) : null;
  if (f && MATERIALS[f.material].fits.includes(group)) return f;
  const material = FINISH_DEFAULTS[group];
  return material ? { material } : undefined;
}

/** The finish string a material gets on a group; undefined for a `factory` finish with no code. */
export function finishFor(material: MaterialId, current: Finish | undefined): string | undefined {
  const kind = MATERIALS[material].colour;
  if (kind === 'none') return material;
  if (kind === 'code') return current?.material === material && current.colour ? formatFinish(current) : undefined;
  // paint and stain keep the colour when it still reads in the new material, else start from the first swatch
  const old = current && MATERIALS[current.material].colour === 'free' ? current.colour : undefined;
  const kept = old && parseFinish(`${material}/${old}`) ? old : undefined;
  return formatFinish({ material, colour: kept ?? swatchesFor(material)[0].id });
}

const without = (finishes: Finishes | undefined, key: string): Finishes => {
  const next = { ...finishes };
  delete next[key];
  return next;
};

const write = (finishes: Finishes | undefined, group: FinishGroupId, value: string | undefined): Finishes => {
  // the group's default needs no entry
  if (value === undefined || value === FINISH_DEFAULTS[group]) return without(finishes, group);
  return { ...finishes, [group]: value };
};

/** Pick a material for a group. Returns a new record. */
export const withMaterial = (finishes: Finishes | undefined, group: FinishGroupId, material: MaterialId): Finishes => {
  if (!MATERIALS[material].fits.includes(group)) return { ...finishes };
  return write(finishes, group, finishFor(material, groupFinish(finishes, group)));
};

/** Pick a colour (a palette id or `#rrggbb`) for a group; the material stays. */
export const withColour = (finishes: Finishes | undefined, group: FinishGroupId, colour: string): Finishes => {
  const cur = groupFinish(finishes, group);
  if (!cur || MATERIALS[cur.material].colour !== 'free') return { ...finishes };
  const next = parseFinish(formatFinish({ material: cur.material, colour: colour.toLowerCase() }));
  return next ? write(finishes, group, formatFinish(next)) : { ...finishes };
};

/** Pick the van's paint code for the exterior; undefined is "Not set". */
export const withPaintCode = (finishes: Finishes | undefined, group: FinishGroupId, code: string | undefined): Finishes => {
  if (code === undefined || code === '') return without(finishes, group);
  const next = parseFinish(formatFinish({ material: 'factory', colour: code }));
  return next && MATERIALS.factory.fits.includes(group) ? write(finishes, group, formatFinish(next)) : { ...finishes };
};

/** Remove a per-part override. */
export const withoutPart = (finishes: Finishes | undefined, part: string): Finishes => without(finishes, part);

/** What `finish_changed` carries: the group and the material, nothing else (spec §11). */
export const finishChangedParams = (group: string, material: string) => ({ group, material });

type Track = (event: string, params?: Record<string, string>) => void;

/**
 * The picker's four writes. Read-only writes nothing and sends nothing; otherwise each calls
 * `onChange` with a new record and picking a material is counted.
 */
export function finishEditor(opts: { finishes: Finishes | undefined; readOnly: boolean; onChange: (f: Finishes) => void; track?: Track }) {
  const { finishes, readOnly, onChange } = opts;
  const send = opts.track ?? sendEvent;
  return {
    material(group: FinishGroupId, material: MaterialId) {
      if (readOnly) return;
      onChange(withMaterial(finishes, group, material));
      send('finish_changed', finishChangedParams(group, material));
    },
    colour(group: FinishGroupId, colour: string) {
      if (readOnly) return;
      onChange(withColour(finishes, group, colour));
    },
    paintCode(group: FinishGroupId, code: string | undefined) {
      if (readOnly) return;
      onChange(withPaintCode(finishes, group, code));
      send('finish_changed', finishChangedParams(group, 'factory'));
    },
    removePart(part: string) {
      if (readOnly) return;
      onChange(withoutPart(finishes, part));
    },
  };
}

/** The recipe with every paint and stain colour set to its first swatch: colour never changes a price, so one cache entry serves them all. */
const canonical = (recipe: Recipe): Recipe => {
  const finishes: Finishes = {};
  for (const [k, v] of Object.entries(recipe.finishes ?? {})) {
    const f = parseFinish(v);
    finishes[k] = f && MATERIALS[f.material].colour === 'free' ? formatFinish({ material: f.material, colour: swatchesFor(f.material)[0].id }) : v;
  }
  return { ...recipe, finishes };
};

const change = (n: number) => (Math.abs(n) < 0.5 ? 'no change' : `${n > 0 ? '+' : '−'}${usd(Math.abs(n))}`);

export interface FinishPickerProps {
  recipe: Recipe;
  project: Project;
  onChange: (finishes: Finishes) => void;
  readOnly?: boolean;
}

export function FinishPicker({ recipe, project, onChange, readOnly = false }: FinishPickerProps) {
  const finishes = recipe.finishes;
  const groups = groupsInBuild(project);
  const ed = finishEditor({ finishes, readOnly, onChange });
  const key = JSON.stringify([canonical(recipe).finishes, recipe.van, recipe.modules, recipe.values, recipe.swaps]);

  // the price change of each material for each group, against the build as it is (colours do not change a price)
  const prices = useMemo(() => {
    const base = canonical(recipe);
    const total = (r: Recipe, g: FinishGroupId, f: string | undefined) => {
      const s = priceWithFinish(r, g, f);
      return s.now + s.later;
    };
    const out = new Map<string, number>();
    const here = groupsInBuild(project);
    for (const g of here) {
      const now = total(base, g.id, base.finishes?.[g.id]);
      for (const m of Object.values(MATERIALS)) {
        if (!m.fits.includes(g.id)) continue;
        const f = finishFor(m.id, groupFinish(base.finishes, g.id));
        out.set(`${g.id}/${m.id}`, f === undefined ? 0 : total(base, g.id, f) - now);
      }
    }
    return out;
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  const paints = project.van.paints ?? [];
  const parts = partKeys(finishes);

  return (
    <div className="finishpicker">
      {groups.length === 0 && <p className="muted">This build has no parts to finish.</p>}
      {groups.map((g) => {
        const cur = groupFinish(finishes, g.id);
        const resolved = project.finishes.get(g.id);
        const materials = Object.values(MATERIALS).filter((m) => m.fits.includes(g.id));
        const kind = cur ? MATERIALS[cur.material].colour : undefined;
        const id = `finish-${g.id}`;
        const selectedPaint = cur?.material === 'factory' ? paints.find((p) => p.code === cur.colour) : undefined;
        const swatches = cur && kind === 'free' ? swatchesFor(cur.material) : [];
        const pickedHex = cur?.colour && HEX.test(cur.colour) ? cur.colour : undefined;
        const colourHex = cur?.colour ? (pickedHex ?? (cur.material === 'stain' ? stainTone(cur.colour) : interiorSwatch(cur.colour))?.hex) : undefined;
        return (
          <div className="finish-group" key={g.id}>
            <h3 id={`${id}-name`}>{g.name}</h3>
            {materials.length > 1 && (
              <label className="finish-field" htmlFor={`${id}-material`}>
                <span>Finish</span>
                <select
                  id={`${id}-material`}
                  value={cur?.material ?? ''}
                  disabled={readOnly}
                  onChange={(e) => ed.material(g.id, e.target.value as MaterialId)}
                >
                  {materials.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} · {cur?.material === m.id ? 'now' : change(prices.get(`${g.id}/${m.id}`) ?? 0)}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {swatches.length > 0 && (
              <div className="finish-colours">
                <div className="swatches" role="group" aria-label={`${g.name} colour`}>
                  {swatches.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      className={`swatch${cur?.colour === s.id ? ' on' : ''}`}
                      style={{ background: s.hex }}
                      title={s.name}
                      aria-label={s.name}
                      aria-pressed={cur?.colour === s.id}
                      disabled={readOnly}
                      onClick={() => ed.colour(g.id, s.id)}
                    />
                  ))}
                </div>
                <label className="finish-field inline" htmlFor={`${id}-custom`}>
                  <span>Any colour</span>
                  <input id={`${id}-custom`} type="color" value={colourHex ?? swatches[0].hex} disabled={readOnly} onChange={(e) => ed.colour(g.id, e.target.value)} />
                </label>
              </div>
            )}
            {g.id === 'exterior' && (
              <div className="finish-colours">
                {paints.length === 0 ? (
                  <p className="muted">No maker colours for this van yet.</p>
                ) : (
                  <>
                    <label className="finish-field" htmlFor={`${id}-paint`}>
                      <span>Van paint</span>
                      <select id={`${id}-paint`} value={selectedPaint?.code ?? ''} disabled={readOnly} onChange={(e) => ed.paintCode(g.id, e.target.value || undefined)}>
                        <option value="">Not set</option>
                        {paints.map((p) => (
                          <option key={p.code} value={p.code}>
                            {p.name} · {p.code} · {p.years[0] === p.years[1] ? p.years[0] : `${p.years[0]}–${p.years[1]}`}
                          </option>
                        ))}
                      </select>
                    </label>
                    {selectedPaint && (
                      <p className="finish-chip">
                        <span className="chipswatch" style={{ background: selectedPaint.hex }} aria-hidden="true" />
                        {selectedPaint.hexSource === 'estimate' ? 'approximate colour' : 'colour from a maker swatch'}
                      </p>
                    )}
                  </>
                )}
              </div>
            )}
            {resolved && <p className="finish-now muted">Now: {resolved.label}</p>}
          </div>
        );
      })}
      {parts.length > 0 && (
        <div className="finish-group">
          <h3>Per part</h3>
          <ul className="finish-parts">
            {parts.map((part) => {
              const f = project.finishes.get(part);
              return (
                <li key={part}>
                  <span className="finish-part">
                    <strong>{describe(project, part)?.title ?? part}</strong>
                    <span className="muted">{f ? f.label : recipe.finishes?.[part]}</span>
                  </span>
                  <button type="button" disabled={readOnly} onClick={() => ed.removePart(part)} aria-label={`Remove the finish of ${describe(project, part)?.title ?? part}`}>
                    Remove
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
