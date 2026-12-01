import type { Geo } from '../model/derive';

export interface Layers {
  dims: boolean;
  labels: boolean;
  lift: boolean;
  drawers: boolean;
  mattress: boolean;
  ghost: boolean;
}

export const DEFAULT_LAYERS: Layers = {
  dims: true,
  labels: true,
  lift: true,
  drawers: true,
  mattress: true,
  ghost: true,
};

export interface ViewProps {
  g: Geo;
  /** Bunk position: 0 = sleep, 1 = raised. */
  t: number;
  layers: Layers;
}
