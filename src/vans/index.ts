import type { VanProfile } from '../engine/types';
import { transit148hr } from './transit-148-hr';
import { transit148elhr } from './transit-148el-hr';
import { transit130lr } from './transit-130-lr';
import { transit130mr } from './transit-130-mr';
import { transit148lr } from './transit-148-lr';
import { promaster159hr } from './promaster-159-hr';
import { sprinter144hr } from './sprinter-144-hr';

/** Every van the tool knows. To add one, copy a profile, change the numbers, and list it here. Append: `vanById` falls back to the first. */
export const VANS: VanProfile[] = [transit148hr, promaster159hr, transit148elhr, transit130lr, transit148lr, transit130mr, sprinter144hr];
export const vanById = (id: string) => VANS.find((v) => v.id === id) ?? VANS[0];
