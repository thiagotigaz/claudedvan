import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { pageReady, setBuildsCount, track, trackPage } from './analytics';
import {
  addCompared, addCopy, addGallery, addNew, addSample, addShared, editActive, isBuildsChange, isFirstVisit, readTabActive, removeForUndo, restoreRemoved,
  saveUnlessIntro, withTabActive, writeTabActive, type Removed,
} from './builds/session';
import { addFileBuilds } from './builds/file';
import { activeBuild, loadBuilds, setActive, type BuildsResult, type BuildsStore } from './builds/store';
import { undoWindow } from './builds/undo';
import {
  isPurchasesChange, keepAfterDelete, loadPurchases, purchasesFor, savePurchases, setBuildPurchases,
  type Purchase, type PurchasesStore,
} from './purchases/store';
import { compose } from './engine/compose';
import { decodeShare, droppedLine, SHARE_PREFIX } from './engine/share';
import { SetupIntro } from './components/SetupIntro';
import { ErrorBoundary } from './components/ErrorBoundary';
import type { Recipe } from './engine/types';
import { RECIPES } from './recipes';
import { SetupPage } from './pages/SetupPage';
import { isExploreHash, pageFromHash } from './nav';
import type { CardKind, ExploreCard } from './gallery/explore';
// BuildPage has no three.js in it: the 3D is its own lazy chunk, which starts downloading when the Build page opens
import { BuildPage, loadBuild3D } from './pages/BuildPage';

// The rarely-used pages are their own chunks; they are prefetched once the app is idle (see the effect in App)
const loadDrawings = () => import('./pages/DrawingsPage');
const loadCutList = () => import('./pages/CutListPage');
const loadBudget = () => import('./pages/BudgetPage');
const loadTools = () => import('./pages/ToolsPage');
const loadSources = () => import('./pages/SourcesPage');
const loadParts = () => import('./pages/PartsPage');
const loadWiring = () => import('./pages/WiringPage');
const loadAbout = () => import('./pages/AboutPage');
const RARE = [loadDrawings, loadCutList, loadBudget, loadTools, loadSources, loadParts, loadWiring, loadAbout];
const DrawingsPage = lazy(() => loadDrawings().then((m) => ({ default: m.DrawingsPage })));
const CutListPage = lazy(() => loadCutList().then((m) => ({ default: m.CutListPage })));
const BudgetPage = lazy(() => loadBudget().then((m) => ({ default: m.BudgetPage })));
const ToolsPage = lazy(() => loadTools().then((m) => ({ default: m.ToolsPage })));
const SourcesPage = lazy(() => loadSources().then((m) => ({ default: m.SourcesPage })));
const PartsPage = lazy(() => loadParts().then((m) => ({ default: m.PartsPage })));
const WiringPage = lazy(() => loadWiring().then((m) => ({ default: m.WiringPage })));
const AboutPage = lazy(() => loadAbout().then((m) => ({ default: m.AboutPage })));

const PAGES = [
  { id: 'build', label: 'Build' },
  { id: 'setup', label: 'Setup' },
  { id: 'drawings', label: 'Drawings' },
  { id: 'wiring', label: 'Wiring' },
  { id: 'cutlist', label: 'Cut list' },
  { id: 'budget', label: 'Budget' },
  { id: 'tools', label: 'Tools' },
  { id: 'sources', label: 'Sources' },
  { id: 'parts', label: 'Parts' },
  { id: 'about', label: 'About' },
] as const;
type PageId = (typeof PAGES)[number]['id'];

// On a phone the page links become four tabs (Build, Setup, Drawings, Budget) and a "More" sheet (order as in the spec, not PAGES order)
const pageById = (id: PageId) => PAGES.find((p) => p.id === id)!;
const PHONE_TABS = (['build', 'setup', 'drawings', 'budget'] as const).map(pageById);
const MORE = (['wiring', 'cutlist', 'tools', 'parts', 'sources', 'about'] as const).map(pageById);

// `#compare` is Setup's Compare mode (SetupPage follows the hash), so it opens Setup
const fromHash = (intro = false): PageId => (window.location.hash.replace('#', '').split('/')[0] === 'compare' ? 'setup' : pageFromHash(window.location.hash, intro));

