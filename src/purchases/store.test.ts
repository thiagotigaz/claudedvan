import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { addCopy, addNew, addSample, addShared, removeForUndo, restoreRemoved } from '../builds/session';
import { addBuild, type BuildsResult, type BuildsStore } from '../builds/store';
import { RECIPES } from '../recipes';
import {
  isPurchasesChange,
  keepAfterDelete,
  purchasesFor,
  MAX_PURCHASES_BYTES,
  MAX_PURCHASES_PER_BUILD,
  PURCHASES_BAK_KEY,
  PURCHASES_KEY,
  addPurchase,
  checkPurchases,
  dropBuild,
  forBuild,
  loadPurchases,
  removePurchase,
  savePurchases,
  setBuildPurchases,
  storeBytes,
  updatePurchase,
  type Purchase,
  type PurchasesResult,
  type PurchasesStore,
} from './store';

/** An in-memory `localStorage`. */
function fakeStorage(data: Record<string, string> = {}) {
  return {
    data,
    getItem: (k: string) => (k in data ? data[k] : null),
    setItem: (k: string, v: string) => {
      data[k] = String(v);
    },
  };
}

const TOO_MANY = 'This build has too many purchases to keep in the browser. Download a CSV and delete old ones.';

/** A valid purchase of a plan line. */
const base: Purchase = {
  id: 'abcd1234',
  line: 'kilmat-80',
  item: 'kilmat-80',
  phase: 'floor',
  qty: 3,
  paid: 210,
  store: 'Amazon',
  date: '2026-12-03',
  note: 'two trips',
};
/** A valid extra: no line, so it has a name. */
const extra: Purchase = { id: 'zz99zz99', name: 'Drill bits', phase: 'prep', qty: 1, paid: 12.5, date: '2026-12-01' };

/** The draft of a purchase, for `addPurchase`. */
const draft = (p: Purchase = base): Omit<Purchase, 'id'> => {
  const { id: _id, ...rest } = p;
  return rest;
};

/** Ids p1, p2, … padded to 8 characters. */
function ids() {
  let n = 0;
  return { newId: () => `p${++n}`.padEnd(8, '0') };
}

const ok = (r: PurchasesResult): PurchasesStore => {
  if (!r.ok) throw new Error(`expected ok, got ${r.error.code}: ${r.error.message}`);
  return r.store;
};

const empty = (): PurchasesStore => ({ v: 1, builds: {} });
const idsOf = (list: Purchase[]) => list.map((p) => p.id);

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

