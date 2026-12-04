import type { Plugin } from 'vite';
import { configDefaults, defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { readFileSync, writeFileSync } from 'node:fs';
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
  plugins: [react(), purchases(), sizeBudget()],
  server: { port: 5173, open: false },
  // agents work in copies of the repo under .claude/worktrees; their tests are theirs
  test: { exclude: [...configDefaults.exclude, '.claude/**'] },
});
