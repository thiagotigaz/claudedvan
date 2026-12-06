import type { Plugin } from 'vite';
import { configDefaults, defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { csvFormat, csvParse } from 'd3-dsv';
import { checkBudget } from './scripts/budget.mjs';

const PURCHASES = 'data/purchases.csv';
const COLUMNS = ['Id', 'Status', 'Actual USD', 'Notes'];

/**
 * Lets the Budget page record a purchase while the dev server runs: POST /api/purchase with
 * { id, status, actual, notes } rewrites data/purchases.csv, and the page reloads from it.
 */
function purchases(): Plugin {
  return {
    name: 'purchases',
    configureServer(server) {
      server.middlewares.use('/api/purchase', (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          return res.end();
        }
        let body = '';
        req.on('data', (c) => (body += c));
        req.on('end', () => {
          try {
            const { id, status, actual, notes } = JSON.parse(body) as { id: string; status: string; actual?: number | null; notes?: string };
            if (!/^[a-z0-9-]+$/.test(id) || !['planned', 'bought'].includes(status)) throw new Error('bad id or status');
            const rows = csvParse(readFileSync(PURCHASES, 'utf8')).filter((r) => r['Id'] !== id);
            if (status === 'bought') rows.push({ Id: id, Status: status, 'Actual USD': actual == null ? '' : String(actual), Notes: notes ?? '' });
            rows.sort((a, b) => (a['Id'] ?? '').localeCompare(b['Id'] ?? ''));
            writeFileSync(PURCHASES, csvFormat(rows, COLUMNS) + '\n');
            res.setHeader('content-type', 'application/json');
            res.end('{"ok":true}');
          } catch (e) {
            res.statusCode = 400;
            res.end(JSON.stringify({ error: (e as Error).message }));
          }
        });
      });
    },
  };
}

const CATALOG_DIR = 'data';
const CATALOG_FILE = /^catalog.*\.csv$/;
const VIRTUAL_CATALOG = 'virtual:catalog';
const VIRTUAL_DETAILS = 'virtual:catalog-details';

/**
 * Turns every data/catalog*.csv into two virtual modules, so the shell does not carry the long text:
 * `virtual:catalog` is every row without Spec and Notes (what prices, compose and the Budget need),
 * and `virtual:catalog-details` is { [id]: { spec, notes } }, which Parts, Tools and Budget load lazily.
 * Files go in catalog.csv first, then the rest by name. Ids are unique across files.
 */
function catalog(): Plugin {
  const isCatalogCsv = (file: string) => {
    const p = file.replace(/\\/g, '/');
    return CATALOG_FILE.test(p.slice(p.lastIndexOf('/') + 1)) && p.includes(`/${CATALOG_DIR}/`);
  };
  const files = () =>
    readdirSync(CATALOG_DIR)
      .filter((f) => CATALOG_FILE.test(f))
      .map((f) => `${CATALOG_DIR}/${f}`)
      .sort((a, b) => Number(!a.endsWith('/catalog.csv')) - Number(!b.endsWith('/catalog.csv')) || a.localeCompare(b));
  return {
    name: 'catalog',
    resolveId(id) {
      if (id === VIRTUAL_CATALOG || id === VIRTUAL_DETAILS) return '\0' + id;
    },
    load(id) {
      if (id !== '\0' + VIRTUAL_CATALOG && id !== '\0' + VIRTUAL_DETAILS) return;
      const list = files();
      for (const f of list) this.addWatchFile(resolve(f));
      const rows = list.flatMap((f) => csvParse(readFileSync(f, 'utf8')));
      if (id === '\0' + VIRTUAL_CATALOG) {
        const items = rows.map((r) => ({
          id: r['Id'] ?? '',
          category: r['Category'] ?? '',
          group: r['Group'] ?? '',
          name: r['Item'] ?? '',
          unit: r['Unit'] ?? '',
          length: r['Length In'] ? Number(r['Length In']) : undefined,
          price: Number(r['Unit Price USD']) || 0,
          priceStatus: r['Price Status'] ?? '',
          checked: r['Checked'] ?? '',
          link: r['Link'] ?? '',
        }));
        return `export default ${JSON.stringify(items)};`;
      }
      const details: Record<string, { spec: string; notes: string }> = {};
      for (const r of rows) details[r['Id'] ?? ''] = { spec: r['Spec'] ?? '', notes: r['Notes'] ?? '' };
      return `export default ${JSON.stringify(details)};`;
    },
    configureServer(server) {
      const changed = (file: string) => {
        if (!isCatalogCsv(file)) return;
        for (const id of [VIRTUAL_CATALOG, VIRTUAL_DETAILS]) {
          const mod = server.moduleGraph.getModuleById('\0' + id);
          if (mod) server.moduleGraph.invalidateModule(mod);
        }
        server.ws.send({ type: 'full-reload' });
      };
      server.watcher.on('change', changed).on('add', changed).on('unlink', changed);
    },
  };
}

/**
 * Fails the client build when a gzip size is over the numbers in scripts/budget.json, or when
 * three.js lands in the shell. The table is printed either way. The logic is scripts/budget.mjs.
 */
function sizeBudget(): Plugin {
  let ssr = false;
  return {
    name: 'size-budget',
    apply: 'build',
    configResolved(config) {
      ssr = !!config.build.ssr;
    },
    generateBundle(_, bundle) {
      if (ssr) return;
      const budgets = JSON.parse(readFileSync('scripts/budget.json', 'utf8')) as Record<string, number>;
      const { table, violations } = checkBudget(bundle, budgets);
      console.log('\n' + table);
      if (violations.length) this.error(`Size budget exceeded:\n- ${violations.join('\n- ')}`);
    },
  };
}

export default defineConfig({
  plugins: [react(), purchases(), catalog(), sizeBudget()],
  server: { port: 5173, open: false },
  // agents work in copies of the repo under .claude/worktrees; their tests are theirs
  test: { exclude: [...configDefaults.exclude, '.claude/**'] },
});
