import { boxes, SIDES, sheets } from '../engine/geom';
import { defineModule, type Contribution, type Ctx, type SolidKind, type Step } from '../engine/types';
import { fmtIn } from '../model/format';

/** Each floor layer, cut around the wheel wells. */
function layers(ctx: Ctx, list: [part: string, kind: SolidKind, step: string, h0: number, h1: number][]) {
  const { g } = ctx;
  const { well } = g;
  const W = ctx.p.widthLow / 2 - ctx.p.floorGap;
  const L = g.shell.length;
  const b = boxes('');
  for (const [part, kind, step, h0, h1] of list) {
    b.at(step);
    b.add(part, kind, -W, W, h0, h1, 0, well.d0);
    b.add(part, kind, -well.x0, well.x0, h0, h1, well.d0, well.d1);
    b.add(part, kind, -W, W, h0, h1, well.d1, L);
  }
  b.at('wells');
  // with water tanks over the wells there is no box: the tank sits over the bare tub
  if (!ctx.has('water')) for (const s of SIDES) b.add('well', 'well', s * well.x0, s * well.x1, 0, well.h, well.d0, well.d1);
  return b.out;
}

const floorArea = (ctx: Ctx) => {
  const { g, p } = ctx;
  return g.shell.length * p.widthLow - 2 * (g.well.x1 - g.well.x0) * (g.well.d1 - g.well.d0);
};

const wellsStep = (ctx: Ctx): Step => ({
  id: 'wells', phase: 'floor', order: 50, view: 'aisle', hours: ctx.has('water') ? 1 : 5, needs: ['floor-vinyl'],
  tools: ctx.has('water') ? ['multitool', 'utility-knife'] : ['track-saw', 'jigsaw', 'drill', 'multitool'],
  title: ctx.has('water') ? 'Get the wheel wells ready for the tanks' : 'Box the wheel wells',
  how: ctx.has('water')
    ? [
        { text: 'No plywood box: a ready-made water tank goes over each wheel tub with the furniture. Leave the tubs bare, with their deadener.', show: ['wheel-tub'] },
        { text: 'Cut the floor plywood and vinyl back around each tub so the tank stands flat on the floor, its arch clear of the tub all round.', show: ['wheel-tub', 'floor-ply'] },
      ]
    : [
        { text: 'Glue insulation scraps onto the steel tubs.', show: ['wheel-tub'] },
        { text: 'Glue a 1 1/2" frame of 2x4 offcuts flat on top of each tub with PL Premium. The front post feet bolt through it, so make it solid where the posts land.', show: ['wheel-tub'] },
        { text: 'Build a 1/2" plywood box over each tub: one side panel and a lid screwed to the frame. Glue and screw the side to the floor plywood. No screws into the tub: the only holes there are the post foot bolts.', show: ['well'] },
      ],
  check: ctx.has('water') ? 'Floor flat right up to each tub, nothing sticking up where the tank stands.' : 'The lid is level and stands on the frame, not on the side panel alone.',
});

const wellsBom = (ctx: Ctx) => [{ item: 'ply-half', qty: 1, step: 'wells', for: 'wheel well boxes' }].filter(() => ctx.g.well.h > 0 && !ctx.has('water'));

