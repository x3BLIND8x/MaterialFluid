---
name: MaterialFluid
description: Rounded, flat Material-inspired components with gold tonal surfaces and authored fluid motion.
---

# Design core

## Identity and color

Preserve owner tokens and proportions. No elevation shadows, Elevated treatments or Square variants; use tonal separation, outlines and scrims. Do not replace the custom system with a generic framework.

Use paired semantic roles and fix color defects in shared tokens. Primary fills are light with dark ink; plain accent ink stays readable. Default seed is #eedd96, hue 48 degrees; selecting that hue reproduces the default scheme. Preserve Material, Previous and Neutral + seed engines and selected algorithms. Miscellaneous identity/status colors are independent of the seed. No tertiary treatments. Floating surfaces inherit provider theme and direction.

Readable content targets 4.5:1, neutral text/transparent actions 7:1, interactive boundaries 3:1.

## Typography and shape

Nunito Variable for Latin, Vazirmatn RD for Persian, JetBrains Mono for code. Code is LTR and bidi-isolated. Typography metrics use smooth non-spring easing. Preserve subscript/superscript, per-line rounded highlights and keyboard-key formatting.

Controls use 14/24/29px base radii; framed containers add their actual padding/border inset for concentric curves. Icon actions and calendar days are circular at rest. Use logical spacing in RTL. Vertical groups fill available width and reserve room for bold labels without wrapping. Field labels and checkbox/radio captions retain accessible names but do not activate controls.

## Motion and layout

Preserve finite owner curves: two crossings, three for Press. Respect reduced motion. Animate actual dimensions for resizing; keep text/icons fixed during press. Typography and icon resizing remain smooth. Whole-button color changes fade; the pointer-origin ripple is independent and follows current geometry. Changed symbols crossfade actual artwork, rather than filling outlines.

Calendar range fill/clear uses a 140ms ease-out fade. Month navigation slides vertically with fixed weekdays and no bounce. Avoid redundant renders, synchronous layout loops and duplicate interactive calendars; paginate dates and virtualize years.

## Showcase

Use shared controls and Tree navigation. Configuration has only the four grouped sections; code/API belongs in Documentation. Content icon selection covers the optional full catalogue. Preserve responsive layouts, visible keyboard focus, readable overlays and the dotted component stage.
