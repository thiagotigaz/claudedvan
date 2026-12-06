import { boxes, mattressFor, MATTRESS, sheetsFor, SIDES } from '../engine/geom';
import { defineModule, type Anchor, type BomLine, type Fixture, type PartRow } from '../engine/types';
import { fmtIn, numWord } from '../model/format';
import { DECK_SPAN, STOCK } from '../model/params';

/** Which step each bed part is cut and fitted in. */
const PART_STEP: Record<string, string> = {
  'post-rear': 'posts', 'post-front': 'posts', 'post-foot': 'posts', plate: 'posts', guide: 'bunk-rests', stretcher: 'bunk-rests', pegs: 'bunk-rests',
  ledger: 'ledgers', 'bed-beam': 'beams', 'bed-deck': 'deck', flare: 'wall-panels', 'lower-mattress': 'mattresses',
  'bunk-frame': 'bunk', 'bunk-deck': 'bunk', 'bunk-mattress': 'mattresses', glide: 'bunk', blocks: 'lift', cleat: 'lift', rope: 'lift',
};
const BED_GROUPS = new Set(['Posts and rails', 'Lower bed', 'Upper bunk', 'Lift']);
const BED_CHECKS = new Set(['rollover', 'situp', 'kids', 'topgap', 'railreach', 'postheight', 'lowerlen', 'bunklen', 'lift']);
const ANCHOR_STEP: Record<string, string> = { wall: 'ledgers', 'post-beam': 'beams', 'post-foot': 'post-holes', 'post-top': 'posts' };

/**
 * A fixed lower bed across the van and an upper bunk that rides four posts and lifts on rope.
 * The beds sleep across the van, so it must be wide enough at bed height.
 */
