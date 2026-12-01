import type { VanProfile } from '../engine/types';
import { transit148hr } from './transit-148-hr';
import { transit148elhr } from './transit-148el-hr';
import { promaster159hr } from './promaster-159-hr';
import { promaster159exthr } from './promaster-159ext-hr';

/** Every van the tool knows. To add one, copy a profile, change the numbers, and list it here. */
export const VANS: VanProfile[] = [transit148hr, promaster159hr, transit148elhr, promaster159exthr];
export const vanById = (id: string) => VANS.find((v) => v.id === id) ?? VANS[0];
