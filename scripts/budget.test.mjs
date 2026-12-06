import { randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { checkBudget } from './budget.mjs';

/** Random text gzips to about three quarters of its size, unlike a repeated string. */
const noise = (kb) => randomBytes(Math.round((kb * 1024) / 0.75 / 1.33)).toString('base64');

function chunk(fileName, { code = 'x', imports = [], dynamicImports = [], isEntry = false, moduleIds, name } = {}) {
  return {
    type: 'chunk',
    fileName,
    name: name ?? fileName.replace(/\.js$/, ''),
    code,
    isEntry,
    imports,
    dynamicImports,
    moduleIds: moduleIds ?? [`/repo/src/${fileName}.ts`],
  };
}

const asset = (fileName, source) => ({ type: 'asset', fileName, source });
const list = (...items) => Object.fromEntries(items.map((i) => [i.fileName, i]));
const BIG = { shell: 1000, 'build-3d': 1000, css: 1000 };
const row = (result, name) => result.rows.find((r) => r.name === name);

describe('checkBudget', () => {
  it('passes under budget', () => {
    const bundle = list(chunk('index.js', { isEntry: true }), asset('a.css', 'body{}'));
    const r = checkBudget(bundle, BIG);
    expect(r.violations).toEqual([]);
    expect(r.rows.every((x) => x.ok)).toBe(true);
  });

  it('fails over budget and names the line', () => {
    const bundle = list(chunk('index.js', { isEntry: true, code: noise(20) }));
    const r = checkBudget(bundle, { ...BIG, shell: 10 });
    expect(r.violations).toHaveLength(1);
    expect(r.violations[0]).toMatch(/^shell is \d+\.\d KB, budget 10$/);
    expect(row(r, 'shell').ok).toBe(false);
  });

  it('measures the shell as the entry plus its static imports, not dynamic ones', () => {
    const bundle = list(
      chunk('index.js', { isEntry: true, imports: ['vendor.js'], dynamicImports: ['page.js'] }),
      chunk('vendor.js', { code: noise(20) }),
      chunk('page.js', { code: noise(20) }),
    );
    const r = checkBudget(bundle, { ...BIG, shell: 10 });
    expect(r.violations[0]).toMatch(/^shell is /);
    expect(row(r, 'shell').kb).toBeGreaterThan(14);
    expect(row(r, 'shell').kb).toBeLessThan(23);
    expect(row(r, 'lazy page')).toBeDefined();
  });

  it('finds build-3d by Scene.tsx and leaves out chunks that are in the shell', () => {
    const bundle = list(
      chunk('index.js', { isEntry: true, imports: ['react.js'], dynamicImports: ['build.js'] }),
      chunk('react.js', { code: noise(12) }),
      chunk('build.js', {
        code: noise(8),
        imports: ['react.js', 'three-vendor.js'],
        moduleIds: ['C:\\repo\\src\\scene\\Scene.tsx'],
      }),
      chunk('three-vendor.js', { code: noise(8), moduleIds: ['/repo/node_modules/lib/x.js'] }),
    );
    const r = checkBudget(bundle, BIG);
    const b = row(r, 'build-3d');
    const s = row(r, 'shell');
    // build-3d is build.js plus three-vendor.js (about 16 KB); react.js (about 12 KB) stays in the shell
    expect(b.kb).toBeGreaterThan(14);
    expect(b.kb).toBeLessThan(19);
    expect(s.kb).toBeGreaterThan(10);
    expect(s.kb).toBeLessThan(14);
    expect(r.rows.map((x) => x.name)).toEqual(['shell', 'build-3d']);
  });

  it.each([
    '/repo/node_modules/three/build/three.module.js',
    '/repo/node_modules/@react-three/fiber/dist/x.js',
    '/repo/node_modules/three-stdlib/controls/OrbitControls.js',
    'C:\\repo\\node_modules\\three\\build\\three.module.js',
  ])('flags %s in the shell', (id) => {
    const bundle = list(chunk('index.js', { isEntry: true, moduleIds: ['/repo/src/main.tsx', id] }));
    const r = checkBudget(bundle, BIG);
    expect(r.violations).toHaveLength(1);
    expect(r.violations[0]).toContain('index.js');
    expect(r.violations[0]).toContain(id.replace(/\\/g, '/'));
  });

  it('does not flag three.js in a lazy chunk', () => {
    const bundle = list(
      chunk('index.js', { isEntry: true, dynamicImports: ['build.js'] }),
      chunk('build.js', { moduleIds: ['/repo/src/scene/Scene.tsx', '/repo/node_modules/three/build/three.module.js'] }),
    );
    expect(checkBudget(bundle, BIG).violations).toEqual([]);
  });

  it('gives an unrelated lazy chunk its own line', () => {
    const bundle = list(
      chunk('index.js', { isEntry: true, dynamicImports: ['tools.js'] }),
      chunk('tools.js', { code: noise(20), name: 'ToolsPage' }),
    );
    const r = checkBudget(bundle, BIG);
    expect(row(r, 'lazy ToolsPage')).toMatchObject({ budget: 15, ok: false });
    expect(r.violations[0]).toMatch(/^lazy ToolsPage is /);
  });

  it('lets one lazy chunk have its own budget line, and keeps the default for the rest', () => {
    const bundle = list(
      chunk('index.js', { isEntry: true, dynamicImports: ['data.js', 'tools.js'] }),
      chunk('data.js', { code: noise(20), name: 'virtual_catalog-details' }),
      chunk('tools.js', { code: noise(20), name: 'ToolsPage' }),
    );
    const r = checkBudget(bundle, { ...BIG, 'lazy virtual_catalog-details': 40 });
    expect(row(r, 'lazy virtual_catalog-details')).toMatchObject({ budget: 40, ok: true });
    expect(row(r, 'lazy ToolsPage')).toMatchObject({ budget: 15, ok: false });
    const general = checkBudget(bundle, { ...BIG, lazy: 30, 'lazy virtual_catalog-details': 10 });
    expect(row(general, 'lazy virtual_catalog-details')).toMatchObject({ budget: 10, ok: false });
    expect(row(general, 'lazy ToolsPage')).toMatchObject({ budget: 30, ok: true });
  });

  it('sums css assets into one line, from strings or bytes', () => {
    const bundle = list(
      chunk('index.js', { isEntry: true }),
      asset('a.css', noise(4)),
      asset('b.css', new Uint8Array(randomBytes(4096))),
    );
    const r = checkBudget(bundle, { ...BIG, css: 5 });
    const css = r.rows.filter((x) => x.name === 'css');
    expect(css).toHaveLength(1);
    expect(css[0].kb).toBeGreaterThan(5);
    expect(r.violations[0]).toMatch(/^css is /);
  });

  it('always returns the table', () => {
    const ok = checkBudget(list(chunk('index.js', { isEntry: true })), BIG);
    const bad = checkBudget(list(chunk('index.js', { isEntry: true, code: noise(20) })), { ...BIG, shell: 1 });
    expect(ok.table).toContain('shell');
    expect(bad.table).toContain('shell');
    expect(bad.table).toContain('OVER');
  });
});
