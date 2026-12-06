/** Generic colour names, not a paint brand's: nothing here claims to match a product. */
export interface Swatch {
  /** lowercase letters, digits and dashes */
  id: string;
  name: string;
  /** lowercase #rrggbb */
  hex: string;
}

export const INTERIOR_SWATCHES: readonly Swatch[] = [
  { id: 'warm-white', name: 'Warm white', hex: '#f4efe6' },
  { id: 'cool-white', name: 'Cool white', hex: '#eef1f2' },
  { id: 'cream', name: 'Cream', hex: '#efe3c2' },
  { id: 'light-grey', name: 'Light grey', hex: '#c9cbcc' },
  { id: 'sage', name: 'Sage', hex: '#9caf88' },
  { id: 'sky', name: 'Sky', hex: '#a9c6dc' },
  { id: 'terracotta', name: 'Terracotta', hex: '#c46a4a' },
  { id: 'forest', name: 'Forest', hex: '#2f4a3a' },
  { id: 'navy', name: 'Navy', hex: '#1f3354' },
  { id: 'charcoal', name: 'Charcoal', hex: '#3a3d40' },
];

export const STAIN_TONES: readonly Swatch[] = [
  { id: 'natural-pine', name: 'Natural pine', hex: '#d9b57a' },
  { id: 'golden-oak', name: 'Golden oak', hex: '#b9803d' },
  { id: 'honey', name: 'Honey', hex: '#c8923f' },
  { id: 'cherry', name: 'Cherry', hex: '#8c3f2a' },
  { id: 'walnut', name: 'Walnut', hex: '#5c3d28' },
  { id: 'espresso', name: 'Espresso', hex: '#3b2a20' },
  { id: 'ebony', name: 'Ebony', hex: '#231f1d' },
];

export const interiorSwatch = (id: string): Swatch | undefined => INTERIOR_SWATCHES.find((s) => s.id === id);
export const stainTone = (id: string): Swatch | undefined => STAIN_TONES.find((s) => s.id === id);
