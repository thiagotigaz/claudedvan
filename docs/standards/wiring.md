# Wiring: wires, fuses and breakers

The numbers in `src/electrical/wire.ts` and `src/electrical/fuses.ts`, with where each came from.
The rules they feed are in `docs/specs/wiring-and-safety.md` (§4.2 sources, §4.3 rules, §5.2 rows).
Nothing in the app uses these tables until the circuits pass (WS-04).

Editions: the current ABYC E-11 (2025) and NEC (2023) are paywalled. The public texts are ABYC E-11
2003 and NEC 2017, so those are the editions cited.

**Status words.** `spec` means someone opened the cited page and read the number there. `estimate`
means the number is not yet confirmed against its page, and the row says why. A `spec` value in
code must carry an https link; an `estimate` must carry a note. The tests check both.

**Where this stands.** Every wire value is an `estimate`. The product pages (Amazon, Home Depot,
Fisheries Supply, Signature Solar) refused an automated read, the ABYC E-11 table is a PDF scan,
and the NEC Table 8 is a scanned text whose cells need proof-reading on the page image. The
numbers are the ones in the spec's §4.2, and they are as sourced as the spec made them. They are not
yet confirmed. Promote a value to `spec` only after reading its page.

## Wires

Resistance is NEC 2017 Chapter 9 Table 8 (N-RES), ohms per 1,000 ft, stranded coated (tinned)
copper at 75 °C: https://archive.org/details/gov.law.nfpa.nec.2017.
Ampacity is ABYC E-11 2003 Table IV (A-AMP), 105 °C insulation, free air, outside engine spaces:
https://law.resource.org/pub/us/cfr/ibr/inc/ansi/abyc.e-11.2003.pdf.
A jacketed 2- or 3-conductor cable takes 70% of the free-air value. Single cables sold as separate
red and black conductors take free air.

Free-air values used (A-AMP, 105 °C): 14 AWG 35 A, 12 AWG 45 A, 10 AWG 60 A, 8 AWG 80 A,
4 AWG 160 A, 2 AWG 210 A, 2/0 330 A.

