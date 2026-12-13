import { describe, expect, it } from 'vitest';
import { csvParse } from 'd3-dsv';
import { purchasesFileParams } from '../analytics';
import { compose } from '../engine/compose';
import { PHASES } from '../engine/types';
import { RECIPES } from '../recipes';
import { MAX_CSV_BYTES, csvFileName, purchasesCsv, readPurchasesCsv, shoppingListCsv } from './csv';
import type { Purchase } from './store';
import { summarize } from './summary';

const project = compose(RECIPES[0]);
const DAY = '2026-12-03';
const PHASE = PHASES[0];
const line = project.bom.find((l) => !l.later && l.qty >= 3 && l.price > 0) as (typeof project.bom)[number];
const otherLine = project.bom.find((l) => l.asked !== line.asked && l.price > 0) as (typeof project.bom)[number];

const plan: Purchase = {
  id: 'aaaaaaa1',
  line: line.asked,
  item: line.item,
  phase: PHASE.id,
  qty: 2,
  paid: 12.5,
  date: '2026-12-01',
  store: 'Home Depot',
  note: 'on sale, "half off"',
};
const extra: Purchase = { id: 'bbbbbbb2', phase: PHASE.id, qty: 1, paid: 4.2, date: '2026-12-02', name: '=SUM(A1)' };

const HEAD = 'Date,Phase,Item,Option id,Plan line,Qty,Unit,Paid USD,Planned USD,Store,Note,Purchase id';
const crlf = (...rows: string[]) => rows.join('\r\n') + '\r\n';
let n = 0;
const ids = () => `gen${String(++n).padStart(5, '0')}`;
const read = (text: string, existing: Purchase[] = []) => readPurchasesCsv(text, project, existing, { today: DAY, newId: ids });
const must = (r: ReturnType<typeof read>) => {
  if (!r.ok) throw new Error(r.error);
  return r;
};

describe('purchasesCsv', () => {
  const csv = purchasesCsv(project, [plan, extra]);

  it('starts with a BOM and uses CRLF only', () => {
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv.endsWith('\r\n')).toBe(true);
    expect(csv.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/);
  });

  it('has the columns of the spec, in order, and money as 1234.50', () => {
    const rows = csvParse(csv.slice(1));
    expect(rows.columns).toEqual(HEAD.split(','));
    expect(rows).toHaveLength(2);
    expect(rows[0]['Paid USD']).toBe('12.50');
    expect(rows[0].Phase).toBe(PHASE.name);
    expect(rows[0]['Option id']).toBe(line.item);
    expect(Number(rows[0]['Planned USD'])).toBeCloseTo(2 * line.price, 2);
    expect(rows[0].Qty).toBe('2');
    expect(rows[1]['Paid USD']).toBe('4.20');
    expect(rows[1]['Planned USD']).toBe('');
  });

  it('writes =SUM(A1) as \'=SUM(A1)', () => {
    expect(csv).toContain("'=SUM(A1)");
    expect(csvParse(csv.slice(1))[1].Item).toBe("'=SUM(A1)");
  });

  it('guards every formula start but leaves other text alone', () => {
    const list = ['=a', '+b', '-c', '@d', '\te', '\rf', 'plain'].map((note, i): Purchase => ({ ...extra, id: `ccccccc${i}`, note }));
    const notes = csvParse(purchasesCsv(project, list).slice(1)).map((r) => r.Note);
    expect(notes).toEqual(["'=a", "'+b", "'-c", "'@d", "'\te", "'\rf", 'plain']);
  });

  it('writes only the header for no purchases', () => {
    expect(purchasesCsv(project, [])).toBe(`\uFEFF${HEAD}\r\n`);
  });
});

