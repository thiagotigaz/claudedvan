import { STOCK, STOVE } from '../model/params';
import type { Geo } from '../model/derive';
import { fmtIn } from '../model/format';
import type { Box } from '../draw/Sheet';
import { Callouts, DimH, DimV, Dot, Line, Rect, Text, type Callout } from '../draw/prims';
import type { ViewProps } from './types';

const AISLE = 20;
const LEFT = 42;
const RIGHT = 34;

/** How far the driver-side drawer is shown pulled into the aisle. */
const drawerOut = (g: Geo) => Math.min(g.drawers.len * 0.7, AISLE - 3);

export function planBounds(g: Geo): Box {
  const half = g.lower.half;
  const D = g.zone.d1 + AISLE;
  const below = g.slab.travel + 10;
  return { x: -(half + LEFT), y: -(D + 9), w: 2 * half + LEFT + RIGHT, h: D + 9 + below };
}

/** Smallest text in this view, in inches: dimension and level text. Keep it in step with the smallest `Text` size. */
export const PLAN_MIN_TEXT = 1.5;

/** Where the view opens on a phone: the middle of the bed zone, on the van's centre line. SVG coordinates. */
export function planFocus(g: Geo): { x: number; y: number } {
  return { x: 0, y: -((g.zone.d0 + g.zone.d1) / 2) };
}

