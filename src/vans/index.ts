import type { VanProfile } from '../engine/types';
import { transit148hr } from './transit-148-hr';
import { transit148elhr } from './transit-148el-hr';
import { transit130lr } from './transit-130-lr';
import { transit148lr } from './transit-148-lr';
import { promaster159hr } from './promaster-159-hr';

/** Every van the tool knows. To add one, copy a profile, change the numbers, set make, wheelbase and roof, and list it here. */
export const VANS: VanProfile[] = [transit148hr, promaster159hr, transit148elhr, transit130lr, transit148lr];
export const vanById = (id: string) => VANS.find((v) => v.id === id) ?? VANS[0];

export interface VanWheelbaseGroup {
  wheelbase: number;
  vans: VanProfile[];
}
export interface VanMakeGroup {
  make: string;
  wheelbases: VanWheelbaseGroup[];
}

const ROOF_ORDER = ['Low roof', 'High roof', 'Extended high roof'];

/** Vans grouped for the picker: make (first-seen order), then wheelbase (ascending), then roof (low to high). */
export function vanGroups(vans: VanProfile[] = VANS): VanMakeGroup[] {
  const out: VanMakeGroup[] = [];
  for (const v of vans) {
    let m = out.find((g) => g.make === v.make);
    if (!m) {
      m = { make: v.make, wheelbases: [] };
      out.push(m);
    }
    let w = m.wheelbases.find((g) => g.wheelbase === v.wheelbase);
    if (!w) {
      w = { wheelbase: v.wheelbase, vans: [] };
      m.wheelbases.push(w);
    }
    w.vans.push(v);
  }
  const rank = (v: VanProfile) => {
    const i = ROOF_ORDER.indexOf(v.roof);
    return i < 0 ? ROOF_ORDER.length : i;
  };
  for (const m of out) {
    m.wheelbases.sort((a, b) => a.wheelbase - b.wheelbase);
    for (const w of m.wheelbases) w.vans.sort((a, b) => rank(a) - rank(b)); // stable: unknown roofs keep list order
  }
  return out;
}
