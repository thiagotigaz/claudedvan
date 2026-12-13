/**
 * The pieces every van, module and recipe is made of.
 *
 * Coordinates are inches. x runs across the van (driver side negative), h is height above the
 * finished floor, d is depth forward from the inside face of the closed rear doors.
 */
import type { Geo } from '../model/derive';
import type { Params } from '../model/params';

export type Source = 'spec' | 'estimate' | 'measured' | 'design';

export interface NumDef {
  kind?: 'num';
  value: number;
  source: Source;
  label: string;
  note?: string;
  /** URL of the published source for a `spec` value, or of the builder measurement for an `estimate` */
  ref?: string;
  step?: number;
  /** smallest value that makes sense; defaults to 0 */
  min?: number;
  max?: number;
}
export interface ChoiceDef {
  kind: 'choice';
  value: string;
  choices: { id: string; label: string }[];
  label: string;
  note?: string;
}
export type ParamDef = NumDef | ChoiceDef;
export type ParamDefs = Record<string, ParamDef>;
export type ValuesOf<D extends ParamDefs> = { [K in keyof D]: D[K] extends ChoiceDef ? string : number };
export type Value = number | string;

/** One colour the van maker offered, with the code the maker uses for it. */
export interface Paint {
  /** the maker's paint code, e.g. Ford's two-character code */
  code: string;
  name: string;
  /** US model years it was offered on this van */
  years: [from: number, to: number];
  /** where the name and code were read */
  ref: string;
  /** display colour: our approximation unless hexRef cites a published swatch */
  hex: string;
  hexSource: 'estimate' | 'swatch';
  hexRef?: string;
}

/** A van model: the bare shell, before anything is built into it. */
export interface VanProfile {
  id: string;
  name: string;
  /** Manufacturer, the top group in the Setup van picker. */
  make: string;
  /** Nominal wheelbase in inches, the second group in the picker. */
  wheelbase: number;
  /** Roof label, the last choice in the picker. */
  roof: string;
  blurb: string;
  params: VanDefs;
  /** what the maker's upfit manual says, applied to the build: rules added to steps, floor zones not to drill */
  manual?: VanManual;
  /** the maker's exterior paint list; left out when no maker document has been read for this van */
  paints?: Paint[];
}

/** A rule from the van maker's upfit manual, added to a step whenever the build has that step. */
export interface ManualRule {
  step: string;
  text: string;
  /** page in the manual, as "p. 148" */
  page: string;
  show?: string[];
}
/**
 * A floor area the maker says to drill only with care (over the fuel tank).
 * `d0`/`d1` run along the van from the front edge of the sliding door opening, which is the B pillar
 * (forward positive); `x0`/`x1` across from the center line, driver side negative.
 */
export interface NoDrillZone {
  id: string;
  label: string;
  page: string;
  x0: number;
  x1: number;
  d0: number;
  d1: number;
  /** only some vans have it (an option), so a hole in it is worth a look, not a stop */
  optional?: string;
}
export interface VanManual {
  /** short name, shown after every rule: "Ford BEMM 12/2020" */
  name: string;
  /** where the maker publishes it */
  ref: string;
  /** the maker's connection point for upfitters' charging and power feeds (Ford's CCP2); a van without one charges from the starter battery */
  upfit?: { id: string; label: string; amps: number; page: string; where: string };
  rules: ManualRule[];
  noDrill: NoDrillZone[];
  /** what to do at a hole in a no-drill zone, added to the step that drills it */
  drillCare: string;
}
export type VanKey =
  | 'heightBare' | 'widthLowBare' | 'widthTopBare' | 'curveStartBare'
  | 'slideRear' | 'slideWidth' | 'slideHeight'
  | 'wellsBare' | 'wellStart' | 'wellLength' | 'wellTub'
  | 'doorOpening' | 'floorAboveGround' | 'floorRib'
  | 'buildLength' | 'wallCavity' | 'pillarFirst' | 'pillarSpacing';
