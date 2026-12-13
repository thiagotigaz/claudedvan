import { DECK_PANEL, DECK_SPAN, STOCK, WELL_LID, type Params } from './params';
import { fmtIn } from './format';
import type { Check, PartRow, Status } from '../engine/types';

export type { Check, PartRow, Status };

export type AnchorType = 'wall' | 'post-beam' | 'post-foot' | 'post-top' | 'carcass';

/** A point where the build is fastened to the van or to itself. */
export interface Anchor {
  type: AnchorType;
  x: number;
  h: number;
  d: number;
}

/** What each anchor is, in the order a builder meets them. */
export const ANCHOR_TYPES: { type: AnchorType; label: string; note: string }[] = [
  { type: 'wall', label: 'Ledger to wall', note: 'A 2x4 along each wall, bolted to the steel pillars with M8 rivnuts. This is what really holds the bed.' },
  { type: 'post-beam', label: 'Post to beam', note: 'Two 3/8 carriage bolts per post. Ties posts, beams and bunk rests into one box.' },
  { type: 'carcass', label: 'Carcass to floor', note: 'L brackets screwed into the floor plywood, sides screwed to the wheel well boxes. Stops sliding.' },
  { type: 'post-foot', label: 'Post foot, through the floor', note: 'Steel angle bolted down through the floor with a steel plate underneath. Rear posts through the van floor, front posts through the top of the wheel tub.' },
  { type: 'post-top', label: 'Post top', note: 'Simpson A35 through the wall panel into a furring strip. Keeps the post from leaning.' },
];

/** Rear, middle or front, for naming the deck sheets from the rear doors forward. */
export const deckSheetName = (i: number, n: number) => (i === 0 ? 'rear' : i === n - 1 ? 'front' : n === 3 ? 'middle' : `middle ${i}`);

const grade = (v: number, ok: number, warn: number): Status => (v >= ok ? 'ok' : v >= warn ? 'warn' : 'fail');

