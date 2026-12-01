import type { ModuleDef } from '../engine/types';
import { FLOOR_FOAM_PLY, FLOOR_PLY_ONLY } from './floor';
import { WALLS_PLY } from './walls';
import { MAXXFAN } from './vent';
import { BUNK_OVER_BED } from './bunk';
import { PLATFORM_BED } from './platform';
import { OPEN_GARAGE, SLAB_DRAWERS } from './underbed';
import { GALLEY_LATER } from './galley';
import { ELECTRICAL_STAR, SPEAKERS } from './electrical';
import { PEX_ROUGHIN } from './plumbing';
import { TOILET_CABINET, WET_BATH } from './bathroom';
import { ROOF_AC_12V, ROOF_AC_120V } from './climate';
import { CEILING_TV } from './media';
import { DIESEL_COMBI, DIESEL_HEATER, SHORE_HEAT } from './heat';
import { WATER_HEATER_120V, WATER_HEATER_PROPANE } from './hotwater';

/**
 * Every module the tool knows. To add one: write it next to these, export it, list it here.
 * The Setup page offers every module whose `slot` matches.
 */
export const MODULES: ModuleDef[] = [
  FLOOR_FOAM_PLY,
  FLOOR_PLY_ONLY,
  WALLS_PLY,
  MAXXFAN,
  BUNK_OVER_BED,
  PLATFORM_BED,
  SLAB_DRAWERS,
  OPEN_GARAGE,
  GALLEY_LATER,
  TOILET_CABINET,
  WET_BATH,
  ROOF_AC_12V,
  ROOF_AC_120V,
  DIESEL_HEATER,
  DIESEL_COMBI,
  SHORE_HEAT,
  WATER_HEATER_120V,
  WATER_HEATER_PROPANE,
  CEILING_TV,
  ELECTRICAL_STAR,
  SPEAKERS,
  PEX_ROUGHIN,
];

export const moduleById = (id: string) => MODULES.find((m) => m.id === id);
