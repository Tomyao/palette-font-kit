# Palette & Font Kit

A static color palette and Google Font pairing generator. Shuffle up a cohesive
palette and heading/body font pairing, preview them live, check WCAG contrast
at a glance, save favorites, and export the result as CSS variables or JSON.

No build step, no frameworks, no dependencies — just `index.html`, `styles.css`,
and `script.js`.

## Usage

Open `index.html` in a browser (or serve the folder with any static file
server). There's nothing to install or build.

## Features

- **Palette generation** — 2 to 6 swatches built from simple HSL harmony
  rules (analogous, complementary, split-complementary, triadic, monochrome),
  with a lightness ramp so the result reads as a usable hierarchy rather than
  same-value colors.
- **Font pairing** — random heading/body pairing from a curated list of 15
  Google Fonts pairings. Fonts are loaded lazily (only the selected pairing is
  fetched, not the whole curated set).
- **Live preview** — the current palette and fonts applied to a headline,
  subhead, paragraph, and sample button. The preview panel is intentionally
  neutral (fixed white background) regardless of the app's own light/dark
  theme, so it doesn't distort how the generated colors actually look.
- **Shuffle Options** — scope the Shuffle button to colors only, fonts only,
  or both.
- **Advanced Options**
  - **Saturation** — scale the whole palette's saturation from 0-100% without
    changing hue or lightness.
  - **Number of colors** — pin the palette to a specific size (2-6), or pick
    "Random" to re-roll a fresh size on every shuffle.
  - **Main color** — anchor the palette around a color you pick; it's
    guaranteed to appear as a swatch, with the rest of the palette generated
    harmonically around its hue.
- **Contrast checker** — every swatch shows its WCAG 2.1 contrast ratio
  against both white and black, with pass/fail badges for the AA normal-text
  threshold (4.5:1).
- **Favorites** — save the current palette + fonts (including the saturation
  level and base colors, so re-applying a favorite restores the slider to
  where it was) to `localStorage`, then re-apply or delete them later.
- **Export** — copy the palette and fonts as CSS custom properties
  (`--color-1`…`--color-n`, `--font-heading`, `--font-body`), or as JSON
  (copy to clipboard or download as a file).
- **Light/dark UI theme**, independent of the generated palette/preview,
  persisted across reloads.
- **Keyboard shortcuts** — `Space` to shuffle, `S` to save the current
  combination, `C` to copy the CSS variables. Disabled while focus is on an
  interactive control, so normal keyboard use of buttons/inputs isn't
  hijacked.

## Accessibility

- Semantic landmarks, labeled form controls, and a skip link.
- All interactive elements (including palette swatches) are real `<button>`s
  with visible focus rings and descriptive `aria-label`s.
- Copy/save/shuffle/theme actions are announced via an `aria-live` region.
- Respects `prefers-reduced-motion`.

## Project structure

```
index.html   Markup only
styles.css   All styling, including light/dark theme via .theme-dark on <html>
script.js    All behavior — palette/font generation, rendering, favorites,
             clipboard, keyboard shortcuts, and theme persistence
```

## localStorage keys

- `aesthetic.favorites` — array of saved palette/font combinations.
- `aesthetic.settings` — UI theme preference.

## License

MIT.
