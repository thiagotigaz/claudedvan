import type { Paint } from '../../engine/types';

/**
 * Ford Transit exterior paints, shared by every Transit body (spec docs/specs/finishes.md section 5).
 * Research, sources and confidence: docs/vans/transit-paints.md.
 *
 * Name, code and years come from Ford's yearly Transit order guides (the "Exterior Color / Code" table);
 * `ref` is the guide for the newest year that lists the colour as offered. The four 2020 colours whose
 * code came from a paint supplier page (Magnetic, Diffused Silver, Green Gem, Kapoor Red) cite that page.
 *
 * Every `hex` is a rough visual estimate, written as a plausible approximation of the colour's name.
 * It is NOT a published swatch value and was not measured from any photo, so every row is
 * `hexSource: 'estimate'` with no `hexRef`. The app shows it next to the words "approximate colour".
 * The code and the name are what count. To use a real value, cite a published swatch in `hexRef` and
 * set `hexSource: 'swatch'`.
 */
const G22 = 'https://www.imlaycityfordsales.com/static/dealer-18410/pdf/2022_Transit_Order_Guide.pdf';
const G23 = 'https://faroutride.com/wp-content/uploads/2022/06/2023-Transit-Options-Guide.pdf';
const G25 = 'https://www.fromtheroad.ford.com/content/dam/fordmediasite/us/en/library/2025/order-guides/2025_Ford_Transit_Order_Guide.pdf';
const G26 = 'https://faroutride.com/wp-content/uploads/2026/05/2026-Ford-Transit-Order-Guide.pdf';
const G27 = 'https://faroutride.com/wp-content/uploads/2026/05/2027-Ford-Transit-Order-Guide.pdf';
const ATU20 = 'https://www.automotivetouchup.com/touch-up-paint/ford/2020/transit/';

export const FORD_TRANSIT_PAINTS: Paint[] = [
  { code: 'YZ', name: 'Oxford White', years: [2020, 2027], ref: G27, hex: '#f2f2ee', hexSource: 'estimate' },
  { code: 'PQ', name: 'Race Red', years: [2020, 2027], ref: G27, hex: '#c01c24', hexSource: 'estimate' },
  { code: 'UM', name: 'Agate Black Metallic', years: [2020, 2027], ref: G27, hex: '#17181a', hexSource: 'estimate' },
  // fleet only
  { code: 'BY', name: 'School Bus Yellow', years: [2020, 2027], ref: G27, hex: '#f2b705', hexSource: 'estimate' },
  { code: 'M7', name: 'Carbonized Gray Metallic', years: [2021, 2027], ref: G27, hex: '#5b5e62', hexSource: 'estimate' },
  { code: 'UX', name: 'Ingot Silver Metallic', years: [2020, 2026], ref: G26, hex: '#a3a6a9', hexSource: 'estimate' },
  { code: 'JS', name: 'Iconic Silver Metallic', years: [2027, 2027], ref: G27, hex: '#b8bbbe', hexSource: 'estimate' },
  { code: 'FT', name: 'Blue Metallic', years: [2023, 2027], ref: G27, hex: '#2a4f8a', hexSource: 'estimate' },
  // fleet only
  { code: 'FC', name: 'Wild Green', years: [2026, 2027], ref: G27, hex: '#4a7a3d', hexSource: 'estimate' },
  { code: 'DR', name: 'Avalanche Gray Metallic', years: [2021, 2025], ref: G25, hex: '#8c9094', hexSource: 'estimate' },
  { code: 'ME', name: 'Abyss Gray Metallic', years: [2021, 2025], ref: G25, hex: '#3a3d41', hexSource: 'estimate' },
  { code: 'MT', name: 'Blue Mist', years: [2023, 2023], ref: G23, hex: '#7f9bb5', hexSource: 'estimate' },
  { code: 'N1', name: 'Blue Jeans Metallic', years: [2020, 2022], ref: G22, hex: '#3d6aa8', hexSource: 'estimate' },
  { code: 'J7', name: 'Magnetic', years: [2020, 2020], ref: ATU20, hex: '#4c4e51', hexSource: 'estimate' },
  { code: 'FK', name: 'Diffused Silver', years: [2020, 2020], ref: ATU20, hex: '#b0b3b5', hexSource: 'estimate' },
  { code: 'W6', name: 'Green Gem', years: [2020, 2020], ref: ATU20, hex: '#2f5d46', hexSource: 'estimate' },
  { code: 'AW', name: 'Kapoor Red', years: [2020, 2020], ref: ATU20, hex: '#8f1d2c', hexSource: 'estimate' },
];
