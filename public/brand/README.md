# Brand assets

Official artwork supplied by the client (originals in ../brand_assets: CPA_logo.jpg, mhsss_logo.jpg). Drop updated artwork here.
and stops using the interim text wordmark. No code change is needed; restart
the dev server, or rebuild for production, after adding files.

| File                                   | Required | Used for                                                                 |
| -------------------------------------- | -------- | ------------------------------------------------------------------------ |
| `logo.svg` (or `.png` / `.webp`)       | yes      | Full-colour CPA / MHSSS logo on light backgrounds (login, landing, docs). |
| `logo-reversed.svg` (or `.png` / `.webp`) | optional | White or reversed version for the green masthead and hero. If absent, `logo` is shown on a white plate there. |
| `favicon.svg` (or `.png` / `.ico`)    | optional | Browser tab icon. Square, at least 64 x 64 px.                            |

Guidance for the files:

- SVG preferred. If PNG, supply at least 480 px tall with a transparent background.
- Crop tight to the artwork (no built-in margin); the UI adds its own spacing.
- Horizontal lockups work best: the logo is shown 28 to 48 px tall.
- Only artwork supplied by the Ministry of Human Services and Social Security or
  the Childcare and Protection Agency belongs here. Nothing in this repository
  recreates a crest or coat of arms.

## Colours

Official colours are not files: they live in one block at the top of
`src/app/globals.css` ("1. BRAND"). Replace the `--brand-*` (lead colour) and
`--gold-*` (secondary) values there, for the light and the dark theme, and the
whole portal follows. Please supply the hex values for the primary colour, the
secondary colour, and any approved accent, plus the approved typeface if there
is one (fonts are set in `src/app/layout.tsx`).

## Supplied files

- `logo.png`: CPA logo, cropped from `CPA_logo.jpg`.
- `ministry-logo.png`: MHSSS seal from `mhsss_logo.jpg`, shown left of the CPA logo (hidden on phones).
- `favicon.png`: CPA logo, 128 px square.
- `ksquare-logo.png`: Ksquare horizontal logo (blue), used only on the demo sample PDF (`public/samples/`).

Both are JPEG-derived with a white background, so on the green masthead they sit on a white plate. Transparent PNG or SVG versions would look sharper.