/** Looking straight down with the roof off. Rear doors at the bottom, front of the van at the top. */
export function PlanView({ g, layers }: ViewProps) {
  const { p, zone, post, lower, drawers, slab, partition, bunk, well, lift } = g;
  const wLow = p.widthLow / 2;
  const D = zone.d1 + AISLE;
  const a = STOCK.angle;
  const out = drawerOut(g);

  /** The two legs of one guide angle. sx: -1 driver, 1 passenger. rear: at the rear post. */
  const angle = (sx: 1 | -1, rear: boolean) => {
    const edge = rear ? zone.d0 : zone.d1; // the outer edge of the post, where the free leg sits
    const flatX = sx < 0 ? -post.inner : post.inner - a.t;
    const freeX = sx < 0 ? -post.inner : post.inner - a.leg;
    return (
      <g key={`${sx}${rear}`}>
        <Rect x={flatX} y={rear ? edge : edge - a.leg} w={a.t} h={a.leg} kind="metal" part="guide" />
        <Rect x={freeX} y={rear ? edge : edge - a.t} w={a.leg} h={a.t} kind="metal" part="guide" />
      </g>
    );
  };

  /** Printed glide pad filling the gaps at one bunk corner. */
  const pad = (sx: 1 | -1, rear: boolean) => {
    const sideX = sx < 0 ? -post.inner + a.t : bunk.half;
    const endY = rear ? zone.d0 + a.t : bunk.d1;
    return (
      <g key={`${sx}${rear}`}>
        <Rect x={sideX} y={rear ? bunk.d0 : bunk.d1 - 3} w={post.inner - a.t - bunk.half} h={3} kind="print" part="glide" />
        <Rect x={sx < 0 ? -bunk.half : bunk.half - 3} y={endY} w={3} h={bunk.d0 - zone.d0 - a.t} kind="print" part="glide" />
      </g>
    );
  };

  const callouts: Callout[] = [
    { part: 'post-front', text: 'Front post 2x4', at: [-post.outer, post.front.d0 + 1.75] },
    ...(layers.lift ? [{ part: 'cleat', text: 'Cam cleat', at: [lift.cleat.x - 0.75, zone.d1 + 0.6] as [number, number] }] : []),
    ...(layers.lift ? [{ part: 'blocks', text: 'Ceiling block above', at: [lift.blocks[2].x, lift.blocks[2].d] as [number, number] }] : []),
    { part: 'well', text: 'Wheel well box', at: [-wLow + 2, (zone.d1 + Math.min(well.d1, D)) / 2] },
    { part: 'bunk-frame', text: 'Upper bunk outline', at: [-bunk.half, zone.d0 + p.zoneDepth * 0.48] },
    { part: 'flare', text: 'Flare into rib cavity', at: [-lower.half + 0.6, zone.d0 + p.zoneDepth * 0.34] },
    { part: 'bed-deck', text: 'Lower bed deck', at: [-lower.half + 5, zone.d0 + p.zoneDepth * 0.2] },
    { part: 'bed-beam', text: 'Beam under the deck', at: [-lower.half + 8, (lower.beams[1].d0 + lower.beams[1].d1) / 2] },
    { part: 'guide', text: 'Guide angle and glide pad', at: [-post.inner + 0.5, zone.d0 + 0.5] },
    { part: 'post-rear', text: 'Rear post 2x4', at: [-post.outer, post.rear.d0 + 1.75] },
    ...(layers.drawers
      ? ([
          { part: 'drawer', text: 'Drawer opens into aisle', at: [-drawers.innerW / 2, zone.d1 + out * 0.6] },
          { part: 'slab', text: 'Slab pulled out', at: [slab.x0, zone.d0 - slab.travel * 0.45] },
          { part: 'stove', text: 'Stove at the far end', at: [slab.x0 + 3, slab.d0 - slab.travel + 1.5 + STOVE.d / 2] },
        ] as Callout[])
      : []),
  ];

  return (
    <g>
      {/* ---- shell ---- */}
      <Line pts={[[-wLow, 0], [-wLow, D]]} cls="shell" />
      <Line pts={[[wLow, 0], [wLow, D]]} cls="shell" />
      <Line pts={[[-wLow, 0], [-p.doorOpening / 2, 0]]} cls="shell" />
      <Line pts={[[wLow, 0], [p.doorOpening / 2, 0]]} cls="shell" />
      <Line pts={[[-p.doorOpening / 2, 0], [p.doorOpening / 2, 0]]} cls="door" />
      <Line pts={[[-wLow, D], [wLow, D]]} cls="break" />
      {[-1, 1].map((s) => (
        <g key={s}>
          <Rect x={s < 0 ? -lower.half : wLow} y={zone.d0} w={p.flareDepth} h={p.zoneDepth} kind="insul" part="flare" />
          <Rect x={s < 0 ? -wLow : well.x0} y={well.d0} w={wLow - well.x0} h={Math.min(well.d1, D) - well.d0} kind="well" part="well" />
        </g>
      ))}

      {/* ---- pulled-out positions, drawn first so the bed covers whatever is still under it ---- */}
      {layers.drawers && (
        <>
          <Rect x={slab.x0} y={slab.d0 - slab.travel} w={slab.w} h={p.slabLength} kind="drawer" part="slab" />
          <Rect x={-drawers.innerW / 2 + 0.125} y={zone.d0 - slab.travel} w={drawers.innerW - 0.25} h={drawers.frontT} kind="ply" part="slab-fascia" />
          <Rect x={slab.x0 + 3} y={slab.d0 - slab.travel + 1.5} w={STOVE.w} h={STOVE.d} kind="metal" part="stove" />
          <Rect x={drawers.boxXs[0]} y={drawers.d0 + out} w={drawers.boxW} h={drawers.len} kind="drawer" part="drawer" />
          <Rect x={-drawers.innerW / 2} y={drawers.d1 + out} w={drawers.opening} h={drawers.frontT} kind="ply" part="drawer-front" />
        </>
      )}

      {/* ---- lower bed ---- */}
      {lower.deckPieces.map((dp, i) => (
        <Rect key={i} x={-lower.half} y={dp.d0} w={lower.length} h={dp.d1 - dp.d0} kind="ply" part="bed-deck" />
      ))}
      {lower.beams.map((bm, i) => (
        <Rect key={i} x={-lower.beamLen / 2} y={bm.d0} w={lower.beamLen} h={bm.d1 - bm.d0} kind="hidden" part="bed-beam" />
      ))}
      {[-1, 1].map((s) => (
        <Rect key={s} x={s < 0 ? -lower.ledger.x1 : lower.ledger.x0} y={lower.ledger.d0} w={STOCK.ledger.t} h={lower.ledger.d1 - lower.ledger.d0} kind="hidden" part="ledger" />
      ))}

      {/* ---- under the bed, home positions ---- */}
      {layers.drawers && (
        <>
          <Rect x={slab.x0} y={slab.d0} w={slab.w} h={p.slabLength} kind="hidden" part="slab" />
          <Rect x={-drawers.innerW / 2} y={partition.d0} w={drawers.innerW} h={partition.d1 - partition.d0} kind="hidden" part="partition" />
          <Rect x={drawers.dividerX} y={partition.d1} w={drawers.carcassT} h={drawers.d1 - partition.d1} kind="hidden" part="divider" />
          <Rect x={drawers.boxXs[1]} y={drawers.d0} w={drawers.boxW} h={drawers.len} kind="hidden" part="drawer" />
        </>
      )}

      {/* ---- posts and guides ---- */}
      {[-1, 1].map((s) => (
        <g key={s}>
          <Rect x={s < 0 ? -post.outer : post.inner} y={post.rear.d0} w={STOCK.post.t} h={STOCK.post.w} kind="lumber" part="post-rear" />
          <Rect x={s < 0 ? -post.outer : post.inner} y={post.front.d0} w={STOCK.post.t} h={STOCK.post.w} kind="lumber" part="post-front" />
        </g>
      ))}
      {angle(-1, true)}
      {angle(1, true)}
      {angle(-1, false)}
      {angle(1, false)}
      {pad(-1, true)}
      {pad(1, true)}
      {pad(-1, false)}
      {pad(1, false)}

      {/* ---- upper bunk: outline and frame members ---- */}
      <Rect x={-bunk.half} y={bunk.d0} w={bunk.length} h={bunk.depth} kind="ghost" part="bunk-frame" />
      <Rect x={-bunk.half + STOCK.rail.t} y={bunk.d0 + STOCK.rail.t} w={bunk.length - 2 * STOCK.rail.t} h={bunk.depth - 2 * STOCK.rail.t} kind="ghost" part="bunk-frame" />

      {/* ---- lift, on the ceiling ---- */}
      {layers.lift && (
        <>
          {lift.blocks.map((bl, i) => (
            <Line key={i} pts={[[bl.x, bl.d], [bl.x, lift.gather.d], [lift.gather.x, lift.gather.d]]} cls="rope" part="rope" />
          ))}
          <Line pts={[[lift.gather.x, lift.gather.d], [lift.cleat.x - 0.75, zone.d1 + 0.6]]} cls="rope" part="rope" />
          {lift.blocks.map((bl, i) => (
            <Dot key={i} x={bl.x} y={bl.d} r={0.9} kind="metal" move part="blocks" />
          ))}
          <Rect x={lift.cleat.x - 1.4} y={zone.d1} w={1.3} h={1.3} kind="metal" move part="cleat" />
        </>
      )}

      {/* ---- labels ---- */}
      {layers.labels && (
        <>
          <Callouts items={callouts} x={-(lower.half + 3)} side="left" />
          <Text x={lower.half + 6} y={-3.6} cls="note">rear doors</Text>
          <Text x={drawers.boxXs[1] + drawers.boxW / 2} y={zone.d1 + AISLE / 2} anchor="middle" cls="note">aisle, front of van</Text>
          <Text x={-(lower.half + 3)} y={D + 7} anchor="end" cls="note">driver side</Text>
          <Text x={lower.half + 3} y={D + 7} cls="note">passenger side</Text>
        </>
      )}

      {/* ---- dimensions ---- */}
      {layers.dims && (
        <>
          <DimH x1={-bunk.half} x2={bunk.half} y={D + 3} from={zone.d1} label={`upper bunk ${fmtIn(bunk.length)}`} />
          <DimH x1={-lower.half} x2={lower.half} y={-(slab.travel + 4)} from={0} above={false} label={`lower bed ${fmtIn(lower.length)}`} />
          <DimV x={lower.half + 5} y1={zone.d0} y2={zone.d1} label={`both beds ${fmtIn(p.zoneDepth)} deep`} />
          <DimV x={lower.half + 5} y1={0} y2={zone.d0} label={fmtIn(p.rearGap)} />
        </>
      )}
    </g>
  );
}
