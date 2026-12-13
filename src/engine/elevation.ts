/**
 * The build seen from the rear doors, looking forward: one box per piece of furniture.
 *
 * `elevation(project, 'rear', open)` is a pure function for the rear view. Coordinates are the
 * project's: x across the van (driver side negative, so it draws on the left), h up from the
 * finished floor, both in inches. Depth d (forward from the rear doors) is not drawn: it only sets
 * the order. Boxes come furthest first (largest `d0` first), so draw them in that order and nearer
 * boxes sit on top. Each box has been through `placed()`, so at `open > 0` a sliding part is where
 * it stands pulled out, and keeps its `mover` id to slide as a group.
 *
 * Areas have the same ids and kinds as `layout()`, except the wheel wells (the tubs are in the
 * shell) and the sliding door (not furniture seen from behind).
 */
import type { Project } from './compose';
import { areaGroups, type FootprintKind } from './layout';
import { placed, type Open } from './movers';

/** A box above this height (the bed deck, a bunk) is drawn as an outline, so the view isn't busy. */
const OUTLINE_ABOVE = 40;

export interface ElevationBox {
  x0: number;
  x1: number;
  h0: number;
  h1: number;
  /** depth of the near face, forward from the rear doors: the draw order */
  d0: number;
  /** the moving part it slides with */
  mover?: string;
  /** draw as an outline only: it starts above 40" */
  outline?: true;
}

export interface ElevationArea {
  /** same id as the `layout()` footprint */
  id: string;
  kind: FootprintKind;
  label: string;
  part?: string;
  x0: number;
  x1: number;
  h0: number;
  h1: number;
  /** furthest first, nearer last */
  boxes: ElevationBox[];
}

export interface Elevation {
  shell: {
    /** [x, h] up the driver wall, across the roof, down the passenger wall */
    outline: [x: number, h: number][];
    floor: { x0: number; x1: number; h: number };
    /** the wheel tubs: driver side first */
    tubs: { x0: number; x1: number; h0: number; h1: number }[];
  };
  areas: ElevationArea[];
}

/** The rear doorway outline, the floor and the wheel tubs, and every furniture area from behind. */
export function elevation(project: Project, view: 'rear', open: Open = 0): Elevation {
  void view;
  const { g, p } = project;
  const top = p.interiorHeight;

  const hs = new Set<number>([0, p.curveStart, top]);
  for (let h = 0; h < top; h += 4) hs.add(h);
  const heights = [...hs].filter((h) => h >= 0 && h <= top).sort((a, b) => a - b);
  const outline: [number, number][] = [
    ...heights.map((h): [number, number] => [-g.halfAt(h), h]),
    ...[...heights].reverse().map((h): [number, number] => [g.halfAt(h), h]),
  ];

  const areas: ElevationArea[] = [];
  for (const f of areaGroups(project)) {
    const { solids } = f;
    if (f.kind === 'well' || f.kind === 'door') continue;
    const boxes = solids
      .map((s) => {
        const q = placed(s, project, open);
        const box: ElevationBox = { x0: q.x0, x1: q.x1, h0: q.h0, h1: q.h1, d0: q.d0, mover: s.mover };
        if (q.h0 > OUTLINE_ABOVE) box.outline = true;
        return box;
      })
      .sort((a, b) => b.d0 - a.d0);
    const span = boxes.length
      ? { x0: Math.min(...boxes.map((b) => b.x0)), x1: Math.max(...boxes.map((b) => b.x1)), h0: Math.min(...boxes.map((b) => b.h0)), h1: Math.max(...boxes.map((b) => b.h1)) }
      : { x0: f.x0, x1: f.x1, h0: 0, h1: g.well.tubTop };
    areas.push({ id: f.id, kind: f.kind, label: f.label, part: f.part, ...span, boxes });
  }

  return {
    shell: {
      outline,
      floor: { x0: -g.halfAt(0), x1: g.halfAt(0), h: 0 },
      tubs: [
        { x0: -g.well.x1, x1: -g.well.x0, h0: 0, h1: g.well.tubTop },
        { x0: g.well.x0, x1: g.well.x1, h0: 0, h1: g.well.tubTop },
      ],
    },
    areas,
  };
}
