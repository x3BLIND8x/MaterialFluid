# MaterialFluid composition foundations

Use this guide with the component API, `DESIGN.md`, and the current Material 3 guidance. The [reference hub](https://github.com/Glavo/md3-reference-hub) is an unofficial snapshot dated 2026-05-21; check the linked Google and W3C sources for current requirements. These rules guide implementation and review; they do not establish that the package is WCAG conformant.

## Space and grouping

Use `--mf-space-100` (8px) as the base and the numbered Material spacing tokens for common padding and gaps. Existing semantic tokens such as `--mf-space-md` remain supported. Use smaller spacing within a group than between unrelated groups; put regular spacing on the parent with padding and gap. Use margins for relationships outside the parent or screen edges. Use logical start/end properties for RTL. Adapt spacing to available space and component size, without applying a rigid grid to every visual detail. [Spacing](https://m3.material.io/styles/spacing/overview) · [Applying spacing](https://m3.material.io/styles/spacing/applying-spacing)

## Type and baseline

Choose display, headline, title, body, or label roles according to hierarchy. Use the existing baseline and emphasized type tokens and owner fonts. Keep text resizable and allow containers to grow and wrap. On the web, line-height creates the line box; vertically align text through that box and padding rather than inventing fixed offsets to an Android baseline. Account for Persian glyph metrics and test actual English and Persian text. Use tabular figures for changing numbers that must align. [Applying type](https://m3.material.io/styles/typography/applying-type) · [Type scale](https://m3.material.io/styles/typography/type-scale-tokens)

## Layout and hierarchy

Use grouping, spacing, size, type and semantic color to distinguish primary and supporting information. Prefer flat surfaces and avoid adding borders or nested containers without a purpose. Adapt to available window space, not device names: compact below 600px, medium 600–839px, expanded 840–1199px, large 1200–1599px and extra-large from 1600px. These are decision points, not a requirement to redesign every component at every boundary. Preserve content order and functionality when it reflows. [Grids](https://m3.material.io/foundations/layout/grids-spacing/grids) · [Breakpoints](https://m3.material.io/foundations/layout/breakpoints/overview) · [Scaffold](https://m3.material.io/foundations/layout/scaffold/overview)

## Interaction and accessibility

Aim for 48px touch targets without overlapping adjacent targets; a visual glyph can be smaller than its interactive area. Use native semantics, accessible names, visible focus, keyboard operation and meaningful error text. Color must not be the only state cue. Respect reduced motion, test 200% text resizing and reflow, and measure rendered foreground/background contrast for each state. MaterialFluid's stronger contrast targets remain in `DESIGN.md`. Apply relevant WCAG 2.2 AA criteria and their exceptions; a passing component check alone is not a product-level conformance claim. [Material accessibility](https://m3.material.io/foundations/designing/overview) · [WCAG 2.2 quick reference](https://www.w3.org/WAI/WCAG22/quickref/)

## Review

For each changed component or composition, verify its rendered bounds and text, actual keyboard and pointer behavior, visible focus, relevant states, theme, RTL and narrow or enlarged-text layouts. Prefer focused evidence and expand coverage for failures or unresolved risk. Keep the existing authored palette, motion, component APIs and supported variants unless the user asks to change them.