describe('shoppingListCsv', () => {
  const summary = summarize(project, [plan, extra]);
  const csv = shoppingListCsv(project, summary);
  const rows = csvParse(csv.slice(1));

  it('has a BOM, CRLF, and the columns of §7.2', () => {
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/);
    expect(rows.columns).toEqual(['Phase', 'Item', 'Option id', 'Qty', 'Unit', 'Each USD', 'Planned USD', 'Bought qty', 'Spent USD', 'Left USD', 'Status', 'Link']);
  });

  it('has a row for every line, then the extras', () => {
    expect(rows).toHaveLength(summary.lines.size + 1);
    const r = rows.find((x) => x['Option id'] === line.item)!;
    expect(r['Bought qty']).toBe('2');
    expect(r['Spent USD']).toBe('12.50');
    expect(r.Qty).toBe(String(line.qty));
    expect(r['Each USD']).toBe(line.price.toFixed(2));
    const last = rows[rows.length - 1];
    expect(last.Item).toBe("'=SUM(A1)");
    expect(last['Planned USD']).toBe('');
    expect(last['Left USD']).toBe('');
  });

  it('puts what is no longer in the plan after the extras', () => {
    const gone: Purchase = { ...plan, id: 'ddddddd4', line: 'not-in-this-build', item: 'not-in-this-build' };
    const out = csvParse(shoppingListCsv(project, summarize(project, [gone])).slice(1));
    expect(out[out.length - 1].Status).toBe('No longer in the plan');
  });
});

describe('csvFileName', () => {
  it('is the slugged build name, what it holds and the day', () => {
    expect(csvFileName('Family build', 'purchases', DAY)).toBe('family-build-purchases-2026-12-03.csv');
    expect(csvFileName('Family build', 'shopping-list', DAY)).toBe('family-build-shopping-list-2026-12-03.csv');
  });
});

describe('readPurchasesCsv: our file', () => {
  it('gives the same purchases back (round trip, ids kept)', () => {
    const r = must(read(purchasesCsv(project, [plan, extra])));
    expect(r.purchases).toEqual([plan, extra]);
    expect(r).toMatchObject({ added: 2, replaced: 0 });
  });

  it('reads the guarded =SUM(A1) back as it was', () => {
    const r = must(read(purchasesCsv(project, [extra])));
    expect(r.purchases[0].name).toBe('=SUM(A1)');
  });

  it('does not double when the same file is imported twice', () => {
    const csv = purchasesCsv(project, [plan, extra]);
    const first = must(read(csv));
    const again = must(read(csv, first.purchases));
    expect(again.replaced).toBe(2);
    expect(again.added).toBe(0);
    expect(again.purchases).toEqual(first.purchases);
  });

  it('replaces in place and adds new purchases at the end', () => {
    const csv = purchasesCsv(project, [{ ...plan, paid: 99 }, extra]);
    const r = must(read(csv, [plan]));
    expect(r.replaced).toBe(1);
    expect(r.added).toBe(1);
    expect(r.purchases.map((p) => p.id)).toEqual([plan.id, extra.id]);
    expect(r.purchases[0].paid).toBe(99);
  });

  it('gives a row with no Purchase id a new one', () => {
    const r = must(read(crlf(HEAD, `2026-12-01,${PHASE.name},Tape,,,1,,5.00,,,,`)));
    expect(r.purchases[0].id).toMatch(/^gen\d{5}$/);
  });

  it('reads columns in another order, any case, with or without a BOM', () => {
    const text = '\uFEFF' + crlf(' paid usd ,QTY,phase,Item,date', `7.5,2,${PHASE.id},Tape,2026-12-04`);
    const r = must(read(text));
    expect(r.purchases[0]).toMatchObject({ paid: 7.5, qty: 2, phase: PHASE.id, name: 'Tape', date: '2026-12-04' });
  });

  it('keeps an Option id that is in the catalog as a plan purchase', () => {
    const r = must(read(crlf(HEAD, `2026-12-01,${PHASE.name},x,${line.item},${line.asked},1,,5.00,,,,`)));
    expect(r.purchases[0]).toMatchObject({ line: line.asked, item: line.item });
    expect(r.purchases[0].name).toBeUndefined();
  });

  it('turns an Option id that is not in the catalog into something not on the list', () => {
    const r = must(read(crlf(HEAD, `2026-12-01,${PHASE.name},Mystery bolt,no-such-item-xyz,some-line,1,,3.00,,,,`)));
    expect(r.purchases[0].name).toBe('Mystery bolt');
    expect(r.purchases[0].line).toBeUndefined();
    expect(r.purchases[0].item).toBeUndefined();
  });

  it('refuses the whole file for a bad Paid, naming the spreadsheet row', () => {
    const text = crlf(HEAD, `2026-12-01,${PHASE.name},Tape,,,1,,5.00,,,,`, `2026-12-02,${PHASE.name},Glue,,,1,,abc,,,,`);
    expect(read(text)).toEqual({ ok: false, error: 'Row 3: Paid USD is not a number.' });
  });

  it('names a row that fails the store checks by its spreadsheet row', () => {
    const r = read(crlf(HEAD, `2026-12-01,${PHASE.name},Tape,,,1,,5.00,,,,`, `2026-12-02,${PHASE.name},Glue,,,0,,5.00,,,,`));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/^Row 3: /);
  });

  it('refuses an unknown phase and a file with no Paid USD column', () => {
    expect(read(crlf(HEAD, '2026-12-01,Nowhere,Tape,,,1,,5.00,,,,'))).toEqual({ ok: false, error: 'Row 2: Phase is not a phase.' });
    expect(read(crlf('Purchase id,Item', 'aaaaaaa1,Tape')).ok).toBe(false);
    expect(read('hello').ok).toBe(false);
  });

  it('refuses a file over 1 MB', () => {
    const r = read('x'.repeat(MAX_CSV_BYTES + 1));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/1 MB/);
  });

  it('refuses more than 1,000 rows', () => {
    const r = read('Paid USD\r\n' + '1\r\n'.repeat(1001));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/1,000 rows/);
  });

  it('refuses a list that would pass the most a build keeps', () => {
    const full: Purchase[] = Array.from({ length: 1000 }, (_, i) => ({ ...extra, id: i.toString(36).padStart(8, '0') }));
    const r = read(crlf(HEAD, `2026-12-01,${PHASE.name},Tape,,,1,,5.00,,,,`), full);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/at most 1,000/);
  });
});