/** Foam in the rib valleys, foam board, plywood, vinyl. Everything glued. */
export const FLOOR_FOAM_PLY = defineModule({
  id: 'floor-foam-ply',
  slot: 'floor',
  name: 'Foam, plywood and vinyl',
  blurb: 'Foam strips in the rib valleys, a layer of foam board, plywood, glue-down vinyl. Every layer glued, so nothing rubs or squeaks. Warm and quiet.',
  params: {
    foam: { value: 0.5, source: 'design', label: 'Foam board thickness', step: 0.125 },
    ply: { value: 0.5, source: 'design', label: 'Plywood thickness', note: 'Half inch is the minimum. Three-quarter is stiffer and quieter but costs headroom.', step: 0.125 },
    vinyl: { value: 0.125, source: 'design', label: 'Vinyl thickness', step: 0.0625 },
    gap: { value: 0.25, source: 'design', label: 'Gap between plywood and walls', step: 0.125 },
  },
  resolve: (v) => ({ floorFoam: v.foam, floorPly: v.ply, floorVinyl: v.vinyl, floorGap: v.gap }),
  build: (ctx, v): Contribution => {
    const { floor } = ctx.g;
    const area = floorArea(ctx);
    return {
      solids: layers(ctx, [
        ['floor-foam', 'foam', 'floor-insulate', -floor.top + floor.rib, -floor.top + floor.foamTop],
        ['floor-ply', 'ply', 'floor-ply', -floor.top + floor.foamTop, -floor.top + floor.plyTop],
        ['floor-vinyl', 'vinyl', 'floor-vinyl', -v.vinyl, 0],
      ]),
      steps: [
        {
          id: 'floor-insulate', phase: 'floor', order: 20, view: 'aisle', hours: 6, needs: ['layout', 'post-holes', 'drain-hole', 'hard-points'],
          tools: ['utility-knife', 'caulk-gun'],
          title: 'Foam in the valleys, then foam board',
          how: [
            { text: 'Rip strips from one sheet of foam board to the depth of the rib valleys. Glue them into every valley.', show: ['floor-foam'] },
            { text: `Glue ${fmtIn(v.foam)} foam board over the whole floor, cut around the wheel tubs. PL Premium only: other adhesives melt foam.`, show: ['floor-foam', 'wheel-tub'] },
            { text: 'Weigh it down overnight with anything heavy.', show: ['floor-foam'] },
          ],
          check: 'Walk on it. No rocking anywhere.',
        },
        {
          id: 'floor-ply', phase: 'floor', order: 30, view: 'aisle', hours: 8, needs: ['floor-insulate'],
          tools: ['track-saw', 'jigsaw', 'caulk-gun', 'utility-knife'],
          title: 'Plywood subfloor',
          how: [
            { text: 'Make a cardboard template of the whole floor first. The wheel tubs and door steps are the fiddly bits.', show: ['wheel-tub'] },
            { text: `Cut ${fmtIn(v.ply)} plywood from the template. Join sheets over a rib with a glued plywood spline.`, show: ['floor-ply'] },
            { text: 'Glue it down in serpentine beads 6" apart, full coverage near the seams. Weigh it overnight.', show: ['floor-ply'] },
            { text: `Leave a ${fmtIn(v.gap)} gap at the walls and fill it with foam backer rod.`, show: ['floor-ply'] },
            { text: 'Do not screw into the steel. The only holes through it are the ones drilled at the start of this phase.', show: ['@anchors:post-foot', 'drain'] },
          ],
        },
        {
          id: 'floor-vinyl', phase: 'floor', order: 40, view: 'aisle', hours: 4, needs: ['floor-ply'],
          tools: ['utility-knife'],
          title: 'Glue-down vinyl',
          how: [
            { text: 'Glue-down sheet or plank only. Click-lock floating floors creak and buckle in a hot van.', show: ['floor-vinyl'] },
            { text: 'Cover it with cardboard or Ram Board for the rest of the build.', show: ['floor-vinyl'] },
          ],
        },
        wellsStep(ctx),
      ],
      bom: [
        { item: 'xps-half', qty: sheets([[area, 1]], 1.1) + 1, step: 'floor-insulate', for: 'floor plus one sheet ripped into valley strips' },
        { item: 'pl-premium', qty: Math.ceil(area / 1000), step: 'floor-insulate', for: 'foam to steel and plywood to foam' },
        { item: 'ply-half', qty: sheets([[area, 1]], 1.15), step: 'floor-ply', for: 'subfloor' },
        { item: 'splines', qty: 1, step: 'floor-ply', for: 'subfloor seams' },
        { item: 'backer-rod', qty: 1, step: 'floor-ply', for: 'gap at the walls' },
        { item: 'vinyl', qty: Math.ceil((area / 144) * 1.1 / 42), step: 'floor-vinyl', for: `${Math.round(area / 144)} sq ft plus 10% for cuts` },
        ...wellsBom(ctx),
      ],
      info: {
        'floor-foam': { name: 'Foam strips and foam board', note: 'Strips fill the rib valleys, board glued on top.', items: ['xps-half', 'pl-premium'] },
        'floor-ply': { name: 'Plywood subfloor', note: 'Glued to the foam. Cabinets screw into this.', items: ['ply-half', 'splines'] },
        'floor-vinyl': { name: 'Vinyl', note: 'Glue-down sheet or plank.', items: ['vinyl'] },
        well: { name: 'Wheel well box', note: 'Plywood box over the steel tub, on a solid frame. The front posts stand on it.', items: ['ply-half'] },
        'well-frame': { name: 'Wheel tub frame', note: '2x4 offcuts glued flat on the steel tub. The water tank sits on it, the front posts bolt through it.' },
      },
    };
  },
});

