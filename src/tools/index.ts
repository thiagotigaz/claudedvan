/**
 * The tools a build needs. Steps name them by id in `tools`, so the Tools page lists only what
 * your modules use, and when each tool is first needed. Prices come from `data/catalog-tools-*.csv`:
 * the row `tool-<id>` is the default buying option, and rows sharing its `Group` are the others.
 */

export const TOOL_GROUPS = [
  {
    id: 'cut',
    name: 'Cutting',
    note: 'Which saws? On a budget: a circular saw with a straight-edge guide, plus a jigsaw. That does every cut here, slower. Best value for this build: a track saw for the plywood, a jigsaw for curves and cutouts, a miter saw for the lumber. A table saw only pays off if you build many drawers and cabinets.',
  },
  { id: 'drill', name: 'Drilling and fastening', note: 'A drill and an impact driver as a kit, on one battery system, is the best buy here.' },
  { id: 'measure', name: 'Measuring and layout', note: 'Every mark measures from the chalk line and the rear door face, never from the last mark.' },
  { id: 'metal', name: 'Cutting the van', note: 'Every hole in the steel gets filed, primed and sealed. Look underneath before you drill the floor.' },
  { id: 'electric', name: 'Electrical', note: 'Good crimps matter more than good wire: a cheap crimper makes loose lugs that get hot.' },
  { id: 'plumb', name: 'Plumbing', note: 'Push-fit fittings, so no crimp tool: a clean square cut and a depth mark are all they need.' },
  { id: 'finish', name: 'Finishing and cleanup', note: '' },
  { id: 'safety', name: 'Safety and access', note: 'For every step, whatever you build.' },
] as const;
export type ToolGroupId = (typeof TOOL_GROUPS)[number]['id'];

export interface ToolDef {
  id: string;
  name: string;
  group: ToolGroupId;
  /** must: the steps need it. worth: saves real time. borrow: used once or twice, so borrow or rent it */
  need: 'must' | 'worth' | 'borrow';
  /** what it does in this build */
  why: string;
  /** other tools that can do this one's job, usually cheaper and slower */
  instead?: string[];
  /** only useful alongside this tool, and shown whenever it is */
  with?: string;
  /** this tool's default buying option comes with that tool's kit, so it costs nothing extra */
  kit?: string;
  /** shown for every build, whatever the steps say */
  always?: boolean;
  /** the catalog row to price it from, when it is not `tool-<id>` */
  buy?: string;
  /** a person, not a tool: no price */
  person?: boolean;
}

