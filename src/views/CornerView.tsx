import { STOCK } from '../model/params';
import type { Geo } from '../model/derive';
import { fmtIn } from '../model/format';
import type { Box } from '../draw/Sheet';
import { Callouts, DimH, DimV, Line, Rect, ScaleCtx, Text, type Callout } from '../draw/prims';
import type { ViewProps } from './types';

const K = 0.13; // text scale for a close-up

export function cornerBounds(g: Geo): Box {
  const x0 = -(g.halfAt(g.p.bunkSleepDeck) + 10.5);
  const x1 = -(g.post.inner - 9);
  return { x: x0, y: -(g.zone.d0 + 8.5), w: x1 - x0, h: g.zone.d0 + 8.5 + 3 };
}

/** Smallest text in this view, in inches, after ScaleCtx: dimension text. Keep it in step with the smallest `Text` size. */
export const CORNER_MIN_TEXT = 1.5 * K;

/** Where the view opens on a phone: the post and guide angle at the rear corner. SVG coordinates. */
export function cornerFocus(g: Geo): { x: number; y: number } {
  return { x: -g.post.inner, y: -(g.zone.d0 + 3) };
}

/**
 * Close-up of the rear driver-side corner, cut horizontally at bunk height and seen from above.
 * The other three corners are mirror images.
 */
export function CornerView({ g, layers }: ViewProps) {
  const { zone, post, bunk } = g;
  const a = STOCK.angle;
  const r = STOCK.rail;
  const wall = -g.halfAt(g.p.bunkSleepDeck);
  const right = -(post.inner - 9);
  const top = zone.d0 + 8.5;
  const padW = post.inner - a.t - bunk.half;
  const padD = bunk.d0 - zone.d0 - a.t;

  const callouts: Callout[] = [
    { part: 'stretcher', text: 'Bunk rest below, 2x4', at: [-post.inner + 1.2, zone.d0 + 7.6] },
    { part: 'bunk-frame', text: 'Bunk frame, 1x4 end rail', at: [-bunk.half + r.t / 2, bunk.d0 + 5.6] },
    { part: 'post-rear', text: 'Post 2x4, plumb', at: [-post.outer + 0.5, zone.d0 + 2.9] },
    { part: 'glide', text: `Printed pad fills the ${fmtIn(post.inner - bunk.half)} gap`, at: [-post.inner + a.t + padW / 2, bunk.d0 + 1.9] },
    { part: 'guide', text: 'Angle: flat leg screwed to post', at: [-post.inner + a.t / 2, zone.d0 + 0.8] },
    { part: 'guide', text: 'Angle: free leg stops the bunk', at: [-post.inner + 0.7, zone.d0 + a.t / 2] },
  ];

  return (
    <ScaleCtx.Provider value={K}>
      <g>
        {/* finished wall and rear door line */}
        <Line pts={[[wall, 0], [wall, top]]} cls="shell" />
        <Line pts={[[wall, 0], [right, 0]]} cls="door" />

        {/* bunk rest, below the cut */}
        <Rect x={-post.inner} y={zone.d0} w={STOCK.stretcher.t} h={top - zone.d0} kind="hidden" part="stretcher" />

        {/* post */}
        <Rect x={-post.outer} y={post.rear.d0} w={STOCK.post.t} h={STOCK.post.w} kind="lumber" part="post-rear" />

        {/* bunk frame corner: end rail runs front to back, long rail runs side to side */}
        <Rect x={-bunk.half} y={bunk.d0} w={r.t} h={top - bunk.d0} kind="lumber" move part="bunk-frame" />
        <Rect x={-bunk.half + r.t} y={bunk.d0} w={right + bunk.half - r.t} h={r.t} kind="lumber" move part="bunk-frame" />

        {/* guide angle */}
        <Rect x={-post.inner} y={zone.d0} w={a.t} h={a.leg} kind="metal" part="guide" />
        <Rect x={-post.inner} y={zone.d0} w={a.leg} h={a.t} kind="metal" part="guide" />

        {/* glide pad: fills the side gap and the end gap */}
        <Rect x={-post.inner + a.t} y={bunk.d0} w={padW} h={3} kind="print" part="glide" />
        <Rect x={-bunk.half} y={zone.d0 + a.t} w={3} h={padD} kind="print" part="glide" />

        {layers.labels && (
          <>
            <Callouts items={callouts} x={wall - 0.5} side="left" gap={4.6} />
            <Text x={wall + 0.2} y={0.45} cls="note">finished wall</Text>
            <Text x={right - 0.3} y={-0.45} anchor="end" cls="note">rear door</Text>
            <Text x={right - 0.3} y={bunk.d0 + 3.4} anchor="end" cls="movenote">bunk, moves up and down</Text>
          </>
        )}

        {layers.dims && (
          <>
            <DimH x1={-post.outer} x2={-post.inner} y={post.rear.d1 + 0.9} from={post.rear.d1} label={fmtIn(STOCK.post.t)} />
            <DimV x={-post.outer - 0.5} y1={post.rear.d0} y2={post.rear.d1} label={fmtIn(STOCK.post.w)} left />
            <DimH x1={-post.inner} x2={-post.inner + a.leg} y={-1.3} from={zone.d0} above={false} label={`${fmtIn(a.leg)} leg`} />
            <DimV x={right - 4.5} y1={0} y2={zone.d0} label={`${fmtIn(zone.d0)} to door`} />
          </>
        )}
      </g>
    </ScaleCtx.Provider>
  );
}
