// The wiring drawing (docs/specs/wiring-diagram.md §5–§8): `layoutWiring(wiringGraph(...))` as SVG at the top of
// the Wiring page. Each box, and each wire that has a card, is a link that opens that part of the cards.
// Lives in the Wiring page's lazy chunk; it never imports three.js.

import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import type { PowerPart } from '../engine/types';
import type { Branch, OneLine } from '../electrical/circuits';
import { branchStatus } from '../electrical/status';
import { BOX_PAD, MARK_W, layoutWiring, wiringGraph, type LBox, type LLine, type WNode, type WStatus } from '../electrical/diagram';
import { FUSE_BLOCK_ID, type PartTarget } from './OneLine';

const MARK: Record<WStatus, string> = { ok: '✓', warn: '▲', fail: '✕' };
const WORDS: Record<WStatus, string> = { ok: 'passes', warn: 'warning', fail: 'fails' };
// the line heights `layoutWiring` uses for the box height (diagram.ts keeps them private): 14 px label, 12 px sub
const LABEL_LH = 17;
const SUB_LH = 15;
const SUB_GAP = 2;
const DEFAULT_WIDTH = 358;

const num = (n: number) => String(Math.round(n * 10) / 10);

/**
 * Where a tap on a box or a wire goes. A source or charger goes to Charging, the fuse block to its list, the 120 V
 * panel to its section, any other part with a run to that card, and the rest to their own section. A wire without
 * a card is not a link (`null`).
 */
export function tapTarget(x: WNode | { run?: string }): PartTarget | null {
  if ('kind' in x) {
    if (x.kind === 'source' || x.kind === 'charger') return { section: 'charging', hashId: 'wiring-charging' };
    if (x.id === 'fuse-block') return { section: '12v', hashId: FUSE_BLOCK_ID, rows: true };
    if (x.id === 'ac-panel') return { section: '120v', hashId: 'wiring-120v', rows: true };
    // the runs of a load or an inverter are feeders, whose cards are in the 12 V section
    if (x.runs[0]) return { section: '12v', hashId: 'wiring-12v', run: x.runs[0] };
    return { section: x.section, hashId: `wiring-${x.section}` };
  }
  return x.run ? { section: '12v', hashId: 'wiring-12v', run: x.run } : null;
}

/** "2 warnings", "1 failure", "all pass" over the node's runs; a box with no run reads its own status. */
function statusWords(node: WNode, branches: Map<string, Branch>): string {
  const list = node.runs.map((id) => branches.get(id)).filter((b): b is Branch => !!b).map((b) => branchStatus(b).status);
  if (!list.length) return WORDS[node.status];
  const fail = list.filter((s) => s === 'fail').length;
  const warn = list.filter((s) => s === 'warn').length;
  const parts = [fail && `${fail} ${fail === 1 ? 'failure' : 'failures'}`, warn && `${warn} ${warn === 1 ? 'warning' : 'warnings'}`].filter(Boolean);
  return parts.length ? parts.join(', ') : 'all pass';
}

function Box({ box, name, onClick }: { box: LBox; name: string; onClick: (e: MouseEvent) => void }) {
  const contentH = box.label.length * LABEL_LH + box.sub.length * SUB_LH + (box.sub.length ? SUB_GAP : 0);
  const top = box.y + (box.h - contentH) / 2;
  const tx = box.x + BOX_PAD;
  const subTop = top + box.label.length * LABEL_LH + SUB_GAP;
  return (
    <a href="#wiring" data-node={box.id} aria-label={name} className={`wd-box wd-${box.status}${box.dashed ? ' wd-dashed' : ''}`} onClick={onClick}>
      <rect x={box.x} y={box.y} width={box.w} height={box.h} rx={8} />
      {box.label.map((line, i) => (
        <text key={`l${i}`} className="wd-label" x={tx} y={top + i * LABEL_LH + 13} fontSize={box.labelSize}>{line}</text>
      ))}
      {box.sub.map((line, i) => (
        <text key={`s${i}`} className="wd-sub" x={tx} y={subTop + i * SUB_LH + 11} fontSize={box.subSize}>{line}</text>
      ))}
      <text className="wd-mark" aria-hidden="true" x={box.x + box.w - BOX_PAD - MARK_W / 2} y={top + 13} textAnchor="middle" fontSize={box.labelSize}>{MARK[box.status]}</text>
    </a>
  );
}

const points = (l: LLine) => l.points.map((p) => p.join(',')).join(' ');

/**
 * The drawing. `onTap` gets where to go; the page opens it and counts it. The width follows the page column.
 * It starts at a phone's width so a render without a browser (the tests) still has boxes.
 */
export function WiringDiagram({ oneLine, power, onTap }: { oneLine: OneLine; power: PowerPart[]; onTap: (t: PartTarget) => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(DEFAULT_WIDTH);

  useEffect(() => {
    const el = wrap.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([entry]) => {
      const w = Math.floor(entry.contentRect.width);
      if (w > 0) setWidth((prev) => (prev === w ? prev : w));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const graph = useMemo(() => wiringGraph(oneLine, power), [oneLine, power]);
  const layout = useMemo(() => layoutWiring(graph, width), [graph, width]);
  const branches = useMemo(() => new Map([...oneLine.feeders, ...oneLine.dc, ...(oneLine.ac?.branches ?? [])].map((b) => [b.id, b])), [oneLine]);
  const nodes = useMemo(() => new Map(graph.nodes.map((n) => [n.id, n])), [graph]);

  if (!graph.nodes.length) return null;

  const tap = (t: PartTarget | null) => (e: MouseEvent) => {
    // the page address is the route: stay on #wiring and scroll instead
    e.preventDefault();
    if (t) onTap(t);
  };
  const wires = layout.lines.filter((l) => l.run);

  return (
    <div className="wd" ref={wrap}>
      <svg role="group" aria-labelledby="wd-title" width={layout.width} height={layout.height} viewBox={`0 0 ${layout.width} ${layout.height}`}>
        <title id="wd-title">{`Wiring diagram: ${layout.boxes.length} parts. The circuits are listed below.`}</title>
        {/* the 44 px tap areas first, so a box on top of one still gets its own tap */}
        {wires.map((l) => {
          const b = branches.get(l.run!);
          const name = b ? `Wire to ${b.label}, ${num(b.fuse)} A fuse, ${b.gauge}, ${WORDS[branchStatus(b).status]}` : `Wire ${l.run}`;
          return (
            <a key={`h${l.edge}`} href="#wiring" data-edge={l.run} aria-label={name} className="wd-wire" onClick={tap(tapTarget(l))}>
              <polyline className="wd-hit" points={points(l)} />
            </a>
          );
        })}
        {layout.lines.map((l) => (
          <polyline key={`w${l.edge}`} className={`wd-line wd-${l.status} wd-${l.system}`} points={points(l)} />
        ))}
        {layout.lines.map((l) => l.label && (
          <text key={`t${l.edge}`} className="wd-wlabel" x={l.label.x + 2} y={l.label.y + l.label.h - 3} fontSize={l.label.size}>{l.label.text}</text>
        ))}
        {layout.boxes.map((box) => {
          const node = nodes.get(box.id)!;
          const name = [node.label, node.sub, statusWords(node, branches)].filter(Boolean).join(', ');
          return <Box key={box.id} box={box} name={name} onClick={tap(tapTarget(node))} />;
        })}
      </svg>
    </div>
  );
}
