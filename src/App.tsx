import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { track, trackPage } from './analytics';
import { compose, sanitizeRecipe } from './engine/compose';
import { hasSavedBuild } from './engine/saved';
import { decodeShare, SHARE_PREFIX } from './engine/share';
import { SetupIntro } from './components/SetupIntro';
import { ErrorBoundary } from './components/ErrorBoundary';
import type { Recipe } from './engine/types';
import { RECIPES } from './recipes';
import { SetupPage } from './pages/SetupPage';
import { DrawingsPage } from './pages/DrawingsPage';
import { CutListPage } from './pages/CutListPage';
import { BudgetPage } from './pages/BudgetPage';
import { PartsPage } from './pages/PartsPage';
import { SourcesPage } from './pages/SourcesPage';
import { ToolsPage } from './pages/ToolsPage';

// three.js is most of the bundle: only the Build page loads it, so the other pages open fast
const BuildPage = lazy(() => import('./pages/BuildPage').then((m) => ({ default: m.BuildPage })));

const PAGES = [
  { id: 'build', label: 'Build' },
  { id: 'setup', label: 'Setup' },
  { id: 'drawings', label: 'Drawings' },
  { id: 'cutlist', label: 'Cut list' },
  { id: 'budget', label: 'Budget' },
  { id: 'tools', label: 'Tools' },
  { id: 'sources', label: 'Sources' },
  { id: 'parts', label: 'Parts' },
] as const;
type PageId = (typeof PAGES)[number]['id'];

const fromHash = (intro = false): PageId => {
  const id = window.location.hash.replace('#', '').split('/')[0];
  if (id === '3d') return 'build';
  // a share link opens on Setup, where the shared build is shown
  if (id === 'share') return 'setup';
  // a first visit with no hash starts on Setup, at the "Pick your van" step
  if (intro && id === '') return 'setup';
  return PAGES.some((p) => p.id === id) ? (id as PageId) : 'build';
};

const KEY = 'camper-workbench.recipe';

/** A first visit: no saved build, no share link and no page asked for. Read once, before anything is saved. */
function isFirstVisit(): boolean {
  const hash = window.location.hash;
  if (hash !== '' || hash.startsWith(SHARE_PREFIX)) return false;
  try {
    return hasSavedBuild(localStorage, KEY) === false;
  } catch {
    return false; // storage itself is blocked
  }
}

/** Your build lives in this browser until you copy it out from the Setup page. */
function loadRecipe(): Recipe {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved) return sanitizeRecipe(JSON.parse(saved), RECIPES[0]);
  } catch {
    // fall through to the first sample
  }
  return structuredClone(RECIPES[0]);
}

/** A share link in the address bar, read without touching anything. */
function readShare(hash: string): { shared: Recipe | null; error: string | null } {
  if (!hash.startsWith(SHARE_PREFIX)) return { shared: null, error: null };
  const d = decodeShare(hash);
  return d.ok ? { shared: d.recipe, error: null } : { shared: null, error: d.error };
}

/** Swap the long share hash for #setup, so a reload or another page's own hash writes don't read it again. */
const clearShareHash = () => window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#setup`);

export function App() {
  // read before the persistence effect below saves the sample build, which would hide that this is a first visit
  const [firstVisit] = useState(isFirstVisit);
  // the "Pick your van" step shows until the visitor picks a van, continues, or changes the build
  const [intro, setIntro] = useState(firstVisit);
  const [page, setPage] = useState<PageId>(() => fromHash(firstVisit));
  // the Build link returns to the step you were on
  const [buildHash, setBuildHash] = useState(() => (window.location.hash.startsWith('#build/') ? window.location.hash : '#build'));
  const [recipe, setRecipe] = useState<Recipe>(loadRecipe);
  // A build opened from a share link. It is only shown, never saved: `recipe` is what the persistence
  // effect writes, and it stays the visitor's own until they choose "Use this build".
  const [first] = useState(() => readShare(window.location.hash));
  const [shared, setShared] = useState<Recipe | null>(first.shared);
  const [shareError, setShareError] = useState<string | null>(first.error);
  const viewing = shared ?? recipe;
  const project = useMemo(() => compose(viewing), [viewing]);
  // a shared build is read-only: the pages disable their edit controls, and this is the safety net
  const previewing = shared !== null;
  const edit = useCallback(
    (r: Recipe) => {
      if (previewing) return;
      setIntro(false);
      setRecipe(r);
    },
    [previewing],
  );
  // "Use this build" asks before it replaces the saved build
  const [confirming, setConfirming] = useState(false);
  useEffect(() => {
    setConfirming(false);
  }, [shared]);

  useEffect(() => {
    // during the intro the sample is not the visitor's build yet: saving it would make a reload look like a return visit
    if (intro) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(recipe));
    } catch {
      // storage can be unavailable; the build still works for this session
    }
  }, [recipe, intro]);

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

  useEffect(() => {
    const onHash = () => {
      if (window.location.hash.startsWith(SHARE_PREFIX)) {
        const r = readShare(window.location.hash);
        if (r.shared) setShared(r.shared);
        track('shared_build_opened', { valid: r.shared ? 'yes' : 'no' });
        setConfirming(false);
        setShareError(r.error);
        clearShareHash();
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
        <nav>
          {PAGES.map((p) => (
            <a key={p.id} href={p.id === 'build' ? buildHash : `#${p.id}`} className={page === p.id ? 'active' : ''}>
              {p.label}
            </a>
          ))}
        </nav>
        {(() => {
          const n = project.problems.length + project.checks.filter((c) => c.status === 'fail').length;
          return n > 0 ? <a className="whatif" href="#setup">{n} {n === 1 ? 'problem' : 'problems'}</a> : null;
        })()}
      </header>
      {shared && (
        <div className="sharebanner" role="status">
          {confirming ? (
            <>
              <span><strong>Replace my saved build?</strong> <em>· with {shared.name}</em></span>
              <button
                type="button"
                onClick={() => {
                  setRecipe(shared);
                  setShared(null);
                }}
              >
                Yes, replace
              </button>
              <button type="button" onClick={() => setConfirming(false)}>Cancel</button>
            </>
          ) : (
            <>
              <span><strong>You are looking at a shared build</strong> <em>· {shared.name}</em></span>
              <button type="button" onClick={() => setConfirming(true)}>Use this build</button>
              <button type="button" onClick={() => setShared(null)}>Back to my build</button>
            </>
          )}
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
          setIntro(false);
          setRecipe(structuredClone(RECIPES[0]));
        }}
      >
      {page === 'build' && (
        <Suspense fallback={<p className="pageloading muted">Loading the 3D view…</p>}>
          <BuildPage recipe={viewing} setRecipe={edit} onHash={setBuildHash} readOnly={previewing} />
        </Suspense>
      )}
      {page === 'setup' && intro && !previewing && <SetupIntro recipe={recipe} setRecipe={edit} onDone={() => setIntro(false)} />}
      {page === 'setup' && !(intro && !previewing) && <SetupPage recipe={viewing} setRecipe={edit} project={project} readOnly={previewing} />}
      {page === 'drawings' && <DrawingsPage project={project} />}
      {page === 'cutlist' && <CutListPage project={project} />}
      {page === 'budget' && <BudgetPage project={project} setRecipe={edit} readOnly={previewing} />}
      {page === 'tools' && <ToolsPage project={project} />}
      {page === 'sources' && <SourcesPage />}
      {page === 'parts' && <PartsPage project={project} />}
      </ErrorBoundary>
    </div>
  );
}
