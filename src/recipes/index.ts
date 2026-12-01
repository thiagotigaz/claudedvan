import type { Recipe } from '../engine/types';

/** Starting points to copy. A recipe is plain data: share it as JSON. */
export const RECIPES: Recipe[] = [
  {
    id: 'family-four-transit',
    name: 'Family of four, Transit 148',
    blurb: 'Two adults on a fixed bed across the van, two kids on a bunk that lifts out of the way. Cook outside on a slab at the rear doors. Wires and water run now for a galley later.',
    van: 'transit-148-hr',
    modules: {
      floor: 'floor-foam-ply',
      walls: 'walls-ply',
      vent: 'maxxfan',
      bed: 'bunk-over-bed',
      underbed: 'slab-drawers',
      galley: 'galley-later',
      electrical: 'electrical-star',
      audio: 'speakers-4',
      plumbing: 'pex-roughin',
    },
    values: {},
    contingency: 12,
  },
  {
    id: 'bare-bones-transit',
    name: 'Bare bones weekender, Transit 148',
    blurb: 'Same beds, an open garage underneath instead of drawers, a simpler floor, wool insulation, no plumbing or speakers. The cheapest way to sleep four.',
    van: 'transit-148-hr',
    modules: {
      floor: 'floor-ply-only',
      walls: 'walls-ply',
      vent: 'maxxfan',
      bed: 'bunk-over-bed',
      underbed: 'open-garage',
      electrical: 'electrical-star',
    },
    values: { 'walls-ply.insulation': 'wool' },
    contingency: 12,
  },
  {
    id: 'family-four-promaster',
    name: 'Family of four, ProMaster 159',
    blurb: 'The family layout in a ProMaster. Its roof is lower, so both beds sit lower, and its floor is too low to cook on a rear slab, so the space under the bed is an open garage. Check every number before trusting it.',
    van: 'promaster-159-hr',
    modules: {
      floor: 'floor-foam-ply',
      walls: 'walls-ply',
      vent: 'maxxfan',
      bed: 'bunk-over-bed',
      underbed: 'open-garage',
      galley: 'galley-later',
      electrical: 'electrical-star',
      plumbing: 'pex-roughin',
    },
    values: {
      'bunk-over-bed.lowerDeck': 22,
      'bunk-over-bed.bunkSleepDeck': 54,
      'bunk-over-bed.bunkRaisedDeck': 67.5,
      'bunk-over-bed.postTop': 70.5,
    },
    contingency: 12,
  },
  {
    id: 'couple-transit',
    name: 'Couple, Transit 148',
    blurb: 'Two adults on a fixed bed across the back, no bunk and no posts. An open garage underneath for bikes and bins, wires and water run now for a galley later.',
    van: 'transit-148-hr',
    modules: {
      floor: 'floor-foam-ply',
      walls: 'walls-ply',
      vent: 'maxxfan',
      bed: 'platform-bed',
      underbed: 'open-garage',
      galley: 'galley-later',
      electrical: 'electrical-star',
      plumbing: 'pex-roughin',
    },
    values: {},
    contingency: 12,
  },
];

export const recipeById = (id: string) => RECIPES.find((r) => r.id === id);