export type VanDefs = Record<VanKey, NumDef>;

/** The order a van gets built in. A step can only need steps from its own or an earlier phase. */
export const PHASES = [
  { id: 'prep', name: 'Prep the shell', note: 'Bare steel. Strip, clean, mark every location, cut holes in the body.' },
  { id: 'floor', name: 'Floor', note: 'Holes through the floor first, then every layer glued down.' },
  { id: 'rough', name: 'Rough-in, walls open', note: 'Rivnuts, insulation, every wire and pipe. Nothing gets closed until it is tested and photographed.' },
  { id: 'close', name: 'Close walls and ceiling', note: 'Furring, ledgers, panels. After this, the walls only open with a saw.' },
  { id: 'furniture', name: 'Bed and furniture', note: 'Built on the finished floor and fastened to the closed walls.' },
  { id: 'finish', name: 'Finish and test', note: 'Mattresses, load tests, first night in the driveway.' },
] as const;
export type PhaseId = (typeof PHASES)[number]['id'];

/** A rule, standard or maker's manual that a check or an instruction rests on. */
export interface Cite {
  /** "NFPA 1192", "ABYC E-11", "Ford BEMM 12/2020", "MTI 35-741 manual" */
  name: string;
  /** "6.1.2", "p. 148" */
  section?: string;
  url: string;
}

/** What a check is about, in the order the lists show them. A check with no group counts as `fit`. */
export const CHECK_GROUPS = [
  { id: 'safety', name: 'Safety' },
  { id: 'electrical', name: 'Electrical' },
  { id: 'fit', name: 'Fit and comfort' },
] as const;
export type CheckGroupId = (typeof CHECK_GROUPS)[number]['id'];

/** Families of parts that usually get the same finish. Modules tag their parts with one of these ids. */
export const FINISH_GROUPS = [
  { id: 'walls', name: 'Walls' },
  { id: 'ceiling', name: 'Ceiling' },
  { id: 'cabinet-boxes', name: 'Cabinet boxes' },
  { id: 'cabinet-fronts', name: 'Doors and drawer fronts' },
  { id: 'counters', name: 'Counters' },
  { id: 'bed-frame', name: 'Bed frame' },
  { id: 'exterior', name: 'Van paint' },
] as const;
export type FinishGroupId = (typeof FINISH_GROUPS)[number]['id'];

const NFPA_URL = 'https://docinfofiles.nfpa.org/files/AboutTheCodes/1192/1192_A2025_REC_AAA_PIResponses.pdf';
const ecfr = (n: number) => `https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.${n}`;
const NFPA = 'NFPA 1192 (2021)';
const ABYC_URL = 'https://law.resource.org/pub/us/cfr/ibr/inc/ansi/abyc.e-11.2003.pdf';

