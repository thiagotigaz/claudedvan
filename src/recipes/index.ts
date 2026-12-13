import type { Recipe } from '../engine/types';

/** Starting points to copy. A recipe is plain data: share it as JSON. */
export const RECIPES: Recipe[] = [
  {
    id: 'family-four-transit',
    name: 'Family of four, Transit 148',
    blurb: 'Two adults on a fixed bed across the van, two kids on a bunk that lifts out of the way. A galley with a fridge and sink, overhead cabinets, a toilet cabinet with a portable Porta Potti (any showers are outside), rooftop air conditioning, a ceiling TV and a sound system with a DSP amplifier. The hot water comes from a 120V tank under the sink, and a 2,000 W inverter lets the air conditioner run all night. The 2nd-row bench folds flat. Cook outside on a slab at the rear doors too. The van is shown in Oxford White (Ford YZ) as a sample colour: the owner has no van yet.',
    van: 'transit-148-hr',
    modules: {
      floor: 'floor-foam-ply',
      walls: 'walls-ply',
      vent: 'maxxfan',
      seats: 'bench-fold',
      bed: 'bunk-over-bed',
      underbed: 'slab-drawers',
      water: 'wheel-well-tanks',
      galley: 'galley-build',
      bathroom: 'toilet-cabinet',
      storage: 'overhead-cabinets',
      climate: 'roof-ac-12v',
      heat: 'diesel-heater',
      // the 120V tank under the sink: no propane in this build (owner pick, 2026-12-07, ADR-0025)
      hotwater: 'water-heater-120v',
      media: 'ceiling-tv',
      power: 'lifepo4-12v',
      solar: 'solar-rigid',
      electrical: 'electrical-star',
      audio: 'sound-dsp',
      plumbing: 'pex-roughin',
    },
    values: {
      // cargo van: no factory 2nd-row anchors (owner decision 2026-12-03, ADR-0012)
      'bench-fold.anchors': 'drill',
      'ceiling-tv.size': '40',
      // 5" lower than the stock mount: the smallest drop that clears the bunk's front edge from the lower bed, lying down
      'ceiling-tv.drop': 5,
      'sound-dsp.height': 60,
      // the counter reaches back over the driver tank to the bed: the tank stands in a cupboard at its rear end
      'galley-build.start': 'over',
      // from the bed's front posts, 54", to the bench
      'galley-build.length': 56,
      // the family's camp stove, used on the counter, at the end away from the sink
      'galley-build.stove': 'portable',
      // an upright fridge is narrower along the counter than a chest, leaving a real sink cabinet
      'galley-build.fridge': 'upright',
      'toilet-cabinet.length': 21,
      // the Porta Potti 565E, pinned so a change of the module default cannot move this build
      'toilet-cabinet.toilet': 'cassette',
      'lifepo4-12v.dcdc': '50',
      'lifepo4-12v.place': 'cupboard',
      // 2,000 W carries the 120V water heater and the AC (owner pick, 2026-12-07)
      'lifepo4-12v.inverter': '2000',
      // two 300 Ah batteries: one gives only 6.6 of 8 h of AC (spec family-build-fixes §2, D2 = A)
      'lifepo4-12v.count': 2,
      'solar-rigid.count': 3,
      // owner decision 2026-12-09 (#140): the passenger-side aisle drawer hits the toilet cabinet when open, and the driver side is already the power cupboard
      'slab-drawers.aisle': 'passenger-cupboard',
    },
    contingency: 12,
    // Oxford White (Ford YZ): a sample colour, not the owner's van (they have none yet)
    finishes: { exterior: 'factory/YZ' },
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
  {
    id: 'family-bath-front-transit',
    name: 'Family of four, bathroom by the bench',
    blurb: 'The family build with the toilet cabinet moved to the front, on the driver side against the back of the bench, and a shorter galley between it and the bed, starting over the wheel well. The whole passenger side stays open, so the sliding door opens onto the aisle and the toilet is the first thing inside it. A folding 2nd-row bench and a full sound system.',
    van: 'transit-148-hr',
    modules: {
      floor: 'floor-foam-ply',
      walls: 'walls-ply',
      vent: 'maxxfan',
      seats: 'bench-fold',
      bed: 'bunk-over-bed',
      underbed: 'slab-drawers',
      galley: 'galley-later',
      bathroom: 'toilet-cabinet',
      climate: 'roof-ac-12v',
      media: 'ceiling-tv',
      electrical: 'electrical-star',
      audio: 'sound-dsp',
      plumbing: 'pex-roughin',
    },
    values: {
      // cargo van: no factory 2nd-row anchors (owner decision 2026-12-03, ADR-0012)
      'bench-fold.anchors': 'drill',
      'ceiling-tv.size': '40',
      'ceiling-tv.drop': 5,
      'toilet-cabinet.side': 'driver',
      'toilet-cabinet.position': 'front',
      'toilet-cabinet.toilet': 'cassette',
      'galley-later.length': 30,
      'galley-later.gapToSeat': 26,
      // owner decision 2026-12-09 (#140): the driver-side aisle drawer hits the galley when open
      'slab-drawers.aisle': 'driver-cupboard',
    },
    contingency: 12,
  },
  {
    id: 'couple-wetbath-transit',
    name: 'Couple with a wet bath, power on the passenger side',
    blurb: 'A fixed bed across the back, a shower room on the passenger side ahead of it, stopping short of the sliding door, and a narrower galley across the aisle. The electrical bay sits behind the passenger wheel well, near the bathroom fan, with a wire chase on both walls. The shower water crosses under the floor from the tank on the driver side. Hot water stays capped until a water heater goes in.',
    van: 'transit-148-hr',
    modules: {
      floor: 'floor-foam-ply',
      walls: 'walls-ply',
      vent: 'maxxfan',
      bed: 'platform-bed',
      underbed: 'open-garage',
      galley: 'galley-later',
      bathroom: 'wet-bath',
      electrical: 'electrical-star',
      audio: 'speakers-4',
      plumbing: 'pex-roughin',
    },
    values: {
      'wet-bath.depth': 26,
      'wet-bath.length': 25,
      'galley-later.depth': 20,
      'electrical-star.side': 'passenger',
      'electrical-star.chaseWall': 'both',
    },
    contingency: 12,
  },
  {
    id: 'couple-sprinter',
    name: 'Couple, Sprinter 144',
    blurb: 'Two adults on a fixed bed across the back, an open garage underneath, wires and water run now for a galley later on the driver side. The Sprinter is the narrowest van here, so the bed flares 2\" into each wall to reach a full 72\" across, and the galley ends over the wheel well, which the checks flag. No Sprinter number comes from a Mercedes document: every one is an estimate, so measure your van before you cut.',
    van: 'sprinter-144-hr',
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
    values: {
      // 70.4" wide less the wall build-up is short of 72" across; 2" of flare on each side makes up the difference
      'platform-bed.flareDepth': 2,
    },
    contingency: 12,
  },
  {
    id: 'couple-promaster',
    name: 'Couple, ProMaster 159',
    blurb: 'Two adults on a fixed bed across the back, no bunk and no posts. The ProMaster is wide enough that the bed needs no flare into the walls. An open garage underneath, wires and water run now for a galley later. Its roof is lower than a Transit, so check the sit-up room.',
    van: 'promaster-159-hr',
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
    values: {
      // 75.6" wide is already more than 72" across, so the bed does not need to reach into the walls
      'platform-bed.flareDepth': 0,
    },
    contingency: 12,
  },
];

export const recipeById = (id: string) => RECIPES.find((r) => r.id === id);
