# MaterialFluid development policy

- Use Impeccable guidance while preserving owner design and APIs. User instructions take priority.
- Consult PRODUCT.md, DESIGN.md and docs/COMPONENT_POLICY.md when relevant; do not repeatedly reload unchanged guidance.
- Fix defects in shared components or semantic tokens. Build showcase examples from exported components.
- src/showcase/catalogue.ts is authoritative for navigation, search, counts and ordering. Preserve compatibility exports unless explicitly removed.
- Preserve authored motion, paired colors, accessibility, English/Persian and optional icon loading. No Elevated or Square treatments.
- Keep scope tight. Do not restore removed catalogues, compact/HeroUI migrations or public tuning parameters.
- Run focused checks appropriate to the change without waiting for a request. Use the smallest useful set; broaden or repeat only when failures, new edits or unresolved risks justify it. Avoid spending most of the task on validation. No mandatory validation checklist, release gate, screenshot matrix or validation-log update.
- Keep docs concise and current; do not append dated histories or duplicate policy.
- Report requested component completion as X / X complete.

## Material composition

Consult `DESIGN.md` and `docs/material-design/foundations.md` for UI work. Apply the Material 3 foundations to grouping, spacing, alignment, type, responsive composition and accessibility while preserving MaterialFluid's authored design and component APIs. Review actual rendered states and keyboard behavior. Treat WCAG 2.2 AA as a design target; report the scope of verification instead of claiming conformance from a partial check.
