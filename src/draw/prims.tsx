import { createContext, useContext, type ReactNode } from 'react';
import { fmtIn } from '../model/format';

/**
 * Drawing primitives. All coordinates are in inches with the vertical axis pointing UP
 * (height above the floor, or depth forward of the rear doors). They flip to SVG's
 * y-down internally, so view code never deals with negative numbers.
 */

export const HoverCtx = createContext<{ hot: string | null; setHot: (id: string | null) => void }>({
  hot: null,
  setHot: () => {},
});

/** Multiplier for text, ticks and label offsets. A close-up view sets this small so labels fit the scale. */
export const ScaleCtx = createContext(1);

export type Kind =
  | 'lumber'
  | 'ply'
  | 'foam'
  | 'metal'
  | 'well'
  | 'insul'
  | 'drawer'
  | 'hidden'
  | 'ghost'
  | 'alt'
  | 'print';

const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

function usePart(part?: string) {
  const { hot, setHot } = useContext(HoverCtx);
  return {
    isHot: !!part && hot === part,
    handlers: part
      ? { onPointerEnter: () => setHot(part), onPointerLeave: () => setHot(null) }
      : {},
  };
}

/** Rectangle from its left edge and bottom edge. */
export function Rect(props: { x: number; y: number; w: number; h: number; kind: Kind; part?: string; move?: boolean }) {
  const { x, y, w, h, kind, part, move } = props;
  const { isHot, handlers } = usePart(part);
  if (w <= 0 || h <= 0) return null;
  return (
    <rect
      x={x}
      y={-(y + h)}
      width={w}
      height={h}
      className={cx('k', `k-${kind}`, move && 'k-move', isHot && 'hot')}
      {...handlers}
    />
  );
}

export function Dot(props: { x: number; y: number; r: number; kind: Kind; part?: string; move?: boolean }) {
  const { x, y, r, kind, part, move } = props;
  const { isHot, handlers } = usePart(part);
  return <circle cx={x} cy={-y} r={r} className={cx('k', `k-${kind}`, move && 'k-move', isHot && 'hot')} {...handlers} />;
}

/** Open polyline. `cls` picks the line style. */
export function Line({ pts, cls, part }: { pts: [number, number][]; cls: string; part?: string }) {
  const { isHot, handlers } = usePart(part);
  return (
    <polyline
      points={pts.map(([x, y]) => `${x},${-y}`).join(' ')}
      className={cx('ln', cls, isHot && 'hot')}
      {...handlers}
    />
  );
}

export function Text(props: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  anchor?: 'start' | 'middle' | 'end';
  cls?: string;
  rotate?: number;
}) {
  const { x, y, children, size = 1.7, anchor = 'start', cls, rotate } = props;
  const k = useContext(ScaleCtx);
  return (
    <text
      x={x}
      y={-y}
      fontSize={size * k}
      textAnchor={anchor}
      dominantBaseline="middle"
      className={cx('tx', cls)}
      transform={rotate ? `rotate(${rotate} ${x} ${-y})` : undefined}
    >
      {children}
    </text>
  );
}

const TICK0 = 0.7;

/** Horizontal dimension between x1 and x2, drawn at height y. Optional extension lines from `from`. */
export function DimH(props: { x1: number; x2: number; y: number; label?: string; from?: number; above?: boolean }) {
  const { x1, x2, y, label, from, above = true } = props;
  const k = useContext(ScaleCtx);
  const TICK = TICK0 * k;
  const text = label ?? fmtIn(Math.abs(x2 - x1));
  return (
    <g className="dim">
      {from !== undefined && (
        <>
          <Line pts={[[x1, from], [x1, y]]} cls="ext" />
          <Line pts={[[x2, from], [x2, y]]} cls="ext" />
        </>
      )}
      <Line pts={[[x1, y], [x2, y]]} cls="dimline" />
      <Line pts={[[x1 - TICK / 2, y - TICK / 2], [x1 + TICK / 2, y + TICK / 2]]} cls="tick" />
      <Line pts={[[x2 - TICK / 2, y - TICK / 2], [x2 + TICK / 2, y + TICK / 2]]} cls="tick" />
      <Text x={(x1 + x2) / 2} y={y + (above ? 1.4 : -1.4) * k} anchor="middle" size={1.5} cls="dimtext">
        {text}
      </Text>
    </g>
  );
}

