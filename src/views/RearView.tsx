import { STOCK } from '../model/params';
import type { Geo } from '../model/derive';
import { fmtIn } from '../model/format';
import type { Box } from '../draw/Sheet';
import { Callouts, DimH, Dot, Levels, Line, Rect, Text, type Callout } from '../draw/prims';
import type { ViewProps } from './types';

const LEFT = 42;
const RIGHT = 44;

export function rearBounds(g: Geo): Box {
  const half = g.lower.half;
  return { x: -(half + LEFT), y: -(g.p.interiorHeight + 14), w: 2 * half + LEFT + RIGHT, h: g.p.interiorHeight + 14 + 20 };
}

/** Smallest text in this view, in inches: dimension and level text. Keep it in step with the smallest `Text` size. */
export const REAR_MIN_TEXT = 1.5;

/** Where the view opens on a phone: the middle of the van, halfway up. SVG coordinates. */
export function rearFocus(g: Geo): { x: number; y: number } {
  return { x: 0, y: -(g.p.interiorHeight / 2) };
}

/** Standing behind the van at the open rear doors, looking forward. Driver side on the left. */
export function RearView({ g, t, layers }: ViewProps) {
  const { p, post, lower, drawers, slab, shelf, bunk, stretcher, well, lift } = g;
  const H = p.interiorHeight;
  const wLow = p.widthLow / 2;
  const b = bunk.pos(t);
  const other = t < 0.5 ? bunk.raised : bunk.sleep;

  const profile = (side: 1 | -1): [number, number][] => {
    const pts: [number, number][] = [];
    for (let h = 0; h <= H; h += 1) pts.push([side * g.halfAt(h), h]);
    pts.push([side * g.halfAt(H), H]);
    return pts;
  };
  const blockX = bunk.half - 3;
  const cleatX = -(post.inner + STOCK.post.t / 2);

  const callouts: Callout[] = [
    ...(layers.lift ? [{ part: 'blocks', text: 'Ceiling block', at: [-blockX, lift.sheaveH] as [number, number] }] : []),
    { part: 'bunk-frame', text: 'Upper bunk, moves', at: [-bunk.half + 4, b.frameBottom + 1.75] },
    { part: 'guide', text: 'Guide rail on post', at: [-post.inner + 0.5, post.top - 2] },
    { part: 'stretcher', text: 'Bunk rest 2x4', at: [-post.inner + 0.75, stretcher.bottom + 1.75] },
    { part: 'post-rear', text: `Post, plumb, ${fmtIn(post.wallGapLow)} off wall`, at: [-post.outer, 44] },
    { part: 'flare', text: `Flare ${fmtIn(p.flareDepth)} into ribs`, at: [-lower.half + 0.6, lower.deckTop + 6] },
    { part: 'bed-deck', text: 'Deck, 3/4 ply', at: [-lower.half + 3, lower.beamTop + 0.4] },
    { part: 'bed-beam', text: 'Bed beam 2x4, wall to wall', at: [-28.5, lower.beamBottom + 1.75] },
    { part: 'ledger', text: 'Ledger 2x4, bolted to pillars', at: [-lower.half + 0.75, lower.ledger.bottom + 1.75] },
    ...(layers.drawers
      ? ([
          { part: 'shelf', text: 'Open shelf for pots', at: [-drawers.innerW / 2 + 4, (shelf.top + lower.beamBottom) / 2] },
          { part: 'slab-fascia', text: `Slab front, slab ${fmtIn(slab.w)} wide`, at: [-drawers.innerW / 2 + 4, slab.fasciaTop - 2] },
        ] as Callout[])
      : []),
    { part: 'well', text: 'Wheel well box', at: [-wLow + 1.5, 3] },
  ];

  return (
    <g>
      {/* ---- shell ---- */}
      <Line pts={profile(-1)} cls="shell" />
      <Line pts={profile(1)} cls="shell" />
      <Line pts={[[-wLow, 0], [wLow, 0]]} cls="shell" />
      <Line pts={[[-g.halfAt(H), H], [g.halfAt(H), H]]} cls="shell" />
      {[-1, 1].map((s) => (
        <g key={s}>
          <Rect x={s < 0 ? -wLow : well.x0} y={0} w={wLow - well.x0} h={well.h} kind="well" part="well" />
          <Rect x={s < 0 ? -lower.half : wLow} y={lower.flare.bottom} w={p.flareDepth} h={lower.flare.top - lower.flare.bottom} kind="insul" part="flare" />
          <Rect x={s < 0 ? -lower.ledger.x1 : lower.ledger.x0} y={lower.ledger.bottom} w={STOCK.ledger.t} h={STOCK.ledger.w} kind="lumber" part="ledger" />
        </g>
      ))}

      {/* ---- lower bed ---- */}
      <Rect x={-lower.beamLen / 2} y={lower.beamBottom} w={lower.beamLen} h={STOCK.beam.w} kind="lumber" part="bed-beam" />
      {layers.drawers && (
        <>
          <Rect x={drawers.sideXs[0]} y={0} w={drawers.carcassT} h={lower.beamBottom} kind="ply" part="carcass" />
          <Rect x={drawers.sideXs[1]} y={0} w={drawers.carcassT} h={lower.beamBottom} kind="ply" part="carcass" />
          <Rect x={-drawers.innerW / 2} y={shelf.top} w={drawers.innerW} h={lower.beamBottom - shelf.top} kind="hidden" part="partition" />
          <Rect x={-drawers.innerW / 2} y={shelf.bottom} w={drawers.innerW} h={shelf.top - shelf.bottom} kind="ply" part="shelf" />
          <Rect x={-drawers.innerW / 2 + 0.125} y={slab.fasciaBottom} w={drawers.innerW - 0.25} h={slab.fasciaTop - slab.fasciaBottom} kind="drawer" part="slab-fascia" />
        </>
      )}
      <Rect x={-lower.half} y={lower.beamTop} w={lower.length} h={STOCK.deck.t} kind="ply" part="bed-deck" />
      {layers.mattress && (
        <Rect x={-lower.half} y={lower.deckTop} w={lower.length} h={p.lowerMattress} kind="foam" part="lower-mattress" />
      )}

      {/* ---- posts, rests ---- */}
      {[-1, 1].map((s) => (
        <g key={s}>
          <Rect x={s < 0 ? -post.outer : post.inner} y={post.rear.base} w={STOCK.post.t} h={post.top - post.rear.base} kind="lumber" part="post-rear" />
          <Rect x={s < 0 ? -post.inner : post.inner - STOCK.stretcher.t} y={stretcher.bottom} w={STOCK.stretcher.t} h={STOCK.stretcher.w} kind="lumber" part="stretcher" />
          <Dot x={s * (post.inner + STOCK.post.t / 2)} y={g.pegH} r={0.45} kind="metal" part="pegs" />
        </g>
      ))}

      {/* ---- upper bunk ---- */}
      {layers.ghost && (
        <Rect x={-bunk.half} y={other.frameBottom} w={bunk.length} h={other.mattressTop - other.frameBottom} kind="ghost" />
      )}
      <Rect x={-bunk.half} y={b.frameBottom} w={bunk.length} h={STOCK.rail.w} kind="lumber" move part="bunk-frame" />
      <Rect x={-bunk.half} y={b.frameTop} w={bunk.length} h={STOCK.bunkDeck.t} kind="ply" move part="bunk-deck" />
      {layers.mattress && (
        <Rect x={-bunk.half} y={b.deckTop} w={bunk.length} h={p.bunkMattress} kind="foam" move part="bunk-mattress" />
      )}

      {/* ---- guide rails: free leg of the angle, face-on, nearest the viewer ---- */}
      {[-1, 1].map((s) => (
        <Rect key={s} x={s < 0 ? -post.inner : post.inner - STOCK.angle.leg} y={stretcher.top} w={STOCK.angle.leg} h={post.top - stretcher.top} kind="metal" part="guide" />
      ))}

      {/* ---- lift ---- */}
      {layers.lift && (
        <>
          <Line pts={[[-blockX, b.frameTop], [-blockX, lift.sheaveH]]} cls="rope" part="rope" />
          <Line pts={[[blockX, b.frameTop], [blockX, lift.sheaveH]]} cls="rope" part="rope" />
          <Line pts={[[blockX, lift.sheaveH + 0.8], [cleatX, lift.sheaveH + 0.8], [cleatX, lift.cleat.h]]} cls="rope" part="rope" />
          <Dot x={-blockX} y={lift.sheaveH} r={0.9} kind="metal" move part="blocks" />
          <Dot x={blockX} y={lift.sheaveH} r={0.9} kind="metal" move part="blocks" />
          <Rect x={cleatX - 0.65} y={lift.cleat.h - 1.5} w={1.3} h={3} kind="metal" move part="cleat" />
        </>
      )}

      {/* ---- labels ---- */}
      {layers.labels && (
        <>
          <Callouts items={callouts} x={-(lower.half + 3)} side="left" />
          <Text x={-(lower.half + 3)} y={H + 11} anchor="end" cls="note">driver side</Text>
          <Text x={lower.half + 3} y={H + 11} cls="note">passenger side</Text>
        </>
      )}

      {/* ---- dimensions ---- */}
      {layers.dims && (
        <>
          <Levels
            x={lower.half + 4}
            items={[
              { h: 0, label: 'floor' },
              { h: lower.deckTop, label: 'lower deck' },
              { h: lower.mattressTop, label: 'lower mattress' },
              { h: stretcher.top, label: 'bunk rest' },
              { h: b.deckTop, label: 'bunk deck' },
              { h: b.mattressTop, label: 'bunk mattress' },
              { h: post.top, label: 'post top' },
              { h: H, label: 'ceiling' },
            ]}
          />
          <DimH x1={-bunk.half} x2={bunk.half} y={H + 4} from={H + 0.5} label={`upper bunk ${fmtIn(bunk.length)}`} />
          <DimH x1={-lower.half} x2={lower.half} y={-5} from={0} above={false} label={`lower bed ${fmtIn(lower.length)}`} />
          <DimH x1={-well.x0} x2={well.x0} y={-11} from={0} above={false} label={`between wells ${fmtIn(p.betweenWells)}`} />
        </>
      )}
    </g>
  );
}
