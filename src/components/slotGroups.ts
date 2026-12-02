import { SLOTS } from '../engine/types';

type Slot = (typeof SLOTS)[number];

/**
 * Sections of the Setup page, in the order they show. Small sections, one per thing you decide
 * about (where you sleep, what you cook on, where the power comes from), so none of them grows
 * into a long list as modules are added.
 */
export const GROUPS = [
  { id: 'shell', name: 'Shell', note: 'Floor, walls, ceiling and what goes through the roof.' },
  { id: 'seats', name: 'Seats and beds', note: 'The 2nd-row bench, the beds, and what lives under them.' },
  { id: 'kitchen', name: 'Kitchen, bath and storage', note: 'Galley, bathroom and cabinets.' },
  { id: 'water', name: 'Water', note: 'Tanks, pipes and hot water.' },
  { id: 'power', name: 'Power', note: 'The wiring, batteries, chargers and solar.' },
  { id: 'comfort', name: 'Heat and cooling', note: 'Air conditioning and heat.' },
  { id: 'media', name: 'TV and sound', note: 'Screen, speakers and amplifier.' },
  { id: 'other', name: 'Other', note: 'Slots that have no section yet.' },
] as const;
export type GroupId = (typeof GROUPS)[number]['id'];

/**
 * Which section each slot sits in. Slot ids that are not listed here land in "Other", so a new
 * slot always shows up; add it here to move it into a section. Some ids are listed ahead of the
 * modules that will fill them.
 */
export const GROUP_OF: Record<string, GroupId> = {
  floor: 'shell',
  walls: 'shell',
  insulation: 'shell',
  ceiling: 'shell',
  windows: 'shell',
  vent: 'shell',
  roof: 'shell',

  seats: 'seats',
  seating: 'seats',
  bed: 'seats',
  bunk: 'seats',
  underbed: 'seats',

  layout: 'kitchen',
  galley: 'kitchen',
  kitchen: 'kitchen',
  fridge: 'kitchen',
  table: 'kitchen',
  bathroom: 'kitchen',
  storage: 'kitchen',
  cabinets: 'kitchen',
  overhead: 'kitchen',

  water: 'water',
  plumbing: 'water',
  hotwater: 'water',

  electrical: 'power',
  power: 'power',
  battery: 'power',
  charging: 'power',
  solar: 'power',
  lighting: 'power',

  climate: 'comfort',
  heat: 'comfort',
  heater: 'comfort',

  media: 'media',
  audio: 'media',
};

export const groupOf = (slotId: string): GroupId => GROUP_OF[slotId] ?? 'other';

/** Every slot in its section, keeping the engine's slot order inside each one. Empty sections are left out. */
export function groupSlots(slots: readonly Slot[] = SLOTS): { id: GroupId; name: string; note: string; slots: Slot[] }[] {
  return GROUPS.map((g) => ({ ...g, slots: slots.filter((s) => groupOf(s.id) === g.id) })).filter((g) => g.slots.length > 0);
}