/** Turn parameters into all the geometry the drawings, checks and cut list need. */
export function derive(p: Params) {
  // ---------------- shell ----------------
  /** Half the finished interior width at height h. Vertical walls, then an eased curve to the ceiling. */
  const halfAt = (h: number): number => {
    if (h <= p.curveStart) return p.widthLow / 2;
    const t = Math.min(1, (h - p.curveStart) / (p.interiorHeight - p.curveStart));
    return (p.widthLow - (p.widthLow - p.widthTop) * t * t) / 2;
  };
  const wellHalf = p.betweenWells / 2;
  // the under-bed carcass stands against the wheel well boxes, or against water tanks that reach further in
  const underHalf = p.tankDepth > 0 ? Math.min(wellHalf, p.widthLow / 2 - 0.5 - p.tankDepth) : wellHalf;
  const well = { d0: p.wellStart, d1: p.wellStart + p.wellLength, h: p.wellHeight, x0: wellHalf, x1: p.widthLow / 2, tubTop: p.wellHeight - WELL_LID };

  // The wall from the inside out: panel and furring (wallBuild), then the steel pillars,
  // then the cavity where insulation, wires and pipes live, then the outer skin.
  const pillarW = 3;
  const pillars = [1.5];
  for (let d = Math.max(4, p.pillarFirst); d < p.buildLength; d += Math.max(6, p.pillarSpacing)) pillars.push(d);
  const shell = {
    length: p.buildLength,
    wallBuild: p.wallBuild,
    ceilingBuild: p.ceilingBuild,
    cavity: p.wallCavity,
    pillars,
    pillarW,
    /** inner face of the steel pillars, half width */
    pillarAt: (h: number) => halfAt(h) + p.wallBuild,
    /** outer steel skin, half width */
    skinAt: (h: number) => halfAt(h) + p.wallBuild + p.wallCavity,
    /** the passenger-side sliding door opening; nothing gets built across it */
    slider: { d0: p.slideRear, d1: p.slideRear + p.slideWidth },
    /** underside of the roof bows */
    roof: p.interiorHeight + p.ceilingBuild,
  };

  // ---------------- floor ----------------
  const floor = {
    rib: p.floorRib,
    foamTop: p.floorRib + p.floorFoam,
    plyTop: p.floorRib + p.floorFoam + p.floorPly,
    top: p.floorRib + p.floorFoam + p.floorPly + p.floorVinyl,
    /** thickness added above the rib tops, which is what costs headroom */
    buildUp: p.floorFoam + p.floorPly + p.floorVinyl,
  };

  // ---------------- posts ----------------
  // Posts are plumb. They touch the wall at their top, where the body is narrowest,
  // so there is a gap between post and wall lower down.
  const postOuter = halfAt(p.postTop);
  const postInner = postOuter - STOCK.post.t;
  const zone = { d0: p.rearGap, d1: p.rearGap + p.zoneDepth };
  const overWell = (d0: number, d1: number) => postOuter > well.x0 && d1 > well.d0 && d0 < well.d1;
  const rearPost = { d0: zone.d0, d1: zone.d0 + STOCK.post.w, base: 0 };
  rearPost.base = overWell(rearPost.d0, rearPost.d1) ? well.h : 0;
  const frontPost = { d0: zone.d1 - STOCK.post.w, d1: zone.d1, base: 0 };
  // the front posts stand on the wheel well box, or, when a tank fills the wheel well, start at the
  // bed: bolted to the front bed beam, which sits on ledgers bolted to the wall pillars
  frontPost.base = p.frontPostsOnBed ? p.lowerDeck - STOCK.deck.t - STOCK.beam.w : overWell(frontPost.d0, frontPost.d1) ? well.h : 0;
  const wallGapLow = p.widthLow / 2 - postOuter;

  // ---------------- lower bed heights ----------------
  // Three 2x4 beams run across the van, wall to wall, under a plywood deck.
  const beamTop = p.lowerDeck - STOCK.deck.t;
  const beamBottom = beamTop - STOCK.beam.w;
  const lowerLength = p.widthLow + 2 * p.flareDepth;
  // The deck reaches past the pillar faces into the cavity between pillars, so it is notched at each pillar.
  const flarePastPillars = p.flareDepth - p.wallBuild;

  // ---------------- under the bed ----------------
  // One plywood carcass between the wheel wells.
  // Rear half: a single slide-out slab (outdoor kitchen) with a fixed open shelf above it.
  // Front half: two drawers that open forward into the aisle.
  const cT = STOCK.carcassPly.t;
  const innerW = 2 * underHalf - 2 * cT; // clear width between the carcass sides
  const frontT = 0.75; // drawer fronts and the slab's front panel
  const slab = {
    w: innerW - 2 * STOCK.slide.t,
    x0: -(innerW / 2 - STOCK.slide.t),
    top: p.slabTop,
    bottom: p.slabTop - 0.75,
    /** closed position */
    d0: zone.d0 + frontT,
    d1: zone.d0 + frontT + p.slabLength,
    travel: p.slabLength,
    fasciaBottom: 0.25,
    fasciaTop: p.slabTop + p.stoveBay - 0.25,
    cookHeight: p.floorAboveGround + p.slabTop,
  };
  const partition = { d0: slab.d1 + 0.25, d1: slab.d1 + 0.25 + cT };
  const shelf = {
    bottom: p.slabTop + p.stoveBay,
    top: p.slabTop + p.stoveBay + STOCK.drawerPly.t,
    d0: zone.d0,
    d1: partition.d0,
  };
  const cubbyH = beamBottom - shelf.top;
  const opening = innerW / 2 - cT / 2;
  const boxW = opening - 2 * STOCK.slide.t;
  const drawerD0 = partition.d1 + 0.5;
  const drawerD1 = zone.d1 - frontT;
  const drawers = {
    opening,
    boxW,
    boxBottom: 0.5,
    boxTop: beamBottom - 0.5,
    boxH: beamBottom - 1,
    /** box runs from just ahead of the partition to the back of its front panel */
    d0: drawerD0,
    d1: drawerD1,
    len: drawerD1 - drawerD0,
    slideLen: Math.floor((drawerD1 - drawerD0) / 2) * 2,
    frontT,
    /** left edge x of each drawer box */
    boxXs: [-(cT / 2 + STOCK.slide.t + boxW), cT / 2 + STOCK.slide.t],
    /** left edge x of each carcass side */
    sideXs: [-underHalf, underHalf - cT],
    dividerX: -cT / 2,
    carcassT: cT,
    innerW,
    /** which aisle openings are a cupboard with a door instead of a drawer, indexed like `boxXs` (driver, passenger) */
    cupboard: [p.powerCupboard > 0 || p.aisleCupboardDriver > 0, p.aisleCupboardPassenger > 0] as [boolean, boolean],
  };

  // ---------------- lower bed ----------------
  // The beams make the bed, the posts and the carcass one box. Each beam end sits on a
  // 2x4 ledger in the flare recess, and the ledgers bolt to the wall pillars.
  // The rear and front beams sit beamInset in from the bed edges (inside the posts, when there are
  // posts), the middle one over the partition. More go in between wherever the deck would span too far.
  const bt = STOCK.beam.t;
  const midBeam = (partition.d0 + partition.d1) / 2;
  const posts = p.beamInset > 0;
  const rearBeam = { d0: zone.d0 + p.beamInset, d1: zone.d0 + p.beamInset + bt, note: posts ? 'rear, bolted to the front face of the rear posts' : 'rear, flush with the rear edge of the bed' };
  const middle = { d0: midBeam - bt / 2, d1: midBeam + bt / 2, note: 'middle, held up by whatever is under the bed' };
  const frontBeam = { d0: zone.d1 - p.beamInset - bt, d1: zone.d1 - p.beamInset, note: posts ? 'front, bolted to the back face of the front posts' : 'front, flush with the front edge of the bed' };
  const beams = [rearBeam];
  for (const next of [middle, frontBeam]) {
    const last = beams[beams.length - 1];
    const from = (last.d0 + last.d1) / 2;
    const gap = (next.d0 + next.d1) / 2 - from;
    const n = Math.ceil(gap / DECK_SPAN - 1e-9);
    for (let i = 1; i < n; i++) {
      const c = from + (gap * i) / n;
      beams.push({ d0: c - bt / 2, d1: c + bt / 2, note: `extra, so the deck spans no more than ${fmtIn(DECK_SPAN)}` });
    }
    beams.push(next);
  }
  // The deck is two sheets that meet over the middle beam. A sheet is only 48" wide, so a deeper
  // panel splits again over the beam nearest its middle.
  const deckPieces = [
    { d0: zone.d0, d1: midBeam },
    { d0: midBeam, d1: zone.d1 },
  ];
  for (let i = 0; i < deckPieces.length; i++) {
    const dp = deckPieces[i];
    if (dp.d1 - dp.d0 <= DECK_PANEL) continue;
    const half = (dp.d0 + dp.d1) / 2;
    const seams = beams.map((bm) => (bm.d0 + bm.d1) / 2).filter((c) => c > dp.d0 + 6 && c < dp.d1 - 6);
    if (!seams.length) continue;
    const seam = seams.reduce((a, c) => (Math.abs(c - half) < Math.abs(a - half) ? c : a));
    deckPieces.splice(i, 1, { d0: dp.d0, d1: seam }, { d0: seam, d1: dp.d1 });
    i--;
  }
  const lower = {
    deckTop: p.lowerDeck,
    beamTop,
    beamBottom,
    mattressTop: p.lowerDeck + p.lowerMattress,
    length: lowerLength,
    half: lowerLength / 2,
    depth: p.zoneDepth,
    beams,
    /** the beam over the partition: whatever is under the bed holds up its middle */
    middle,
    /** pillar face to pillar face, less 1/8 each end */
    beamLen: 2 * shell.pillarAt(beamBottom) - 0.25,
    /** rear to front, each one meets the next over a beam */
    deckPieces,
    /** a 2x4 on edge along each wall, in the flare recess, under the beam ends */
    ledger: { x0: shell.pillarAt(beamBottom) - STOCK.ledger.t, x1: shell.pillarAt(beamBottom), top: beamBottom, bottom: beamBottom - STOCK.ledger.w, d0: zone.d0, d1: zone.d1 },
    /** the recess in each wall panel that the ledger, beam ends, deck and mattress sit in */
    flare: { bottom: beamBottom - STOCK.ledger.w - 1, top: p.lowerDeck + p.lowerMattress + 0.25 },
  };

  // ---------------- upper bunk ----------------
  const clearance = 0.25;
  const bunkHalf = postInner - clearance;
  const at = (deckTop: number) => ({
    deckTop,
    frameTop: deckTop - STOCK.bunkDeck.t,
    frameBottom: deckTop - STOCK.bunkDeck.t - STOCK.rail.w,
    mattressTop: deckTop + p.bunkMattress,
  });
  const bunkD0 = zone.d0 + STOCK.angle.t + 0.125;
  const bunkD1 = zone.d1 - STOCK.angle.t - 0.125;
  const bunk = {
    half: bunkHalf,
    length: 2 * bunkHalf,
    d0: bunkD0,
    d1: bunkD1,
    depth: bunkD1 - bunkD0,
    sleep: at(p.bunkSleepDeck),
    raised: at(p.bunkRaisedDeck),
    /** t = 0 sleep, t = 1 raised */
    pos: (t: number) => at(p.bunkSleepDeck + (p.bunkRaisedDeck - p.bunkSleepDeck) * t),
  };
  const stretcher = {
    top: bunk.sleep.frameBottom,
    bottom: bunk.sleep.frameBottom - STOCK.stretcher.w,
    x0: postInner - STOCK.stretcher.t,
    x1: postInner,
  };
  const pegH = bunk.raised.frameBottom - 0.25; // center of the peg that holds the raised position

  // ---------------- lift ----------------
  const sheaveH = p.interiorHeight - 1.5;
  const inset = 3;
  const blocks = [
    { x: -(bunkHalf - inset), d: bunkD0 + inset },
    { x: bunkHalf - inset, d: bunkD0 + inset },
    { x: -(bunkHalf - inset), d: bunkD1 - inset },
    { x: bunkHalf - inset, d: bunkD1 - inset },
  ];
  const cleat = { x: -postInner, d: zone.d1, h: 48 };
  const gather = { x: -(bunkHalf - inset), d: bunkD1 - inset };
  const ropeRun = blocks.reduce((sum, b) => {
    const drop = sheaveH - bunk.sleep.frameTop;
    const along = Math.abs(b.x - gather.x) + Math.abs(b.d - gather.d);
    const toCleat = sheaveH - cleat.h;
    return sum + drop + along + toCleat + 36; // 3 ft tail each
  }, 0);

  // ---------------- weights ----------------
  const frameIn = 2 * (bunk.length + bunk.depth) + bunk.depth; // perimeter + center rail
  const liftWeight =
    (frameIn / 12) * 0.65 +
    ((bunk.length * bunk.depth) / 144) * 1.5 +
    ((bunk.length * bunk.depth * p.bunkMattress) / 1728) * 1.8 +
    3;

  // ---------------- post feet ----------------
  // Each post stands in a short steel angle. Two bolts go down through the angle, the floor and a
  // steel plate underneath the van. The front posts stand on the wheel well boxes, so their bolts
  // go through the box lid, a spacer and the top of the steel wheel tub, with the plate inside the arch.
  const fa = STOCK.footAngle;
  const feet = [rearPost, ...(p.frontPostsOnBed ? [] : [frontPost])].flatMap((pp) =>
    [-1, 1].map((s) => {
      const c = (pp.d0 + pp.d1) / 2;
      const inner = s * postInner;
      const onWell = pp.base > 0;
      /** underside of whatever steel the bolts go through */
      const steel = onWell ? well.tubTop : -(p.floorRib + p.floorFoam + p.floorPly + p.floorVinyl);
      return {
        s,
        rear: pp === rearPost,
        onWell,
        base: pp.base,
        d: c,
        /** horizontal leg on the floor, inboard of the post */
        leg: { x0: inner - s * fa.leg, x1: inner, d0: c - fa.len / 2, d1: c + fa.len / 2 },
        bolts: [c - 1.25, c + 1.25].map((d) => ({ x: inner - s * (fa.leg / 2 + 0.1), d })),
        plate: { x0: inner - s * (fa.leg / 2 + STOCK.plate.w / 2), x1: inner - s * (fa.leg / 2 - STOCK.plate.w / 2), d0: c - STOCK.plate.len / 2, d1: c + STOCK.plate.len / 2, top: steel, bottom: steel - STOCK.plate.t },
        /** plywood pad that replaces the floor foam under a rear foot, so the bolts clamp wood */
        pad: { x0: inner - s * (fa.leg + 1), x1: inner + s * 1, d0: c - 4, d1: c + 4 },
      };
    }),
  );

  // ---------------- what holds it ----------------
  // The ledgers hold the bed to the wall pillars. The post feet bolt through the floor to steel plates.
  const anchors: Anchor[] = [];
  const ledgerBolts = pillars.filter((d) => d >= zone.d0 - pillarW / 2 && d <= zone.d1).map((d) => Math.max(d, zone.d0 + 1));
  for (const s of [-1, 1]) {
    for (const d of ledgerBolts) {
      anchors.push({ type: 'wall', x: s * (lower.ledger.x1 - STOCK.ledger.t / 2), h: (lower.ledger.top + lower.ledger.bottom) / 2, d });
    }
    for (const pp of [rearPost, frontPost]) {
      const d = (pp.d0 + pp.d1) / 2;
      const x = s * (postOuter - STOCK.post.t / 2);
      anchors.push({ type: 'post-beam', x, h: (beamTop + beamBottom) / 2, d });
      anchors.push({ type: 'post-top', x: s * postOuter, h: p.postTop - 2, d });
    }
    for (const d of [zone.d0 + 2, zone.d1 - 2]) {
      anchors.push({ type: 'carcass', x: s * (underHalf - cT / 2), h: 1, d });
    }
  }
  for (const f of feet) for (const b of f.bolts) anchors.push({ type: 'post-foot', x: b.x, h: f.base, d: b.d });

  // ---------------- checks ----------------
  const rollover = bunk.sleep.frameBottom - lower.mattressTop;
  const sitUp = bunk.raised.frameBottom - lower.mattressTop;
  const kidsRoom = p.interiorHeight - bunk.sleep.mattressTop;
  const topGap = p.interiorHeight - STOCK.block.h - bunk.raised.mattressTop;
  const railReach = p.postTop - bunk.raised.frameTop;
  // positive: the posts stop short of the finished ceiling. Negative: they would poke through it (low roofs).
  const postClear = p.interiorHeight - p.postTop;
  const checks: Check[] = [
    { id: 'rollover', label: 'Adults, bunk down', value: fmtIn(rollover), status: grade(rollover, 22, 19), detail: 'Lower mattress to underside of the bunk frame. 22"+ lets you roll over.' },
    { id: 'situp', label: 'Adults, bunk raised', value: fmtIn(sitUp), status: grade(sitUp, 34, 30), detail: 'Sit-up room on the lower bed with the bunk parked high.' },
    { id: 'kids', label: 'Kids headroom', value: fmtIn(kidsRoom), status: grade(kidsRoom, 12, 10), detail: 'Upper mattress to ceiling in the sleep position.' },
    { id: 'topgap', label: 'Raised bunk to ceiling blocks', value: fmtIn(topGap), status: grade(topGap, 0.25, 0), detail: 'Space left under the pulley blocks when the bunk is fully raised.' },
    { id: 'railreach', label: 'Post above raised frame', value: fmtIn(railReach), status: grade(railReach, 2, 0.5), detail: 'The posts must reach past the frame at the top of its travel.' },
    { id: 'postheight', label: 'Post top below the ceiling', value: fmtIn(postClear), status: grade(postClear, 0.5, 0), detail: 'Finished ceiling height less the top of the posts. Negative means the posts are taller than the van: lower Top of the four posts, or pick a taller roof.' },
    { id: 'lowerlen', label: 'Lower bed length', value: fmtIn(lower.length), status: grade(lower.length, 72, 70), detail: 'Side to side, including both flares.' },
    { id: 'bunklen', label: 'Upper bunk length', value: fmtIn(bunk.length), status: grade(bunk.length, 58, 54), detail: 'Limited by how far the walls lean in at the top of the posts.' },
    { id: 'drawer', label: 'Front drawer box', value: `${fmtIn(boxW)} x ${fmtIn(drawers.len)}`, status: grade(Math.min(boxW, drawers.len), 20, 16), detail: 'Width by length of each drawer that opens into the aisle.' },
    { id: 'cook', label: 'Cooking height', value: fmtIn(slab.cookHeight), status: slab.cookHeight >= 30 && slab.cookHeight <= 38 ? 'ok' : slab.cookHeight >= 27 && slab.cookHeight <= 41 ? 'warn' : 'fail', detail: 'Slab top above the ground when pulled out. 30" to 38" is comfortable.' },
    { id: 'cubby', label: 'Rear shelf height', value: fmtIn(cubbyH), status: grade(cubbyH, 6, 4), detail: 'Open shelf above the stove bay, reached from the rear doors.' },
    { id: 'lift', label: 'Weight you lift', value: `${Math.round(liftWeight)} lb`, status: liftWeight <= 60 ? 'ok' : liftWeight <= 80 ? 'warn' : 'fail', detail: 'Frame, deck and mattress, hauled 1:1 on the rope.' },
  ];

  // ---------------- cut list ----------------
  const L = fmtIn;
  const parts: PartRow[] = [
    { id: 'post-rear', group: 'Posts and rails', name: 'Rear posts', stock: STOCK.post.name, item: 'lumber-2x4', qty: 2, size: L(p.postTop - rearPost.base), len: p.postTop - rearPost.base, note: 'Steel foot bolted through the floor to a plate under the van, bolted to the rear bed beam, top fixed to the wall furring.' },
    { id: 'post-front', group: 'Posts and rails', name: 'Front posts', stock: STOCK.post.name, item: 'lumber-2x4', qty: 2, size: L(p.postTop - frontPost.base), len: p.postTop - frontPost.base, note: p.frontPostsOnBed ? 'Start at the bed: bolted to the front face of the front bed beam with two carriage bolts and a steel angle under the foot, top fixed to the wall furring. The wheel well below is a water tank.' : frontPost.base ? 'Stand on the wheel well box. Steel foot bolted through the wheel tub, bolted to the front bed beam, top fixed to the wall furring.' : 'Steel foot bolted through the floor. Floor to post top.' },
    { id: 'post-foot', group: 'Posts and rails', name: 'Post feet', stock: STOCK.footAngle.name, qty: feet.length, size: L(fa.len), note: 'Two 3/8" holes in the floor leg, one in the post leg. Prime and paint.' },
    { id: 'plate', group: 'Posts and rails', name: 'Backing plates', stock: STOCK.plate.name, qty: feet.length, size: `${L(STOCK.plate.w)} x ${L(STOCK.plate.len)}`, note: p.frontPostsOnBed ? 'Under the van for the rear posts. Holes match the foot. Paint them.' : 'Under the van for the rear posts, inside the wheel arch for the front posts. Holes match the foot. Paint them.' },
    { id: 'guide', group: 'Posts and rails', name: 'Guide rails', stock: STOCK.angle.name, qty: 4, size: L(p.postTop - stretcher.top), len: p.postTop - stretcher.top, note: 'One per post, from the bunk rest up. Flat leg on the inboard post face, free leg pointing inboard at the outer edge.' },
    { id: 'stretcher', group: 'Posts and rails', name: 'Bunk rests (stretchers)', stock: STOCK.stretcher.name, item: 'lumber-2x4', qty: 2, size: L(p.zoneDepth), len: p.zoneDepth, note: `On edge across the inboard post faces, top at ${L(stretcher.top)}. The bunk sits on these.` },
    { id: 'pegs', group: 'Posts and rails', name: 'Parking pegs', stock: '1/2 steel pin', qty: 4, size: '5"', note: `Through each post at ${L(pegH)} to hold the raised bunk.` },

    { id: 'ledger', group: 'Lower bed', name: 'Wall ledgers', stock: STOCK.ledger.name, item: 'lumber-2x4', qty: 2, size: L(p.zoneDepth), len: p.zoneDepth, note: `On edge against the wall pillars, top at ${L(beamBottom)}. One M8 bolt into a rivnut at each of the ${ledgerBolts.length} pillars it crosses.` },
    { id: 'bed-beam', group: 'Lower bed', name: 'Bed beams', stock: STOCK.beam.name, item: 'lumber-2x4', qty: beams.length, size: L(lower.beamLen), len: lower.beamLen, note: 'On edge, across the van, wall to wall. Ends sit on the ledgers. Rear and front ones bolt to the posts, the middle one sits on the partition.' },
    ...deckPieces.map((dp, i) => ({
      id: 'bed-deck', group: 'Lower bed', name: `Deck, ${deckSheetName(i, deckPieces.length)} sheet`, stock: STOCK.deck.name, qty: 1, size: `${L(lowerLength)} x ${L(dp.d1 - dp.d0)}`,
      note: i === 0 ? `Notch around the posts, and ${L(flarePastPillars)} deep around each wall pillar it reaches. Drill 1 1/2" vent holes on a 6" grid so the mattress breathes.` : `Meets the ${deckSheetName(i - 1, deckPieces.length)} sheet over a beam.`,
    })),
    { id: 'flare', group: 'Lower bed', name: 'Flare boxes', stock: STOCK.drawerPly.name, qty: 2, size: `${L(lower.flare.top - lower.flare.bottom)} x ${L(p.zoneDepth)} x ${L(p.flareDepth)} deep`, note: 'Recess in the wall panel at bed height. The ledger, beam ends, deck and mattress sit in it.' },
    { id: 'lower-mattress', group: 'Lower bed', name: 'Mattress', stock: 'foam', qty: 1, size: `${L(lower.length)} x ${L(lower.depth)} x ${L(p.lowerMattress)}`, note: 'Notch the four corners around the posts.' },

    { id: 'carcass', group: 'Under the bed', name: 'Carcass sides', stock: STOCK.carcassPly.name, qty: 2, size: `${L(beamBottom)} x ${L(p.zoneDepth)}`, note: 'Full depth, screwed to the wheel well boxes and to the floor plywood with L brackets. The space outboard of them at the rear is free for tanks or batteries later.' },
    { id: 'partition', group: 'Under the bed', name: 'Cross partition', stock: STOCK.carcassPly.name, qty: 1, size: `${L(beamBottom)} x ${L(innerW)}`, note: 'Splits the rear kitchen bay from the front drawers. The middle bed beam sits on it.' },
    { id: 'divider', group: 'Under the bed', name: 'Center divider, front bay', stock: STOCK.carcassPly.name, qty: 1, size: `${L(beamBottom)} x ${L(zone.d1 - frontT - partition.d1)}`, note: 'Between the two drawers.' },
    { id: 'slab', group: 'Under the bed', name: 'Kitchen slab', stock: STOCK.carcassPly.name, qty: 1, size: `${L(slab.w)} x ${L(p.slabLength)}`, note: 'Seal it or skin it with laminate. Stove rides at the outer end.' },
    { id: 'slab-fascia', group: 'Under the bed', name: 'Slab front panel', stock: STOCK.carcassPly.name, qty: 1, size: `${L(innerW - 0.25)} x ${L(slab.fasciaTop - slab.fasciaBottom)}`, note: 'Fixed to the slab like a drawer front. Add a latch that locks it shut for driving.' },
    { id: 'shelf', group: 'Under the bed', name: 'Rear shelf', stock: STOCK.drawerPly.name, qty: 1, size: `${L(innerW)} x ${L(shelf.d1 - shelf.d0)}`, note: `Fixed, above the stove bay. ${L(cubbyH)} of open height over it.` },
    { id: 'slides', group: 'Under the bed', name: 'Slab slides', stock: STOCK.slide.name, qty: 1, size: `${L(p.slabLength)} pair`, note: 'Locks both in and out.' },
    { id: 'drawer', group: 'Under the bed', name: 'Front drawer boxes', stock: STOCK.drawerPly.name, qty: 2, size: `${L(boxW)} wide x ${L(drawers.len)} long x ${L(drawers.boxH)} tall`, note: 'Open into the aisle.' },
    { id: 'drawer-front', group: 'Under the bed', name: 'Front drawer fronts', stock: STOCK.carcassPly.name, qty: 2, size: `${L(opening)} x ${L(beamBottom - 0.5)}` },
    { id: 'slides', group: 'Under the bed', name: 'Drawer slides', stock: STOCK.slide.name, qty: 2, size: `${L(drawers.slideLen)} pair`, note: 'Locking, so they stay shut on hills.' },

    { id: 'bunk-frame', group: 'Upper bunk', name: 'Long rails', stock: STOCK.rail.name, item: 'pine-1x4', qty: 2, size: L(bunk.length), len: bunk.length, note: 'Front and rear of the bunk.' },
    { id: 'bunk-frame', group: 'Upper bunk', name: 'Cross rails', stock: STOCK.rail.name, item: 'pine-1x4', qty: 3, size: L(bunk.depth - 2 * STOCK.rail.t), len: bunk.depth - 2 * STOCK.rail.t, note: 'Two ends and a center.' },
    { id: 'bunk-deck', group: 'Upper bunk', name: 'Deck', stock: STOCK.bunkDeck.name, qty: 1, size: `${L(bunk.length)} x ${L(bunk.depth)}`, note: 'Glue and screw to the frame.' },
    { id: 'bunk-mattress', group: 'Upper bunk', name: 'Mattress', stock: 'foam', qty: 1, size: `${L(bunk.length)} x ${L(bunk.depth)} x ${L(p.bunkMattress)}`, note: 'Trim corners for the lift lines.' },
    { id: 'glide', group: 'Upper bunk', name: 'Corner glide pads', stock: '3D print, PA-CF', qty: 4, size: 'L-shaped, 3" tall', note: 'Run against post face and angle leg. Print 4 spares.' },

    { id: 'blocks', group: 'Lift', name: 'Ceiling blocks', stock: STOCK.block.name, qty: 4, size: 'single', note: 'On ceiling furring with a 1/2 ply backer, bolted into two ribs.' },
    { id: 'blocks', group: 'Lift', name: 'Gathering blocks', stock: STOCK.block.name, qty: 2, size: 'double', note: 'Above the driver-side front post.' },
    { id: 'cleat', group: 'Lift', name: 'Cam cleat', stock: 'Harken 150', qty: 1, size: '', note: `Driver-side front post, aisle face, at ${L(cleat.h)}.` },
    { id: 'rope', group: 'Lift', name: 'Lift line', stock: '5/16 double braid polyester', qty: 1, size: `${Math.ceil(ropeRun / 12 / 10) * 10} ft` },
  ];

  return {
    p,
    halfAt,
    shell,
    /** half the width the under-bed has between the wheel well boxes or tanks */
    under: { half: underHalf },
    feet,
    well,
    zone,
    post: { outer: postOuter, inner: postInner, rear: rearPost, front: frontPost, top: p.postTop, wallGapLow },
    lower,
    anchors,
    floor,
    drawers,
    slab,
    shelf,
    partition,
    cubbyH,
    bunk,
    stretcher,
    pegH,
    lift: { sheaveH, blocks, cleat, gather },
    liftWeight,
    checks,
    parts,
  };
}

export type Geo = ReturnType<typeof derive>;
