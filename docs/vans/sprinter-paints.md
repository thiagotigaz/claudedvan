# Mercedes-Benz Sprinter exterior paints

The list in `src/vans/paints/mercedes-sprinter.ts`, shared by every Sprinter profile. Spec:
[`docs/specs/finishes.md`](../specs/finishes.md) section 5.

Researched on 2026-12-13. The source is Mercedes-Benz USA's Sprinter Dealer Ordering Guide (DOG), the
"Exterior Paint Overview" table, for model years 2024 and 2025. The guides are PDFs hosted on a
Mercedes-Benz USA vendor portal. They could not be opened as text here, so each row was read from
search-result excerpts of the guide's own text. The MY24 and MY25 eSprinter (electric van) guides print
the same code table; they are used only to confirm a name or code that the Sprinter cargo van guide
also shows.

Every colour in the list has a code and a `ref`. A colour whose code was not found in a Mercedes-Benz
document is not listed. The `ref` in the code is the guide of the newest year that lists the colour.

## Documents

| Id | Document | URL |
|---|---|---|
| D25 | MY2025 Sprinter Dealer Ordering Guide (Mercedes-Benz USA, published 2024-08-19, v3.0) | https://www.myvendorlink.com/external/vfile?d=vrf&s=166484&v=74731&sv=0&i=317&ft=b |
| D24 | MY2024 Sprinter Dealer Ordering Guide (Mercedes-Benz USA, published 2023-04-14) | https://www.myvendorlink.com/external/vfile?d=vrf&s=151765&v=74731&sv=0&i=270&ft=b |
| E25 | MY2025 eSprinter Dealer Ordering Guide (same code table; confirms names) | https://www.myvendorlink.com/external/vfile?d=vrf&s=166484&v=74731&sv=0&i=86&ft=b |
| E24 | MY2024 eSprinter Dealer Ordering Guide (same code table) | https://www.myvendorlink.com/external/vfile?d=vrf&s=151005&v=74731&sv=0&i=47&ft=b |
| B24 | MY2024 Sprinter brochure, "Exterior & Interior" page (code and name for each MY24 colour; hosted by a third party) | https://cache4.pakwheels.com/system/brochures/666/original/MY24_Sprinter_Brochure_EN_MBC_compressed.pdf?1750246761= |

## Colours

| Colour (Mercedes-Benz's name) | Code | US model years | Source | Confidence |
|---|---|---|---|---|
| Arctic White (standard, $0) | 9147 | 2024–2025 | D25, D24 (table via E24), B24 | Mercedes-Benz document |
| Grey White | 9136 | 2024–2025 | D25, D24, B24 | Mercedes-Benz document |
| Calcite Yellow | 1243 | 2024–2025 | D25; MY24 in E24, B24 | Mercedes-Benz document |
| Sunset Red | 3432 | 2024–2025 | D25; MY24 in E24, B24 | Mercedes-Benz document |
| Velvet Red | 3583 | 2024–2025 | D25; MY24 in E24 | Mercedes-Benz document |
| Jupiter Red | 3589 | 2024–2025 | D25; MY24 in E24 | Mercedes-Benz document |
| Brilliant Blue | 5362 | 2024–2025 | D25; MY24 in E24, B24 | Mercedes-Benz document |
| Steel Blue | 5389 | 2024–2025 | D25; MY24 in E24 | Mercedes-Benz document |
| Black Blue | 5524 | 2024–2025 | D25; MY24 in E24, B24 | Mercedes-Benz document |
| Cavansite Blue Metallic | 5890 | 2024–2025 | D25, D24, B24 | Mercedes-Benz document |
| Vanda Blue | 5957 | 2024–2025 | D25; MY24 in E24, B24 | Mercedes-Benz document |
| Aqua Green | 6830 | 2024–2025 | code D25; name E25; MY24 in E24 | Mercedes-Benz document; name from the eSprinter guide |
| Stone Grey | 7160 | 2024–2025 | D25, D24, B24 | Mercedes-Benz document |
| Graphite Grey | 7224 | 2024–2025 | D25; MY24 in E24, B24 | Mercedes-Benz document |
| Pebble Grey | 7701 | 2024–2025 | D25; MY24 in E24 | Mercedes-Benz document |
| Silver Grey | 7708 | 2024–2025 | D25; MY24 in E24, B24 | Mercedes-Benz document |
| Blue Grey | 7709 | 2024–2025 | D25; MY24 in E24 | Mercedes-Benz document |
| Tenorite Grey Metallic | 7755 | 2024–2025 | D25; MY24 in E24, B24 | Mercedes-Benz document |
| Selenite Grey Metallic | 7992 | 2024–2025 | D25; MY24 in E24, B24 | Mercedes-Benz document |
| Jet Black | 9040 | 2024–2025 | D25; MY24 in E24, B24 | Mercedes-Benz document |
| Obsidian Black Metallic | 9197 | 2024–2025 | code D25; name E25; MY24 in E24, B24 | Mercedes-Benz document; name from the eSprinter guide |
| Hightech Silver | 9922 | 2025 | D25 ("replaces 9775 - Iridiumsilver") | Mercedes-Benz document |
| Iridiumsilver | 9775 | 2024 | D24; D25 says Hightech Silver replaces it | Mercedes-Benz document |

Metallic colours add about $1,215 on MY25 (D25); Arctic White is standard.

## Display colours

Every `hex` in the list is an estimate. Each is a rough value written to look like the colour's name
(white, a metallic grey, a blue). None was measured from a photo, and none was copied from a published
swatch or from any site, so every row has `hexSource: 'estimate'` and no `hexRef`. The code and the
name are what count. Replace a hex only with a value from a cited swatch (`hexSource: 'swatch'` and a
`hexRef`).

## Gaps

- Only model years 2024 and 2025 are covered. The Sprinter VS30 profiles say "2019 and later"; no
  Mercedes-Benz guide for 2019 to 2023 or for 2026 was read. A paint supplier page shows Arctic White
  (9147) and Tenorite (7755) on earlier years, but a supplier page is not used to set years.
- The MY2024 cargo van guide was read only in part (the page with 5890, 9136, 7160 and 9775, and the
  metallic-paint rule). For the other colours, MY24 availability rests on the MY24 eSprinter guide's
  table, which is the same code table, and on the MY24 brochure for the colours it lists. Reds 3583 and
  3589, Steel Blue, Aqua Green, Pebble Grey and Blue Grey were seen in E24 but not in the B24 excerpt.
- Whether every colour is orderable on every body (cargo, crew, passenger, 144 or 170, 4x4/AWD) is not
  checked. The guide says to see Mercedes-Benz's ordering system for current availability.
- The guides were read from search-result excerpts, not opened in full. A reader should check a code
  against the guide before relying on it.