describe('load and save', () => {
  it('round trips through storage', () => {
    const storage = fakeStorage();
    const store: PurchasesStore = { v: 1, builds: { b1: [base, extra], b2: [{ ...base, id: 'qqqqqqqq' }] } };
    expect(savePurchases(storage, store)).toBe(true);
    expect(Object.keys(storage.data)).toEqual([PURCHASES_KEY]);
    const loaded = loadPurchases(storage);
    expect(loaded).toEqual({ store, dropped: 0 });
  });

  it('gives an empty store when nothing is saved, and writes nothing', () => {
    const storage = fakeStorage();
    expect(loadPurchases(storage)).toEqual({ store: empty(), dropped: 0 });
    expect(storage.data).toEqual({});
  });

  it('gives an empty store when storage is blocked', () => {
    const blocked = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    };
    expect(loadPurchases(blocked)).toEqual({ store: empty(), dropped: 0 });
  });

  it('drops a corrupt entry, counts it, and loads the rest', () => {
    const storage = fakeStorage({
      [PURCHASES_KEY]: JSON.stringify({ v: 1, builds: { b1: [base, { ...base, id: 'bbbbbbbb', qty: 0 }, extra], b2: 'nope' } }),
    });
    const loaded = loadPurchases(storage);
    expect(forBuild(loaded.store, 'b1')).toEqual([base, extra]);
    expect(forBuild(loaded.store, 'b2')).toEqual([]);
    expect(loaded.dropped).toBe(2);
    expect(loaded.readOnly).toBeUndefined();
    expect(console.warn).toHaveBeenCalled();
  });

  it('strips fields it does not know', () => {
    const storage = fakeStorage({ [PURCHASES_KEY]: JSON.stringify({ v: 1, builds: { b1: [{ ...base, color: 'red' }] } }) });
    expect(forBuild(loadPurchases(storage).store, 'b1')).toEqual([base]);
  });

  it('refuses a __proto__ build id, and loads the other builds', () => {
    const json = `{"v":1,"builds":{"__proto__":[${JSON.stringify(base)}],"b1":[${JSON.stringify(extra)}]}}`;
    const loaded = loadPurchases(fakeStorage({ [PURCHASES_KEY]: json }));
    expect(Object.keys(loaded.store.builds)).toEqual(['b1']);
    expect(loaded.dropped).toBe(1);
    expect(Object.getPrototypeOf(loaded.store.builds)).toBe(Object.prototype);
    expect(({} as Record<string, unknown>).line).toBeUndefined();
  });

  it('copies text that is not JSON to .bak once, and starts empty', () => {
    const storage = fakeStorage({ [PURCHASES_KEY]: '{oops' });
    const first = loadPurchases(storage);
    expect(first).toEqual({ store: empty(), recovered: true, dropped: 0 });
    expect(storage.data[PURCHASES_BAK_KEY]).toBe('{oops');
    expect(storage.data[PURCHASES_KEY]).toBe('{oops');

    storage.data[PURCHASES_KEY] = 'second break';
    const second = loadPurchases(storage);
    expect(second.recovered).toBe(true);
    expect(storage.data[PURCHASES_BAK_KEY]).toBe('{oops');
  });

  it('treats JSON of the wrong shape like broken JSON', () => {
    for (const text of ['[]', 'null', '{"v":0,"builds":{}}', '{"v":1,"builds":[]}', '{"builds":{}}']) {
      const storage = fakeStorage({ [PURCHASES_KEY]: text });
      expect(loadPurchases(storage)).toEqual({ store: empty(), recovered: true, dropped: 0 });
      expect(storage.data[PURCHASES_BAK_KEY]).toBe(text);
    }
  });

  it('still loads when the .bak copy cannot be written', () => {
    const storage = { getItem: () => '{oops', setItem: () => { throw new Error('full'); } };
    expect(loadPurchases(storage)).toEqual({ store: empty(), recovered: true, dropped: 0 });
  });

  it('reads v 2 for display with readOnly, and never writes it', () => {
    const text = JSON.stringify({ v: 2, builds: { b1: [base, { ...base, id: 'bbbbbbbb', paid: -1 }] }, extra: true });
    const storage = fakeStorage({ [PURCHASES_KEY]: text });
    const loaded = loadPurchases(storage);
    expect(loaded.readOnly).toBe(true);
    expect(loaded.recovered).toBeUndefined();
    expect(forBuild(loaded.store, 'b1')).toEqual([base]);
    expect(loaded.dropped).toBe(1);
    expect(storage.data).toEqual({ [PURCHASES_KEY]: text });

    expect(savePurchases(storage, loaded.store, loaded.readOnly)).toBe(false);
    expect(storage.data).toEqual({ [PURCHASES_KEY]: text });
  });

  it('keeps a v 2 store it cannot read, and does not copy it to .bak', () => {
    const text = JSON.stringify({ v: 2, builds: 'new shape' });
    const storage = fakeStorage({ [PURCHASES_KEY]: text });
    const loaded = loadPurchases(storage);
    expect(loaded.readOnly).toBe(true);
    expect(loaded.store).toEqual(empty());
    expect(storage.data).toEqual({ [PURCHASES_KEY]: text });
  });

  it('save returns false when setItem throws', () => {
    const storage = {
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };
    expect(savePurchases(storage, empty())).toBe(false);
  });
});