/** The sources the checks and the safety rules name, by the ids of docs/specs/wiring-and-safety.md §4.2. */
export const CITES = {
  'N-ESC': { name: NFPA, section: '6.4.1.1–6.4.1.4, 6.4.2, 6.4.4, 6.4.5', url: NFPA_URL },
  'A-SW': { name: 'ABYC E-11 (2003)', section: '11.7.1.2.1–11.7.1.2.3', url: ABYC_URL },
  'M-SMOKE': {
    name: 'BRK/First Alert FG250RV manual', section: 'install',
    url: "https://forestriverinc.com/files/Component-Manuals/Safety/BRK%20-%20Smoke%20Detector%20Model%20FG250RV%20User's%20Manual.pdf",
  },
  'M-LFP1': {
    name: 'Victron Lithium Smart battery manual', section: '4.4, 4.5.1, 4.7.3',
    url: 'https://www.victronenergy.com/media/pg/Lithium_Battery_Smart/en/installation.html',
  },
  'M-LFP2': {
    name: 'LiTime LiFePO4 manual', section: 'install',
    url: 'https://au.litime.com/pages/litime-12v-50ah-lifepo4-battery-use-manual',
  },
  'N-CO': { name: NFPA, section: '6.1.2', url: NFPA_URL },
  'N-LP': { name: NFPA, section: '6.1.3.1', url: NFPA_URL },
  'N-LPC': { name: NFPA, section: '5.2.5.1, 5.2.5.3, 5.2.6.2, 5.2.7.1, 5.2.9', url: NFPA_URL },
  'N-EXH': { name: NFPA, section: '6.6.2.4, 6.6.3.2', url: NFPA_URL },
  'F-207': { name: 'FMVSS 207', section: 'S4.2', url: ecfr(207) },
  'F-208': { name: 'FMVSS 208', section: 'S4.2.3', url: ecfr(208) },
  'F-209': { name: 'FMVSS 209', section: 'S1', url: ecfr(209) },
  'F-210': { name: 'FMVSS 210', section: 'S4.2.2', url: ecfr(210) },
  'F-225': { name: 'FMVSS 225', section: 'S2', url: ecfr(225) },
  'M-CO': {
    name: 'Atwood (Kidde) 900-0143-LPM manual', section: 'install',
    url: 'https://forestriverinc.com/files/Component-Manuals/Safety/Atwood%20-%20Carbon%20Monoxide%20Alarm%20Model%20900-0143-LPM,%20900-0140-LPM%20User%20Guide.pdf',
  },
  'M-LP': {
    name: 'MTI Safe-T-Alert 35-741/742 manual', section: 'install',
    url: "https://forestriverinc.com/files/Component-Manuals/Safety/Safe%20T%20Alert%20-%20LPCO%20Alarm%20Model%2035-741,%2035-742%20User's%20Manual.pdf",
  },
  'M-HEAT': {
    name: 'Webasto Air Top 2000 STC installation manual', section: '2.4.1, 2.5.1, 4',
    url: 'https://cdn.shopify.com/s/files/1/0713/6359/2382/files/webasto-airtop-2000-stc-installation-manual.pdf',
  },
  'F-BEMM': { name: 'Ford BEMM 12/2020', section: 'p. 148', url: 'https://www.fordpro.com/en-us/upfit/publications/' },
} satisfies Record<string, Cite>;

export type ViewKey = 'aisle' | 'rear' | 'side' | 'top' | 'under';

/**
 * One instruction inside a step. `show` names what the 3D view points at while you read it:
 * part, run or fixture ids, `prefix*` for a family of ids, `@fixtures` for every wire and pipe end,
 * `@runs` or `@runs:<system>` for wires and pipes, `@anchors:<type>` for fastening points.
 */
export interface HowStep {
  text: string;
  show?: string[];
  view?: ViewKey;
  /** The rules this instruction rests on. */
  cite?: Cite[];
  /** Parts for this sub-step: catalog ids (bought) or part ids (in the 3D). */
  parts?: string[];
  /** Tools for this sub-step only: catalog ids, a subset of Step.tools. */
  tools?: string[];
  /** Things used up: sealant, tape, screws. Catalog ids. */
  consumables?: string[];
  /** What to verify before the next sub-step. */
  check?: string;
  /** The picture for this sub-step. */
  figure?: Figure;
  /** Electrical sub-steps: the connections this sub-step makes. */
  connect?: Connection[];
  /** A wait that must pass before the next sub-step: "cure 24 h before rain". */
  wait?: { text: string; hours?: number };
  /** The system this sub-step belongs to. Defaults to the step's. */
  system?: SystemId;
}

/** One end of a wire. `terminal` may be '' until hand-written content fills it. */
export interface Terminal { part: string; terminal: string }

