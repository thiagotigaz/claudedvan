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
import { LIFEPO4_12V, POWER_STATION } from './power';
import { SOLAR_FLEX, SOLAR_RIGID } from './solar';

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
  CEILING_TV,
  LIFEPO4_12V,
  POWER_STATION,
  SOLAR_RIGID,
  SOLAR_FLEX,
  ELECTRICAL_STAR,
  SPEAKERS,
  PEX_ROUGHIN,
];

export const moduleById = (id: string) => MODULES.find((m) => m.id === id);
