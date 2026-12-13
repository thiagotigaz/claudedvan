import { lazy, memo, Suspense, useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { track } from '../analytics';
import type { CompareEntry, PickOption } from '../components/CompareBuilds';
import { galleryOptions, recentOther } from '../compare/picks';
import { Card, keyOf } from '../components/BuildCards';
import { Fold, type FoldDef } from '../components/Fold';
import { useStored } from '../components/useStored';
import { LayoutMap } from '../components/LayoutMap';
import { MyBuilds, type MyBuildsApi } from '../components/MyBuilds';
import { VanPicker } from '../components/VanPicker';
import { groupOf, groupSlots } from '../components/slotGroups';
import { FinishPicker, groupsInBuild } from '../components/FinishPicker';
import { recipeKey, whatIfs, type Summary } from '../components/whatIf';
import { ahPerDay } from '../engine/energy';
import { choicesFor, sanitizeRecipe, valuesFor, withModule, type Project } from '../engine/compose';
import { shareHash } from '../engine/share';
import { ALL_VANS, defaultVan, exploreCards, vansOf, type CardKind, type ExploreCard } from '../gallery/explore';
import { GALLERY } from '../gallery';
import { galleryIssue } from '../gallery/submit';
import { SLOTS, type ParamDef, type Recipe, type Value } from '../engine/types';
import { refHost, usd } from '../model/format';
import { purchasesFor } from '../purchases/store';
import { RECIPES } from '../recipes';
import { VANS, vanById, vanGroups } from '../vans';

// Compare builds loads as its own chunk, when its tab opens
const CompareBuilds = lazy(() => import('../components/CompareBuilds').then((m) => ({ default: m.CompareBuilds })));

/** What Setup needs from App to show and start from the build cards, like `my` for My builds. */
export interface CardsApi {
  /** "Look around": show the card's build read-only */
  open: (card: ExploreCard) => void;
  /** "Start from this" on a card, while looking at your own build */
  start: (card: ExploreCard) => void;
  /** "Start from this" on the card being looked at: keeps it, as the banner does */
  keep: () => void;
  /** the card being looked at, if any */
  viewing: { kind: CardKind; id: string } | null;
  /** stop looking at the card's build (before Compare opens, which shows it as a column) */
  leave: () => void;
}

function ParamInput({ k, def, value, changed, onChange, readOnly = false }: { k: string; def: ParamDef; value: Value; changed: boolean; onChange: (v: Value | undefined) => void; readOnly?: boolean }) {
  return (
    <label className={`param${changed ? ' changed' : ''}`} title={def.note}>
      <span className="plabel">
        {def.label}
        {def.kind !== 'choice' && <em className={`src ${def.source}`}>{def.source}</em>}
        {def.kind !== 'choice' && def.ref && (
          <a
            className="srcref"
            href={def.ref}
            target="_blank"
            rel="noopener noreferrer"
            title={`Source for ${def.label}: ${def.ref}`}
            aria-label={`Source for ${def.label}`}
          >
            {refHost(def.ref)} ↗
          </a>
        )}
      </span>
      {def.kind === 'choice' ? (
        <select id={`param-${k}`} value={String(value)} disabled={readOnly} onChange={(e) => onChange(e.target.value === def.value ? undefined : e.target.value)}>
          {def.choices.map((c) => (
            <option key={c.id} value={c.id}>{c.label}</option>
          ))}
        </select>
      ) : (
        <input
          id={`param-${k}`}
          type="number"
          step={def.step ?? 0.25}
          value={Number(value)}
          min={def.min ?? 0}
          max={def.max}
          disabled={readOnly}
          onChange={(e) => {
            // an empty or half-typed field is not a value yet; keep the last good one
            if (e.target.value.trim() === '') return;
            const v = Number(e.target.value);
            if (Number.isFinite(v) && v >= (def.min ?? 0) && v <= (def.max ?? Infinity)) onChange(v === def.value ? undefined : v);
          }}
        />
      )}
    </label>
  );
}

/** What every module draws in a day, grouped by name, for the energy budget the checks use. */
function EnergyTable({ project }: { project: Project }) {
  const rows = new Map<string, { watts: number; hours: number; ah: number; n: number }>();
  for (const l of project.loads) {
    const r = rows.get(l.label) ?? { watts: l.watts, hours: l.hoursPerDay, ah: 0, n: 0 };
    r.ah += ahPerDay(l);
    r.n += 1;
    rows.set(l.label, r);
  }
  const total = [...rows.values()].reduce((s, r) => s + r.ah, 0);
  return (
    <details>
      <summary>Power use per day <span className="muted">· {Math.round(total)} Ah at 12V</span></summary>
      <div className="tablewrap">
        <table>
          <thead>
            <tr><th>Load</th><th className="num">Watts</th><th className="num">Hours a day</th><th className="num">Ah a day</th></tr>
          </thead>
          <tbody>
            {[...rows].sort((a, b) => b[1].ah - a[1].ah).map(([label, r]) => (
              <tr key={label}>
                <td>{label}{r.n > 1 ? ` x ${r.n}` : ''}</td>
                <td className="num">{Math.round(r.watts)}</td>
                <td className="num">{r.hours}</td>
                <td className="num">{r.ah < 10 ? r.ah.toFixed(1) : Math.round(r.ah)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

const delta = (a: number, b: number) => {
  const d = Math.round(a - b);
  return d === 0 ? 'same' : d > 0 ? `+${usd(d)}` : `−${usd(-d)}`;
};

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

type Fact = { text: string; cls: string; title?: string };

/** A few chips, the rest folded into "+n more" with the full list on hover. */
function Chips({ items, max = 3 }: { items: Fact[]; max?: number }) {
  const rest = items.slice(max);
  return (
    <>
      {items.slice(0, max).map((f, i) => <span key={i} className={`fact ${f.cls}`} title={f.title}>{f.text}</span>)}
      {rest.length > 0 && <span className="fact" title={rest.map((f) => f.text).join('\n')}>+{rest.length} more</span>}
    </>
  );
}

/**
 * What picking an option means besides the price: the steps its module brings, how many of them
 * cut through the van's steel, and the checks it would break or clear compared with the build as it is.
 */
function OptionFacts({ s, base, moduleId, chosen }: { s?: Summary; base: Summary; moduleId?: string; chosen: boolean }) {
  if (!s) return null;
  const own = moduleId ? s.byModule.get(moduleId) : undefined;
  const items: Fact[] = [];
  if (own) items.push({ text: plural(own.steps, 'step'), cls: '', title: 'Steps this module adds to the build order' });
  else if (!chosen && s.steps !== base.steps) items.push({ text: `${s.steps > base.steps ? '+' : '−'}${plural(Math.abs(s.steps - base.steps), 'step')}`, cls: '' });
  if (own && own.holes.length) items.push({ text: plural(own.holes.length, 'hole-cutting step'), cls: 'hole', title: `Cuts through the van's steel:\n${own.holes.join('\n')}` });
  if (!chosen) {
    const same = (a: { id: string; status: string }, b: { id: string; status: string }) => a.id === b.id && a.status === b.status;
    for (const c of s.bad) if (!base.bad.some((x) => same(x, c))) items.push({ text: `${c.status === 'fail' ? 'fails' : 'warns'}: ${c.label}`, cls: c.status, title: `${c.value}. ${c.detail}` });
    for (const p of s.problems) if (!base.problems.includes(p)) items.push({ text: p, cls: 'fail' });
    for (const c of base.bad) if (!s.bad.some((x) => x.id === c.id)) items.push({ text: `clears: ${c.label}`, cls: 'clear', title: `${c.value} now. ${c.detail}` });
  }
  if (!items.length) return null;
  return <span className="ofacts"><Chips items={items} /></span>;
}

type SlotDef = (typeof SLOTS)[number];
interface SlotProps {
  slot: SlotDef;
  chosen?: string;
  m?: Project['modules'][number];
  /** keys of this module's options that differ from their defaults, comma separated */
  changed: string;
  options: Map<string, Summary>;
  base: Summary;
  setModule: (slot: SlotDef['id'], id: string | undefined) => void;
  setValue: (key: string, v: Value | undefined) => void;
  /** a shared build is only shown: every control that edits the build is disabled */
  readOnly: boolean;
  open: boolean;
  onToggle: (slot: string) => void;
  /** what the chosen module costs on its own */
  cost?: number;
}

const sameValues = (a: Record<string, Value> = {}, b: Record<string, Value> = {}) => {
  const ka = Object.keys(a);
  return ka.length === Object.keys(b).length && ka.every((k) => a[k] === b[k]);
};
/** A card only redraws when its own module, its prices or its facts change, so typing in one field stays quick. */
const sameCard = (a: SlotProps, b: SlotProps) =>
  a.slot === b.slot && a.chosen === b.chosen && a.changed === b.changed && a.options === b.options && a.base === b.base &&
  a.setModule === b.setModule && a.setValue === b.setValue && a.readOnly === b.readOnly && a.m?.def === b.m?.def && sameValues(a.m?.values, b.m?.values) &&
  a.open === b.open && a.onToggle === b.onToggle && a.cost === b.cost;

/** One slot, folded to a line with what is picked; open, its options with price and facts, and the chosen module's own options. */
const SlotCard = memo(function SlotCard({ slot, chosen, m, changed, options, base, setModule, setValue, readOnly, open, onToggle, cost }: SlotProps) {
  const isChanged = changed.split(',');
  const row = (id: string | undefined, name: string, blurb: string) => {
    const s = options.get(`${slot.id}:${id ?? ''}`);
    const on = chosen === id;
    return (
      <label key={id ?? ''} className={`option${on ? ' on' : ''}`}>
        <input type="radio" name={slot.id} checked={on} disabled={readOnly} onChange={() => setModule(slot.id, id)} />
        <span className="oname">{name}</span>
        <span className="oprice mono">{s ? (on ? usd(s.now) : delta(s.now, base.now)) : ''}</span>
        <span className="oblurb">{blurb}</span>
        <OptionFacts s={s} base={base} moduleId={id} chosen={on} />
      </label>
    );
  };
  return (
    <section className={`card slotcard${open ? ' open' : ''}`} id={`slot-${slot.id}`}>
      <h3 className="slot-head">
        <button type="button" aria-expanded={open} aria-controls={`slotbody-${slot.id}`} onClick={() => onToggle(slot.id)}>
          <span className="chev" aria-hidden="true" />
          <span className="sname">{slot.name}</span>
          <span className="spick">{m ? m.def.name : 'none' in slot ? slot.none.name : 'None'}</span>
          <span className="sprice mono">{m && cost !== undefined ? usd(cost) : ''}</span>
        </button>
      </h3>
      {open && (
        <div className="slot-body" id={`slotbody-${slot.id}`}>
          <div className="options">
            {choicesFor(slot.id).map((def) => row(def.id, def.name, def.blurb))}
            {!slot.required && ('none' in slot ? row(undefined, slot.none.name, slot.none.blurb) : row(undefined, 'None', 'Leave this out of the build.'))}
          </div>
          {m && Object.keys(m.def.params).length > 0 && (
            <details>
              <summary>Sizes and settings for {m.def.name}</summary>
              <div className="paramgrid">
                {Object.entries(m.def.params).map(([k, def]) => {
                  const key = `${m.def.id}.${k}`;
                  return <ParamInput key={key} k={key} def={def} value={m.values[k]} changed={isChanged.includes(key)} onChange={(v) => setValue(key, v)} readOnly={readOnly} />;
                })}
              </div>
            </details>
          )}
        </div>
      )}
    </section>
  );
}, sameCard);

/** True while the media query matches. */
function useMedia(query: string) {
  const [on, setOn] = useState(() => typeof matchMedia === 'function' && matchMedia(query).matches);
  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const mq = matchMedia(query);
    const update = () => setOn(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, [query]);
  return on;
}

/** `compare` when the address is `#compare` (or `#compare/…`), else the Plan mode. */
function modeOfHash(): 'pick' | 'compare' {
  return window.location.hash.replace('#', '').split('/')[0] === 'compare' ? 'compare' : 'pick';
}

export function SetupPage({ recipe, setRecipe, cards, focus = 0, project, my, readOnly = false }: { recipe: Recipe; setRecipe: (r: Recipe) => void; cards: CardsApi; focus?: number; project: Project; my: MyBuildsApi; readOnly?: boolean }) {
  const [json, setJson] = useState('');
  const [msg, setMsg] = useState('');
  // Plan or Compare follows the address: `#compare` is Compare, anything else is Plan. The tabs push the hash, so Back works.
  const [mode, setModeState] = useState<'pick' | 'compare'>(modeOfHash);
  useEffect(() => {
    const onHash = () => setModeState(modeOfHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  // how Compare was opened, and with which columns when a button did it; read when Compare mounts
  const [entry, setEntry] = useState<CompareEntry>(() => ({ source: modeOfHash() === 'compare' ? 'address' : 'tab' }));
  const openCompare = (e: CompareEntry) => {
    setEntry(e);
    if (modeOfHash() !== 'compare') history.pushState(null, '', '#compare');
    setModeState('compare');
  };
  const openPlan = () => {
    if (modeOfHash() === 'compare') history.pushState(null, '', '#setup');
    setModeState('pick');
  };
  // the one section that is open, and the one part open inside it
  const [openFold, setOpenFold] = useStored<string>('camper-workbench.setup.open', 'sample');
  const [openSlot, setOpenSlot] = useState<string | null>(null);
  // the van filter on the cards: set once from the build on view when the page opens, not saved
  const [vanFilter, setVanFilter] = useState(() => defaultVan(exploreCards(ALL_VANS), recipe.van));
  const wide = useMedia('(min-width: 901px)');
  const [mapShown, setMapShown] = useState(false);
  const mapOpen = wide || mapShown;
  // the latest recipe, so the setters below keep one identity and the slot cards can skip redraws
  const latest = useRef(recipe);
  useLayoutEffect(() => {
    latest.current = recipe;
  });
  const setValue = useCallback((key: string, v: Value | undefined) => {
    if (readOnly) return;
    const r = latest.current;
    const values = { ...r.values };
    if (v === undefined) delete values[key];
    else values[key] = v;
    setRecipe({ ...r, values });
  }, [setRecipe, readOnly]);
  const setModule = useCallback((slot: SlotDef['id'], id: string | undefined) => {
    if (readOnly) return;
    track('module_changed', { slot, from_option: latest.current.modules[slot] ?? 'none', to_option: id ?? 'none' });
    setRecipe(withModule(latest.current, slot, id));
  }, [setRecipe, readOnly]);
  const setFinishes = useCallback((finishes: Record<string, string>) => {
    if (readOnly) return;
    setRecipe({ ...latest.current, finishes });
  }, [setRecipe, readOnly]);
  const finishGroups = useMemo(() => groupsInBuild(project).length, [project]);
  const finishChanges = Object.keys(recipe.finishes ?? {}).length;

  // The whole build with each alternative in each slot: about one compose per option. It runs on a
  // deferred copy of the recipe, so a number field takes the keystroke first and the prices follow.
  // The key leaves out the name, the spare money and progress, which change none of it.
  const deferred = useDeferredValue(recipe);
  const key = recipeKey(deferred);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const what = useMemo(() => whatIfs(deferred), [key]);
  const stale = recipeKey(recipe) !== key;
  // Compare builds' pickers: names and recipes only. Nothing composes here; Compare composes the columns it shows.
  const samples = useMemo<PickOption[]>(() => RECIPES.map((r) => ({ kind: 'sample', id: r.id, name: r.name, recipe: r, group: 'Samples' })), []);
  const saved = useMemo<PickOption[]>(
    () => my.store.builds.filter((b) => b.recipe !== recipe).map((b) => ({ kind: 'saved', id: b.id, name: b.recipe.name, recipe: b.recipe, group: 'Your other builds' })),
    [my.store.builds, recipe],
  );
  // the Gallery group: none at all while the gallery is empty
  const gallery = useMemo(() => galleryOptions(GALLERY), []);
  const builds = useMemo<PickOption[]>(() => [{ kind: 'current', id: 'current', name: recipe.name, recipe }, ...saved, ...samples, ...gallery], [recipe, saved, samples, gallery]);
  // My builds' "Compare builds": the open build and the one changed most recently before it
  const compareBuilds = () => {
    const other = recentOther(my.store.builds.filter((b) => b.recipe !== recipe), my.store.active);
    openCompare({ source: 'my_builds', cols: [{ kind: 'current', id: 'current' }, ...(other ? [other] : [])] });
  };
  // a card's "Compare with your build": leave the preview, then your build and the card side by side
  const compareCard = (card: ExploreCard) => {
    cards.leave();
    openCompare({ source: 'explore', cols: [{ kind: 'current', id: 'current' }, { kind: card.kind, id: card.id }] });
  };

  const total = project.totals.now;
  const van = project.van;
  const vanValues = valuesFor(van.id, van.params, recipe.values);
  const estimates = Object.entries(van.params).filter(([, d]) => d.source === 'estimate');
  const sample = RECIPES.find((r) => r.id === recipe.id);
  const changedCount = Object.keys(recipe.values).filter((k) => sample?.values[k] !== recipe.values[k]).length;
  const cardList = exploreCards(vanFilter);
  const showFilter = vansOf(exploreCards(ALL_VANS)).length > 1;
  const pickVan = (id: string) => {
    setVanFilter(id);
    track('explore_filtered', { van_id: id });
  };
  const lookAround = (card: ExploreCard) => {
    cards.open(card);
    track('gallery_build_opened', { build_id: card.id, kind: card.kind });
  };
  const isViewed = (card: ExploreCard) => cards.viewing?.kind === card.kind && cards.viewing.id === card.id;
  // while looking at a build, only the card being looked at can start: it keeps the build, as the banner does
  const startFrom = (card: ExploreCard) => {
    if (readOnly) {
      if (!isViewed(card)) return;
      cards.keep();
    } else cards.start(card);
    if (card.kind === 'sample') track('sample_selected', { sample_id: card.id });
  };
  const groups = groupSlots();
  const fails = project.checks.filter((c) => c.status === 'fail').length;
  const warns = project.checks.filter((c) => c.status === 'warn').length;

  const scrollTo = (id: string) => setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0);
  // opening a section folds the one that was open, so bring the new one's header to the top
  const toggleFold = useCallback((id: string) => {
    setOpenFold((o) => (o === id ? '' : id));
    if (openFold !== id) {
      track('setup_section_opened', { section: id });
      scrollTo(`fold-${id}`);
    }
  }, [openFold, setOpenFold]);
  // An old #explore link (App bumps `focus`): open the cards' fold and bring it into view, on load and on a hashchange while here
  useEffect(() => {
    if (!focus) return;
    setOpenFold('sample');
    scrollTo('fold-sample');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus]);
  const toggleSlot = useCallback((slot: string) => setOpenSlot((o) => (o === slot ? null : slot)), []);
  // a click on the floor plan opens the slot's section and the slot, and scrolls to it
  const jump = useCallback((slot: string) => {
    setOpenFold(groupOf(slot));
    setOpenSlot(slot);
    scrollTo(`slot-${slot}`);
  }, [setOpenFold]);

  const exportJson = async () => {
    const text = JSON.stringify(recipe, null, 2);
    setJson(text);
    track('build_json_copied');
    try {
      await navigator.clipboard.writeText(text);
      setMsg('Copied to the clipboard.');
    } catch {
      setMsg('Select the text below and copy it.');
    }
  };
  const copyLink = async () => {
    const link = window.location.origin + window.location.pathname + window.location.search + shareHash(recipe);
    track('share', { method: 'link', content_type: 'build' });
    try {
      await navigator.clipboard.writeText(link);
      setMsg('Link copied.');
    } catch {
      // no clipboard (insecure page or denied): show the link so it can be copied by hand
      setJson(link);
      setMsg('Select the link below and copy it.');
    }
  };
  // "Submit to the gallery": a prefilled GitHub issue in a new tab. A link too long for the URL
  // goes to the clipboard instead, started before the new tab opens and takes the focus.
  const submitGallery = async () => {
    if (readOnly) return;
    const issue = galleryIssue(recipe, van.name);
    track('gallery_submit_clicked', { van_id: recipe.van, link_in_body: issue.linkInBody ? 'yes' : 'no' });
    let copied: Promise<void> | null = null;
    if (!issue.linkInBody) {
      try {
        copied = navigator.clipboard.writeText(issue.link);
      } catch {
        copied = Promise.reject(new Error('no clipboard'));
      }
      copied.catch(() => undefined);
    }
    window.open(issue.url, '_blank', 'noopener');
    if (!copied) {
      setMsg('The issue opened on GitHub in a new tab. Check it and submit it there.');
      return;
    }
    try {
      await copied;
      setMsg('Your share link is too long for the issue, so it is copied: paste it into the issue on GitHub.');
    } catch {
      setJson(issue.link);
      setMsg('Your share link is too long for the issue: copy it from the box below and paste it into the issue on GitHub.');
    }
  };
  const importJson = () => {
    if (readOnly) return;
    try {
      const parsed = JSON.parse(json) as Partial<Recipe>;
      if (!parsed.van || !parsed.modules) throw new Error('missing van or modules');
      const r = sanitizeRecipe(parsed, recipe);
      setRecipe(r);
      track('build_json_loaded');
      setMsg(`Loaded "${r.name}".`);
    } catch (e) {
      setMsg(`That is not a recipe: ${(e as Error).message}`);
    }
  };

  const bad = project.checks.filter((c) => c.status !== 'ok').sort((a, b) => (a.status === b.status ? 0 : a.status === 'fail' ? -1 : 1));
  const good = project.checks.filter((c) => c.status === 'ok');
  const checkRow = (c: (typeof project.checks)[number]) => (
    <li key={c.id} className={c.status}>
      <span className="pip" aria-label={c.status} />
      <span className="name">{c.label}</span>
      <span className="val">{c.value}</span>
      <span className="detail">{c.detail}</span>
    </li>
  );

  const folds: FoldDef[] = [
    {
      id: 'sample',
      title: 'Start from a build',
      summary: sample ? `${sample.name}${changedCount ? ` · ${plural(changedCount, 'change')}` : ''}` : 'Your own build',
      guide: 'Pick the build closest to what you want. "Start from this" starts a new build with its van and every part, and your current build stays saved. "Look around" shows it on every page without changing yours. Change anything after.',
      body: (
        <>
          {showFilter && (
            <label className="xfilter" style={{ marginBottom: 10 }}>
              <span>Van</span>
              <select value={vanFilter} onChange={(e) => pickVan(e.target.value)}>
                <option value={ALL_VANS}>All vans</option>
                {vanGroups(VANS).map((m) => (
                  <optgroup key={m.make} label={m.make}>
                    {m.wheelbases.flatMap((w) => w.vans).map((v) => (
                      <option key={v.id} value={v.id}>{v.name}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
          )}
          {cardList.length === 0 ? (
            <p className="muted" style={{ padding: '24px 0' }}>No builds for this van yet. Submit yours with "Submit to the gallery" under My builds, share and save.</p>
          ) : (
            <div className="xcards">
              {cardList.map((c) => {
                const viewed = isViewed(c);
                return (
                  <Card
                    key={keyOf(c)}
                    card={c}
                    open={viewed}
                    current={c.kind === 'sample' && c.id === recipe.id}
                    onOpen={lookAround}
                    onStart={startFrom}
                    startDisabled={readOnly && !viewed}
                    startTitle={readOnly && !viewed ? 'Go back to your build first.' : undefined}
                    onCompare={viewed ? () => compareCard(c) : undefined}
                  />
                );
              })}
            </div>
          )}
          {sample && changedCount > 0 && (
            <p className="sub">
              {changedCount} {changedCount === 1 ? 'value differs' : 'values differ'} from the sample.{' '}
              <button type="button" disabled={readOnly} onClick={() => setRecipe({ ...structuredClone(sample), done: recipe.done })}>Reset to the sample</button>
            </p>
          )}
        </>
      ),
    },
    {
      id: 'van',
      title: 'Your van',
      summary: `${van.name}${estimates.length ? ` · ${plural(estimates.length, 'estimate')}` : ''}`,
      tone: estimates.length ? 'warn' : undefined,
      guide: 'Pick your van; everything is sized to it. Then open Shell dimensions and type in what you measure on the real van. Estimates are marked.',
      body: (
        <>
          <VanPicker selected={recipe.van} onPick={(id) => {
            setRecipe({ ...recipe, van: id });
            track('van_selected', { van_id: id, make: vanById(id).make, source: 'setup' });
          }} disabled={readOnly} foldMakes />
          <details>
            <summary>Shell dimensions, bare steel <span className="muted">· {estimates.length} still estimates</span></summary>
            <p className="sub">Measure each estimate on the real van, type it in, and it is used everywhere.</p>
            <div className="paramgrid">
              {Object.entries(van.params).map(([k, def]) => (
                <ParamInput key={k} k={`${van.id}.${k}`} def={def} value={vanValues[k]} changed={recipe.values[`${van.id}.${k}`] !== undefined} onChange={(v) => setValue(`${van.id}.${k}`, v)} readOnly={readOnly} />
              ))}
            </div>
          </details>
        </>
      ),
    },
    ...groups.map((g): FoldDef => {
      const picked = g.slots.map((sl) => project.modules.find((m) => m.slot === sl.id)?.def.name).filter(Boolean);
      return {
        id: g.id,
        title: g.name,
        summary: picked.length ? picked.join(' · ') : 'nothing picked',
        guide: `${g.note} Open a part to compare its options: each shows the whole build's price with it, the steps it adds, holes it cuts in the steel, and checks it breaks or clears.`,
        body: (
          <div className="slots">
            {g.slots.map((slot) => {
              const m = project.modules.find((x) => x.slot === slot.id);
              return (
                <SlotCard
                  key={slot.id}
                  slot={slot}
                  chosen={recipe.modules[slot.id]}
                  m={m}
                  changed={Object.keys(recipe.values).filter((k) => k.startsWith(`${recipe.modules[slot.id]}.`)).join(',')}
                  options={what.options}
                  base={what.base}
                  setModule={setModule}
                  setValue={setValue}
                  readOnly={readOnly}
                  open={openSlot === slot.id}
                  onToggle={toggleSlot}
                  cost={m ? project.totals.byModule.get(m.def.id) : undefined}
                />
              );
            })}
          </div>
        ),
      };
    }),
    {
      id: 'finishes',
      title: 'Colours and finishes',
      summary: `${plural(finishGroups, 'group')}${finishChanges ? ` · ${finishChanges} changed` : ''}`,
      guide: 'Pick what each part of the build is finished with: paint, stain, clear coat or bare. Each choice shows the price it adds to the whole build, and paint or stain adds the primer and paint to Budget. Set one part apart from its group under Per part.',
      body: <FinishPicker recipe={recipe} project={project} onChange={setFinishes} readOnly={readOnly} />,
    },
    {
      id: 'checks',
      title: 'Checks',
      summary: fails ? `${plural(fails, 'check')} failing` : warns ? plural(warns, 'warning') : 'all pass',
      tone: fails ? 'fail' : warns ? 'warn' : 'ok',
      guide: 'Fix anything red before you build. Amber is worth a look. Each one says what to change.',
      body: (
        <>
          {bad.length > 0 && <ul className="checks">{bad.map(checkRow)}</ul>}
          {good.length > 0 && (
            <details>
              <summary>{plural(good.length, 'check')} pass</summary>
              <ul className="checks">{good.map(checkRow)}</ul>
            </details>
          )}
          {project.loads.length > 0 && <EnergyTable project={project} />}
        </>
      ),
    },
    {
      id: 'share',
      title: 'My builds, share and save',
      summary: `${plural(my.store.builds.length, 'build')} · ${recipe.contingency}% spare money`,
      guide: 'Every build you start is kept here. Open one to work on it; every page shows the open one. Download saves a build as a file, finished steps and swapped parts included; Open a file adds it here or in another browser. Below, copy a link anyone can open, submit the build to the gallery, or copy the JSON and paste one to load it. A link carries the build, its colours and swapped parts. Your finished steps stay here.',
      body: (
        <>
          <MyBuilds my={my} recipe={recipe} project={project} readOnly={readOnly} onCompare={compareBuilds} />
          <div className="sharebar">
            <button type="button" onClick={copyLink}>Copy share link</button>
            <button type="button" onClick={submitGallery} disabled={readOnly} title={readOnly ? 'Use this build first, then submit it from your own builds.' : 'Opens a new GitHub issue with this build\'s share link.'}>Submit to the gallery</button>
            <button type="button" onClick={exportJson}>Copy as JSON</button>
            <button type="button" onClick={importJson} disabled={readOnly || !json.trim()}>Load pasted JSON</button>
            <p className="sharenote">Submitting to the gallery needs a GitHub account, and the build becomes public under Apache-2.0.</p>
            <label className="inline">
              Spare money
              <input type="number" min={0} max={50} value={recipe.contingency} disabled={readOnly} onChange={(e) => setRecipe({ ...recipe, contingency: Number(e.target.value) || 0 })} />%
            </label>
            {msg && <span className="muted">{msg}</span>}
          </div>
          <textarea className="json" value={json} onChange={(e) => setJson(e.target.value)} placeholder="Paste a build here" rows={6} spellCheck={false} />
        </>
      ),
    },
  ];

  // nothing about spending shows while a shared build is only previewed
  const boughtSoFar = purchasesFor(my.purchases, my.store.active, readOnly);
  return (
    <main className="page setup">
      <div className="setuphead">
        <h1>
          <input className="titleinput" value={recipe.name} onChange={(e) => setRecipe({ ...recipe, name: e.target.value })} aria-label="Build name" readOnly={readOnly} />
        </h1>
        <dl className="totals">
          <div><dt>Build, now</dt><dd>{usd(total)}</dd></div>
          <div><dt>Plus {recipe.contingency}% spare</dt><dd>{usd(total + project.totals.contingency)}</dd></div>
          <div><dt>Bought later</dt><dd>{usd(project.totals.later)}</dd></div>
          {boughtSoFar.length > 0 && <div><dt>Spent so far</dt><dd>{usd(Math.round(boughtSoFar.reduce((s, p) => s + p.paid, 0) * 100) / 100)}</dd></div>}
          <div><dt>Steps</dt><dd>{project.steps.length}</dd></div>
        </dl>
        <div className="modebar" role="tablist" aria-label="Setup mode">
          <button type="button" role="tab" aria-selected={mode === 'pick'} className={mode === 'pick' ? 'active' : ''} onClick={openPlan}>Plan the build</button>
          <button type="button" role="tab" aria-selected={mode === 'compare'} className={mode === 'compare' ? 'active' : ''} onClick={() => openCompare({ source: 'tab' })}>Compare builds</button>
        </div>
      </div>

      {mode === 'compare' ? (
        <Suspense fallback={<p className="muted">Working out the builds…</p>}>
          <CompareBuilds options={builds} project={project} entry={entry} onSave={my.saveCompared} />
        </Suspense>
      ) : (
        <div className="setupgrid">
          <aside className={`card setupmap${mapOpen ? ' open' : ''}`}>
            <h2 className="map-head">
              <button type="button" aria-expanded={mapOpen} onClick={() => setMapShown((v) => !v)} disabled={wide}>
                <span>Floor plan</span>
                <span className={`subtotal${fails ? ' failing' : ''}`}>{fails > 0 ? `${plural(fails, 'check')} failing` : warns > 0 ? plural(warns, 'warning') : 'all checks pass'}</span>
                <span className="chev" aria-hidden="true" />
              </button>
            </h2>
            {mapOpen && (
              <LayoutMap
                project={project}
                onPick={jump}
                tabs
                caption={(view) => (
                  <p className="sub muted small">
                    {view === 'rear'
                      ? 'Seen from the open rear doors, driver side on the left. Click an area to open its part.'
                      : 'Seen from above, rear doors at the bottom. Click a footprint to open its part.'}
                  </p>
                )}
              />
            )}
          </aside>

          <div className={`setupmain${stale ? ' stale' : ''}`}>
            <p className="lede">Work down the list: open a section, make your picks, then press Next. Steps, 3D, cut list and budget follow every change.</p>
            {project.problems.length > 0 && (
              <section className="card problems">
                <h2>Problems</h2>
                <ul>{project.problems.map((x) => <li key={x}>{x}</li>)}</ul>
              </section>
            )}
            {folds.map((f, i) => (
              <Fold key={f.id} n={i + 1} f={f} open={openFold === f.id} onToggle={toggleFold} next={folds[i + 1]} />
            ))}
          </div>
        </div>
      )}
    </main>
  );
}
