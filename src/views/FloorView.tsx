import type { Geo } from '../model/derive';
import { fmtIn } from '../model/format';
import type { Box } from '../draw/Sheet';
import { Callouts, Dot, Line, Rect, ScaleCtx, Text, type Callout } from '../draw/prims';
import type { ViewProps } from './types';

const K = 0.075; // text scale for a close-up this tight
const W = 7; // inches of floor shown, measured in from the wall
const VALLEY = 2.4; // width of a valley between ribs (drawing only)
const RIB = 1.4; // width of a rib top (drawing only)
const SLOPE = 0.25;
const SEAM = 3.35; // where two plywood sheets meet, over a rib

export function floorBounds(g: Geo): Box {
  return { x: -2.5, y: -(g.floor.top + 1.3), w: 2.5 + W + 3.1, h: g.floor.top + 1.3 + 1.1 };
}

/** Smallest text in this view, in inches, after ScaleCtx. Every `Text` here is the default 1.7 × K, so 1.5 × K is a safe floor. Keep it at or below the smallest `Text` size. */
export const FLOOR_MIN_TEXT = 1.5 * K;

/** Where the view opens on a phone: the middle of the drawing. SVG coordinates. */
export function floorFocus(g: Geo): { x: number; y: number } {
  const b = floorBounds(g);
  return { x: b.x + b.w / 2, y: b.y + b.h / 2 };
}

/** Cut through the finished floor beside a wall, looking along the length of the van. */
export function FloorView({ g, layers }: ViewProps) {
  const { p, floor } = g;
  const gap = p.floorGap;

  // corrugated steel: valley, slope up, rib top, slope down, repeat
  const steel: [number, number][] = [[0, 0]];
  const valleys: [number, number][] = [];
  let x = 0;
  while (x < W) {
    const v0 = x;
    const v1 = Math.min(W, x + VALLEY);
    valleys.push([v0, v1]);
    steel.push([v1, 0]);
    if (v1 >= W) break;
    steel.push([Math.min(W, v1 + SLOPE), floor.rib]);
    steel.push([Math.min(W, v1 + SLOPE + RIB), floor.rib]);
    if (v1 + SLOPE + RIB >= W) break;
    steel.push([Math.min(W, v1 + SLOPE + RIB + SLOPE), 0]);
    x = v1 + SLOPE + RIB + SLOPE;
  }

  const right: Callout[] = [
    { part: 'floor-vinyl', text: `Vinyl, glued down, ${fmtIn(p.floorVinyl)}`, at: [W, floor.plyTop + p.floorVinyl / 2] },
    { part: 'floor-ply', text: `Plywood ${fmtIn(p.floorPly)}`, at: [W, floor.foamTop + p.floorPly / 2] },
    { part: 'floor-foam', text: `Foam board ${fmtIn(p.floorFoam)}`, at: [W, floor.rib + p.floorFoam / 2] },
    { part: 'floor-strip', text: 'Foam strips fill the valleys', at: [valleys[valleys.length - 1][0] + 1.2, floor.rib / 2] },
    { part: 'floor-steel', text: `Van floor, steel, ribs ${fmtIn(floor.rib)} high`, at: [W - 0.25, floor.rib] },
  ];
  const left: Callout[] = [
    { part: 'floor-gap', text: `${fmtIn(gap)} gap with foam rod`, at: [gap / 2, floor.foamTop + p.floorPly / 2] },
    { part: 'floor-wall', text: 'Van wall', at: [0, floor.top + 0.45] },
    { part: 'floor-deadener', text: 'Butyl deadener patch', at: [0.5, 0.04] },
  ];

  return (
    <ScaleCtx.Provider value={K}>
      <g>
        {/* foam strips in the valleys, flush with the rib tops */}
        {valleys.map(([a, b], i) => (
          <Rect key={i} x={a + (i === 0 ? gap : 0.08)} y={0} w={b - a - (i === 0 ? gap : 0.08) - 0.04} h={floor.rib} kind="insul" part="floor-strip" />
        ))}
        {/* deadener patch on the steel, under the first strip */}
        <Rect x={gap} y={0} w={1.6} h={0.07} kind="metal" part="floor-deadener" />

        {/* foam board */}
        <Rect x={gap} y={floor.rib} w={W - gap} h={p.floorFoam} kind="insul" part="floor-foam" />

        {/* plywood, two sheets meeting at a splined seam */}
        <Rect x={gap} y={floor.foamTop} w={SEAM - gap} h={p.floorPly} kind="ply" part="floor-ply" />
        <Rect x={SEAM} y={floor.foamTop} w={W - SEAM} h={p.floorPly} kind="ply" part="floor-ply" />
        <Rect x={SEAM - 0.5} y={floor.foamTop + p.floorPly / 2 - 0.06} w={1} h={0.12} kind="lumber" part="floor-seam" />

        {/* vinyl */}
        <Rect x={gap} y={floor.plyTop} w={W - gap} h={p.floorVinyl} kind="drawer" part="floor-vinyl" />


        {/* backer rod in the edge gap */}
        <Dot x={gap / 2} y={floor.foamTop + p.floorPly / 2} r={gap / 2 - 0.01} kind="foam" part="floor-gap" />

        {/* glue lines: foam to steel, plywood to foam, vinyl to plywood */}
        <Line pts={[[gap + 0.1, floor.rib], [W, floor.rib]]} cls="glue" />
        <Line pts={[[gap + 0.1, floor.foamTop], [W, floor.foamTop]]} cls="glue" />
        <Line pts={[[gap + 0.1, floor.plyTop], [W, floor.plyTop]]} cls="glue" />

        {/* steel floor and wall, drawn last so they read as the hard outline */}
        <Line pts={steel} cls="steel" part="floor-steel" />
        <Line pts={[[0, 0], [0, floor.top + 0.9]]} cls="steel" part="floor-wall" />

        {layers.labels && (
          <>
            <Callouts items={right} x={W + 0.5} side="right" gap={4.6} />
            <Callouts items={left} x={-0.45} side="left" gap={4.6} />
            <Line pts={[[SEAM, floor.top + 0.24], [SEAM, floor.foamTop + p.floorPly / 2 + 0.08]]} cls="leader" />
            <Text x={SEAM} y={floor.top + 0.36} anchor="middle" cls="label">Seam: glued spline, over a rib</Text>
            <Text x={W / 2} y={-0.42} anchor="middle" cls="movenote">
              orange dots = glue between every layer · no screws through the steel · adds {fmtIn(floor.buildUp)} above the ribs
            </Text>
          </>
        )}
      </g>
    </ScaleCtx.Provider>
  );
}
