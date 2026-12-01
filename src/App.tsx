import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { compose, sanitizeRecipe } from './engine/compose';
import { ErrorBoundary } from './components/ErrorBoundary';
import type { Recipe } from './engine/types';
import { RECIPES } from './recipes';
import { SetupPage } from './pages/SetupPage';
import { DrawingsPage } from './pages/DrawingsPage';
import { CutListPage } from './pages/CutListPage';
import { BudgetPage } from './pages/BudgetPage';
import { PartsPage } from './pages/PartsPage';

// three.js is most of the bundle: only the Build page loads it, so the other pages open fast
const BuildPage = lazy(() => import('./pages/BuildPage').then((m) => ({ default: m.BuildPage })));

const PAGES = [
  { id: 'build', label: 'Build' },
  { id: 'setup', label: 'Setup' },
  { id: 'drawings', label: 'Drawings' },
  { id: 'cutlist', label: 'Cut list' },
  { id: 'budget', label: 'Budget' },
  { id: 'parts', label: 'Parts' },
] as const;
type PageId = (typeof PAGES)[number]['id'];

const fromHash = (): PageId => {
  const id = window.location.hash.replace('#', '').split('/')[0];
  if (id === '3d') return 'build';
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

export function App() {
  const [page, setPage] = useState<PageId>(fromHash);
  // the Build link returns to the step you were on
  const [buildHash, setBuildHash] = useState(() => (window.location.hash.startsWith('#build/') ? window.location.hash : '#build'));
  const [recipe, setRecipe] = useState<Recipe>(loadRecipe);
  const project = useMemo(() => compose(recipe), [recipe]);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(recipe));
    } catch {
      // storage can be unavailable; the build still works for this session
    }
  }, [recipe]);

  useEffect(() => {
    const onHash = () => {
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
          <span>{recipe.name} · {project.van.name}</span>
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
      <ErrorBoundary onReset={() => setRecipe(structuredClone(RECIPES[0]))}>
      {page === 'build' && (
        <Suspense fallback={<p className="pageloading muted">Loading the 3D view…</p>}>
          <BuildPage recipe={recipe} setRecipe={setRecipe} onHash={setBuildHash} />
        </Suspense>
      )}
      {page === 'setup' && <SetupPage recipe={recipe} setRecipe={setRecipe} project={project} />}
      {page === 'drawings' && <DrawingsPage project={project} />}
      {page === 'cutlist' && <CutListPage project={project} />}
      {page === 'budget' && <BudgetPage project={project} setRecipe={setRecipe} />}
      {page === 'parts' && <PartsPage project={project} />}
      </ErrorBoundary>
    </div>
  );
}
