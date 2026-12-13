// The one-line diagram of docs/specs/wiring-and-safety.md §9 as HTML and CSS: a tree of the 12 V,
// Charging and 120 V parts, every circuit one tap-to-open row. Pure reading of `OneLine`; it never
// imports three.js and only the Wiring page imports it, so it stays in that page's lazy chunk.

import type { ReactNode } from 'react';
import { branchStatus, type BranchStatus } from '../electrical/status';
import type { Branch, Feed, OneLine as OneLineData } from '../electrical/circuits';

export type WiringSection = '12v' | 'charging' | '120v';

// the status moved to src/electrical/status.ts so the drawing shares it; the cards' tests still import it from here
export { branchStatus };

const FROM: Record<Branch['from'], string> = {
  'fuse-block': 'Fuse block',
  busbar: 'Busbar',
  'ac-panel': '120 V panel',
  ccp: 'Ford CCP2',
  pv: 'Solar panels',
};

const num = (n: number) => String(Math.round(n * 10) / 10);

/** The "Fuse block (N)" heading: the drawing's fuse block box scrolls to it. */
export const FUSE_BLOCK_ID = 'wiring-fuse-block';

/** Where a tap on the drawing goes: an element id, a card (`data-run`), and whether to open a row of the group. */
export interface PartTarget {
  section: WiringSection;
  hashId: string;
  run?: string;
  /** a group (the fuse block list, the 120 V section): open its worst row, or the first */
  rows?: boolean;
}

/**
 * Scrolls to a part of the cards and opens it, without touching the URL hash. A card opens itself; a group
 * opens its worst row (a failing one, then a warning, then the first). `doc` is a parameter so a test can pass a stub.
 */
export function openPart(target: PartTarget, doc: Document = document): void {
  const card = target.run ? doc.querySelector(`[data-run="${target.run}"]`) : null;
  const el = card ?? doc.getElementById(target.hashId) ?? doc.getElementById(`wiring-${target.section}`);
  if (!el) return;
  if (card) {
    if ('open' in card) (card as HTMLDetailsElement).open = true;
  } else if (target.rows) {
    // the fuse block heading has its rows in the list after it; the 120 V section holds its own
    const scope = el.querySelector('details') ? el : el.nextElementSibling;
    const row = scope?.querySelector('details.fail') ?? scope?.querySelector('details.warn') ?? scope?.querySelector('details');
    if (row && 'open' in row) (row as HTMLDetailsElement).open = true;
  }
  el.scrollIntoView({ block: 'start' });
}

const PIP: Record<BranchStatus['status'], { mark: string; text: string }> = {
  ok: { mark: '✓', text: 'passes' },
  warn: { mark: '▲', text: 'warning' },
  fail: { mark: '✕', text: 'fails' },
};

function Row({ b, onOpen }: { b: Branch; onOpen: () => void }) {
  const { status, reasons } = branchStatus(b);
  const pip = PIP[status];
  const unit = b.system === 'ac' ? 'breaker' : 'fuse';
  return (
    <li className="wrow">
      <details className={`wdet ${status}`} data-run={b.id} onToggle={(e) => { if ((e.currentTarget as HTMLDetailsElement).open) onOpen(); }}>
        <summary>
          <span className="wfuse">{num(b.fuse)} A</span>
          <span className="wname">{b.label}</span>
          <span className={`wpip ${status}`} role="img" aria-label={pip.text}>{pip.mark}</span>
          <span className="wsub muted small">
            {b.gauge} · {num(b.oneWayFt)} ft · {b.amps > 0 ? `${num(b.amps)} A` : 'draw not set'}
            {b.system !== 'pv' && ` · ${num(b.dropPct)}% drop`}
          </span>
          {reasons.map((r) => <span key={r} className={`wwhy small ${status}`}>{r}</span>)}
        </summary>
        <dl className="wmore small">
          <dt>Write on both ends</dt>
          <dd><code>{b.id}</code> {b.label}</dd>
          <dt>Runs</dt>
          <dd>{FROM[b.from]} to {b.label}</dd>
          <dt>Pulled in</dt>
          <dd><a href={`#build/${b.step}`}>step: {b.step}</a></dd>
          <dt>Draw</dt>
          <dd>{b.amps > 0 ? `${num(b.amps)} A` : 'not set'}, {b.ampsSource === 'spec' ? "from the maker's spec" : 'an estimate'}</dd>
          <dt>Limits</dt>
          <dd>
            {unit} at most {num(b.maxFuse)} A for {b.gauge}; {b.fuseFrom === 'maker' ? "the maker's size" : 'sized at 125% of the draw'}.
            {b.system !== 'pv' && ` Drop limit ${b.dropLimit}%, round trip.`}
          </dd>
        </dl>
      </details>
    </li>
  );
}