describe('checkPurchases', () => {
  const long = (n: number) => 'x'.repeat(n);
  const rows: [string, string, Record<string, unknown>][] = [
    ['qty of 0', 'qty', { qty: 0 }],
    ['qty over 100000', 'qty', { qty: 100_001 }],
    ['qty negative', 'qty', { qty: -1 }],
    ['qty a string', 'qty', { qty: '3' }],
    ['qty NaN', 'qty', { qty: NaN }],
    ['paid below 0', 'paid', { paid: -1 }],
    ['paid over 1000000', 'paid', { paid: 1_000_001 }],
    ['paid a string', 'paid', { paid: '210' }],
    ['paid infinite', 'paid', { paid: Infinity }],
    ['a date that is not real', 'date', { date: '2026-02-30' }],
    ['month 13', 'date', { date: '2026-13-01' }],
    ['a date in other words', 'date', { date: 'Dec 3, 2026' }],
    ['a date with a time', 'date', { date: '2026-12-03T10:00:00Z' }],
    ['no date', 'date', { date: undefined }],
    ['an unknown phase', 'phase', { phase: 'paint' }],
    ['no phase', 'phase', { phase: undefined }],
    ['line in capitals', 'line', { line: 'UPPER' }],
    ['line of 65 characters', 'line', { line: long(65) }],
    ['line empty', 'line', { line: '' }],
    ['item with a space', 'item', { item: 'kilmat 80' }],
    ['item of 65 characters', 'item', { item: long(65) }],
    ['an extra without a name', 'name', { line: undefined, name: undefined }],
    ['an extra with an empty name', 'name', { line: undefined, name: '' }],
    ['name of 81 characters', 'name', { line: undefined, name: long(81) }],
    ['store of 41 characters', 'store', { store: long(41) }],
    ['store a number', 'store', { store: 5 }],
    ['note of 141 characters', 'note', { note: long(141) }],
    ['id of 7 characters', 'id', { id: 'abcd123' }],
    ['id with capitals', 'id', { id: 'ABCD1234' }],
    ['id of 9 characters', 'id', { id: 'abcd12345' }],
    ['no id', 'id', { id: undefined }],
  ];

  it.each(rows)('refuses %s, naming its position', (_label, field, patch) => {
    const r = checkPurchases([base, extra, { ...base, id: 'cccccccc', ...patch }], 'refuse');
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.error).toMatch(/^Purchase 3: /);
    expect(r.error).toContain(field);
  });

  it('accepts the edges of every limit', () => {
    const edges: Purchase = {
      id: '00000000',
      line: long(64).replace(/x/g, 'a'),
      item: 'a-1',
      name: long(80),
      phase: 'finish',
      qty: 100_000,
      paid: 0,
      store: long(40),
      date: '2024-02-29',
      note: long(140),
    };
    const r = checkPurchases([edges, { ...base, qty: 0.5, paid: 1_000_000 }], 'refuse');
    expect(r).toEqual({ ok: true, purchases: [edges, { ...base, qty: 0.5, paid: 1_000_000 }], dropped: 0 });
  });

  it('refuses 29 February in a year that is not a leap year', () => {
    expect(checkPurchases([{ ...base, date: '2026-02-29' }], 'refuse').ok).toBe(false);
  });

  it('refuses something that is not a list, or an entry that is not an object', () => {
    expect(checkPurchases({}, 'refuse')).toEqual({ ok: false, error: 'Purchases are not a list.' });
    expect(checkPurchases([base, 'text'], 'refuse')).toEqual({ ok: false, error: 'Purchase 2: is not a purchase.' });
    expect(checkPurchases([null], 'refuse').ok).toBe(false);
    expect(checkPurchases([[]], 'refuse').ok).toBe(false);
  });

  it('refuses a repeated id', () => {
    expect(checkPurchases([base, extra, { ...extra, qty: 2 }], 'refuse')).toEqual({ ok: false, error: 'Purchase 3: id is used twice.' });
  });

  it.each(['__proto__', 'constructor', 'prototype'])('refuses a %s key inside an entry', (key) => {
    const entry = JSON.parse(JSON.stringify(base).replace('{', `{${JSON.stringify(key)}:{"x":1},`));
    expect(Object.getOwnPropertyNames(entry)).toContain(key);
    const r = checkPurchases([base, entry], 'refuse');
    expect(r).toEqual({ ok: false, error: `Purchase 2: has a "${key}" key, which is not allowed.` });
    expect(checkPurchases([base, entry], 'drop')).toEqual({ ok: true, purchases: [base], dropped: 1 });
  });

  it('drops bad entries in drop mode, warns, and keeps the order', () => {
    const r = checkPurchases([base, { ...base, id: 'bbbbbbbb', paid: -1 }, extra, { ...extra }], 'drop');
    expect(r).toEqual({ ok: true, purchases: [base, extra], dropped: 2 });
    expect(console.warn).toHaveBeenCalledTimes(2);
  });

  it('does not look the line or item up in a catalog', () => {
    const r = checkPurchases([{ ...base, line: 'a-part-nobody-sells', item: 'renamed-later' }], 'refuse');
    expect(r.ok).toBe(true);
  });

  it('drops by default', () => {
    expect(checkPurchases([base, 7])).toEqual({ ok: true, purchases: [base], dropped: 1 });
  });
});

