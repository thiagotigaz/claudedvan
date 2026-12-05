import type { Plugin } from 'vite';
import { configDefaults, defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { csvFormat, csvParse } from 'd3-dsv';
import { checkBudget } from './scripts/budget.mjs';

const PURCHASES = 'data/purchases.csv';
const DATA = resolve('data');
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

const CATALOG_IDS = ['virtual:catalog', 'virtual:catalog-details'];
const isCatalogFile = (name: string) => name.startsWith('catalog') && name.endsWith('.csv');

/**
 * Two virtual modules from every data/catalog*.csv (catalog.csv first, then the others by name; ids are
 * unique across files). `virtual:catalog` is every row without Spec and Notes, which the shell needs.
 * `virtual:catalog-details` is id -> { spec, notes }, which the Parts, Tools and Budget pages import
 * later, so the long text is its own chunk. The CSV files and their columns don't change.
 */
function catalog(): Plugin {
  const files = () =>
    readdirSync(DATA)
      .filter(isCatalogFile)
      .sort((a, b) => Number(a !== 'catalog.csv') - Number(b !== 'catalog.csv') || a.localeCompare(b));
  return {
    name: 'catalog',
    resolveId(id) {
      return CATALOG_IDS.includes(id) ? '\0' + id : undefined;
    },
    load(id) {
      if (id !== '\0virtual:catalog' && id !== '\0virtual:catalog-details') return undefined;
      const rows = files().flatMap((f) => {
        const path = resolve(DATA, f);
        this.addWatchFile(path);
        return csvParse(readFileSync(path, 'utf8'));
      });
      if (id === '\0virtual:catalog') {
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
        const f = resolve(file);
        if (dirname(f) !== DATA || !isCatalogFile(basename(f))) return;
        for (const id of CATALOG_IDS) {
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