function Rows({ rows, onOpen }: { rows: Branch[]; onOpen: () => void }) {
  return <ul className="wtree">{rows.map((b) => <Row key={b.id} b={b} onOpen={onOpen} />)}</ul>;
}

function feedText(f: Feed): string {
  return [f.label, f.amps ? `${num(f.amps)} A` : '', f.fuse ? `${num(f.fuse)} A fuse` : '', f.where ?? '', f.page ? `(${f.page})` : '']
    .filter(Boolean)
    .join(' · ');
}

const SOURCE: Record<string, string> = {
  inverter: 'Inverter',
  'inverter-charger': 'Inverter-charger',
  shore: 'Shore power',
  none: 'No inverter or shore power',
};

function Box({ children }: { children: ReactNode }) {
  return <p className="wbox small">{children}</p>;
}

export function OneLineView({ oneLine, station, onOpen }: { oneLine: OneLineData; station?: string; onOpen: (s: WiringSection) => void }) {
  const { battery, charging, ac, notes } = oneLine;
  const feeds = [
    ['Alternator', charging.alternator],
    ['Solar', charging.solar],
    ['Shore', charging.shore],
  ] as const;
  const anyFeed = feeds.some(([, f]) => f);
  const has120 = !!ac && ac.branches.length > 0;
  return (
    <div className="wgrid">
      <div className="wcol">
        <section id="wiring-12v" className="wsec" aria-labelledby="wiring-12v-h">
          <h2 id="wiring-12v-h">12 V</h2>
          {battery && (
            <Box>
              <strong>{battery.label}</strong> · {num(battery.ah)} Ah · BMS {num(battery.bmsAmps)} A
              <br />
              Main fuse {num(battery.mainFuse)} A{battery.switch ? ' · battery switch' : ''}{battery.shunt ? ' · shunt' : ''}
            </Box>
          )}
          {!battery && station && <Box><strong>{station}</strong> · its 12 V output feeds the fuse block.</Box>}
          {notes.map((n) => <p key={n} className="muted small">{n}</p>)}
          {oneLine.feeders.length > 0 && <Rows rows={oneLine.feeders} onOpen={() => onOpen('12v')} />}
          {oneLine.dc.length > 0 && (
            <>
              <h3 id={FUSE_BLOCK_ID} className="wsub-h small muted">Fuse block ({oneLine.dc.length})</h3>
              <Rows rows={oneLine.dc} onOpen={() => onOpen('12v')} />
            </>
          )}
        </section>
      </div>
      <div className="wcol">
        <section id="wiring-charging" className="wsec" aria-labelledby="wiring-charging-h">
          <h2 id="wiring-charging-h">Charging</h2>
          {anyFeed ? (
            <ul className="wtree">
              {feeds.map(([name, f]) => f && (
                <li key={name} className="wrow wfeed"><strong>{name}</strong><span className="small"> {feedText(f)}</span></li>
              ))}
            </ul>
          ) : <p className="muted small">No charging source in this build.</p>}
        </section>
        {has120 && ac && (
          <section id="wiring-120v" className="wsec" aria-labelledby="wiring-120v-h">
            <h2 id="wiring-120v-h">120 V</h2>
            <Box>
              <strong>{SOURCE[ac.source]}</strong>
              {ac.source !== 'none' && (ac.panel ? ' → breaker panel' : ' · no breaker panel yet')}
              {ac.transfer === 'internal' && ' · transfer switch inside the inverter-charger'}
              {ac.transfer === 'separate' && ' · separate transfer switch'}
              {ac.source === 'none' && <><br />These circuits are spare until an inverter or shore power is added.</>}
            </Box>
            <Rows rows={ac.branches} onOpen={() => onOpen('120v')} />
          </section>
        )}
      </div>
    </div>
  );
}

/** Which sections the page has, for its segments. */
export function wiringSections(oneLine: OneLineData): WiringSection[] {
  return oneLine.ac && oneLine.ac.branches.length > 0 ? ['12v', 'charging', '120v'] : ['12v', 'charging'];
}

/**
 * No wiring to show: no feeders, no fuse block circuits and no 120 V branches. The battery is not part of the
 * test: `circuits` reads it from the power parts, so a build with a battery but no Electrical rough-in has one.
 */
export function isEmptyOneLine(oneLine: OneLineData): boolean {
  return !oneLine.feeders.length && !oneLine.dc.length && !oneLine.ac?.branches.length;
}