/** One thick sheet of plywood on a thin closed-cell mat. Cheaper and faster, a bit colder and louder. */
export const FLOOR_PLY_ONLY = defineModule({
  id: 'floor-ply-only',
  slot: 'floor',
  name: 'Plywood on a foam mat',
  blurb: '3/4" plywood glued over a thin closed-cell mat, then vinyl. One weekend less and a little cheaper. Colder in winter.',
  params: {
    mat: { value: 0.125, source: 'design', label: 'Mat thickness', step: 0.0625 },
    ply: { value: 0.75, source: 'design', label: 'Plywood thickness', step: 0.125 },
    vinyl: { value: 0.125, source: 'design', label: 'Vinyl thickness', step: 0.0625 },
    gap: { value: 0.25, source: 'design', label: 'Gap between plywood and walls', step: 0.125 },
  },
  resolve: (v) => ({ floorFoam: v.mat, floorPly: v.ply, floorVinyl: v.vinyl, floorGap: v.gap }),
  build: (ctx, v): Contribution => {
    const { floor } = ctx.g;
    const area = floorArea(ctx);
    return {
      solids: layers(ctx, [
        ['floor-foam', 'foam', 'floor-insulate', -floor.top + floor.rib, -floor.top + floor.foamTop],
        ['floor-ply', 'ply', 'floor-ply', -floor.top + floor.foamTop, -floor.top + floor.plyTop],
        ['floor-vinyl', 'vinyl', 'floor-vinyl', -v.vinyl, 0],
      ]),
      steps: [
        {
          id: 'floor-insulate', phase: 'floor', order: 20, view: 'aisle', hours: 2, needs: ['layout', 'post-holes', 'drain-hole'],
          tools: ['utility-knife'],
          title: 'Closed-cell mat',
          how: [{ text: 'Roll the mat over the ribs and tape the seams. It stops the plywood squeaking on the steel.', show: ['floor-foam'] }],
        },
        {
          id: 'floor-ply', phase: 'floor', order: 30, view: 'aisle', hours: 6, needs: ['floor-insulate'],
          tools: ['track-saw', 'jigsaw', 'caulk-gun'],
          title: 'Plywood floor',
          how: [
            { text: 'Cardboard template first, then cut the plywood.', show: ['floor-ply', 'wheel-tub'] },
            { text: 'Glue it to the rib tops through slits in the mat. Weigh it overnight.', show: ['floor-ply', 'floor-foam'] },
            { text: `Leave a ${fmtIn(v.gap)} gap at the walls and fill it with backer rod.`, show: ['floor-ply'] },
          ],
        },
        {
          id: 'floor-vinyl', phase: 'floor', order: 40, view: 'aisle', hours: 4, needs: ['floor-ply'],
          tools: ['utility-knife'],
          title: 'Glue-down vinyl',
          how: [{ text: 'Glue-down sheet or plank only. Cover it with cardboard for the rest of the build.', show: ['floor-vinyl'] }],
        },
        wellsStep(ctx),
      ],
      bom: [
        { item: 'floor-mat', qty: 1, step: 'floor-insulate', for: 'under the plywood' },
        { item: 'pl-premium', qty: Math.ceil(area / 2000), step: 'floor-ply', for: 'plywood to the rib tops' },
        { item: 'ply-pine-3-4', qty: sheets([[area, 1]], 1.15), step: 'floor-ply', for: 'floor' },
        { item: 'backer-rod', qty: 1, step: 'floor-ply', for: 'gap at the walls' },
        { item: 'vinyl', qty: Math.ceil((area / 144) * 1.1 / 42), step: 'floor-vinyl', for: `${Math.round(area / 144)} sq ft plus 10% for cuts` },
        ...wellsBom(ctx),
      ],
      info: {
        'floor-foam': { name: 'Closed-cell mat', items: ['floor-mat'] },
        'floor-ply': { name: 'Plywood floor', note: 'Glued to the rib tops.', items: ['ply-pine-3-4'] },
        'floor-vinyl': { name: 'Vinyl', items: ['vinyl'] },
        well: { name: 'Wheel well box', note: 'Plywood box over the steel tub, on a solid frame.', items: ['ply-half'] },
        'well-frame': { name: 'Wheel tub frame', note: '2x4 offcuts glued flat on the steel tub. The water tank sits on it.' },
      },
    };
  },
});