/** Vertical dimension between y1 and y2, drawn at x. Label sits to the right unless `left`. */
export function DimV(props: { y1: number; y2: number; x: number; label?: string; left?: boolean }) {
  const { y1, y2, x, label, left } = props;
  const k = useContext(ScaleCtx);
  const TICK = TICK0 * k;
  const text = label ?? fmtIn(Math.abs(y2 - y1));
  return (
    <g className="dim">
      <Line pts={[[x, y1], [x, y2]]} cls="dimline" />
      <Line pts={[[x - TICK / 2, y1 - TICK / 2], [x + TICK / 2, y1 + TICK / 2]]} cls="tick" />
      <Line pts={[[x - TICK / 2, y2 - TICK / 2], [x + TICK / 2, y2 + TICK / 2]]} cls="tick" />
      <Text x={x + (left ? -1 : 1) * k} y={(y1 + y2) / 2} anchor={left ? 'end' : 'start'} size={1.5} cls="dimtext">
        {text}
      </Text>
    </g>
  );
}

/** Push values apart so neighbours are at least `gap` apart, staying above `lo`. */
export function spread(ys: number[], gap: number, lo = -Infinity): number[] {
  const order = ys.map((_, i) => i).sort((a, b) => ys[b] - ys[a]); // top first
  const out = [...ys];
  let prev = Infinity;
  for (const i of order) {
    out[i] = Math.min(ys[i], prev - gap);
    prev = out[i];
  }
  let next = -Infinity;
  for (const i of [...order].reverse()) {
    out[i] = Math.max(out[i], next === -Infinity ? lo : next + gap);
    next = out[i];
  }
  return out;
}

/** A ladder of level marks: tick at each height on the line x, label beside it. */
export function Levels({ x, items, gap = 2.6 }: { x: number; items: { h: number; label: string }[]; gap?: number }) {
  const ys = spread(items.map((i) => i.h), gap);
  const lo = Math.min(...items.map((i) => i.h));
  const hi = Math.max(...items.map((i) => i.h));
  return (
    <g className="dim">
      <Line pts={[[x, lo], [x, hi]]} cls="dimline" />
      {items.map((it, i) => (
        <g key={it.label}>
          <Line pts={[[x - 0.8, it.h], [x + 0.8, it.h]]} cls="tick" />
          <Line pts={[[x + 0.8, it.h], [x + 3, ys[i]], [x + 4, ys[i]]]} cls="ext" />
          <Text x={x + 4.6} y={ys[i]} size={1.5} cls="dimtext">
            {fmtIn(it.h)}
          </Text>
          <Text x={x + 11.6} y={ys[i]} size={1.5} cls="note">
            {it.label}
          </Text>
        </g>
      ))}
    </g>
  );
}

export interface Callout {
  part: string;
  text: string;
  at: [number, number];
}

/** Labels stacked in a margin column with straight leaders to their parts. Hover works both ways. */
export function Callouts({ items, x, side, gap = 3.2 }: { items: Callout[]; x: number; side: 'left' | 'right'; gap?: number }) {
  const { hot, setHot } = useContext(HoverCtx);
  const k = useContext(ScaleCtx);
  const ys = spread(items.map((i) => i.at[1]), gap * k);
  const s = side === 'left' ? -1 : 1;
  return (
    <g>
      {items.map((it, i) => {
        const isHot = hot === it.part;
        return (
          <g
            key={it.part + it.text}
            className={cx('callout', isHot && 'hot')}
            onPointerEnter={() => setHot(it.part)}
            onPointerLeave={() => setHot(null)}
          >
            <Line pts={[[x, ys[i]], [x - s * 1.5 * k, ys[i]], it.at]} cls="leader" />
            <circle cx={it.at[0]} cy={-it.at[1]} r={0.35 * k} className="leader-dot" />
            <Text x={x + s * 0.8 * k} y={ys[i]} anchor={side === 'left' ? 'end' : 'start'} cls="label">
              {it.text}
            </Text>
          </g>
        );
      })}
    </g>
  );
}
