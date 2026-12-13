/**
 * The resolved dimensions of one build, in inches.
 *
 * Nobody edits this shape directly. The van profile gives the bare shell, the floor and wall
 * modules say how much they build up, and the bed modules add their own heights. `compose`
 * turns all of that into one `Params` that the geometry reads.
 *
 * Heights are measured from the finished floor.
 * Depths (d) are measured forward from the inside face of the closed rear doors.
 * Widths are finished wall to finished wall, centered on the van.
 */
export interface Params {
  // shell, finished
  interiorHeight: number;
  widthLow: number;
  widthTop: number;
  curveStart: number;
  betweenWells: number;
  wellStart: number;
  wellLength: number;
  wellHeight: number;
  doorOpening: number;
  floorAboveGround: number;
  buildLength: number;
  wallCavity: number;
  pillarFirst: number;
  pillarSpacing: number;
  /** passenger-side sliding door: where its opening starts, measured forward from the rear doors, and how wide it is */
  slideRear: number;
  slideWidth: number;
  /** top of the sliding door opening, above the finished floor */
  slideHeight: number;
  // floor build-up
  floorRib: number;
  floorFoam: number;
  floorPly: number;
  floorVinyl: number;
  floorGap: number;
  /** height of the wire chase along the wall */
  wireChase: number;
  /** how far ready-made water tanks over the wheel wells reach in from the wall; 0 when there are none */
  tankDepth: number;
  /** 1 when the front bunk posts start at the bed instead of the floor, because something (a water tank) fills the wheel well */
  frontPostsOnBed: number;
  /** which side the electrical bay is on: -1 driver, 1 passenger */
  baySide: number;
  /** 1 when the batteries and inverter go in a cupboard under the bed (the driver-side aisle drawer space), 0 when they go in the wall bay */
  powerCupboard: number;
  /** 1 when the driver-side aisle opening under the bed is a cupboard with a hinged door, not a drawer */
  aisleCupboardDriver: number;
  /** 1 when the passenger-side aisle opening under the bed is a cupboard with a hinged door, not a drawer */
  aisleCupboardPassenger: number;
  /** which wall the wire chase runs on: -1 driver, 1 passenger, 0 both */
  chaseSide: number;
  // wall and ceiling build-up: furring plus panel
  wallBuild: number;
  ceilingBuild: number;
  // bed zone
  flareDepth: number;
  rearGap: number;
  zoneDepth: number;
  /** how far the rear and front beams sit in from the bed edges: the post width with posts, 0 without */
  beamInset: number;
  postTop: number;
  // lower bed
  lowerDeck: number;
  lowerMattress: number;
  // upper bunk
  bunkSleepDeck: number;
  bunkRaisedDeck: number;
  bunkMattress: number;
  // under the bed
  slabLength: number;
  slabTop: number;
  stoveBay: number;
}

/** Actual (not nominal) lumber and stock sizes. */
export const STOCK = {
  post: { t: 1.5, w: 3.5, name: '2x4' },
  rail: { t: 0.75, w: 3.5, name: '1x4 pine' },
  stretcher: { t: 1.5, w: 3.5, name: '2x4' },
  beam: { t: 1.5, w: 3.5, name: '2x4' },
  ledger: { t: 1.5, w: 3.5, name: '2x4' },
  furring: { t: 0.75, w: 2.5, name: '1x3 pine' },
  deck: { t: 0.75, name: '3/4 ply' },
  bunkDeck: { t: 0.5, name: '1/2 birch ply' },
  drawerPly: { t: 0.5, name: '1/2 ply' },
  carcassPly: { t: 0.75, name: '3/4 birch ply' },
  angle: { leg: 1, t: 0.125, name: '1 x 1 x 1/8 aluminum angle' },
  footAngle: { leg: 2, t: 0.1875, len: 4, name: '2 x 2 x 3/16 steel angle' },
  plate: { w: 3, len: 6, t: 0.1875, name: '3 x 6 x 3/16 steel plate' },
  slide: { t: 0.75, name: '500 lb locking slide' },
  block: { h: 2.5, name: 'Harken 29 mm block' },
} as const;

/** Widest beam spacing under the 3/4 ply deck, center to center. The mattress spreads the load. */
export const DECK_SPAN = 28;

/** Deepest deck panel: the width of a 4x8 sheet, because the panel runs across the van. */
export const DECK_PANEL = 48;

/** A typical two-burner propane camp stove, lid closed. Drawn for scale only. */
export const STOVE = { w: 21, d: 13.5, h: 4.5 } as const;

/** The plywood box over each wheel tub sits this far above the steel: a 1/2 lid on a 1 1/2 spacer frame. */
export const WELL_LID = 2;
/** Each wheel well box side is 1/2 ply plus a layer of insulation. */
export const WELL_SIDE = 0.9;
