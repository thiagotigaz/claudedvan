import type { ViewKey } from '../engine/types';

/** The camera positions of the Build page's view buttons. No three.js here (PF-02 rule). */
export const VIEWS: Record<ViewKey, { label: string; pos: (L: number) => [number, number, number] }> = {
  aisle: { label: 'Aisle', pos: (L) => [125, 105, -(L / 2 + 165)] },
  rear: { label: 'Rear doors', pos: () => [-75, 90, 150] },
  side: { label: 'Side', pos: (L) => [255, 55, -L / 2] },
  top: { label: 'Above', pos: (L) => [0, 290, -L / 2 + 1] },
  under: { label: 'Under the van', pos: (L) => [120, -175, -L / 2 + 70] },
};

export const VIEW_KEYS = Object.keys(VIEWS) as ViewKey[];
