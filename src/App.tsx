import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { compose, sanitizeRecipe } from './engine/compose';
import { decodeShare, SHARE_PREFIX } from './engine/share';
import { ErrorBoundary } from './components/ErrorBoundary';
import type { Recipe } from './engine/types';
import { RECIPES } from './recipes';
import { SetupPage } from './pages/SetupPage';
import { DrawingsPage } from './pages/DrawingsPage';
import { CutListPage } from './pages/CutListPage';
import { BudgetPage } from './pages/BudgetPage';
import { PartsPage } from './pages/PartsPage';
import { SourcesPage } from './pages/SourcesPage';

// three.js is most of the bundle: only the Build page loads it, so the other pages open fast
const BuildPage = lazy(() => import('./pages/BuildPage').then((m) => ({ default: m.BuildPage })));

const PAGES = [
  { id: 'build', label: 'Build' },
  { id: 'setup', label: 'Setup' },
  { id: 'drawings', label: 'Drawings' },
  { id: 'cutlist', label: 'Cut list' },
  { id: 'budget', label: 'Budget' },
  { id: 'sources', label: 'Sources' },
  { id: 'parts', label: 'Parts' },
] as const;
type PageId = (typeof PAGES)[number]['id'];

const fromHash = (): PageId => {
  const id = window.location.hash.replace('#', '').split('/')[0];
  if (id === '3d') return 'build';
  // a share link opens on Setup, where the shared build is shown
  if (id === 'share') return 'setup';
  return PAGES.some((p) => p.id === id) ? (id as PageId) : 'build';
};

const KEY = 'camper-workbench.recipe';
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
  const [page, setPage] = useState<PageId>(fromHash);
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
  const edit = useCallback((r: Recipe) => (previewing ? undefined : setRecipe(r)), [previewing]);
  // "Use this build" asks before it replaces the saved build
  const [confirming, setConfirming] = useState(false);
  useEffect(() => {
    setConfirming(false);
  }, [shared]);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(recipe));
    } catch {
      // storage can be unavailable; the build still works for this session
    }
  }, [recipe]);

  useEffect(() => {
    if (window.location.hash.startsWith(SHARE_PREFIX)) clearShareHash();
  }, []);

  useEffect(() => {
    const onHash = () => {
      if (window.location.hash.startsWith(SHARE_PREFIX)) {
        const r = readShare(window.location.hash);
        if (r.shared) setShared(r.shared);
        setConfirming(false);
        setShareError(r.error);
        clearShareHash();
        setPage('setup');
        return;
      }
      setPage(fromHash());
      if (window.location.hash.startsWith('#build/')) setBuildHash(window.location.hash);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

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
          setRecipe(structuredClone(RECIPES[0]));
        }}
      >
      {page === 'build' && (
        <Suspense fallback={<p className="pageloading muted">Loading the 3D view…</p>}>
          <BuildPage recipe={viewing} setRecipe={edit} onHash={setBuildHash} readOnly={previewing} />
        </Suspense>
      )}
      {page === 'setup' && <SetupPage recipe={viewing} setRecipe={edit} project={project} readOnly={previewing} />}
      {page === 'drawings' && <DrawingsPage project={project} />}
      {page === 'cutlist' && <CutListPage project={project} />}
      {page === 'budget' && <BudgetPage project={project} setRecipe={edit} readOnly={previewing} />}
      {page === 'sources' && <SourcesPage />}
      {page === 'parts' && <PartsPage project={project} />}
      </ErrorBoundary>
    </div>
  );
}