describe('editing', () => {
  it('adds at the end, update keeps the place, remove takes one out', () => {
    const deps = ids();
    let s = ok(addPurchase(empty(), 'b1', draft(base), deps));
    s = ok(addPurchase(s, 'b1', draft(extra), deps));
    s = ok(addPurchase(s, 'b1', draft({ ...base, qty: 1 }), deps));
    expect(idsOf(forBuild(s, 'b1'))).toEqual(['p1000000', 'p2000000', 'p3000000']);

    const second = forBuild(s, 'b1')[1];
    s = ok(updatePurchase(s, 'b1', { ...second, paid: 99 }));
    expect(idsOf(forBuild(s, 'b1'))).toEqual(['p1000000', 'p2000000', 'p3000000']);
    expect(forBuild(s, 'b1')[1].paid).toBe(99);

    s = ok(removePurchase(s, 'b1', 'p1000000'));
    expect(idsOf(forBuild(s, 'b1'))).toEqual(['p2000000', 'p3000000']);
  });

  it('removes the key of a build when its last purchase goes', () => {
    const deps = ids();
    let s = ok(addPurchase(empty(), 'b1', draft(base), deps));
    s = ok(removePurchase(s, 'b1', 'p1000000'));
    expect(s).toEqual(empty());
  });

  it('does not change the store it is given', () => {
    const deps = ids();
    const s0 = ok(addPurchase(empty(), 'b1', draft(base), deps));
    const snapshot = JSON.stringify(s0);
    ok(addPurchase(s0, 'b1', draft(extra), deps));
    ok(addPurchase(s0, 'b2', draft(extra), deps));
    ok(updatePurchase(s0, 'b1', { ...forBuild(s0, 'b1')[0], paid: 1 }));
    ok(removePurchase(s0, 'b1', 'p1000000'));
    ok(setBuildPurchases(s0, 'b1', [extra]));
    ok(setBuildPurchases(s0, 'b3', [extra]));
    dropBuild(s0, 'b1');
    forBuild(s0, 'b1');
    forBuild(s0, 'nobody');
    expect(JSON.stringify(s0)).toBe(snapshot);
  });

  it('says not-found for an unknown purchase', () => {
    const s = ok(addPurchase(empty(), 'b1', draft(base), ids()));
    const u = updatePurchase(s, 'b1', { ...base, id: 'nope0000' });
    expect(u.ok === false && u.error.code).toBe('not-found');
    const r = removePurchase(s, 'b2', 'p1000000');
    expect(r.ok === false && r.error.code).toBe('not-found');
  });

  it('refuses a purchase that fails the checks', () => {
    const r = addPurchase(empty(), 'b1', { ...draft(base), paid: -5 }, ids());
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.code).toBe('invalid');
    const u = updatePurchase(ok(addPurchase(empty(), 'b1', draft(base), ids())), 'b1', { ...base, id: 'p1000000', qty: 0 });
    expect(u.ok).toBe(false);
  });

  it('refuses a build id that could change a prototype', () => {
    for (const id of ['__proto__', 'constructor', 'prototype', '']) {
      const r = addPurchase(empty(), id, draft(base), ids());
      expect(r.ok).toBe(false);
    }
    expect(forBuild(empty(), 'constructor')).toEqual([]);
    expect(forBuild(empty(), '__proto__')).toEqual([]);
  });

  it('refuses the 1,001st purchase with the typed error and the message', () => {
    const list = Array.from({ length: MAX_PURCHASES_PER_BUILD }, (_, i) => ({ ...extra, id: i.toString(36).padStart(8, '0') }));
    const s = ok(setBuildPurchases(empty(), 'b1', list));
    expect(forBuild(s, 'b1')).toHaveLength(1000);
    const r = addPurchase(s, 'b1', draft(extra), ids());
    expect(r).toEqual({ ok: false, error: { code: 'too-many', message: TOO_MANY } });
    // another build is not affected
    expect(addPurchase(s, 'b2', draft(extra), ids()).ok).toBe(true);

    const r2 = setBuildPurchases(s, 'b1', [...list, { ...extra, id: 'zzzzzzzz' }]);
    expect(r2).toEqual({ ok: false, error: { code: 'too-many', message: TOO_MANY } });
  });

  describe('the 1 MB limit', () => {
    /** The largest purchase there can be: about 525 bytes of JSON. */
    const worst = (i: number): Purchase => ({
      id: i.toString(36).padStart(8, '0'),
      line: 'l'.repeat(64),
      item: 'i'.repeat(64),
      name: 'n'.repeat(80),
      phase: 'furniture',
      qty: 100_000,
      paid: 1_000_000,
      store: 's'.repeat(40),
      date: '2026-12-03',
      note: 'z'.repeat(140),
    });
    const worstList = (n: number) => Array.from({ length: n }, (_, i) => worst(i));

    it('refuses to set a list that takes the key over 1 MB, and accepts one under it', () => {
      const s = ok(setBuildPurchases(empty(), 'b1', worstList(1000)));
      expect(storeBytes(s)).toBeLessThanOrEqual(MAX_PURCHASES_BYTES);
      const r = setBuildPurchases(s, 'b2', worstList(1000));
      expect(r.ok).toBe(false);
      if (!r.ok) {
        expect(r.error.code).toBe('too-big');
        expect(r.error.message).toBe(TOO_MANY);
      }
      expect(setBuildPurchases(s, 'b2', worstList(900)).ok).toBe(true);
    });

    it('refuses to add one more when the key is full', () => {
      const s = ok(setBuildPurchases(ok(setBuildPurchases(empty(), 'b1', worstList(1000))), 'b2', worstList(990)));
      // b2 grows one worst purchase at a time until the key is over 1 MB
      let cur = s;
      let refused: PurchasesResult | null = null;
      for (let i = 0; i < 10 && !refused; i++) {
        const r = addPurchase(cur, 'b2', draft(worst(0)), ids());
        if (r.ok) cur = r.store;
        else refused = r;
      }
      expect(refused).not.toBeNull();
      if (refused && !refused.ok) expect(refused.error).toMatchObject({ code: 'too-big', message: TOO_MANY });
      expect(storeBytes(cur)).toBeLessThanOrEqual(MAX_PURCHASES_BYTES);
    });

    it('savePurchases refuses a store over 1 MB and writes nothing', () => {
      const big: PurchasesStore = { v: 1, builds: { b1: worstList(1000), b2: worstList(1000), b3: worstList(1000) } };
      expect(storeBytes(big)).toBeGreaterThan(MAX_PURCHASES_BYTES);
      const storage = fakeStorage();
      expect(savePurchases(storage, big)).toBe(false);
      expect(storage.data).toEqual({});
    });
  });

  it('setBuildPurchases checks the list in refuse mode', () => {
    const r = setBuildPurchases(empty(), 'b1', [base, { ...base, id: 'bbbbbbbb', date: '2026-02-30' }]);
    expect(r).toEqual({
      ok: false,
      error: { code: 'invalid', message: 'Purchase 2: date must be a real date written YYYY-MM-DD.' },
    });
  });

  it('setBuildPurchases replaces the list, and an empty list removes the build', () => {
    let s = ok(setBuildPurchases(empty(), 'b1', [base, extra]));
    s = ok(setBuildPurchases(s, 'b2', [extra]));
    expect(idsOf(forBuild(s, 'b1'))).toEqual(['abcd1234', 'zz99zz99']);
    s = ok(setBuildPurchases(s, 'b1', []));
    expect(Object.keys(s.builds)).toEqual(['b2']);
  });

  it('dropBuild removes one build and keeps the others', () => {
    const s = ok(setBuildPurchases(ok(setBuildPurchases(empty(), 'b1', [base])), 'b2', [extra]));
    const d = dropBuild(s, 'b1');
    expect(d).toEqual({ v: 1, builds: { b2: [extra] } });
    expect(dropBuild(d, 'nobody')).toEqual(d);
  });

  it('forBuild gives an empty list for a build with none', () => {
    expect(forBuild(empty(), 'b1')).toEqual([]);
  });
});