/** One wire between two terminals. */
export interface Connection {
  id: string;
  from: Terminal;
  to: Terminal;
  /** Wire: gauge and length come from circuits() and Run when the model has them. */
  wire?: { gauge?: string; ft?: number; colour?: string; item?: string };
  /** How the end is made: "ring lug, crimped", "ferrule", "screw terminal". */
  lug?: string;
  /** Torque, N·m, from the maker's manual. Never estimated. */
  torque?: { nm: number; cite: Cite };
  /** Where it falls in the order of connecting. */
  order?: 'first' | 'middle' | 'last' | 'after-power-up';
  /** Parts of the model that this connection restates; filled by the generator. */
  run?: string;
  branch?: string;
}

export type SystemId =
  | 'structure' | 'dc' | 'ac' | 'plumbing-fresh' | 'plumbing-grey' | 'plumbing-hot'
  | 'propane' | 'heat' | 'vent';

/** The picture for a sub-step. Generated figures name what to draw; drawn ones name a file. */
export interface Figure {
  kind: 'connection' | 'schematic' | 'drawing' | 'photo';
  of?: string[];
  src?: string;
  caption?: string;
  cite?: Cite[];
}
export type How = string | HowStep;
export const howOf = (h: How): HowStep => (typeof h === 'string' ? { text: h } : h);

export interface Step {
  id: string;
  phase: PhaseId;
  /** Position inside the phase. Steps from different modules interleave by this number. */
  order: number;
  title: string;
  why?: string;
  how: How[];
  check?: string;
  /** instructions that go after anything other modules add to this step */
  howEnd?: How[];
  /** Steps that must be done first. Ids of modules that are not in the recipe are ignored. */
  needs?: string[];
  tools?: string[];
  hours?: number;
  /** why a second person is needed, e.g. "4 × 8 ft panels go up overhead" */
  helper?: string;
  /** the steps that need this one wait this many days: glue, sealant or finish curing */
  wait?: { days: number; why: string; ref: string };
  view?: ViewKey;
  /** filled in by compose */
  module?: string;
}

export type SolidKind =
  | 'lumber' | 'ply' | 'foam' | 'metal' | 'well' | 'insul' | 'drawer' | 'steel' | 'vinyl'
  | 'mattress' | 'mark' | 'future' | 'deadener' | 'plate';

/** An axis-aligned box. */
export interface Solid {
  part: string;
  kind: SolidKind;
  step: string;
  x0: number;
  x1: number;
  h0: number;
  h1: number;
  d0: number;
  d1: number;
  /** moves with the bunk */
  move?: boolean;
  /** slides with this moving part (Project.movers) */
  mover?: string;
  /** part of a wall or the ceiling: hidden when you look from that side, so you can see in */
  layer?: 'wall' | 'ceiling';
  /** hidden from this step on, because something covers it */
  until?: string;
  /** the finish group this part belongs to */
  finish?: FinishGroupId;
  /** filled in by compose: the module that added it */
  module?: string;
}

/** A part that slides, swings or lifts: the solids that name it with `mover` move by `fraction × travel`. */
export interface Mover {
  id: string;
  label: string;
  /** filled in by compose: the module that declared it */
  module: string;
  step: string;
  /** inches moved when fully open, from closed */
  travel: { x?: number; h?: number; d?: number };
  source: Exclude<Source, 'measured'>;
  ref?: string;
  note?: string;
}

/** A ribbon that follows the wall curve, `offset` inches outboard of the finished wall face. Side 0 is the ceiling, `offset` inches above it, across the full width. */
export interface Surface {
  part: string;
  kind: 'panel' | 'insul' | 'steel' | 'pillar';
  step: string;
  side: -1 | 0 | 1;
  h0: number;
  h1: number;
  d0: number;
  d1: number;
  offset: number;
  /** the finish group this part belongs to */
  finish?: FinishGroupId;
}

export type RunSystem = 'dc' | 'main' | 'ac' | 'spk' | 'cold' | 'hot' | 'fill';
export type Pt = [x: number, h: number, d: number];

