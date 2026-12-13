# Ram ProMaster exterior paints

No list yet: `src/vans/paints/ram-promaster.ts` does not exist and the ProMaster profiles have no
`paints`. Setup says "No maker colours for this van yet" for a ProMaster. Spec:
[`docs/specs/finishes.md`](../specs/finishes.md) section 5.3.

Researched on 2026-12-13. The rule (task and spec) is that a colour is listed only with a maker's
code, name and US model years from a Ram or Stellantis document. That was not met.

## Documents seen

| Document | URL | What it gives | Why it is not enough |
|---|---|---|---|
| Mopar Touch-Up Paint Application Guide (2022) | https://www.moparrepairconnect.com/dA/35ad05251b/touch-up-paint-catalog.pdf | Sales code, paint code, colour name | A touch-up catalogue. Its per-vehicle columns did not come through as text, so the years each colour was offered on the ProMaster cannot be read. PDF opened as binary only. |
| Mopar store, touch-up paint for the 2025 ProMaster EV | https://store.mopar.com/v-2025-ram-promaster-ev--base--electric/vehicle-care-products--touch-up-paint | Part names with codes: Black PX8, Bright White PW7, Granite Crystal Metallic PAU, Deep Cherry Red PRP, Patriot Blue PPX, Broom Yellow P67 | A parts page: fitment, not the years a colour was offered or whether it was a regular colour. |
| Stellantis Media, 2025 ProMaster fact sheet | https://www.media.stellantisnorthamerica.com/newsrelease.do?id=26187 | Colour names by year | 403 on fetch; names only, no codes. |
| 2025 Ram ProMaster dealer brochure | https://cdn.dealereprocess.org/cdn/brochures/ram/2025-promaster.pdf | Colour names | PDF opened as binary only; names only, no codes. |

## Gaps

- No Ram or Stellantis document read here gives code, name and model years together for the cargo van.
- A paint supplier page may confirm a code for a name a Ram document gives; none of those pages adds a
  colour.
- A ProMaster owner can still pick any exterior colour code in a recipe; `checkRecipe` accepts any code
  for a van with no list, as `resolveFinish` does.
