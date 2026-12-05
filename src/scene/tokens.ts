import { useEffect, useState } from 'react';
import type { RunSystem, SolidKind } from '../engine/types';

// Colours and labels for the 3D model. No three.js here: the Build page uses them for its legend,
// and it must stay out of the three.js chunk (PF-04).

export const KIND_TOKEN: Record<SolidKind, string> = {
  lumber: '--wood', ply: '--ply', foam: '--foam-3d', metal: '--metal', well: '--well-3d', insul: '--insul', drawer: '--drawer',
  steel: '--steel-3d', vinyl: '--vinyl-3d', mattress: '--mattress-3d', mark: '--mark', future: '--future', deadener: '--deadener', plate: '--plate',
};
export const SYSTEM_TOKEN: Record<RunSystem, string> = {
  dc: '--w-dc', main: '--w-main', ac: '--w-ac', spk: '--w-spk', cold: '--p-cold', hot: '--p-hot', fill: '--p-fill',
};
export const SYSTEM_LABEL: Record<RunSystem, string> = {
  dc: '12V', main: 'Charging, 2 AWG', ac: '120V', spk: 'Speaker', cold: 'Cold water', hot: 'Hot water', fill: 'Fill hose',
};

/** Read the theme's colors so the model matches the rest of the app in light and dark mode. */
export function useTokens() {
  const read = () => {
    const cs = getComputedStyle(document.documentElement);
    return (t: string) => cs.getPropertyValue(t).trim() || '#999';
  };
  const [get, setGet] = useState(() => read());
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const on = () => setGet(() => read());
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return get;
}