/** A wire, pipe or hose, as a path through the walls. */
export interface Run {
  id: string;
  system: RunSystem;
  label: string;
  from: string;
  to: string;
  step: string;
  pts: Pt[];
  /** catalog item it is cut from */
  item: string;
  /** computed by compose: path length plus tails, feet */
  ft?: number;
}

/**
 * What a powered fixture draws, for the circuits (wiring-and-safety §5.1).
 * Peak running current, not the daily average that `Load` holds for the energy budget.
 */
export interface Draw {
  /** current the circuit carries while the load runs flat out, amps at 12 V (or at 120 V for `ac`) */
  amps: number;
  source: 'spec' | 'estimate';
  /** manual or spec sheet page for a `spec` draw */
  ref?: string;
  note?: string;
  /** the fuse or breaker the maker names, if it names one */
  fuse?: number;
  /** voltage drop allowed, percent: 10 for lights, 3 for everything else */
  drop: 3 | 10;
}

/** The end of a run: a socket, light, speaker or stub left for later. */
export interface Fixture {
  id: string;
  label: string;
  note?: string;
  system: RunSystem;
  /** catalog item of the wire or pipe it needs, for wired and plumbed fixtures */
  cable?: string;
  /** socket, light or valve fitted at the end, bought per fixture */
  fitting?: string;
  /** what it draws, for every fixture with a `cable` and a `dc`, `ac` or `main` system */
  draw?: Draw;
  step: string;
  x: number;
  h: number;
  d: number;
  /** filled in by compose: the module that published it */
  module?: string;
}

/** A hole through the van's floor steel, checked against the maker's no-drill zones. */
export interface FloorHole {
  id: string;
  label: string;
  step: string;
  x: number;
  d: number;
}
export interface Anchor {
  type: string;
  step: string;
  x: number;
  h: number;
  d: number;
}
export interface AnchorType {
  type: string;
  label: string;
  note: string;
  color: string;
}

export interface BomLine {
  item: string;
  qty: number;
  step: string;
  /** what it is for, shown next to the price */
  for?: string;
  /** bought in a later phase (tanks, appliances) */
  later?: boolean;
}

export interface PartInfo {
  name: string;
  note?: string;
  /** catalog items this part is made from */
  items?: string[];
}

export type Status = 'ok' | 'warn' | 'fail';
export interface Check {
  id: string;
  label: string;
  value: string;
  status: Status;
  detail: string;
  /** What the check is about; no group counts as `fit`. */
  group?: CheckGroupId;
  /** The rules the check is measured against. */
  sources?: Cite[];
}

export interface PartRow {
  id: string;
  group: string;
  name: string;
  stock: string;
  qty: number;
  size: string;
  /** Length in inches for linear stock, used to count boards. */
  len?: number;
  /** catalog item the boards are bought as */
  item?: string;
  /** step it is cut and fitted in */
  step?: string;
  note?: string;
}

/** Something that draws power from the house battery, for the energy budget. */
export interface Load {
  id: string;
  label: string;
  /** average draw while it runs, watts at the battery */
  watts: number;
  hoursPerDay: number;
  /** watts at 120V while it runs, through the inverter; a load with this runs only when the inverter can carry it */
  acW?: number;
  /** step that installs it */
  step?: string;
}

/** Something that charges the house battery every day: panels, an alternator charger. */
export interface Charge {
  id: string;
  label: string;
  kind: 'solar' | 'alternator';
  /** rated watts: panel watts, or charger amps times 12.8 V */
  watts: number;
}

/** A box another module needs inside the electrical bay. The power system packs it with its own. */
export interface BayItem {
  part: string;
  label: string;
  step: string;
  /** along the van, tall, and out from the wall, inches */
  size: [len: number, tall: number, deep: number];
  later?: boolean;
}

export type PowerKind =
  | 'battery' | 'main-fuse' | 'switch' | 'shunt' | 'busbar' | 'fuse-block' | 'dcdc' | 'inverter' | 'inverter-charger'
  | 'shore-charger' | 'solar-controller' | 'pv-breaker' | 'station' | 'feeder' | 'transfer' | 'ac-panel';

