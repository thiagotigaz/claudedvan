/** `#build/<step>/<view>/<selected>/<instruction>`: parsing and formatting, kept pure so it can be tested
 *  and so the Build page and the first load read a hash the same way. No three.js imports (PF-02 rule). */

export type BuildHash<V extends string = string> = {
  /** the hash is for the Build page (`#build…`, or the old `#3d…`) */
  isBuild: boolean;
  /** always a known step: the first one when the hash has none or an unknown one */
  step: string;
  /** undefined when the hash has no view, or one that does not exist */
  view: V | undefined;
  sel: string | null;
  /** 0-based instruction inside the step */
  sub: number | null;
};

export function parseBuildHash<V extends string = string>(hash: string, stepIds: readonly string[], views: readonly V[]): BuildHash<V> {
  const [page, step, view, sel, sub] = hash.replace(/^#/, '').split('/');
  const n = Number(sub);
  let selected: string | null = null;
  if (sel) {
    try {
      selected = decodeURIComponent(sel);
    } catch {
      // a malformed % sequence: no selection, rather than an error on load
    }
  }
  return {
    isBuild: page === 'build' || page === '3d',
    step: step && stepIds.includes(step) ? step : stepIds[0],
    view: view && (views as readonly string[]).includes(view) ? (view as V) : undefined,
    sel: selected,
    sub: sub && Number.isInteger(n) && n >= 1 ? n - 1 : null,
  };
}

export function formatBuildHash({ step, view, sel, sub }: { step: string; view: string; sel: string | null; sub: number | null }): string {
  return `#build/${step}/${view}${sel || sub !== null ? `/${sel ? encodeURIComponent(sel) : ''}` : ''}${sub !== null ? `/${sub + 1}` : ''}`;
}
