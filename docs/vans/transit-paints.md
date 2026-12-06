# Ford Transit exterior paints

The list in `src/vans/paints/ford-transit.ts`, shared by every Transit profile. Spec:
[`docs/specs/finishes.md`](../specs/finishes.md) section 5.

Researched on 2026-12-02. The most authoritative source is Ford's yearly Transit order guide (the
"Exterior Color / Code" table, which also lists colours added and deleted each year). Ford hosts the
2025 guide; the other years were read in dealer or blog copies of the same Ford document.

Every colour in the list has a code and a `ref`. A colour whose code wasn't found in a source isn't
listed. The `ref` in the code is the order guide of the newest year that lists the colour as offered.

## Documents

| Id | Document | URL |
|---|---|---|
| G22 | 2022 Transit order guide (dealer copy) | https://www.imlaycityfordsales.com/static/dealer-18410/pdf/2022_Transit_Order_Guide.pdf |
| G23 | 2023 Transit options guide (June 2022, mirror) | https://faroutride.com/wp-content/uploads/2022/06/2023-Transit-Options-Guide.pdf |
| G24 | 2024 Transit order guide (dealer copy) | https://dealerimages.dealereprocess.com/image/upload/v1700241126/2024_Transit_s772z5.pdf |
| G25 | 2025 Transit order guide (Ford) | https://www.fromtheroad.ford.com/content/dam/fordmediasite/us/en/library/2025/order-guides/2025_Ford_Transit_Order_Guide.pdf |
| G26 | 2026 Transit order guide (mirror; Ford hosts the same file under `.../2026/order-guides/`) | https://faroutride.com/wp-content/uploads/2026/05/2026-Ford-Transit-Order-Guide.pdf |
| G27 | 2027 Transit order guide (mirror) | https://faroutride.com/wp-content/uploads/2026/05/2027-Ford-Transit-Order-Guide.pdf |
| B20 | 2020 Transit brochure (names, no codes) | https://pictures.dealer.com/kellehermotorfordfd/6aded4a60a0e09a772ab9b791056a797.pdf |
| ATU20 | Paint supplier page, 2020 Transit (codes only) | https://www.automotivetouchup.com/touch-up-paint/ford/2020/transit/ |

## Colours

| Colour (Ford's name) | Code | US model years | Source | Confidence |
|---|---|---|---|---|
| Oxford White | YZ | 2020–2027 | G22–G27, B20 | Ford document |
| Race Red | PQ | 2020–2027 | G22–G27, B20 | Ford document |
| Agate Black Metallic | UM | 2020–2027 | G22–G27, B20 | Ford document |
| School Bus Yellow (fleet only) | BY | 2020–2027 | G22–G27, B20 | Ford document |
| Carbonized Gray Metallic | M7 | 2021–2027 | G22–G27 | Ford document; 2021 inferred |
| Ingot Silver Metallic | UX | 2020–2026 | G22–G26; G27 lists it as deleted | Ford document |
| Iconic Silver Metallic | JS | 2027 | G27, "New Colors" | Ford document |
| Blue Metallic | FT | 2023–2027 | G23 ("New"), G24–G27 | Ford document |
| Wild Green (fleet only) | FC | 2026–2027 | G26 ("New"), G27 | Ford document |
| Avalanche Gray Metallic | DR | 2021–2025 | G22–G25; G26 deletes it | Ford document; 2021 inferred |
| Abyss Gray Metallic | ME | 2021–2025 | G22–G25; G26 deletes it | Ford document; 2021 inferred |
| Blue Mist | MT | 2023 | G23; G24 lists it as deleted | Ford document |
| Blue Jeans Metallic | N1 | 2020–2022 | G22, B20; G23 deletes it | Ford document |
| Magnetic | J7 | 2020 | name B20, code ATU20 | code from a paint supplier |
| Diffused Silver | FK | 2020 | name B20, code ATU20 | code from a paint supplier |
| Green Gem | W6 | 2020 | name B20, code ATU20 | code from a paint supplier |
| Kapoor Red | AW | 2020 | name B20, code ATU20 | code from a paint supplier |

## Display colours

Every `hex` in the list is an estimate. Each is a rough value written to look like the colour's name
(white, a metallic grey, a blue). None was measured from a photo, and none was copied from a published
swatch or from any site, so every row has `hexSource: 'estimate'` and no `hexRef`. The code and the
name are what count. Replace a hex only with a value from a cited swatch (`hexSource: 'swatch'` and a
`hexRef`).

## Gaps

No 2021 order guide was found. A Ford press release names Avalanche, Abyss and Carbonized Gray as new
for 2021; the 2021 rows assume the 2021 list matched 2022's. Model years before 2020 are not covered.
Paint supplier pages mix in colours from other markets and models, so they are used only for a code
whose name a Ford document gives, never as the list of colours offered.

The list is shared by every Transit profile, including the Transit Trail, which exists from 2023; a
Trail owner should read the years against that.