/** A part of the power system with its ratings, for `circuits()` (wiring-and-safety §5.3, §5.4). Draws no solid, step or line. */
export interface PowerPart {
  kind: PowerKind;
  id: string;
  label: string;
  /** catalog item it is bought as */
  item?: string;
  /** rating in amps: a fuse block's or charger's, the current a feeder carries */
  amps?: number;
  watts?: number;
  /** battery bank capacity, amp-hours, all batteries together */
  ah?: number;
  /** battery bank BMS continuous amps, all batteries together */
  bmsAmps?: number;
  /** the fuse or breaker the maker or the module puts on it, amps */
  fuse?: number;
  /** catalog item of its wire, and the one-way length in feet, when the module knows them */
  wire?: string;
  ft?: number;
}

/** Everything every module added, for a module that can only judge the whole build. */
export interface Whole {
  loads: Load[];
  charges: Charge[];
  bay: BayItem[];
  solids: Solid[];
}

/** Numbers a build reports for comparing, beside its checks. */
export interface Facts {
  /** gallons the fresh tanks hold */
  freshGal?: number;
  /** gallons the grey tanks hold */
  greyGal?: number;
  /** days from a full battery with these loads and this charging; Infinity when charging keeps up */
  powerDays?: number;
  /** what the battery gives from full, watt-hours */
  usableWh?: number;
}

/** What a module adds to the build. Every list is optional. */
export interface Contribution {
  steps?: Step[];
  /** instructions added to another module's step, like the marks a bed adds to the layout */
  extend?: { step: string; how: How[] }[];
  /**
   * authored detail for this module's own `how` lines, keyed by step id and then by the 0-based
   * place in the list the module itself returned (before any other module's `extend` lines)
   */
  detail?: Record<string, Record<number, Partial<Omit<HowStep, 'text'>>>>;
  solids?: Solid[];
  /** the moving parts this module's solids slide with, closed; compose fills in `module` */
  movers?: Omit<Mover, 'module'>[];
  surfaces?: Surface[];
  runs?: Run[];
  fixtures?: Fixture[];
  anchors?: Anchor[];
  anchorTypes?: AnchorType[];
  /** every hole this module drills through the floor steel */
  holes?: FloorHole[];
  bom?: BomLine[];
  parts?: PartRow[];
  info?: Record<string, PartInfo>;
  checks?: Check[];
  /** daily power draw, for the energy budget */
  loads?: Load[];
  /** daily charging, for the energy budget */
  charges?: Charge[];
  /** boxes for the electrical bay, placed by the power system */
  bay?: BayItem[];
  /** the power system's parts and their ratings, for the circuits (wiring-and-safety §5.3) */
  power?: PowerPart[];
  /** numbers this module reports for comparing builds; no two modules set the same key */
  facts?: Facts;
  /** runs once every module has contributed, for checks that need the whole build (the energy budget, what fits the bay) */
  settle?: (all: Whole) => Pick<Contribution, 'checks' | 'solids' | 'facts'>;
}

export interface Ctx {
  /** resolved flat dimensions: the van shell after floor and wall build-up, plus bed values */
  p: Params;
  /** geometry of the shell and the bed */
  g: Geo;
  /** bunk position, 0 sleep to 1 raised */
  t: number;
  /** which module fills a slot, if any */
  has: (slot: SlotId) => string | undefined;
  /** fixtures added by modules earlier in the slot order: what the wiring and plumbing must reach */
  fixtures: Fixture[];
  /** boxes added by modules earlier in the slot order, to find free space (the galley, the fan) */
  solids: Solid[];
  /** the van maker's no-drill floor zones in build coordinates (d from the rear doors), so a module can keep its holes out of them */
  noDrill?: { x0: number; x1: number; d0: number; d1: number }[];
}