describe('readPurchasesCsv: the old Id,Status,Actual USD,Notes file', () => {
  const old = (...rows: string[]) => crlf('Id,Status,Actual USD,Notes', ...rows);

  it('imports a bought row and skips a planned one', () => {
    const r = must(read(old(`${line.asked},bought,19.99,from the old file`, `${otherLine.asked},planned,,`)));
    expect(r).toMatchObject({ added: 1, replaced: 0 });
    expect(r.purchases).toHaveLength(1);
    expect(r.purchases[0]).toMatchObject({ line: line.asked, item: line.item, qty: line.qty, paid: 19.99, date: DAY, note: 'from the old file' });
  });

  it('uses the planned price when Actual USD is empty', () => {
    const r = must(read(old(`${line.asked},bought,,`)));
    expect(r.purchases[0].paid).toBeCloseTo(line.qty * line.price, 2);
  });

  it('refuses a bought row that is nowhere in the catalog', () => {
    expect(read(old('no-such-item-xyz,bought,5,'))).toEqual({ ok: false, error: 'Row 2: no-such-item-xyz is not in the catalog.' });
  });

  it('counts a skipped row in the row numbers', () => {
    expect(read(old(`${otherLine.asked},planned,,`, `${line.asked},bought,abc,`))).toEqual({ ok: false, error: 'Row 3: Actual USD is not a number.' });
  });
});

describe('the purchases_file event', () => {
  it('has the action, and for an import whether it was valid, and nothing else', () => {
    const exported = purchasesFileParams('export');
    expect(exported).toEqual({ action: 'export' });
    expect(Object.keys(exported)).toEqual(['action']);
    const imported = purchasesFileParams('import', true);
    expect(imported).toEqual({ action: 'import', valid: 'yes' });
    expect(Object.keys(imported).sort()).toEqual(['action', 'valid']);
    expect(purchasesFileParams('import', false)).toEqual({ action: 'import', valid: 'no' });
    expect(purchasesFileParams('list')).toEqual({ action: 'list' });
  });
});