/** `localStorage`, or null where even reading the property throws (storage blocked). */
function local(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** `sessionStorage`, which keeps the build this tab shows (#111), or null where it is blocked. */
function session(): Storage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

/** Your builds live in this browser until you copy them out from the Setup page. This tab opens the build it showed last. */
const readBuilds = (): BuildsStore => withTabActive(loadBuilds(local() ?? { getItem: () => null }, RECIPES[0]), readTabActive(session()));

/** What was bought for each build, in a key of its own. Reading writes nothing (but a broken key is copied once to a .bak key). */
const readPurchases = () => loadPurchases(local() ?? { getItem: () => null, setItem: () => {} });

/** A share link in the address bar, read without touching anything. */
function readShare(hash: string): { shared: Recipe | null; error: string | null; dropped: string | null } {
  if (!hash.startsWith(SHARE_PREFIX)) return { shared: null, error: null, dropped: null };
  const d = decodeShare(hash);
  return d.ok ? { shared: d.recipe, error: null, dropped: droppedLine(d) } : { shared: null, error: d.error, dropped: null };
}

/** Swap the long share hash for #setup, so a reload or another page's own hash writes don't read it again. */
const clearShareHash = () => window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#setup`);

/**
 * `#explore` opens Setup on the "Start from a sample" fold: open it for good (the same key the fold
 * stores) and swap the hash for #setup, so a reload stays on Setup. Safe to run twice.
 */
function openCardsFold() {
  try {
    local()?.setItem('camper-workbench.setup.open', JSON.stringify('sample'));
  } catch {
    // storage full or blocked: the fold still opens through `cardsFocus`
  }
  window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#setup`);
}

export function App() {
  // An old #explore link: read before anything below rewrites the hash. It is a pure read, so it survives StrictMode's double initializers.
  const [cardsFocus, setCardsFocus] = useState(() => (isExploreHash(window.location.hash) ? 1 : 0));
  // ... and the redirect itself, before the first render: no "Pick your van" intro (a hash already means it is no first visit), no settle()
  useState(() => {
    if (isExploreHash(window.location.hash)) openCardsFold();
  });
  // read before the persistence effect below saves the sample build, which would hide that this is a first visit
  const [firstVisit] = useState(() => {
    const storage = local();
    return storage ? isFirstVisit(window.location.hash, storage) : false;
  });
  // the "Pick your van" step shows until the visitor picks a van, continues, or changes the build
  const [intro, setIntro] = useState(firstVisit);
  // Nothing is the visitor's yet: a first visit (with or without a share link) before any edit,
  // van pick or "Continue". A sample or shared build picked now replaces the untouched first
  // sample instead of adding next to it (#110).
  const fresh = useRef<boolean | null>(null);
  if (fresh.current === null) {
    const storage = local();
    fresh.current = storage ? isFirstVisit('', storage) : false;
  }
  const settle = useCallback(() => {
    setIntro(false);
    fresh.current = false;
  }, []);
  const [page, setPage] = useState<PageId>(() => fromHash(firstVisit));
  // the Build link returns to the step you were on
  const [buildHash, setBuildHash] = useState(() => (window.location.hash.startsWith('#build/') ? window.location.hash : '#build'));
  // Every saved build. `recipe` is the active one: every page shows it and edits change it.
  const [store, setStore] = useState<BuildsStore>(readBuilds);
  const recipe = activeBuild(store).recipe;
  // the latest store, so the handlers below keep one identity and two quick edits build on each other
  const latest = useRef(store);
  // a store just reloaded from another tab is saved already: writing it back would bounce between tabs
  const fromOtherTab = useRef(false);
  const commit = useCallback((next: BuildsStore) => {
    latest.current = next;
    setStore(next);
  }, []);
  // a build that couldn't be added or saved (too many builds, or too big), said in one line
  const [notice, setNotice] = useState<string | null>(null);
  const apply = useCallback(
    (r: BuildsResult, failed: string): boolean => {
      if (!r.ok) {
        setNotice(`${failed} ${r.error.message}`);
        return false;
      }
      commit(r.store);
      return true;
    },
    [commit],
  );
  // A build opened from a share link. It is only shown, never saved, until the visitor chooses
  // "Use this build", which adds it to their builds.
  const [first] = useState(() => readShare(window.location.hash));
  const [shared, setShared] = useState<Recipe | null>(first.shared);
  const [shareError, setShareError] = useState<string | null>(first.error);
  // What a link held that this version doesn't know, tied to the build it came with: it shows only
  // while that build is the one on view, so every way of leaving it clears the line too.
  const [droppedNote, setDroppedNote] = useState<{ recipe: Recipe; line: string } | null>(first.shared && first.dropped ? { recipe: first.shared, line: first.dropped } : null);
  const dropped = droppedNote && droppedNote.recipe === shared ? droppedNote.line : null;
  const viewing = shared ?? recipe;
  const project = useMemo(() => compose(viewing), [viewing]);
  // a shared build is read-only: the pages disable their edit controls, and this is the safety net
  const previewing = shared !== null;
  const edit = useCallback(
    (r: Recipe) => {
      if (previewing) return;
      settle();
      apply(editActive(latest.current, r), "Couldn't save that change.");
    },
    [previewing, apply, settle],
  );
  // "Start from this" on a card becomes a new build; the current one stays in the list
  const startCard = useCallback(
    (card: ExploreCard) => {
      if (previewing) return;
      const replace = fresh.current === true;
      const added =
        card.kind === 'gallery' ? addGallery(latest.current, card.recipe, card.id, undefined, replace) : addSample(latest.current, card.recipe, undefined, replace);
      settle();
      if (apply(added, "Couldn't add the build.")) track('build_created', { source: card.kind });
    },
    [previewing, apply, settle],
  );
  // A card looked at (on Setup) is shown the same way, read-only. `opened` remembers which card, for
  // as long as `shared` is still that card's build (a share link or "Back to my build" clears it).
  const [opened, setOpened] = useState<{ recipe: Recipe; kind: CardKind; id: string } | null>(null);
  const fromCard = opened && opened.recipe === shared ? opened : null;
  const openCard = useCallback((card: ExploreCard) => {
    setShared(card.recipe);
    setOpened({ recipe: card.recipe, kind: card.kind, id: card.id });
  }, []);
  // "Use this build" adds the shared build and opens it; the visitor's own builds stay. For a card
  // from the gallery it reads "Start from this build", and the new build opens on Setup.
  const keepShared = () => {
    if (!shared) return;
    const replace = fresh.current === true;
    const added =
      fromCard?.kind === 'gallery' ? addGallery(latest.current, shared, fromCard.id, undefined, replace)
      : fromCard?.kind === 'sample' ? addSample(latest.current, shared, undefined, replace)
      : addShared(latest.current, shared, undefined, replace);
    if (!apply(added, "Couldn't add the build.")) return;
    settle();
    track('build_created', { source: fromCard?.kind ?? 'share' });
    setShared(null);
    if (fromCard) window.location.hash = '#setup';
  };

  // My builds on Setup: open, duplicate, delete with a 10 s Undo, and "New build"
  const openBuild = (id: string) => {
    if (previewing) return;
    settle();
    if (apply(setActive(latest.current, id), "Couldn't open the build.")) track('build_switched');
  };
  const copyBuild = (id: string) => {
    if (previewing) return;
    settle();
    if (apply(addCopy(latest.current, id), "Couldn't copy the build.")) track('build_created', { source: 'copy' });
  };
  const newBuild = (vanId: string) => {
    if (previewing) return;
    settle();
    if (apply(addNew(latest.current, vanId, RECIPES), "Couldn't add the build.")) track('build_created', { source: 'new' });
  };
  // "Save as a new build" under a Compare column on another van: adds it, keeps the open build open. Returns the new id.
  const saveCompared = (recipe: Recipe): string | null => {
    if (previewing) return null;
    settle();
    const r = addCompared(latest.current, recipe);
    if (!apply(r, "Couldn't add the build.")) return null;
    track('build_created', { source: 'compare' });
    return r.ok ? r.id : null;
  };
  // Purchases, by build id. They are written in the handlers below, never in an effect, so a load
  // (the first one, or another tab's change) never writes. The ref keeps the latest store for
  // `undoWindow`, whose callback is made once.
  const [loadedPurchases] = useState(readPurchases);
  const [purchasesStore, setPurchasesStore] = useState<PurchasesStore>(loadedPurchases.store);
  const latestPurchases = useRef(purchasesStore);
  // a store from a newer version is shown but never written
  const purchasesReadOnly = useRef(loadedPurchases.readOnly === true);
  // false once a purchases save fails: My builds then says this browser isn't saving
  const [purchasesSaving, setPurchasesSaving] = useState(true);
  const commitPurchases = useCallback((next: PurchasesStore) => {
    if (next === latestPurchases.current) return;
    latestPurchases.current = next;
    setPurchasesStore(next);
    const storage = local();
    setPurchasesSaving(storage ? savePurchases(storage, next, purchasesReadOnly.current) : false);
  }, []);
  // a delete counts (and is sent) only once its Undo has closed; only then do its purchases go too
  const [removed, setRemoved] = useState<Removed | null>(null);
  const [undoer] = useState(() =>
    undoWindow<Removed>((r) => {
      track('build_deleted');
      commitPurchases(keepAfterDelete(latestPurchases.current, r.build.id));
    }, setRemoved),
  );
  // The active build's purchases: none while a shared or gallery build is only being previewed.
  const purchases = purchasesFor(purchasesStore, activeBuild(store).id, previewing);
  const setPurchases = useCallback(
    (list: Purchase[]) => {
      if (previewing) return;
      const r = setBuildPurchases(latestPurchases.current, activeBuild(latest.current).id, list);
      if (!r.ok) {
        setNotice(r.error.message);
        return;
      }
      commitPurchases(r.store);
    },
    [previewing, commitPurchases],
  );
  // "Open a file": every build in it with its purchases, or none; the file's first build opens. Says why when it can't.
  const addFromFile = (recipes: Recipe[], filePurchases: Purchase[][]): string | null => {
    if (previewing) return "A shared build is open. Go back to your own builds first.";
    const r = addFileBuilds(latest.current, recipes);
    if (!r.ok) return r.error.message;
    // the new builds are at the top of the list, in the file's order; each gets its purchases under its new id
    let nextPurchases = latestPurchases.current;
    for (const [i, b] of r.store.builds.slice(0, recipes.length).entries()) {
      const list = filePurchases[i];
      if (!list?.length) continue;
      const p = setBuildPurchases(nextPurchases, b.id, list);
      if (!p.ok) return p.error.message;
      nextPurchases = p.store;
    }
    settle();
    commit(r.store);
    commitPurchases(nextPurchases);
    for (let i = 0; i < recipes.length; i++) track('build_created', { source: 'file' });
    return null;
  };
  const deleteBuild = (id: string) => {
    if (previewing) return;
    const r = removeForUndo(latest.current, id);
    if (!r.ok) {
      setNotice(`Couldn't delete the build. ${r.error.message}`);
      return;
    }
    settle();
    commit(r.store);
    undoer.start(r.removed);
  };
  const undoDelete = () => {
    const back = undoer.undo();
    if (back) commit(restoreRemoved(latest.current, back));
  };
  useEffect(() => {
    // leaving the page closes the window: the delete stands
    const leave = () => undoer.flush();
    window.addEventListener('pagehide', leave);
    return () => window.removeEventListener('pagehide', leave);
  }, [undoer]);

  // false once a save fails: My builds then says this browser isn't saving
  const [saving, setSaving] = useState(true);
  useEffect(() => {
    // this tab's build, so a reload of this tab opens it whatever other tabs open (#111)
    writeTabActive(session(), store.active);
    if (fromOtherTab.current) {
      fromOtherTab.current = false;
      return;
    }
    const storage = local();
    // during the intro nothing is saved (see saveUnlessIntro). Storage can be full or blocked; the
    // builds still work for this session.
    const saved = storage ? saveUnlessIntro(storage, store, intro) : intro ? 'skipped' : 'failed';
    if (saved !== 'skipped') setSaving(saved === 'saved');
  }, [store, intro]);

  // Another tab changed the builds: show its list, but keep showing this tab's build unless that
  // tab deleted it (#111). If both tabs edit the same build, the last write wins; that is
  // acceptable for now (spec §4). Purchases are the same: the last write wins. Another tab's
  // purchases are loaded and shown, and never written back.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      const storage = local();
      if (!storage) return;
      if (isPurchasesChange(e, storage)) {
        const loaded = loadPurchases(storage);
        purchasesReadOnly.current = loaded.readOnly === true;
        latestPurchases.current = loaded.store;
        setPurchasesStore(loaded.store);
        return;
      }
      if (!isBuildsChange(e, storage)) return;
      fromOtherTab.current = true;
      commit(withTabActive(loadBuilds(storage, RECIPES[0]), latest.current.active));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [commit]);

  const count = store.builds.length;
  useEffect(() => {
    setBuildsCount(count);
  }, [count]);

  useEffect(() => {
    if (first.shared || first.error) track('shared_build_opened', { valid: first.shared ? 'yes' : 'no' });
    if (window.location.hash.startsWith(SHARE_PREFIX)) clearShareHash();
  }, [first]);

  // a page view for each page, and for each build step you stay on: stepping through quickly sends one
  const buildStep = buildHash.split('/')[1];
  const lastPage = useRef('');
  const at = project.stepIndex.get(buildStep ?? '');
  const title = page === 'build' ? (at === undefined ? 'Build' : `Build: step ${at + 1} – ${project.steps[at].title}`) : PAGES.find((p) => p.id === page)!.label;
  useEffect(() => {
    // the Build page names its step a moment after it opens
    if (page === 'build' && !buildStep) return;
    const timer = setTimeout(() => {
      lastPage.current = page;
      trackPage(page, title);
    }, page === lastPage.current ? 1500 : 300);
    return () => clearTimeout(timer);
  }, [page, buildStep, title]);

  // every page but Build is ready as soon as it shows; Build says so at its first 3D frame
  useEffect(() => {
    if (page !== 'build') pageReady();
  }, [page]);

  // start the 3D chunk now, so the download overlaps BuildPage's first render instead of waiting for it
  useEffect(() => {
    if (page === 'build') void loadBuild3D();
  }, [page]);

  // once the shown page has rendered and the browser is idle, fetch the other chunks so switching pages is instant
  // (skipped on Save-Data; a failed prefetch is silent, the page's own load will retry)
  useEffect(() => {
    if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
    const run = () => {
      for (const load of [...RARE, loadBuild3D]) void Promise.resolve(load()).catch(() => {});
    };
    const w = window as { requestIdleCallback?: (cb: () => void) => number; cancelIdleCallback?: (id: number) => void };
    if (w.requestIdleCallback && w.cancelIdleCallback) {
      const id = w.requestIdleCallback(run);
      return () => w.cancelIdleCallback!(id);
    }
    const timer = setTimeout(run, 2000);
    return () => clearTimeout(timer);
  }, []);

  // the More sheet (phone): closes on a pick, a tap outside, Escape and any hash change; focus goes in and comes back
  const [moreOpen, setMoreOpen] = useState(false);
  const moreBtn = useRef<HTMLButtonElement>(null);
  const moreList = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(false);
  useEffect(() => {
    if (moreOpen) {
      wasOpen.current = true;
      (moreList.current?.querySelector<HTMLElement>('a.active') ?? moreList.current?.querySelector<HTMLElement>('a'))?.focus();
      const onKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          setMoreOpen(false);
          return;
        }
        if (e.key !== 'Tab') return;
        // keep Tab inside the sheet: it must not land on the page behind it
        const rows = Array.from(moreList.current?.querySelectorAll<HTMLElement>('a') ?? []);
        if (rows.length === 0) return;
        const at = rows.indexOf(document.activeElement as HTMLElement);
        const next = e.shiftKey ? (at <= 0 ? rows.length - 1 : at - 1) : at === -1 || at === rows.length - 1 ? 0 : at + 1;
        e.preventDefault();
        rows[next].focus();
      };
      document.addEventListener('keydown', onKey);
      return () => document.removeEventListener('keydown', onKey);
    }
    if (wasOpen.current) {
      wasOpen.current = false;
      moreBtn.current?.focus();
    }
  }, [moreOpen]);

  useEffect(() => {
    const onHash = () => {
      setMoreOpen(false);
      if (window.location.hash.startsWith(SHARE_PREFIX)) {
        const r = readShare(window.location.hash);
        if (r.shared) {
          setShared(r.shared);
          setDroppedNote(r.dropped ? { recipe: r.shared, line: r.dropped } : null);
        }
        track('shared_build_opened', { valid: r.shared ? 'yes' : 'no' });
        setShareError(r.error);
        clearShareHash();
        setPage('setup');
        return;
      }
      // an old #explore link: Setup, with the "Start from a sample" fold open and in view, and #setup in the address
      if (isExploreHash(window.location.hash)) {
        openCardsFold();
        setIntro(false);
        setCardsFocus((n) => n + 1);
        setPage('setup');
        return;
      }
      setPage(fromHash(intro));
      if (window.location.hash.startsWith('#build/')) setBuildHash(window.location.hash);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [intro]);

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <strong>Camper Van Workbench</strong>
          <span>{viewing.name} · {project.van.name}</span>
        </div>
        <nav className="pagenav">
          {PAGES.map((p) => (
            <a key={p.id} href={p.id === 'build' ? buildHash : `#${p.id}`} className={page === p.id ? 'active' : ''}>
              {p.label}
            </a>
          ))}
        </nav>
        <nav className="phonenav">
          {PHONE_TABS.map((p) => (
            <a key={p.id} href={p.id === 'build' ? buildHash : `#${p.id}`} className={page === p.id ? 'active' : ''}>
              {p.label}
            </a>
          ))}
          <button
            ref={moreBtn}
            type="button"
            className={`morebtn${MORE.some((p) => p.id === page) ? ' active' : ''}`}
            aria-expanded={moreOpen}
            aria-haspopup="true"
            aria-controls="more-sheet"
            onClick={() => setMoreOpen((o) => !o)}
          >
            {MORE.some((p) => p.id === page) ? pageById(page).label : 'More'} ▾
          </button>
        </nav>
        {moreOpen && (
          <div className="moresheet" id="more-sheet">
            <div className="morebackdrop" onClick={() => setMoreOpen(false)} />
            <div className="morelist" ref={moreList} role="group" aria-label="More pages">
              {MORE.map((p) => (
                <a key={p.id} href={`#${p.id}`} className={page === p.id ? 'active' : ''} onClick={() => setMoreOpen(false)}>
                  {p.label}
                </a>
              ))}
            </div>
          </div>
        )}
        {(() => {
          const n = project.problems.length + project.checks.filter((c) => c.status === 'fail').length;
          return n > 0 ? <a className="whatif" href="#setup">{n} {n === 1 ? 'problem' : 'problems'}</a> : null;
        })()}
      </header>
      {shared && (
        <div className="sharebanner" role="status">
          <span><strong>You are looking at {fromCard ? (fromCard.kind === 'gallery' ? 'a gallery build' : 'a sample build') : 'a shared build'}</strong> <em>· {shared.name}</em>{dropped && <><br /><em>{dropped}</em></>}</span>
          <button type="button" onClick={keepShared} title="Adds it as a new build. Your build stays saved.">{fromCard ? 'Start from this build' : 'Use this build'}</button>
          <button type="button" onClick={() => setShared(null)}>Back to my build</button>
        </div>
      )}
      {notice && (
        <div className="sharenotice" role="alert">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)}>Dismiss</button>
        </div>
      )}
      {shareError && (
        <div className="sharenotice" role="alert">
          <span>That share link couldn't be read. Your own build is unchanged.</span>
          <button type="button" onClick={() => setShareError(null)}>Dismiss</button>
        </div>
      )}
      <ErrorBoundary
        onReset={() => {
          setShared(null);
          settle();
          // a new build from the first sample, so the one that broke is kept; if the list is full, replace it
          const r = addSample(latest.current, RECIPES[0]);
          if (r.ok) {
            commit(r.store);
            track('build_created', { source: 'sample' });
          } else apply(editActive(latest.current, structuredClone(RECIPES[0])), "Couldn't start over.");
        }}
      >
      {page === 'build' && (
        <BuildPage recipe={viewing} setRecipe={edit} onHash={setBuildHash} readOnly={previewing} purchases={purchases} />
      )}
      {page === 'setup' && intro && !previewing && <SetupIntro recipe={recipe} setRecipe={edit} onDone={settle} />}
      {page === 'setup' && !(intro && !previewing) && (
        <SetupPage
          recipe={viewing}
          setRecipe={edit}
          cards={{ open: openCard, start: startCard, keep: keepShared, viewing: fromCard, leave: () => setShared(null) }}
          focus={cardsFocus}
          project={project}
          readOnly={previewing}
          my={{ store, purchases: purchasesStore, removed, saving: saving && purchasesSaving, open: openBuild, duplicate: copyBuild, remove: deleteBuild, undo: undoDelete, create: newBuild, addFromFile, saveCompared }}
        />
      )}
      <Suspense fallback={<p className="pageloading muted">Loading…</p>}>
        {page === 'drawings' && <DrawingsPage project={project} />}
        {page === 'cutlist' && <CutListPage project={project} />}
        {page === 'budget' && <BudgetPage project={project} setRecipe={edit} readOnly={previewing} purchases={purchases} setPurchases={setPurchases} buildId={activeBuild(store).id} />}
        {page === 'tools' && <ToolsPage project={project} />}
        {page === 'sources' && <SourcesPage />}
        {page === 'parts' && <PartsPage project={project} />}
        {page === 'wiring' && <WiringPage project={project} />}
        {page === 'about' && <AboutPage />}
      </Suspense>
      </ErrorBoundary>
    </div>
  );
}
