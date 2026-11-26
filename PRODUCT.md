# MaterialFluid

<!-- impeccable:product-schema 1 -->

## Platform

Web: React, TypeScript and Vite. Reusable components and a bilingual showcase for application developers; no backend or accounts.

## Core principles

- Preserve the rounded, flat, Material-inspired identity and owner-authored motion.
- Shared library code and semantic tokens own appearance and behavior; the showcase demonstrates them.
- Active catalogue: src/showcase/catalogue.ts. Separate foundations: Color, Typography, Shape, Motion and Accessibility; Interaction was removed.
- Configuration contains Example Presets, Appearance, Content and Behavior. Documentation contains APIs, notes and synchronized React/Web Components recipes.
- Preserve compatibility exports/routes when removing duplicate pages. Calendar and Date Range Picker belong to DatePicker; multiline belongs to TextField.
- Support English/Persian, LTR/RTL, localized numerals, keyboard interaction and system reduced motion.
- Bundle fonts; load the full icon pack optionally. Package code stays independent of showcase code.
- The isolated Motion playground saves experiments without changing component defaults.

Implementation details belong in source types and component documentation. Source provenance belongs in licenses/provenance/; generated reports stay local.
