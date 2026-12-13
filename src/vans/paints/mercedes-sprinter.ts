import type { Paint } from '../../engine/types';

/**
 * Mercedes-Benz Sprinter cargo van exterior paints, shared by every Sprinter body
 * (spec docs/specs/finishes.md section 5). Research, sources and confidence: docs/vans/sprinter-paints.md.
 *
 * Name, code and years come from Mercedes-Benz USA's Sprinter Dealer Ordering Guides (the "Exterior Paint
 * Overview" table) for model years 2024 and 2025. `ref` is the guide for the newest year that lists the
 * colour as offered: the MY2025 guide for every colour except Iridiumsilver, which MY2025 replaces.
 *
 * Every `hex` is a rough visual estimate, written as a plausible approximation of the colour's name.
 * It is NOT a published swatch value and was not measured from any photo, so every row is
 * `hexSource: 'estimate'` with no `hexRef`. The app shows it next to the words "approximate colour".
 * The code and the name are what count. To use a real value, cite a published swatch in `hexRef` and
 * set `hexSource: 'swatch'`.
 */
const D25 = 'https://www.myvendorlink.com/external/vfile?d=vrf&s=166484&v=74731&sv=0&i=317&ft=b';
const D24 = 'https://www.myvendorlink.com/external/vfile?d=vrf&s=151765&v=74731&sv=0&i=270&ft=b';

export const MERCEDES_SPRINTER_PAINTS: Paint[] = [
  // standard colour, no charge
  { code: '9147', name: 'Arctic White', years: [2024, 2025], ref: D25, hex: '#f1f1ee', hexSource: 'estimate' },
  { code: '9136', name: 'Grey White', years: [2024, 2025], ref: D25, hex: '#e4e3de', hexSource: 'estimate' },
  { code: '1243', name: 'Calcite Yellow', years: [2024, 2025], ref: D25, hex: '#e8c11f', hexSource: 'estimate' },
  { code: '3432', name: 'Sunset Red', years: [2024, 2025], ref: D25, hex: '#b3262b', hexSource: 'estimate' },
  { code: '3583', name: 'Velvet Red', years: [2024, 2025], ref: D25, hex: '#8a1f2b', hexSource: 'estimate' },
  { code: '3589', name: 'Jupiter Red', years: [2024, 2025], ref: D25, hex: '#c3202a', hexSource: 'estimate' },
  { code: '5362', name: 'Brilliant Blue', years: [2024, 2025], ref: D25, hex: '#1f5fa8', hexSource: 'estimate' },
  { code: '5389', name: 'Steel Blue', years: [2024, 2025], ref: D25, hex: '#4a6a8a', hexSource: 'estimate' },
  { code: '5524', name: 'Black Blue', years: [2024, 2025], ref: D25, hex: '#1c2433', hexSource: 'estimate' },
  { code: '5890', name: 'Cavansite Blue Metallic', years: [2024, 2025], ref: D25, hex: '#2c6f95', hexSource: 'estimate' },
  { code: '5957', name: 'Vanda Blue', years: [2024, 2025], ref: D25, hex: '#3a78b8', hexSource: 'estimate' },
  { code: '6830', name: 'Aqua Green', years: [2024, 2025], ref: D25, hex: '#2f8a7e', hexSource: 'estimate' },
  { code: '7160', name: 'Stone Grey', years: [2024, 2025], ref: D25, hex: '#8d8f90', hexSource: 'estimate' },
  { code: '7224', name: 'Graphite Grey', years: [2024, 2025], ref: D25, hex: '#4b4e52', hexSource: 'estimate' },
  { code: '7701', name: 'Pebble Grey', years: [2024, 2025], ref: D25, hex: '#a9a79f', hexSource: 'estimate' },
  { code: '7708', name: 'Silver Grey', years: [2024, 2025], ref: D25, hex: '#b4b7ba', hexSource: 'estimate' },
  { code: '7709', name: 'Blue Grey', years: [2024, 2025], ref: D25, hex: '#6d7b8a', hexSource: 'estimate' },
  { code: '7755', name: 'Tenorite Grey Metallic', years: [2024, 2025], ref: D25, hex: '#5d6165', hexSource: 'estimate' },
  { code: '7992', name: 'Selenite Grey Metallic', years: [2024, 2025], ref: D25, hex: '#74777b', hexSource: 'estimate' },
  { code: '9040', name: 'Jet Black', years: [2024, 2025], ref: D25, hex: '#141516', hexSource: 'estimate' },
  { code: '9197', name: 'Obsidian Black Metallic', years: [2024, 2025], ref: D25, hex: '#1b1d20', hexSource: 'estimate' },
  { code: '9922', name: 'Hightech Silver', years: [2025, 2025], ref: D25, hex: '#b9bcc0', hexSource: 'estimate' },
  { code: '9775', name: 'Iridiumsilver', years: [2024, 2024], ref: D24, hex: '#a8abae', hexSource: 'estimate' },
];
