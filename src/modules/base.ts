import { boxes, SIDES } from '../engine/geom';
import { defineModule, type Surface } from '../engine/types';
import { WELL_SIDE } from '../model/params';

/**
 * The van itself and the steps every build has: strip it, clean it, mark it out,
 * test before closing, sleep in it. Always part of the build.
 */
export const BASE = defineModule({
  id: 'base',
  slot: 'floor',
  name: 'The van',
  blurb: 'Bare shell and the steps every build shares.',
  params: {},
  build: (ctx) => {
    const { p, g } = ctx;
    const { shell, well, floor } = g;
    const L = shell.length;
    const H = p.interiorHeight;
    const b = boxes('strip');
    // steel floor, wheel tubs and roof
    b.as({ finish: 'exterior' });
    b.add('floor-steel', 'steel', -shell.pillarAt(0), shell.pillarAt(0), -floor.top - 0.1, -floor.top, 0, L);
    for (const s of SIDES) b.add('wheel-tub', 'steel', s * (well.x0 + WELL_SIDE), s * shell.pillarAt(0), -floor.top, well.tubTop, well.d0 + 0.5, well.d1 - 0.5);
    b.as({ layer: 'ceiling', finish: 'exterior' });
    for (const d of shell.pillars) {
      b.add('roof-bow', 'steel', -shell.pillarAt(H), shell.pillarAt(H), shell.roof, shell.roof + 1.5, d - shell.pillarW / 2, d + shell.pillarW / 2);
    }
    // a chalk line down the middle of the floor: every layout mark is measured from it
    b.at('layout');
    b.as({ until: 'floor-insulate' });
    b.add('mark-center', 'mark', -0.3, 0.3, -floor.top, -floor.top + 0.12, 0, L);
    b.at('strip');
    // the 2nd-row bench stays, unless a module replaces it; drawn for orientation
    b.as({});
    if (!ctx.has('seats')) {
      b.add('bench', 'future', -shell.pillarAt(0) + 2, 14, 0, 17, L + 2, L + 20);
      b.add('bench', 'future', -shell.pillarAt(0) + 2, 14, 17, 38, L + 2, L + 6);
    }

    const surfaces: Surface[] = SIDES.flatMap((side) => [
      { part: 'skin', kind: 'steel', step: 'strip', side, h0: -floor.top, h1: H, d0: 0, d1: L, offset: shell.wallBuild + shell.cavity, finish: 'exterior' },
      ...shell.pillars.map((d): Surface => ({ part: 'pillar', kind: 'pillar', step: 'strip', side, h0: -floor.top, h1: H, d0: Math.max(0, d - shell.pillarW / 2), d1: d + shell.pillarW / 2, offset: shell.wallBuild })),
    ]);
    surfaces.push({ part: 'skin', kind: 'steel', step: 'strip', side: 0, h0: 0, h1: 0, d0: 0, d1: L, offset: shell.ceilingBuild + 2.5, finish: 'exterior' });

    return {
      solids: b.out,
      surfaces,
      steps: [
        {
          id: 'strip', phase: 'prep', order: 10, view: 'aisle', hours: 8,
          title: 'Strip the back to bare steel',
          why: 'You cannot plan around what you cannot see.',
          how: [
            { text: 'Remove every seat row behind the bench you keep. Sell them.', show: ['bench'] },
            { text: 'Pull the plastic wall trim, the rear headliner and the floor covering behind the bench. Bag and label the clips.', show: ['bench'] },
            {
              text: 'Get to know the steel you uncovered. The vertical bands on each wall are the pillars, and the bars across the roof are the roof bows. They are the strong parts of the van: every rivnut, furring strip, ledger and pulley goes into them, never into the thin skin between.',
              show: ['pillar', 'roof-bow'],
            },
            { text: 'Vacuum out the wall cavities. Look for rust at the rear door sills, the wheel tubs and under the floor.', show: ['wheel-tub', 'floor-steel'] },
          ],
          tools: ['trim-tools', 'torx-bits', 'socket-set', 'shop-vac'],
        },
        {
          id: 'clean', phase: 'prep', order: 20, view: 'aisle', hours: 4, needs: ['strip'],
          tools: ['wire-brush'],
          title: 'Clean and treat rust',
          how: [
            { text: 'Wipe every surface you will glue to with isopropyl alcohol.', show: ['floor-steel', 'skin'] },
            { text: 'Wire-brush any rust and spray rust converter. Let it cure overnight.', show: ['wheel-tub', 'floor-steel'] },
            'Keep the converter can: every hole you drill later gets its bare edge painted.',
          ],
        },
        {
          id: 'layout', phase: 'prep', order: 25, view: 'top', hours: 3, needs: ['clean'],
          tools: ['chalk-line', 'tape-measure', 'speed-square'],
          title: 'Mark every location on the steel',
          why: 'Holes in the floor, rivnuts in the pillars and every wire end depend on where the furniture goes. Decide it now, while you can still change it with a marker.',
          how: [
            {
              text: 'Snap a chalk line down the middle of the floor, from the center of the rear door opening to the bench. Every mark in the table below is measured from two places: forward from the rear door face, and sideways from this line. Measuring from fixed lines, never from the last mark, keeps errors from adding up.',
              show: ['mark-center'],
              view: 'top',
            },
          ],
          howEnd: [
            { text: 'Mark every socket, light, speaker and water stub on the pillars, with its name and the height in the table. Heights in the table are above the bare steel floor, because the new floor is not in yet.', show: ['@fixtures'], view: 'aisle' },
            'Photograph it all with a tape measure in the shot.',
          ],
          check: 'Sit where each person sleeps and sits. Change the marks now if anything feels wrong.',
        },
        {
          id: 'rough-check', phase: 'rough', order: 90, view: 'side', hours: 3, needs: ['wires', 'speaker-wire', 'plumbing', 'insulate'],
          tools: ['multimeter', 'pump-gauge', 'tape-measure'],
          title: 'Test and photograph before closing',
          why: 'After the panels go on, every mistake costs a panel.',
          how: [
            { text: 'Continuity-test every wire end to end with a multimeter. Both conductors.', show: ['@runs:dc', '@runs:ac', '@runs:main', '@runs:spk'] },
            { text: 'Cap the water lines, pump them to 60 psi with a bike pump and a gauge, and leave them 24 hours.', show: ['@runs:cold', '@runs:hot'] },
            'Photograph every wall and the ceiling, with a tape measure in the shot, so you can find a wire later.',
            { text: 'Check every label is readable at both ends.', show: ['bay', '@fixtures'] },
          ],
          check: 'No pressure drop, every wire reads closed end to end and open between conductors.',
        },
        {
          id: 'shakedown', phase: 'finish', order: 90, view: 'aisle', hours: 4, needs: ['load-test'],
          tools: ['socket-set'],
          title: 'First night in the driveway',
          how: [
            { text: 'Sleep in it with the whole family.', show: ['lower-mattress', 'bunk-mattress', 'bench'] },
            { text: 'Drive a rough road and listen for rattles. Retighten every bolt after the first 100 miles.', show: ['@anchors:post-foot', '@anchors:wall', '@anchors:post-beam', '@anchors:post-top'] },
            'Write down what annoys you and change it here, in the recipe.',
          ],
        },
      ],
      bom: [{ item: 'rust-primer', qty: 2, step: 'clean', for: 'rust spots and every drilled hole' }],
      info: {
        'floor-steel': { name: 'Van floor', note: 'Bare steel with ribs.' },
        'wheel-tub': { name: 'Wheel tub', note: 'Steel tub over the rear wheel.' },
        'roof-bow': { name: 'Roof bow', note: 'Steel rib across the roof. Ceiling furring and pulley backers bolt into these.' },
        skin: { name: 'Outer skin', note: 'The steel you see from outside.' },
        pillar: { name: 'Wall pillar', note: 'Steel rib. Rivnuts go in these.' },
        bench: { name: '2nd-row bench', note: 'Factory seat, stays. Kids ride here.' },
        'mark-center': { name: 'Center line', note: 'Chalk line down the middle of the floor. Every layout mark is measured from it.' },
      },
    };
  },
});
