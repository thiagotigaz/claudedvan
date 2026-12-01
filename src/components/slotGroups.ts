import { SLOTS } from '../engine/types';

type Slot = (typeof SLOTS)[number];

/** Sections of the Setup page, in the order they show. */
export const GROUPS = [
  { id: 'shell', name: 'Shell', note: 'Floor, walls, ceiling and what goes through the roof.' },
  { id: 'sleeping', name: 'Sleeping', note: 'Beds, and what lives under them.' },
  { id: 'living', name: 'Living', note: 'Kitchen, bathroom, storage and screens.' },
  { id: 'systems', name: 'Systems', note: 'Wires, power, water, air and heat.' },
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

  bed: 'sleeping',
  bunk: 'sleeping',
  underbed: 'sleeping',
  seating: 'sleeping',
  seats: 'sleeping',

  layout: 'living',
  galley: 'living',
  kitchen: 'living',
  fridge: 'living',
  table: 'living',
  bathroom: 'living',
  storage: 'living',
  cabinets: 'living',
  overhead: 'living',
  media: 'living',
  lighting: 'living',

  electrical: 'systems',
  power: 'systems',
  battery: 'systems',
  charging: 'systems',
  solar: 'systems',
  audio: 'systems',
  plumbing: 'systems',
  water: 'systems',
  climate: 'systems',
  heat: 'systems',
  heater: 'systems',
};

export const groupOf = (slotId: string): GroupId => GROUP_OF[slotId] ?? 'other';

/** Every slot in its section, keeping the engine's slot order inside each one. Empty sections are left out. */
export function groupSlots(slots: readonly Slot[] = SLOTS): { id: GroupId; name: string; note: string; slots: Slot[] }[] {
  return GROUPS.map((g) => ({ ...g, slots: slots.filter((s) => groupOf(s.id) === g.id) })).filter((g) => g.slots.length > 0);
}