export const BUNK_OVER_BED = defineModule({
  id: 'bunk-over-bed',
  slot: 'bed',
  name: 'Lower bed with a lifting bunk',
  // two adults below, two kids on the bunk
  sleeps: 4,
  blurb: 'Fixed bed across the van for two adults, a bunk above it for two kids that lifts out of the way on rope and pulleys. Four posts, three beams on wall ledgers, post feet bolted through the floor.',
  params: {
    rearGap: { value: 1.5, source: 'design', label: 'Rear door face to rear posts', step: 0.25 },
    zoneDepth: { value: 52, source: 'design', label: 'Bed depth, rear post to front post', note: 'Sets the depth of both beds.', step: 0.5 },
    flareDepth: { value: 1.75, source: 'design', label: 'Bed flare past the finished wall, each side', note: 'How far the lower bed reaches into the wall between pillars.', step: 0.25 },
    postTop: { value: 76, source: 'design', label: 'Top of the four posts', step: 0.5 },
    lowerDeck: { value: 25, source: 'design', label: 'Lower bed deck top', note: 'Each inch lower costs an inch of storage underneath.', step: 0.5 },
    lowerMattress: { value: 4, source: 'design', label: 'Lower mattress thickness', step: 0.5 },
    bunkSleepDeck: { value: 59.5, source: 'design', label: 'Bunk deck top, sleep position', step: 0.5 },
    bunkRaisedDeck: { value: 73, source: 'design', label: 'Bunk deck top, raised position', step: 0.5 },
    bunkMattress: { value: 3, source: 'design', label: 'Bunk mattress thickness', step: 0.5 },
    frontPosts: {
      kind: 'choice', value: 'floor', label: 'Front posts stand on',
      choices: [{ id: 'floor', label: 'The wheel wells' }, { id: 'bed', label: 'The bed frame' }],
      note: 'Water tanks over the wheel wells switch this to the bed frame on their own.',
    },
  },
  // the rear and front beams bolt to the inside faces of the posts
  resolve: (v) => ({ ...v, beamInset: STOCK.post.w, frontPostsOnBed: v.frontPosts === 'bed' ? 1 : 0 }),
  build: (ctx) => {
    const { p, g, t } = ctx;
    const { zone, post, lower, bunk, stretcher, floor, feet, shell, lift } = g;
    const H = p.interiorHeight;
    const steel = -floor.top;
    const b = boxes('layout');

    // ---- layout marks on the steel ----
    const mk = 0.06;
    b.as({ until: 'floor-insulate' });
    for (const s of SIDES) b.add('mark-bed', 'mark', s * (lower.half - 1), s * lower.half, steel, steel + mk, zone.d0, zone.d1);
    for (const d of [zone.d0, zone.d1]) b.add('mark-bed', 'mark', -lower.half, lower.half, steel, steel + mk, d - 0.5, d + 0.5);
    for (const f of feet) {
      const top = f.onWell ? g.well.tubTop : steel;
      b.add('mark-foot', 'mark', f.leg.x0, f.leg.x1, top, top + mk * 2, f.leg.d0, f.leg.d1);
    }

    // ---- floor: plywood pads where the rear feet bolt, so the bolts clamp wood, not foam ----
    const pads = p.floorFoam >= 0.25;
    b.at('hard-points');
    if (pads) for (const f of feet) if (!f.onWell) b.add('hard-point', 'ply', f.pad.x0, f.pad.x1, -floor.top + floor.rib - 0.01, -floor.top + floor.foamTop + 0.01, f.pad.d0, f.pad.d1);

    // ---- ceiling backers for the pulley blocks: each one reaches the nearest roof bow and bolts to it ----
    b.at('block-backers');
    b.as({ layer: 'ceiling' });
    const backers = lift.blocks.map((bl) => {
      const bow = shell.pillars.reduce((a, c) => (Math.abs(c - bl.d) < Math.abs(a - bl.d) ? c : a));
      return { x: bl.x, bow, d0: Math.max(0, Math.min(bl.d - 3, bow - shell.pillarW / 2 - 1)), d1: Math.max(bl.d + 3, bow + shell.pillarW / 2 + 1) };
    });
    for (const bk of backers) b.add('backer', 'ply', bk.x - 5, bk.x + 5, H + 0.25, H + shell.ceilingBuild, bk.d0, bk.d1);

    // ---- ledgers ----
    b.at('ledgers');
    b.as({ finish: 'bed-frame' });
    for (const s of SIDES) b.add('ledger', 'lumber', s * lower.ledger.x0, s * lower.ledger.x1, lower.ledger.bottom, lower.ledger.top, lower.ledger.d0, lower.ledger.d1);

    // ---- posts, feet and the plates under the van ----
    b.at('posts');
    const fa = STOCK.footAngle;
    for (const f of feet) {
      const pp = f.rear ? post.rear : post.front;
      b.as({ finish: 'bed-frame' });
      b.add(f.rear ? 'post-rear' : 'post-front', 'lumber', f.s * post.outer, f.s * post.inner, pp.base, post.top, pp.d0, pp.d1);
      b.as({});
      b.add('post-foot', 'metal', f.leg.x0, f.leg.x1, f.base, f.base + fa.t, f.leg.d0, f.leg.d1);
      b.add('post-foot', 'metal', f.s * post.inner, f.s * (post.inner - fa.t), f.base, f.base + fa.leg, f.leg.d0, f.leg.d1);
      b.add('plate', 'plate', f.plate.x0, f.plate.x1, f.plate.bottom, f.plate.top, f.plate.d0, f.plate.d1);
    }

    // ---- beams and deck ----
    b.at('beams');
    b.as({ finish: 'bed-frame' });
    for (const bm of lower.beams) b.add('bed-beam', 'lumber', -lower.beamLen / 2, lower.beamLen / 2, lower.beamBottom, lower.beamTop, bm.d0, bm.d1);
    b.at('deck');
    b.as({ finish: 'bed-frame' });
    for (const dp of lower.deckPieces) b.add('bed-deck', 'ply', -lower.half, lower.half, lower.beamTop, lower.deckTop, dp.d0, dp.d1);

    // ---- bunk rests and guides ----
    b.at('bunk-rests');
    const a = STOCK.angle;
    for (const s of SIDES) {
      b.as({});
      for (const [rear, pp] of [[true, post.rear], [false, post.front]] as const) {
        const edge = rear ? pp.d0 : pp.d1;
        const dir = rear ? 1 : -1;
        b.add('guide', 'metal', s * post.inner, s * (post.inner - a.t), stretcher.top, post.top, edge, edge + dir * a.leg);
        b.add('guide', 'metal', s * post.inner, s * (post.inner - a.leg), stretcher.top, post.top, edge, edge + dir * a.t);
      }
      b.as({ finish: 'bed-frame' });
      b.add('stretcher', 'lumber', s * stretcher.x0, s * stretcher.x1, stretcher.bottom, stretcher.top, zone.d0, zone.d1);
    }

    // ---- the bunk itself, at position t ----
    b.at('bunk');
    const bp = bunk.pos(t);
    const r = STOCK.rail.t;
    b.as({ finish: 'bed-frame' });
    b.add('bunk-frame', 'lumber', -bunk.half, bunk.half, bp.frameBottom, bp.frameTop, bunk.d0, bunk.d0 + r, true);
    b.add('bunk-frame', 'lumber', -bunk.half, bunk.half, bp.frameBottom, bp.frameTop, bunk.d1 - r, bunk.d1, true);
    for (const x of [-bunk.half, -r / 2, bunk.half - r]) b.add('bunk-frame', 'lumber', x, x + r, bp.frameBottom, bp.frameTop, bunk.d0 + r, bunk.d1 - r, true);
    b.add('bunk-deck', 'ply', -bunk.half, bunk.half, bp.frameTop, bp.deckTop, bunk.d0, bunk.d1, true);
    b.at('lift');
    for (const bl of lift.blocks) b.add('blocks', 'metal', bl.x - 1, bl.x + 1, H - STOCK.block.h, H, bl.d - 1, bl.d + 1);
    b.at('mattresses');
    b.add('lower-mattress', 'mattress', -lower.half, lower.half, lower.deckTop, lower.mattressTop, zone.d0, zone.d1);
    b.add('bunk-mattress', 'mattress', -bunk.half, bunk.half, bp.deckTop, bp.mattressTop, bunk.d0, bunk.d1, true);

    // ---- fastening points ----
    const anchors: Anchor[] = [
      ...g.anchors.filter((x) => ANCHOR_STEP[x.type]).map((x) => ({ ...x, step: ANCHOR_STEP[x.type] })),
      // the ledger bolts need their M8 rivnuts set with the rest, while the walls are open
      ...g.anchors.filter((x) => x.type === 'wall').map((x) => ({ ...x, type: 'rivnut-m8', step: 'rivnuts', x: Math.sign(x.x) * lower.ledger.x1 })),
    ];

    // ---- what the bed asks the wiring for ----
    const mid = (zone.d0 + zone.d1) / 2;
    const wall = (s: number, h: number) => s * (g.halfAt(h) - 0.25);
    const fixtures: Fixture[] = [
      { id: 'usb-lower', label: 'USB, lower bed', system: 'dc', cable: 'wire-14-2', fitting: 'usb-socket', draw: { amps: 3, source: 'estimate', note: 'A dual fast-charge USB socket at about 36 W; the catalog row gives no input current.', drop: 3 }, step: 'layout', x: wall(-1, lower.mattressTop + 5), h: lower.mattressTop + 5, d: mid - 8 },
      { id: 'light-lower', label: 'Reading light, lower bed', system: 'dc', cable: 'wire-14-2', draw: { amps: 0.5, source: 'estimate', note: 'An LED reading light of a few watts; 0.5 A leaves room.', drop: 10 }, step: 'layout', x: wall(-1, 48), h: 48, d: mid + 8 },
      { id: 'usb-upper', label: 'USB, upper bunk', system: 'dc', cable: 'wire-14-2', fitting: 'usb-socket', draw: { amps: 3, source: 'estimate', note: 'A dual fast-charge USB socket at about 36 W; the catalog row gives no input current.', drop: 3 }, step: 'layout', x: wall(1, bunk.sleep.mattressTop + 4), h: bunk.sleep.mattressTop + 4, d: mid - 8 },
      { id: 'light-upper', label: 'Reading light, upper bunk', system: 'dc', cable: 'wire-14-2', draw: { amps: 0.5, source: 'estimate', note: 'An LED reading light of a few watts; 0.5 A leaves room.', drop: 10 }, step: 'layout', x: wall(1, bunk.sleep.mattressTop + 8), h: bunk.sleep.mattressTop + 8, d: mid + 8 },
      { id: 'ac-bed', label: '120V outlet, bed', note: 'Live only once an inverter is in.', system: 'ac', cable: 'wire-12-3', fitting: 'ac-outlet', draw: { amps: 20, source: 'spec', ref: 'Valterra DG20TVP 20 A receptacle: https://pplmotorhomes.com/parts/electrical-plumbing-lp-gas/rv-electrical-systems-and-accessories/switches-receptacles/speed-box-dcor-receptacle-wcover-20a-white_55-2598', note: 'A spare outlet, judged at its socket rating.', drop: 3 }, step: 'layout', x: wall(1, lower.mattressTop + 5), h: lower.mattressTop + 5, d: zone.d1 - 8 },
    ];

    // ---- what to buy ----
    const ledgerBolts = g.anchors.filter((x) => x.type === 'wall').length;
    const deckSheets = sheetsFor(lower.deckPieces.map((dp) => [lower.length, dp.d1 - dp.d0]));
    const bunkSheets = sheetsFor([[bunk.length, bunk.depth]]);
    const lowerMat = mattressFor([lower.length, lower.depth], ['mattress-full-4', 'mattress-queen-4']);
    const upperMat = mattressFor([bunk.length, bunk.depth], ['mattress-twin-3', 'mattress-full-3']);
    const size = (id: string) => `${MATTRESS[id][0]} x ${MATTRESS[id][1]}`;
    const ropeRow = g.parts.find((x) => x.id === 'rope');
    const ropeFt = Number(ropeRow?.size.replace(/\D/g, '') || 100);
    const bom: BomLine[] = [
      { item: 'steel-angle', qty: 1, step: 'post-holes', for: 'four post feet' },
      { item: 'steel-flat', qty: 1, step: 'post-holes', for: 'four backing plates' },
      { item: 'bolt-3-8', qty: feet.length * 3, step: 'post-holes', for: 'two through the floor and one into the post, per foot' },
      { item: 'sealant', qty: 1, step: 'post-holes', for: 'every hole through the steel' },
      { item: 'rivnut-m8', qty: ledgerBolts + 4, step: 'rivnuts', for: `${ledgerBolts} ledger bolts plus spares` },
      { item: 'a35', qty: 4 + 2 * lower.beams.length, step: 'posts', for: 'post tops to the furring, beam ends to the ledgers' },
      { item: 'carriage-3-8', qty: 1, step: 'beams', for: '16 for posts to beams and bunk rests, plus nuts and washers' },
      { item: 'screws-glue', qty: 1, step: 'beams' },
      { item: 'ply-pine-3-4', qty: deckSheets.sheets, step: 'deck', for: `lower bed deck, ${lower.deckPieces.length} panels` },
      { item: 'finish', qty: 1, step: 'deck', for: 'seal every plywood part' },
      { item: 'alu-angle', qty: 1, step: 'bunk-rests', for: 'four guide rails' },
      { item: 'pins', qty: 4, step: 'bunk-rests', for: 'parking pegs' },
      { item: 'ply-birch-1-2', qty: bunkSheets.sheets, step: 'bunk', for: bunkSheets.split ? 'bunk deck in two pieces that meet on the center rail, plus pulley backers' : 'bunk deck and pulley backers' },
      { item: 'asa', qty: 1, step: 'bunk', for: 'printed glide pads, PA-CF or ASA' },
      { item: 'inserts', qty: 1, step: 'bunk' },
      { item: 'ladder-hooks', qty: 1, step: 'bunk' },
      { item: 'block-single', qty: 4, step: 'lift' },
      { item: 'block-double', qty: 2, step: 'lift' },
      { item: 'cam-cleat', qty: 1, step: 'lift' },
      { item: 'rope', qty: Math.ceil(ropeFt / 100), step: 'lift', for: `${ropeFt} ft of lift line` },
      { item: lowerMat.id, qty: 1, step: 'mattresses', for: `lower bed, cut from ${size(lowerMat.id)} to ${fmtIn(lower.length)} x ${fmtIn(lower.depth)}` },
      { item: upperMat.id, qty: 1, step: 'mattresses', for: `upper bunk, cut from ${size(upperMat.id)} to ${fmtIn(bunk.length)} x ${fmtIn(bunk.depth)}` },
      { item: 'sandbags', qty: 8, step: 'load-test', for: '400 lb on the bunk' },
    ];

    const parts: PartRow[] = g.parts.filter((x) => BED_GROUPS.has(x.group)).map((x) => ({ ...x, step: PART_STEP[x.id] }));
    const rear = feet.find((f) => f.rear)!;
    // the front posts stand on the wheel wells, unless a water tank fills them: then they start at the bed
    const front = feet.find((f) => !f.rear);
    const frontD = (post.front.d0 + post.front.d1) / 2;

    return {
      solids: b.out,
      anchors,
      holes: anchors.filter((a) => a.type === 'post-foot').map((a, i) => ({ id: `post-foot-${i}`, label: 'Post foot bolts', step: 'post-holes', x: a.x, d: a.d })),
      anchorTypes: [
        { type: 'post-foot', label: 'Through the floor', note: 'Post feet. Two 3/8" bolts each, steel plate underneath.', color: '--a-foot' },
        { type: 'rivnut-m8', label: 'M8 rivnut', note: 'In a pillar, for a ledger bolt.', color: '--a-wall' },
        { type: 'wall', label: 'Ledger to pillar', note: 'One M8 bolt into a rivnut at every pillar. This is what holds the bed.', color: '--a-wall' },
        { type: 'post-beam', label: 'Post to beam', note: 'Two 3/8 carriage bolts per post. Ties posts and beams into one frame.', color: '--a-beam' },
        { type: 'post-top', label: 'Post top', note: 'Angle bracket through the wall panel into a furring row.', color: '--a-top' },
      ],
      fixtures,
      loads: fixtures.map((f) => (f.fitting === 'usb-socket' ? { id: f.id, label: 'USB charging', watts: 10, hoursPerDay: 2 } : { id: f.id, label: 'Reading lights', watts: 3, hoursPerDay: 2 })),
      parts,
      bom,
      extend: [
        {
          step: 'layout',
          how: [
            { text: `Tape the outline of the lower bed: ${fmtIn(lower.length)} across the van, ${fmtIn(p.zoneDepth)} deep, starting ${fmtIn(p.rearGap)} forward of the rear doors.`, show: ['mark-bed'], view: 'top' },
            { text: `Mark the four post feet, ${fmtIn(Math.abs(rear.leg.x0 + rear.leg.x1) / 2)} each side of the center line. The rear two go on the floor ${fmtIn(rear.d)} forward of the doors. ${front ? `The front two land on top of the wheel tubs, ${fmtIn(front.d)} forward.` : `The front two start at the bed, ${fmtIn(frontD)} forward, so they need no mark on the floor.`}`, show: ['mark-foot'], view: 'top' },
          ],
        },
      ],
      checks: [
        ...g.checks.filter((c) => BED_CHECKS.has(c.id)),
        ...[
          ['lower', lowerMat, lower] as const,
          ['upper', upperMat, bunk] as const,
        ].map(([which, m, bed]) => ({
          id: `mattress-${which}`,
          label: `${which === 'lower' ? 'Lower' : 'Upper'} mattress covers the bed`,
          value: size(m.id),
          status: m.covers ? ('ok' as const) : ('fail' as const),
          detail: m.covers ? `Bought ${size(m.id)} and cut down to ${fmtIn(bed.length)} x ${fmtIn(bed.depth)}.` : `No stock size covers ${fmtIn(bed.length)} x ${fmtIn(bed.depth)}. Order custom-cut foam.`,
        })),
      ],
      steps: [
        {
          id: 'post-holes', phase: 'floor', order: 10, view: 'under', hours: 3, needs: ['layout'],
          title: 'Drill the post foot holes, check under the van',
          why: 'The floor is bare: you can see both sides of every hole. Once the floor is down you are drilling blind.',
          how: [
            { text: `Each rear foot gets two 3/8" holes, ${fmtIn(2.5)} apart along the van, ${fmtIn(Math.abs(rear.bolts[0].x))} out from the center. ${front ? 'Each front foot gets the same two holes in the top of the wheel tub.' : 'The front posts start at the bed, so only the rear two go through the floor.'}`, show: ['@anchors:post-foot', 'mark-foot'] },
            { text: 'Drill a 1/8" pilot at each mark from inside. Push a wire through and find it from underneath.', show: ['@anchors:post-foot', 'mark-foot'] },
            { text: 'Look around each one: frame rails, crossmembers, brake lines, fuel and EVAP lines, wiring, the spare tire. If anything is within 1", slide the foot along the post and drill again.', show: ['@anchors:post-foot'] },
            { text: 'Open the clear ones to 3/8". Deburr, paint the bare edge with primer, let it dry.', show: ['@anchors:post-foot'] },
            ...(front ? [{ text: 'For the front feet, take the wheel off or pull the liner and check the bolt tails will clear the tire at full bump.', show: ['wheel-tub'] }] : []),
          ],
          check: 'Every hole is clear underneath and painted.',
          tools: ['drill', 'step-drill', 'deburr', 'jack-stands', 'headlamp'],
        },
        ...(pads
          ? [{
              id: 'hard-points', phase: 'floor' as const, order: 15, view: 'aisle' as const, hours: 1, needs: ['post-holes'],
              tools: ['track-saw'],
              title: 'Plywood pads under the rear post feet',
              why: 'A bolt clamping foam crushes it and loosens. A pad of plywood in place of the foam gives it something solid.',
              how: [
                { text: `Cut two ${fmtIn(Math.abs(rear.pad.x1 - rear.pad.x0))} x ${fmtIn(rear.pad.d1 - rear.pad.d0)} pads from floor plywood scrap, the same thickness as the foam.`, show: ['hard-point'] },
                { text: 'Glue them over the rear post holes. The foam goes around them.', show: ['hard-point'] },
                { text: 'Do not drill them yet. You drill up through the steel holes later, so the holes line up.', show: ['hard-point', '@anchors:post-foot'] },
              ],
            }]
          : []),
        {
          id: 'block-backers', phase: 'close', order: 15, view: 'top', hours: 2, needs: ['furring'],
          tools: ['track-saw', 'socket-set'],
          title: 'Backers for the pulley blocks',
          how: [
            { text: `At each of the ${backers.length} block positions, cut a 10" wide piece of 1/2" plywood long enough to reach the nearest roof bow, up to ${fmtIn(Math.max(...backers.map((x) => x.d1 - x.d0)))}.`, show: ['backer'] },
            { text: 'Bolt each one to its bow with two M6 bolts into rivnuts. It sits in the furring layer: cut the ceiling strip back where they meet.', show: ['backer', 'roof-bow'] },
            { text: 'Mark the block centers on the backer so you can find them through the panel.', show: ['backer'] },
          ],
        },
        {
          id: 'ledgers', phase: 'close', order: 20, view: 'side', hours: 4, needs: ['rivnuts', 'rough-check'],
          tools: ['laser-level', 'miter-saw', 'drill', 'socket-set'],
          title: 'Bolt the bed ledgers to the pillars',
          why: 'The ledgers carry the bed. Both walls must be dead level with each other, or the bed rocks.',
          how: [
            { text: `Snap a level line on each wall at ${fmtIn(lower.ledger.top)}, using a laser or a water level across the van.`, show: ['ledger'] },
            { text: `Cut two 2x4 ledgers ${fmtIn(p.zoneDepth)} long. Drill each one at the M8 rivnuts: ${ledgerBolts / 2} per wall.`, show: ['ledger', '@anchors:rivnut-m8'] },
            { text: 'Bolt them on edge against the pillar faces with fender washers. Snug, not crushed.', show: ['ledger', '@anchors:wall'] },
          ],
          check: 'A level across the van from ledger to ledger reads level at both ends.',
        },
        {
          id: 'posts', phase: 'furniture', order: 20, view: 'aisle', hours: 6, needs: ['floor-vinyl', 'wells', 'wall-panels', 'ledgers', 'post-holes'],
          title: 'Stand the four posts',
          why: 'The posts guide the bunk. If they are not plumb and square, the bunk binds.',
          how: [
            { text: 'Rear feet: from underneath, drill up through each steel hole into the floor plywood, so the holes line up exactly.', show: ['@anchors:post-foot', 'hard-point'] },
            { text: 'Bolt each steel foot down: bolt from the top, then under the van the plate, a fender washer and a nylock nut. Sealant on the plate and in each hole. Snug, do not crush the plywood.', show: ['plate', 'post-foot'] },
            !front
              ? { text: `Front posts start at the bed, because the water tanks fill the wheel wells. Set the front bed beam on the ledgers now, screw a 2 x 2 x 3/16" steel angle to its front face at ${fmtIn(post.front.base)} under each post, stand the post on it and bolt it to the beam with two 3/8" carriage bolts.`, show: ['post-front', 'bed-beam', 'ledger'] }
              : ctx.has('water')
              ? { text: 'Front feet: the same, down in the pocket through the water tank: through the plywood pad, the frame and the tub, with the plate inside the wheel arch. Trim the bolt tails to two threads past the nut.', show: ['plate', 'post-foot', 'post-pad'] }
              : { text: 'Front feet: the same through the wheel well lid, the frame and the tub, with the plate inside the wheel arch. Trim the bolt tails to two threads past the nut.', show: ['plate', 'post-foot', 'well'] },
            { text: 'Stand each post in its foot. Plumb it on two faces with a 4 ft level and clamp it.', show: ['post-rear', 'post-front'] },
            { text: `Square: measure both diagonals between post centers, at the floor and at the top. They must match within 1/8". Rear to front post spacing is ${fmtIn(frontD - rear.d)} at both heights.`, show: ['post-rear', 'post-front'] },
            { text: 'Drill and bolt each post to its foot. At the top, fix each post through the wall panel into the furring row behind it with an angle bracket.', show: ['@anchors:post-top', '@anchors:post-foot'] },
          ],
          check: 'Diagonals equal, every post plumb both ways, nothing rocks when you push a post.',
          tools: ['drill', 'socket-set', 'level', 'tape-measure', 'clamps', 'jack-stands', 'helper'],
        },
        {
          id: 'beams', phase: 'furniture', order: 30, view: 'aisle', hours: 4, needs: ['posts', 'ledgers', 'carcass', 'center-legs'],
          tools: ['miter-saw', 'drill', 'socket-set', 'clamps'],
          title: `${numWord(lower.beams.length, true)} beams across the van`,
          how: [
            { text: `Cut ${numWord(lower.beams.length)} 2x4 beams ${fmtIn(lower.beamLen)} long. Set them on edge on the ledgers.`, show: ['bed-beam'] },
            { text: 'Clamp the rear beam to the front face of the rear posts and the front beam to the back face of the front posts. Drill and bolt two 3/8 carriage bolts per post.', show: ['bed-beam', '@anchors:post-beam'] },
            ctx.has('underbed')
              ? { text: 'The middle beam sits on whatever is under the bed. Screw it down.', show: ['bed-beam', 'partition', 'center-leg'] }
              : { text: 'The middle beam needs support at its center: nothing under the bed holds it.', show: ['bed-beam'] },
            ...(lower.beams.length > 3 ? [{ text: `The other ${numWord(lower.beams.length - 3)} sit between them so the deck never spans more than ${fmtIn(DECK_SPAN)}.`, show: ['bed-beam'] }] : []),
            { text: 'Fix each beam end to the ledger with an angle bracket.', show: ['bed-beam', 'ledger'] },
          ],
        },
        {
          id: 'deck', phase: 'furniture', order: 40, view: 'aisle', hours: 4, needs: ['beams'],
          tools: ['track-saw', 'jigsaw', 'hole-saw', 'drill', 'impact-driver', 'sander'],
          title: 'Lower bed deck',
          how: [
            { text: lower.deckPieces.length === 2 ? `Two sheets of 3/4" plywood that meet over the middle beam, ${fmtIn(lower.length)} wide.` : `${numWord(lower.deckPieces.length, true)} sheets of 3/4" plywood that meet over beams, ${fmtIn(lower.length)} wide.`, show: ['bed-deck'] },
            { text: 'Notch them around the posts and the wall pillars they reach.', show: ['bed-deck', 'post-rear', 'post-front'] },
            { text: 'Drill 1 1/2" vent holes on a 6" grid so the mattress breathes. Seal both faces.', show: ['bed-deck'] },
            { text: 'Screw down to the beams.', show: ['bed-deck', 'bed-beam'] },
          ],
        },
        {
          id: 'bunk-rests', phase: 'furniture', order: 50, view: 'aisle', hours: 4, needs: ['posts'],
          tools: ['miter-saw', 'drill', 'socket-set'],
          title: 'Bunk rests, guide rails and pegs',
          how: [
            { text: `Bolt a 2x4 rest along the inside of each pair of posts with its top at ${fmtIn(stretcher.top)}. The bunk sits on these to sleep.`, show: ['stretcher'] },
            { text: 'Screw an aluminum angle up the inside face of each post as a guide rail.', show: ['guide'] },
            { text: 'Drill each post for a 1/2" steel peg at the raised position.', show: ['post-rear', 'post-front'] },
          ],
        },
        {
          id: 'bunk', phase: 'furniture', order: 60, view: 'aisle', hours: 6, needs: ['bunk-rests'],
          tools: ['miter-saw', 'track-saw', 'pocket-hole-jig', 'clamps', 'drill'],
          title: 'Build the bunk',
          how: [
            { text: `1x4 frame ${fmtIn(bunk.length)} x ${fmtIn(bunk.depth)}, with a center rail, pocket screwed and glued.`, show: ['bunk-frame'] },
            { text: bunkSheets.split ? '1/2" plywood deck in two pieces that meet on the center rail, glued and screwed on top.' : '1/2" plywood deck glued and screwed on top.', show: ['bunk-deck'] },
            { text: 'Print the corner glide pads in PA-CF or ASA, never PLA, and screw them on.', show: ['bunk-frame'] },
            { text: 'Lift it in and set it on the rests. It should slide up the rails without binding.', show: ['bunk-deck', 'stretcher', 'guide'] },
          ],
        },
        {
          id: 'lift', phase: 'furniture', order: 70, view: 'aisle', hours: 4, needs: ['bunk', 'ceiling-panels', 'block-backers'],
          tools: ['drill', 'socket-set', 'ladder'],
          title: 'Pulleys and lift line',
          how: [
            { text: 'Bolt a single block through the ceiling into each backer, and the two gathering blocks above the driver-side front post.', show: ['blocks', 'backer'] },
            { text: 'Run a line from each bunk corner up to its block and over to the gathering blocks, then down to the cam cleat.', show: ['blocks', 'bunk-frame'] },
            { text: 'Even out the four lines so the bunk rises level.', show: ['bunk-frame', 'guide'] },
            { text: 'The rope only lifts. Asleep, the bunk sits on the rests. Driving, it sits on the pegs.', show: ['stretcher', 'post-rear', 'post-front'] },
          ],
        },
        {
          id: 'mattresses', phase: 'finish', order: 10, view: 'aisle', hours: 2, needs: ['deck', 'bunk'],
          tools: ['carving-knife', 'tape-measure'],
          title: 'Mattresses',
          how: [
            { text: `Lower: cut a ${size(lowerMat.id)} mattress to ${fmtIn(lower.length)} x ${fmtIn(lower.depth)} and notch the four corners for the posts. An electric carving knife cuts foam cleanly.`, show: ['lower-mattress'] },
            { text: `Upper: cut a ${size(upperMat.id)} mattress to ${fmtIn(bunk.length)} x ${fmtIn(bunk.depth)}, corners trimmed for the lift lines.`, show: ['bunk-mattress'] },
          ],
        },
        {
          id: 'load-test', phase: 'finish', order: 20, view: 'aisle', hours: 2, needs: ['lift', 'mattresses'],
          tools: ['socket-set'],
          title: 'Load test with sandbags',
          how: [
            { text: 'Put 400 lb of sandbags on the bunk resting on its rests. Leave it overnight.', show: ['bunk-mattress', 'stretcher'] },
            { text: 'Put 500 lb on the lower bed. Leave it overnight.', show: ['lower-mattress'] },
            { text: 'Raise the empty bunk, set the pegs, and hang 150 lb from it for an hour. The pegs carry it while you drive.', show: ['bunk-mattress', 'post-rear', 'post-front'] },
            { text: 'Check every bolt, the ledgers and the post feet. Retighten.', show: ['ledger', 'post-foot', '@anchors:wall', '@anchors:post-beam'] },
          ],
          check: 'Nothing moved, nothing creaks, no gap opened at any joint.',
        },
      ],
      info: {
        'mark-bed': { name: 'Bed outline', note: 'Tape on the steel floor where the lower bed will stand.' },
        'mark-foot': { name: 'Post foot', note: 'Where a steel post foot bolts down. Rear two on the floor, front two on the wheel tubs.' },
        'hard-point': { name: 'Plywood pad', note: 'Replaces the foam under a rear post foot so the bolts clamp wood.', items: ['ply-half'] },
        backer: { name: 'Pulley backer', note: '1/2" plywood across two roof bows.', items: ['ply-birch-1-2'] },
        plate: { name: 'Backing plate', note: '3 x 6 x 3/16" steel under the floor, or inside the wheel arch for the front posts. Sealant on both sides.', items: ['steel-flat', 'bolt-3-8', 'sealant'] },
        'post-foot': { name: 'Post foot', note: '2 x 2 x 3/16" steel angle, 4" long, bolted through the floor.', items: ['steel-angle', 'bolt-3-8'] },
      },
    };
  },
});