| Item | Gauge | Conductors | Insulation °C | Use | Ohms per 1,000 ft | Ampacity (A) | `maxFuse` (A) | Status | Source |
|---|---|---|---|---|---|---|---|---|---|
| `wire-14-2` | 14 AWG | 2 | 105 (assumed) | dc | 3.26 | 24.5 (35 × 0.7) | 15 | estimate | [NEC 2017 Table 8](https://archive.org/details/gov.law.nfpa.nec.2017), [ABYC E-11 2003](https://law.resource.org/pub/us/cfr/ibr/inc/ansi/abyc.e-11.2003.pdf); product page unread |
| `wire-10-2` | 10 AWG | 2 | 105 (assumed) | dc | 1.29 | 42 (60 × 0.7) | 30 | estimate | same; product page unread |
| `wire-12-3` | 12 AWG | 3 | 105 (assumed) | ac | 2.05 | 31.5 (45 × 0.7) | 20 | estimate | same; product page unread |
| `wire-2awg` | 2 AWG | 2 (single) | 105 (assumed) | dc | 0.201 | 210 | 210 | estimate | same; product page unread |
| `cable-4awg` | 4 AWG | 2 (single) | 105 (assumed) | dc | 0.321 | 160 | 160 | estimate | same; catalog row has a search-page link only |
| `cable-2-0` | 2/0 AWG | 2 (single) | unknown | dc | 0.101 | 330 | 330 | estimate | same; see the gaps below |
| `amp-kit-8awg` | 8 AWG | 2 (single) | 105 (assumed) | dc | 0.809 | 80 | 80 | estimate | same; catalog row has a search-page link only |
| `wire-pv-10` | 10 AWG | 2 (single) | 105 (assumed) | pv | 1.29 | 60 | 60 | estimate | same; the Signature Solar catalog row lists 30 A, so read the page |

### `maxFuse` rules (spec §4.3)

| Use | Rule | Source |
|---|---|---|
| `dc` | The lower of the ampacity and, for 14, 12 and 10 AWG, 15, 20 and 30 A. Larger gauges get the ampacity alone: 100%, where ABYC allows 150%. | ABYC E-11 2003 11.12.1.4 (A-OCP), Victron *Wiring Unlimited* §4.6 (V-FUSE), NEC 2017 240.4(D) (N-SMALL) |
| `ac` | NEC 240.4(D): 12 AWG 20 A, 10 AWG 30 A, never above the ampacity. | NEC 2017 240.4(D) |
| `pv` | The ampacity. Spec §4.3 gives no fuse cap for PV wire: it only says a breaker larger than the wire is a disconnect, not protection, because the panels cannot push more than their short-circuit current. The ampacity keeps `maxFuse` from ever exceeding it. The real PV check (the wire carries 156% of the panels' short-circuit current) belongs to WS-04. | NEC 2017 690.8 via [IAEI](https://iaeimagazine.org/columns/photovoltaic/dealing-with-currents-in-pv-systems-just-a-little-more-math/) (N-PV) |

## Fuses and breakers

Each list is the maker's own list of ratings, from the page linked. The ATO ratings were read from
search excerpts of the datasheet table; the Blue Sea lists from its product-line pages. A size the
maker's page does not show is left out.

| Family | Key | Sizes (A) | Status | Source |
|---|---|---|---|---|
| ATO blade, 32 V DC | `ato` | 1, 2, 3, 4, 5, 7.5, 10, 15, 20, 25, 30, 35, 40 | spec | [Littelfuse 287 series datasheet](https://www.littelfuse.com/assetdocs/littelfuse_datasheet_287_atof_r2.7.pdf?assetguid=43dcdce8-8ca2-426f-8998-7e566f048d40) |
| ANL, 80 V DC | `anl` | 35, 40, 50, 60, 80, 100, 130, 150, 175, 200, 250, 300, 350, 400, 500, 600, 750 | spec | [Blue Sea ANL fuses](https://www.bluesea.com/products/category/15/43/Fuses/ANL_Fuses) |
| Class T | `classT` | 110, 125, 150, 175, 200, 225, 250, 300, 350, 400 | spec | [Blue Sea class T fuse](https://www.bluesea.com/products/5119/Class_T_Fuse_-_300_Amp/FAQ) |
| Thermal breaker, 187 series | `breaker` | 25, 30, 40, 50, 60, 70, 80, 90, 100, 120 | spec | [Blue Sea 187-series breaker](https://www.bluesea.com/products/7136/187-Series_Circuit_Breaker_-_Surface_Mount_30A) |

Notes:

- ATC fuses share the ATO body and ratings, but no ATC datasheet was read, so `ato` is cited to the
  ATO one. A 0.5 A blade fuse is not in the Littelfuse table, so it is not listed.
- 600 A and 750 A ANL fuses are not ignition protected (the maker marks 35 to 500 A only).
- The 187 series also sells larger breakers. Only retailer pages show them, so they are left out.
  The 35 A breaker (7137) is marked discontinued.
- `fuseFor(amps, family)` returns the smallest standard size at or above `amps`, and `undefined`
  when `amps` is above the largest size in the family.

## Gaps and deferrals

- **2/0 cable insulation temperature** (spec §4.4). It is not in the catalog row and the product
  page (https://www.amazon.com/dp/B01F4GHX5O) could not be read. The 330 A ampacity assumes
  105 °C. Read the page, and lower the value if the rating is less.
- **Product pages for every other wire** could not be read, so every insulation rating of 105 °C is
  an assumption.
- **NEC Table 8 and ABYC Table IV proof-reading.** Each cell is still to be checked on the page
  image or PDF.
- **Per-device fuses** (spec §4.4): the maker's fuse for a given appliance is not in these tables.
- **`wire-10-3`** (10 AWG, 3 conductors, `ac`, the shore inlet run) is not in the catalog. WS-06
  adds the catalog row, and the row for `WIRES` then goes in `wire.ts`.
- **MRBF fuses** are left out. The catalog has no MRBF row yet (WS-06); the sizes come from the
  maker's datasheet then.
- **Speaker wire** (`wire-speaker`, 16 AWG CL2) is not here: it carries signal, not power, and
  spec §5.2 does not list it.
