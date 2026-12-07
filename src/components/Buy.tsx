import { useState } from 'react';
import { alternatives, type CatalogItem } from '../engine/catalog';
import type { PricedLine } from '../engine/compose';
import { usd } from '../model/format';
import type { LineSummary } from '../purchases/summary';
import { useMedia } from './useMedia';

const STORES: Record<string, string> = {
  'homedepot.com': 'Home Depot',
  'amazon.com': 'Amazon',
  'ebay.com': 'eBay',
  'walmart.com': 'Walmart',
  'westmarine.com': 'West Marine',
  'mcmaster.com': 'McMaster-Carr',
  'zoro.com': 'Zoro',
  'rockler.com': 'Rockler',
  'jbtools.com': 'JB Tools',
  'secondskinaudio.com': 'Second Skin',
  'pantherrvproducts.com': 'Panther RV',
  'vevor.com': 'Vevor',
  'monoprice.com': 'Monoprice',
  'powerwerx.com': 'Powerwerx',
  'bluesea.com': 'Blue Sea',
  'crutchfield.com': 'Crutchfield',
  'etrailer.com': 'etrailer',
  'delcity.net': 'Del City',
  'lifting.com': 'Lifting.com',
  'vanlifeoutfitters.com': 'Vanlife Outfitters',
  'havelockwool.com': 'Havelock Wool',
};

/** Where a link goes, in words: the store, and whether it is a product page or a search. */
export function store(url: string): { name: string; search: boolean } | null {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, '');
    const name = STORES[host] ?? host;
    const search = /\/s\/|\/s$|[?&](k|q|SearchText)=|\/search|\/browse\//i.test(u.pathname + u.search);
    return { name, search };
  } catch {
    return null;
  }
}

/** A button that opens the item's store page in a new tab. */
export function BuyButton({ item, compact = false }: { item?: CatalogItem; compact?: boolean }) {
  if (!item?.link) return null;
  const s = store(item.link);
  if (!s) return null;
  return (
    <a className={`buy${compact ? ' compact' : ''}`} href={item.link} target="_blank" rel="noopener noreferrer" title={item.link} data-item={item.id}>
      {s.search ? `Search ${s.name}` : s.name} <span aria-hidden="true">↗</span>
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

export function PriceStatus({ status, checked }: { status: string; checked?: string }) {
  const when = checked ? ` on ${checked}` : '';
  if (status.startsWith('verified')) return <span className="tag ok" title={`Read off the store page${when}`}>price checked</span>;
  if (status === 'listing') return <span className="tag ok" title={`From the store's listing${when}; can be off by 10 to 15% by store`}>store listing</span>;
  return <span className="tag est" title="A guess, not checked against a store yet">price estimate</span>;
}

/** Phone width: the same breakpoint the table cards use in styles.css. */
const PHONE = '(max-width: 640px)';

/**
 * The text of one swap option. Wide: "name · $price/unit". Phone: "$price · name", so the price
 * stays visible when the name is cut off by a narrow select.
 */
export function swapLabel(a: { name: string; price: number; unit: string }, isDefault: boolean, priceFirst: boolean): string {
  const tail = isDefault ? ' (default)' : '';
  return priceFirst ? `${usd(a.price)} · ${a.name}${tail}` : `${a.name} · ${usd(a.price)}/${a.unit}${tail}`;
}

/** Pick another item from the same group. Prices are per unit, so you can compare. */
export function SwapSelect({ line, onSwap }: { line: PricedLine; onSwap: (asked: string, to: string) => void }) {
  const phone = useMedia(PHONE);
  const alts = alternatives(line.asked);
  if (alts.length < 2) return null;
  return (
    <select className="swap" value={line.item} onChange={(e) => onSwap(line.asked, e.target.value)} aria-label={`Alternatives to ${line.name}`}>
      {alts.map((a) => (
        <option key={a.id} value={a.id}>
          {swapLabel(a, a.id === line.asked, phone)}
        </option>
      ))}
    </select>
  );
}

const qtyText = (x: number) => String(Math.round(x * 100) / 100);

/** The short tag of a line: "bought", "2 of 5" when part is bought, and nothing when none is. */
export function boughtTag(s?: Pick<LineSummary, 'status' | 'bought' | 'line'>): string {
  if (!s) return '';
  if (s.status === 'bought') return 'bought';
  if (s.status === 'part') return `${qtyText(s.bought)} of ${qtyText(s.line.qty)}`;
  return '';
}

/** One shopping line: name, what it is for, quantity, total, a button to the store, and alternatives. */
export function LineRow({
  line,
  share,
  onSwap,
  status,
}: {
  line: PricedLine;
  share?: string;
  onSwap?: (asked: string, to: string) => void;
  /** what was bought for this line, from `summarize` */
  status?: LineSummary;
}) {
  const c = line.catalog;
  const tag = boughtTag(status);
  return (
    <div className="lineitem">
      <div className="li-main">
        <span className="li-name">{line.name}</span>
        <span className="li-total mono">{usd(line.total)}</span>
      </div>
      <div className="li-sub muted">
        {share ?? `${line.qty} ${line.unit} × ${usd(line.price)}${line.for ? ` · ${line.for}` : ''}`}
        {line.later && ' · buy later'}
      </div>
      <div className="li-actions">
        <BuyButton item={c} compact />
        {c && <PriceStatus status={c.priceStatus} checked={c.checked} />}
        {tag && <span className={`tag ${status?.status === 'bought' ? 'bought' : 'part'}`}>{tag}</span>}
      </div>
      {onSwap && <SwapSelect line={line} onSwap={onSwap} />}
    </div>
  );
}

/** Mark a line bought, with what you paid. Writes data/purchases.csv through the dev server. */
export function PurchaseControl({ line }: { line: PricedLine }) {
  const bought = line.purchase?.status === 'bought';
  const [open, setOpen] = useState(false);
  const [paid, setPaid] = useState(String(line.purchase?.actual ?? line.total));
  const [err, setErr] = useState('');
  const send = async (status: 'bought' | 'planned') => {
    setErr('');
    try {
      const res = await fetch('/api/purchase', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id: line.item, status, actual: status === 'bought' && paid ? Number(paid) : null }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? res.statusText);
      setOpen(false);
    } catch (e) {
      setErr(`Not saved: ${(e as Error).message}. This only works under npm run dev.`);
    }
  };
  if (bought && !open)
    return (
      <span className="purchase">
        <span className="tag bought">bought{line.purchase?.actual != null ? ` ${usd(line.purchase.actual)}` : ''}</span>
        <button type="button" className="mini" onClick={() => send('planned')}>Undo</button>
      </span>
    );
  if (!open)
    return (
      <button type="button" className="mini" onClick={() => setOpen(true)}>
        Mark bought
      </button>
    );
  return (
    <form
      className="purchase"
      onSubmit={(e) => {
        e.preventDefault();
        void send('bought');
      }}
    >
      <label>
        Paid $<input type="number" min={0} step={0.01} value={paid} onChange={(e) => setPaid(e.target.value)} autoFocus />
      </label>
      <button type="submit" className="mini">Save</button>
      <button type="button" className="mini" onClick={() => setOpen(false)}>Cancel</button>
      {err && <span className="err">{err}</span>}
    </form>
  );
}