export const TOOLS: ToolDef[] = [
  // cutting
  { id: 'track-saw', group: 'cut', need: 'must', name: 'Track saw', instead: ['circular-saw'], why: 'Breaks 4x8 plywood down into straight, splinter-free panels on the garage floor: subfloor, bed deck, carcass sides, wall panels. The saw that does most of this build.' },
  { id: 'circular-saw', group: 'cut', need: 'worth', name: 'Circular saw', why: 'The budget way to the same cuts: clamp a straight-edge guide for plywood, use a speed square for 2x4s. Skip it if you buy a track saw and a miter saw.' },
  { id: 'straight-edge', group: 'cut', need: 'worth', with: 'circular-saw', name: 'Straight-edge clamp guide, 8 ft', why: 'Turns a circular saw into a straight plywood saw. Not needed with a track saw.' },
  { id: 'miter-saw', group: 'cut', need: 'worth', name: 'Miter saw', instead: ['circular-saw'], why: 'Square, repeatable crosscuts on posts, ledgers, beams, furring and the bunk frame.' },
  { id: 'table-saw', group: 'cut', need: 'worth', name: 'Jobsite table saw', instead: ['track-saw'], why: 'Rips drawer sides, dividers and cabinet parts to identical widths fast. Optional: the track saw does every cut here.' },
  { id: 'jigsaw', group: 'cut', need: 'must', name: 'Jigsaw', why: 'Curves and cutouts: notches around posts and pillars, socket holes, the sink hole, the curved cabinet ends. With metal blades, the roof holes.' },
  { id: 'multitool', group: 'cut', need: 'worth', name: 'Oscillating multi-tool', why: 'Trims a panel or strip already in place, and cuts the floor back around the wheel tubs.' },
  { id: 'hole-saw', group: 'cut', need: 'must', name: 'Hole saw kit', why: 'Round holes: the drains through the floor and the 1 1/2" vent holes in the bed deck.' },
  { id: 'utility-knife', group: 'cut', need: 'must', name: 'Utility knife and blades', why: 'Foam board, Thinsulate, deadener, vinyl, FRP and the cardboard templates.' },
  { id: 'carving-knife', group: 'cut', need: 'worth', name: 'Electric carving knife', why: 'Cuts mattress foam to size with a clean edge.' },

  // drilling and fastening
  { id: 'drill', group: 'drill', need: 'must', name: 'Cordless drill/driver', why: 'Pilot holes, step-bit holes in the steel, hinges, and every screw if you have nothing else.' },
  { id: 'impact-driver', group: 'drill', need: 'worth', kit: 'drill', name: 'Impact driver', why: 'Drives hundreds of screws and bolts without stripping them, and saves swapping bits in the drill all day.' },
  { id: 'bits', group: 'drill', need: 'must', with: 'drill', name: 'Drill and driver bit set', why: 'Pilot bits from 1/8", 3/8" for the bolts, a countersink, and the driver bits for trim-head screws.' },
  { id: 'step-drill', group: 'drill', need: 'must', name: 'Step drill bits', why: 'Clean holes in sheet steel: every rivnut, the cable glands, the heater and post holes.' },
  { id: 'rivnut-tool', group: 'drill', need: 'must', name: 'Rivnut tool', buy: 'rivnut-tool', why: 'Sets the M6 and M8 threaded inserts in the pillars and roof bows that the furring, bed and backers bolt to.' },
  { id: 'socket-set', group: 'drill', need: 'must', name: 'Socket and wrench set', why: 'Seat bolts, rivnut bolts, post feet, beam bolts and the heater studs.' },
  { id: 'torque-wrench', group: 'drill', need: 'must', name: 'Torque wrench', why: 'Battery lugs and roof rack feet go to a set torque: too loose gets hot or leaks, too tight strips.' },
  { id: 'torx-bits', group: 'drill', need: 'must', name: 'Torx bit set', why: 'The van\'s own seat and trim bolts.' },
  { id: 'trim-tools', group: 'drill', need: 'must', name: 'Trim removal tools', why: 'Pops the plastic wall trim and clips without breaking them.' },
  { id: 'clamps', group: 'drill', need: 'must', name: 'Bar clamps, four or more', why: 'Hold beams to posts while you drill, panels while glue sets, and the saw guide.' },
  { id: 'pocket-hole-jig', group: 'drill', need: 'worth', name: 'Pocket hole jig', why: 'The bunk frame and drawer boxes are pocket screwed and glued.' },
  { id: 'hinge-jig', group: 'drill', need: 'worth', name: '35 mm hinge jig and Forstner bit', why: 'Drills the cups for the concealed door hinges square and to depth.' },
  { id: 'm8-tap', group: 'drill', need: 'must', name: 'M8 x 1.25 tap', why: 'Cleans paint out of the factory roof points before the rack feet go on.' },
  { id: 'caulk-gun', group: 'drill', need: 'must', name: 'Caulking gun', why: 'Construction adhesive, lap sealant and silicone.' },

  // measuring
  { id: 'tape-measure', group: 'measure', need: 'must', name: 'Tape measure, 25 ft', why: 'Every mark in the layout table.' },
  { id: 'chalk-line', group: 'measure', need: 'must', name: 'Chalk line', why: 'The center line down the floor that every mark measures from.' },
  { id: 'speed-square', group: 'measure', need: 'must', name: 'Speed square', why: 'Square marks on lumber and plywood, and a saw guide for crosscuts.' },
  { id: 'level', group: 'measure', need: 'must', name: '4 ft level', why: 'Posts plumb, the galley and bed level.' },
  { id: 'laser-level', group: 'measure', need: 'worth', name: 'Cross-line laser level', why: 'Puts the ledger line on both walls at once. A parked van is rarely level, so level to the van, not the world.' },

  // the van's steel
  { id: 'metal-blades', group: 'metal', need: 'must', name: 'Jigsaw metal-cutting blades', why: 'The fan, air conditioner and wall heater holes in the van skin.' },
  { id: 'deburr', group: 'metal', need: 'must', name: 'File and deburring tool', why: 'Smooths every cut edge in the steel before primer, so paint sticks and wires are not cut.' },
  { id: 'wire-brush', group: 'metal', need: 'must', name: 'Wire brush or wire wheel', why: 'Takes rust back to sound steel before the converter.' },
  { id: 'jack-stands', group: 'metal', need: 'must', name: 'Floor jack and jack stands', why: 'Checking under the van before you drill the floor, and the heater work under it. Never under a van held by a jack alone.' },
  { id: 'headlamp', group: 'metal', need: 'must', name: 'Headlamp', why: 'Finding pilot holes from underneath, and inside the walls.' },

  // electrical
  { id: 'multimeter', group: 'electric', need: 'must', name: 'Multimeter', why: 'Continuity on every run before the walls close, and voltage at every connection.' },
  { id: 'wire-stripper', group: 'electric', need: 'must', name: 'Wire strippers', why: 'Clean strips on 18 to 10 AWG without nicking the strands.' },
  { id: 'crimper', group: 'electric', need: 'must', name: 'Ratcheting crimper', why: 'Insulated terminals and ferrules that do not pull out.' },
  { id: 'lug-crimper', group: 'electric', need: 'must', name: 'Hydraulic lug crimper', why: 'The big battery and inverter lugs, 4 AWG to 2/0. A hammer crimper makes lugs that get hot.' },
  { id: 'heat-gun', group: 'electric', need: 'must', name: 'Heat gun', why: 'Heat shrink on every crimp, and softens deadener on a cold day.' },
  { id: 'mc4-crimper', group: 'electric', need: 'must', name: 'MC4 crimper and spanners', why: 'The solar panel connectors.' },
  { id: 'fish-tape', group: 'electric', need: 'worth', name: 'Wire fish tape', why: 'Pulls wire through the pillars and along the roof.' },
  { id: 'label-maker', group: 'electric', need: 'worth', name: 'Label maker', why: 'Both ends of every wire, so you can find one in five years.' },

  // plumbing
  { id: 'pex-cutter', group: 'plumb', need: 'must', name: 'PEX cutter and depth tool', buy: 'pex-cutter', why: 'Square cuts and the depth mark for push-fit fittings.' },
  { id: 'pump-gauge', group: 'plumb', need: 'must', name: 'Bike pump and pressure gauge', why: 'Pressure-tests the capped water lines for 24 hours before the walls close.' },
  { id: 'ptfe-tape', group: 'plumb', need: 'must', name: 'PTFE tape', why: 'Threaded tank and pump fittings.' },

  // finishing
  { id: 'hard-roller', group: 'finish', need: 'must', name: 'Deadener hard roller', why: 'Rolls the deadener into the steel so no air stays under it.' },
  { id: 'sander', group: 'finish', need: 'worth', name: 'Random orbit sander', why: 'Smooths the birch, the bed deck edges and the butcher block before sealing.' },
  { id: 'roller', group: 'finish', need: 'must', name: 'Paint roller and tray', why: 'Rolls primer and paint on the wall and ceiling panels and the painted furniture parts.' },
  { id: 'brush', group: 'finish', need: 'must', name: 'Paint brush', why: 'Cuts in along the edges, and brushes the clear coat and stain on the parts.' },
  { id: 'shop-vac', group: 'finish', need: 'must', name: 'Shop vacuum', always: true, why: 'Metal shavings out of the van after every hole, before they rust. Dust out before glue.' },

  // safety
  { id: 'safety-glasses', group: 'safety', need: 'must', name: 'Safety glasses', always: true, why: 'Every cut and every hole: steel chips fly.' },
  { id: 'hearing', group: 'safety', need: 'must', name: 'Hearing protection', always: true, why: 'Saws in a steel box are louder than in the open.' },
  { id: 'respirator', group: 'safety', need: 'must', name: 'Respirator with P100 and vapor cartridges', always: true, why: 'Sanding dust, spray adhesive and sealant fumes in a closed van.' },
  { id: 'gloves', group: 'safety', need: 'must', name: 'Cut-resistant gloves', always: true, why: 'Cut steel edges and deadener foil are sharp.' },
  { id: 'ladder', group: 'safety', need: 'must', name: 'Step ladder, 6 ft', why: 'Roof work on a high roof van.' },
  { id: 'helper', group: 'safety', need: 'must', name: 'A helper', person: true, why: 'Roof units, ceiling panels and the posts need a second pair of hands.' },
];

const byId = new Map(TOOLS.map((t) => [t.id, t]));
export const toolById = (id: string) => byId.get(id);
/** The catalog row a tool is priced from. */
export const toolItemId = (t: ToolDef) => t.buy ?? `tool-${t.id}`;
