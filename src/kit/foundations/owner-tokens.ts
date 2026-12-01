import {
  defaultTypeScale,
  defaultFonts,
  codeFont,
  mathFont,
  sansJapanese,
  sansKorean,
  sansTraditionalChinese,
  type TypeScale,
} from "./typography";
import { defaultSpacing, materialSpacing } from "./spacing";

/** The reference supplies the role structure; MaterialFluid owns every visual default. */
export const foundationFonts = { ...defaultFonts, code: codeFont, math: mathFont } as const;
/** Material type metrics and weights, rendered with the owner font families. */
export const foundationTypeScale: TypeScale = Object.fromEntries(
  Object.entries(defaultTypeScale).map(([role, style]) => [role, { ...style }]),
) as TypeScale;

export const foundationCorners = {
  xs: 12,
  sm: 14,
  md: 24,
  lg: 29,
  xl: 48,
  full: 999,
} as const;
export const foundationSpacing = {
  ...defaultSpacing,
  comfortable: 16,
  inset: 20,
  section: 28,
} as const;
export const foundationInteraction = {
  stateLayer: { hover: 0.08, focus: 0.08, pressed: 0.1, dragged: 0.16 },
  focusRing: { width: 3, offset: 4, color: "var(--mf-primary)" },
  disabled: { opacity: 0.38 },
  target: { minimum: 24, touch: 48 },
  ripple: { duration: 550, opacity: 0.2, fastStart: 0.85, releaseSpeed: 2 },
} as const;

/** No elevation system: tone, border, overlap and scrim express hierarchy. */
export const foundationDepth = {
  shadow: "none",
  surface: "var(--mf-surface)",
  floating: "var(--mf-surface-container)",
  scrim: 0.4,
} as const;

export function foundationVariables(): Record<string, string> {
  const tokens: Record<string, string> = {
    "--mf-font-brand": foundationFonts.brand,
    "--mf-font-plain": foundationFonts.plain,
    "--mf-font-code": foundationFonts.code,
    "--mf-font-math": foundationFonts.math,
    "--mf-font-sans-ja": sansJapanese,
    "--mf-font-sans-ko": sansKorean,
    "--mf-font-sans-zh-hant": sansTraditionalChinese,
    "--mf-focus-ring-width": "3px",
    "--mf-focus-ring-offset": "4px",
    "--mf-focus-ring-color": foundationInteraction.focusRing.color,
    "--mf-target-minimum": "24px",
    "--mf-target-touch": "48px",
    "--mf-depth-shadow": "none",
  };
  for (const [role, style] of Object.entries(foundationTypeScale)) {
    tokens[`--mf-type-${role}-size`] = `${style.size / 16}rem`;
    tokens[`--mf-type-${role}-line-height`] = String(
      style.lineHeight / style.size,
    );
    tokens[`--mf-type-${role}-weight`] = String(style.weight);
    tokens[`--mf-type-${role}-tracking`] = `${style.tracking}px`;
  }
  for (const [role, value] of Object.entries(foundationCorners))
    tokens[`--mf-corner-${role}`] = `${value}px`;
  for (const [role, value] of Object.entries(foundationSpacing))
    tokens[`--mf-space-${role}`] = `${value}px`;
  for (const [role, value] of Object.entries(materialSpacing))
    tokens[`--mf-space-${role}`] = `${value}px`;
  for (const [role, value] of Object.entries(foundationInteraction.stateLayer))
    tokens[`--mf-state-${role}`] = String(value);
  return tokens;
}
