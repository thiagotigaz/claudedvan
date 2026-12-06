// Size budget for the production build (docs/specs/phone-performance.md §4.1).
// Plain ESM with no vite imports, so Vitest can test it; vite.config.ts calls it from a plugin.
import { gzipSync } from 'node:zlib';

/** Modules that must never end up in the shell (the code every page downloads). */
const SHELL_FORBIDDEN = ['node_modules/three/', '@react-three/', 'three-stdlib'];
/**
 * Budget in KB for each lazy chunk that is not build-3d, when budgets.lazy is not set.
 * A line named exactly like the table row (for example "lazy virtual_catalog-details") overrides it for that chunk.
 */
const DEFAULT_LAZY_KB = 15;
const SCENE_MODULE = 'src/scene/Scene.tsx';

/**
 * @typedef {{ [name: string]: number }} Budgets  KB per line: shell, build-3d, css, optional lazy
 * @typedef {{ name: string, kb: number, budget: number, ok: boolean }} Row
 * @typedef {{ rows: Row[], violations: string[], table: string }} BudgetResult
 */

const norm = (/** @type {string} */ p) => p.replace(/\\/g, '/');

/** @param {string | Uint8Array} data */
function gzipKB(data) {
  return gzipSync(typeof data === 'string' ? Buffer.from(data) : data, { level: 9 }).length / 1024;
}

/** @param {any} item */
const isChunk = (item) => item != null && item.type === 'chunk';

/** @param {any} chunk @returns {string[]} */
const moduleIdsOf = (chunk) => (chunk.moduleIds ?? Object.keys(chunk.modules ?? {})).map(norm);

/**
 * Chunks reachable from `starts` through static imports only (dynamic imports are never followed),
 * not counting any chunk in `skip`.
 * @param {Record<string, any>} bundle
 * @param {string[]} starts
 * @param {Set<string>} skip
 */
function staticClosure(bundle, starts, skip) {
  /** @type {Set<string>} */
  const seen = new Set();
  const stack = [...starts];
  while (stack.length) {
    const name = /** @type {string} */ (stack.pop());
    if (seen.has(name) || skip.has(name) || !isChunk(bundle[name])) continue;
    seen.add(name);
    for (const next of bundle[name].imports ?? []) stack.push(next);
  }
  return seen;
}

/**
 * Checks a Rollup bundle against the budgets. Every chunk is gzipped (level 9) on its own and the
 * sizes of a line are summed. Lines: shell, build-3d, every other lazy chunk, and css.
 * @param {Record<string, any>} bundle  Rollup's `{ fileName: chunk | asset }`
 * @param {Budgets} budgets
 * @returns {BudgetResult}
 */
export function checkBudget(bundle, budgets) {
  const chunks = Object.keys(bundle).filter((n) => isChunk(bundle[n]));
  /** @param {string[]} names */
  const sizeOf = (names) => names.reduce((sum, n) => sum + gzipKB(bundle[n].code ?? ''), 0);

  const entries = chunks.filter((n) => bundle[n].isEntry);
  const shell = staticClosure(bundle, entries, new Set());

  const sceneChunks = chunks.filter(
    (n) => !shell.has(n) && moduleIdsOf(bundle[n]).some((id) => id.endsWith(SCENE_MODULE)),
  );
  const build3d = staticClosure(bundle, sceneChunks, shell);

  /** @type {Row[]} */
  const rows = [];
  /** @type {string[]} */
  const violations = [];
  /** @param {string} name @param {number} kb @param {number} budget */
  const addRow = (name, kb, budget) => {
    const ok = kb <= budget;
    rows.push({ name, kb, budget, ok });
    if (!ok) violations.push(`${name} is ${kb.toFixed(1)} KB, budget ${budget}`);
  };

  addRow('shell', sizeOf([...shell]), budgets['shell'] ?? Infinity);
  if (build3d.size) addRow('build-3d', sizeOf([...build3d]), budgets['build-3d'] ?? Infinity);

  for (const n of chunks) {
    if (shell.has(n) || build3d.has(n)) continue;
    const name = `lazy ${bundle[n].name ?? n}`;
    addRow(name, sizeOf([n]), budgets[name] ?? budgets['lazy'] ?? DEFAULT_LAZY_KB);
  }

  const css = Object.keys(bundle).filter((n) => bundle[n].type === 'asset' && n.endsWith('.css'));
  if (css.length) {
    const kb = css.reduce((sum, n) => sum + gzipKB(bundle[n].source ?? ''), 0);
    addRow('css', kb, budgets['css'] ?? Infinity);
  }

  for (const n of shell) {
    const bad = moduleIdsOf(bundle[n]).filter((id) => SHELL_FORBIDDEN.some((f) => id.includes(f)));
    if (bad.length) {
      const more = bad.length > 1 ? ` (and ${bad.length - 1} more)` : '';
      violations.push(`shell chunk ${n} contains ${bad[0]}${more}; three.js must stay out of the shell`);
    }
  }

  const width = Math.max(...rows.map((r) => r.name.length), 4);
  const lines = rows.map(
    (r) =>
      `${r.name.padEnd(width)}  ${r.kb.toFixed(1).padStart(7)} KB  budget ${String(r.budget).padStart(4)}  ${r.ok ? 'ok' : 'OVER'}`,
  );
  const table = ['size budget (gzip level 9)', ...lines].join('\n');

  return { rows, violations, table };
}
