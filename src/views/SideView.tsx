import { STOCK, STOVE } from '../model/params';
import type { Geo } from '../model/derive';
import { fmtIn } from '../model/format';
import type { Box } from '../draw/Sheet';
import { Callouts, DimH, DimV, Dot, Levels, Line, Rect, Text, type Callout } from '../draw/prims';
import type { ViewProps } from './types';

const AISLE = 24; // how much of the aisle to draw past the front posts
const LEFT = 40;
const RIGHT = 44;

export function sideBounds(g: Geo): Box {
  const D = g.zone.d1 + AISLE;
  return { x: -LEFT, y: -(g.p.interiorHeight + 6), w: LEFT + D + RIGHT, h: g.p.interiorHeight + 6 + 16 };
}

/** Smallest text in this view, in inches: the stove label. Keep it in step with the smallest `Text` size. */
export const SIDE_MIN_TEXT = 1.3;

/** Where the view opens on a phone: the middle of the bed zone, halfway up. SVG coordinates. */
export function sideFocus(g: Geo): { x: number; y: number } {
  return { x: (g.zone.d0 + g.zone.d1) / 2, y: -(g.p.interiorHeight / 2) };
}

/** Standing inside the van, facing the driver-side wall. Rear doors on the left, front of the van to the right. */
export function SideView({ g, t, layers }: ViewProps) {
  const { p, zone, post, lower, drawers, slab, shelf, partition, bunk, stretcher, well, lift } = g;
  const H = p.interiorHeight;
  const D = zone.d1 + AISLE;
  const b = bunk.pos(t);
  const other = t < 0.5 ? bunk.raised : bunk.sleep;
  const ropeX = zone.d1 + 0.7;
  const rearBlock = lift.blocks[0].d;
  const frontBlock = lift.blocks[2].d;

  const allCallouts: Callout[] = [
    { part: 'blocks', text: 'Ceiling block and lift line', at: [rearBlock, lift.sheaveH] },
    { part: 'bunk-mattress', text: `Bunk mattress ${fmtIn(p.bunkMattress)}`, at: [bunk.d0, b.deckTop + p.bunkMattress / 2] },
    { part: 'bunk-frame', text: 'Bunk frame 1x4, 1/2 ply deck', at: [bunk.d0, b.frameBottom + 1.75] },
    { part: 'guide', text: 'Guide rail, alu angle', at: [zone.d0, (stretcher.top + post.top) / 2 + 3] },
    { part: 'stretcher', text: 'Bunk rest, 2x4 on edge', at: [zone.d0 + 5.5, stretcher.bottom + 1.75] },
    { part: 'post-rear', text: 'Rear post 2x4', at: [post.rear.d0 + 1.75, (lower.mattressTop + stretcher.bottom) / 2] },
    { part: 'lower-mattress', text: `Mattress ${fmtIn(p.lowerMattress)}`, at: [zone.d0, lower.deckTop + p.lowerMattress / 2] },
    { part: 'bed-deck', text: 'Deck, 3/4 ply', at: [zone.d0, lower.beamTop + 0.4] },
    { part: 'bed-beam', text: 'Bed beam 2x4, across the van', at: [lower.beams[0].d0 + 0.75, lower.beamBottom + 1.75] },
    { part: 'ledger', text: 'Wall ledger 2x4, bolted to pillars', at: [zone.d0 + 12, lower.ledger.bottom + 1.75] },
  ];
  const callouts = allCallouts.filter((c) => layers.lift || c.part !== 'blocks');

  return (
    <g>
      {/* ---- shell ---- */}
      <Line pts={[[0, 0], [D, 0]]} cls="shell" />
      <Line pts={[[0, H], [D, H]]} cls="shell" />
      <Line pts={[[0, 0], [0, H]]} cls="door" />
      <Line pts={[[D, 0], [D, H]]} cls="break" />
      <Rect x={well.d0} y={0} w={Math.min(well.d1, D) - well.d0} h={well.h} kind="well" part="well" />

      {/* ---- ledger on the far wall, under the beam ends ---- */}
      <Rect x={zone.d0} y={lower.ledger.bottom} w={p.zoneDepth} h={STOCK.ledger.w} kind="lumber" part="ledger" />

      {/* ---- posts on the far wall ---- */}
      <Rect x={post.rear.d0} y={post.rear.base} w={STOCK.post.w} h={post.top - post.rear.base} kind="lumber" part="post-rear" />
      <Rect x={post.front.d0} y={post.front.base} w={STOCK.post.w} h={post.top - post.front.base} kind="lumber" part="post-front" />
      <Dot x={post.rear.d0 + 1.75} y={g.pegH} r={0.45} kind="metal" part="pegs" />
      <Dot x={post.front.d0 + 1.75} y={g.pegH} r={0.45} kind="metal" part="pegs" />

      {/* ---- lower bed ---- */}
      {layers.drawers && (
        <>
          {/* front bay: a drawer that opens into the aisle, or a door where this side is a cupboard (the view faces the driver side) */}
          {!drawers.cupboard[0] && <Rect x={drawers.d0} y={drawers.boxBottom} w={drawers.len} h={drawers.boxH} kind="drawer" part="drawer" />}
          <Rect
            x={drawers.d1} y={0.25} w={drawers.frontT} h={lower.beamBottom - 0.5} kind="ply"
            part={drawers.cupboard[0] ? (p.powerCupboard > 0 ? 'cupboard-door' : 'aisle-cupboard-door') : 'drawer-front'}
          />
          <Rect x={partition.d0} y={0} w={partition.d1 - partition.d0} h={lower.beamBottom} kind="ply" part="partition" />
          {/* rear bay: slab with the stove stowed on it, fixed shelf above */}
          <Rect x={shelf.d0} y={shelf.bottom} w={shelf.d1 - shelf.d0} h={shelf.top - shelf.bottom} kind="ply" part="shelf" />
          <Rect x={slab.d0} y={slab.bottom} w={p.slabLength} h={slab.top - slab.bottom} kind="ply" part="slab" />
          <Rect x={zone.d0} y={slab.fasciaBottom} w={drawers.frontT} h={slab.fasciaTop - slab.fasciaBottom} kind="ply" part="slab-fascia" />
          <Rect x={slab.d0 + 1.5} y={slab.top} w={STOVE.d} h={STOVE.h} kind="metal" part="stove" />
          {/* the same slab pulled out through the rear doors */}
          <Rect x={slab.d0 - slab.travel} y={slab.bottom} w={p.slabLength} h={slab.top - slab.bottom} kind="alt" part="slab" />
          <Rect x={zone.d0 - slab.travel} y={slab.fasciaBottom} w={drawers.frontT} h={slab.fasciaTop - slab.fasciaBottom} kind="alt" part="slab-fascia" />
          <Rect x={slab.d0 - slab.travel + 1.5} y={slab.top} w={STOVE.d} h={STOVE.h} kind="alt" part="stove" />
        </>
      )}
      {lower.beams.map((bm, i) => (
        <Rect key={i} x={bm.d0} y={lower.beamBottom} w={bm.d1 - bm.d0} h={STOCK.beam.w} kind="lumber" part="bed-beam" />
      ))}
      <Rect x={zone.d0} y={lower.beamTop} w={p.zoneDepth} h={STOCK.deck.t} kind="ply" part="bed-deck" />
      {layers.mattress && (
        <Rect x={zone.d0} y={lower.deckTop} w={lower.depth} h={p.lowerMattress} kind="foam" part="lower-mattress" />
      )}

      {/* ---- bunk rest ---- */}
      <Rect x={zone.d0} y={stretcher.bottom} w={p.zoneDepth} h={STOCK.stretcher.w} kind="lumber" part="stretcher" />

      {/* ---- guide rails: the free leg of each angle, seen edge-on ---- */}
      <Rect x={zone.d0} y={stretcher.top} w={STOCK.angle.t} h={post.top - stretcher.top} kind="metal" part="guide" />
      <Rect x={zone.d1 - STOCK.angle.t} y={stretcher.top} w={STOCK.angle.t} h={post.top - stretcher.top} kind="metal" part="guide" />

      {/* ---- upper bunk ---- */}
      {layers.ghost && (
        <Rect x={bunk.d0} y={other.frameBottom} w={bunk.depth} h={other.mattressTop - other.frameBottom} kind="ghost" />
      )}
      <Rect x={bunk.d0} y={b.frameBottom} w={bunk.depth} h={STOCK.rail.w} kind="lumber" move part="bunk-frame" />
      <Rect x={bunk.d0} y={b.frameTop} w={bunk.depth} h={STOCK.bunkDeck.t} kind="ply" move part="bunk-deck" />
      {layers.mattress && (
        <Rect x={bunk.d0} y={b.deckTop} w={bunk.depth} h={p.bunkMattress} kind="foam" move part="bunk-mattress" />
      )}

      {/* ---- lift ---- */}
      {layers.lift && (
        <>
          <Line pts={[[rearBlock, b.frameTop], [rearBlock, lift.sheaveH]]} cls="rope" part="rope" />
          <Line pts={[[frontBlock, b.frameTop], [frontBlock, lift.sheaveH]]} cls="rope" part="rope" />
          <Line pts={[[rearBlock, lift.sheaveH + 0.8], [ropeX, lift.sheaveH + 0.8], [ropeX, lift.cleat.h]]} cls="rope" part="rope" />
          <Dot x={rearBlock} y={lift.sheaveH} r={0.9} kind="metal" move part="blocks" />
          <Dot x={frontBlock} y={lift.sheaveH} r={0.9} kind="metal" move part="blocks" />
          <Rect x={zone.d1} y={lift.cleat.h - 1.5} w={1.3} h={3} kind="metal" move part="cleat" />
        </>
      )}

      {/* ---- labels ---- */}
      {layers.labels && (
        <>
          <Callouts items={callouts} x={-3} side="left" />
          <Text x={zone.d1 + 3} y={(stretcher.top + post.top) / 2 - 2} cls="label">Front post 2x4</Text>
          {layers.lift && <Text x={zone.d1 + 3} y={lift.cleat.h} cls="label">Cam cleat, one pull</Text>}
          <Text x={Math.min(well.d1, D) + 1.5} y={well.h / 2} cls="label">Wheel well</Text>
          {layers.ghost && (
            <Text x={zone.d0 + p.zoneDepth * 0.2} y={(other.frameBottom + other.mattressTop) / 2} anchor="middle" size={1.4} cls="movenote">
              {t < 0.5 ? 'raised' : 'sleep'}
            </Text>
          )}
          <Text x={zone.d1 + AISLE / 2} y={H / 2 - 4} anchor="middle" cls="note">aisle</Text>
          {layers.drawers && (
            <>
              <Text x={slab.d0 - slab.travel / 2} y={slab.fasciaTop + 2.4} anchor="middle" cls="label">
                Slab pulls out {fmtIn(slab.travel)}
              </Text>
              <Text x={(shelf.d0 + shelf.d1) / 2} y={(shelf.top + lower.ledger.bottom) / 2} anchor="middle" size={1.4} cls="note">open shelf, from rear</Text>
              <Text x={slab.d0 + 1.5 + STOVE.d + 1} y={slab.top + STOVE.h / 2} size={1.3} cls="note">stove</Text>
              <Text x={(drawers.d0 + drawers.d1) / 2} y={drawers.boxBottom + drawers.boxH / 2 + 1.2} anchor="middle" size={1.4} cls="note">{drawers.cupboard[0] ? 'cupboard door' : 'drawer'}</Text>
              <Text x={(drawers.d0 + drawers.d1) / 2} y={drawers.boxBottom + drawers.boxH / 2 - 1.2} anchor="middle" size={1.4} cls="note">{drawers.cupboard[0] ? 'hinged, opens to aisle →' : 'opens to aisle →'}</Text>
            </>
          )}
          <Text x={-1.6} y={(lower.mattressTop + stretcher.bottom) / 2 + 6.5} anchor="middle" cls="note" rotate={-90}>rear door</Text>
        </>
      )}

      {/* ---- dimensions ---- */}
      {layers.dims && (
        <>
          <Levels
            x={D + 3}
            items={[
              { h: 0, label: 'floor' },
              ...(layers.drawers ? [{ h: slab.top, label: 'slab' }, { h: shelf.top, label: 'rear shelf' }] : []),
              { h: lower.deckTop, label: 'lower deck' },
              { h: lower.mattressTop, label: 'lower mattress' },
              { h: stretcher.top, label: 'bunk rest' },
              { h: b.deckTop, label: 'bunk deck' },
              { h: b.mattressTop, label: 'bunk mattress' },
              { h: post.top, label: 'post top' },
              { h: H, label: 'ceiling' },
            ]}
          />
          <DimV x={zone.d0 + p.zoneDepth * 0.42} y1={lower.mattressTop} y2={b.frameBottom} label={`${fmtIn(b.frameBottom - lower.mattressTop)} clear`} />
          {H - b.mattressTop > 4 && (
            <DimV x={zone.d0 + p.zoneDepth * 0.7} y1={b.mattressTop} y2={H} label={`${fmtIn(H - b.mattressTop)}`} />
          )}
          <DimH x1={zone.d0} x2={zone.d1} y={-5} from={0} above={false} label={`bed zone ${fmtIn(p.zoneDepth)}`} />
          <DimH x1={0} x2={well.d0} y={-11} from={0} above={false} label={`well starts ${fmtIn(well.d0)}`} />
        </>
      )}
    </g>
  );
}