export const SLOTS = [
  { id: 'floor', name: 'Floor', required: true },
  { id: 'walls', name: 'Walls and ceiling', required: true },
  { id: 'vent', name: 'Roof fan', required: false },
  { id: 'seats', name: '2nd-row bench', required: false, none: { name: 'The bench the van came with', blurb: 'Keep the factory bench, or whatever is bolted there now. Drawn for orientation only.' } },
  { id: 'bed', name: 'Bed', required: false },
  { id: 'underbed', name: 'Under the bed', required: false },
  { id: 'water', name: 'Water tanks', required: false },
  { id: 'galley', name: 'Galley', required: false },
  { id: 'bathroom', name: 'Bathroom', required: false },
  { id: 'climate', name: 'Air conditioning', required: false },
  { id: 'heat', name: 'Heat', required: false },
  { id: 'hotwater', name: 'Hot water', required: false },
  { id: 'media', name: 'TV', required: false },
  { id: 'power', name: 'Batteries and charging', required: false },
  { id: 'solar', name: 'Solar', required: false },
  { id: 'audio', name: 'Sound', required: false },
  { id: 'storage', name: 'Overhead storage', required: false },
  { id: 'electrical', name: 'Electrical rough-in', required: false },
  { id: 'plumbing', name: 'Plumbing rough-in', required: false },
] as const;
export type SlotId = (typeof SLOTS)[number]['id'];

export interface ModuleDef<D extends ParamDefs = ParamDefs> {
  id: string;
  slot: SlotId;
  name: string;
  blurb: string;
  params: D;
  /** slots that must be filled for this module to work */
  requires?: SlotId[];
  /** belted seats in the van with this module in, the two front seats included (Explore cards show it) */
  seats?: number;
  /** people its beds sleep (Explore cards add these up) */
  sleeps?: number;
  /** the flat dimensions this module decides (floor build-up, wall build-up, bed heights) */
  resolve?: (v: ValuesOf<D>) => Partial<Params>;
  build: (ctx: Ctx, v: ValuesOf<D>) => Contribution;
}

/** A shareable starting point: a van, one module per slot, and any changed values. */
export interface Recipe {
  id: string;
  name: string;
  blurb: string;
  van: string;
  modules: Partial<Record<SlotId, string>>;
  /** changed values, keyed `<owner>.<param>` where owner is `van` or a module id */
  values: Record<string, Value>;
  /** percent added on top for mistakes and forgotten hardware */
  contingency: number;
  /** catalog items swapped for an alternative in the same group: { modules' item id: chosen item id } */
  swaps?: Record<string, string>;
  /**
   * Keyed by a finish group id or a part id (a part id wins over its group). Values:
   * `paint/#2f4f4f`, `paint/navy`, `stain/walnut`, `clear`, `natural`, `factory/YZ`.
   * A key left out uses the group's default.
   */
  finishes?: Record<string, string>;
  /** steps finished on the real van */
  done?: string[];
  /** the weekend calendar's settings; never in share links */
  calendar?: CalendarSettings;
}

/** the weekend calendar's settings; never in share links */
export type CalendarSettings = {
  start?: string;                    // YYYY-MM-DD; absent: this or the next weekend
  hours?: number;                    // a weekend, 1 to 40, in halves; absent: 8
  weekends?: Record<string, number>; // a Saturday → that weekend's hours, 0 to 40; 0 = off
  onlineDays?: number;               // 0 to 90; absent: 14
  target?: string;                   // YYYY-MM-DD, "Keep this finish date"
};

export const defineModule = <D extends ParamDefs>(m: ModuleDef<D>) => m as unknown as ModuleDef<ParamDefs>;

/** The recipe with one catalog item swapped for an alternative, or back to the default. */
export function swapItem(r: Recipe, asked: string, to: string): Recipe {
  const swaps = { ...(r.swaps ?? {}) };
  if (to === asked) delete swaps[asked];
  else swaps[asked] = to;
  return { ...r, swaps };
}