describe('ids', () => {
  it('default ids are 8 base36 characters, and differ', () => {
    let s = empty();
    for (let i = 0; i < 50; i++) s = ok(addPurchase(s, 'b1', draft(extra)));
    const list = forBuild(s, 'b1');
    for (const p of list) expect(p.id).toMatch(/^[a-z0-9]{8}$/);
    expect(new Set(idsOf(list)).size).toBe(50);
  });

  it('tries again when the id is already in the build', () => {
    const seq = ['aaaaaaaa', 'aaaaaaaa', 'aaaaaaaa', 'bbbbbbbb'];
    const newId = () => seq.shift() as string;
    let s = ok(addPurchase(empty(), 'b1', draft(extra), { newId }));
    s = ok(addPurchase(s, 'b1', draft(extra), { newId }));
    expect(idsOf(forBuild(s, 'b1'))).toEqual(['aaaaaaaa', 'bbbbbbbb']);
  });

  it('ignores an id in the draft', () => {
    const s = ok(addPurchase(empty(), 'b1', { ...draft(extra), id: 'mine1234' } as Omit<Purchase, 'id'>, ids()));
    expect(idsOf(forBuild(s, 'b1'))).toEqual(['p1000000']);
  });
});

describe('purchases and the builds list', () => {
  let n = 0;
  const deps = () => ({ newId: () => `build${++n}` });
  const okBuilds = (r: BuildsResult): BuildsStore => {
    if (!r.ok) throw new Error(r.error.message);
    return r.store;
  };
  /** Two builds, b-one and b-two, with purchases on both. */
  const setup = () => {
    let builds: BuildsStore = { v: 1, active: '', builds: [] };
    builds = okBuilds(addBuild(builds, structuredClone(RECIPES[0]), { kind: 'sample' }, { newId: () => 'b-one' }));
    builds = okBuilds(addBuild(builds, structuredClone(RECIPES[0]), { kind: 'sample' }, { newId: () => 'b-two' }));
    const purchases: PurchasesStore = { v: 1, builds: { 'b-one': [base], 'b-two': [extra] } };
    return { builds, purchases };
  };

  it('delete then Undo keeps the purchases: the store is not touched by a delete', () => {
    const { builds, purchases } = setup();
    const r = removeForUndo(builds, 'b-one');
    if (!r.ok) throw new Error(r.error.message);
    const back = restoreRemoved(r.store, r.removed);
    expect(back.builds.some((b) => b.id === 'b-one')).toBe(true);
    expect(forBuild(purchases, 'b-one')).toEqual([base]);
  });

  it('a delete that stands drops that build only', () => {
    const { builds, purchases } = setup();
    const r = removeForUndo(builds, 'b-one');
    if (!r.ok) throw new Error(r.error.message);
    const next = keepAfterDelete(purchases, r.removed.build.id);
    expect(forBuild(next, 'b-one')).toEqual([]);
    expect(forBuild(next, 'b-two')).toEqual([extra]);
    expect(purchases.builds['b-one']).toEqual([base]); // the old store is unchanged
  });

  it('a build with no entry leaves the store as it is, so nothing is written', () => {
    const { purchases } = setup();
    expect(keepAfterDelete(purchases, 'nobody')).toBe(purchases);
  });

  it('a copy, a sample, a shared build and a new build all start with no purchases', () => {
    const { builds, purchases } = setup();
    const made = [
      okBuilds(addCopy(builds, 'b-one', deps())),
      okBuilds(addSample(builds, RECIPES[0], deps())),
      okBuilds(addShared(builds, structuredClone(RECIPES[0]), deps())),
      okBuilds(addNew(builds, RECIPES[0].van, RECIPES, deps())),
    ];
    for (const s of made) {
      expect(s.builds.length).toBe(3);
      expect(s.active).not.toBe('b-one');
      expect(s.active).not.toBe('b-two');
      expect(forBuild(purchases, s.active)).toEqual([]);
    }
  });

  it('while previewing, the list is empty, the same list every time, and nothing is written', () => {
    const { purchases } = setup();
    const setItem = vi.fn();
    const a = purchasesFor(purchases, 'b-one', true);
    const b = purchasesFor(purchases, 'b-two', true);
    expect(a).toEqual([]);
    expect(a).toBe(b);
    expect(purchasesFor(purchases, 'b-one', false)).toEqual([base]);
    expect(setItem).not.toHaveBeenCalled();
  });

  it('isPurchasesChange is true only for the purchases key on the same storage', () => {
    const storage = fakeStorage();
    expect(isPurchasesChange({ key: PURCHASES_KEY, storageArea: storage as unknown as Storage }, storage)).toBe(true);
    expect(isPurchasesChange({ key: PURCHASES_KEY, storageArea: fakeStorage() as unknown as Storage }, storage)).toBe(false);
    expect(isPurchasesChange({ key: 'camper-workbench.builds', storageArea: storage as unknown as Storage }, storage)).toBe(false);
    expect(isPurchasesChange({ key: null, storageArea: null }, storage)).toBe(false);
  });
});
