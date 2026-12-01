// Adapted from Grenish/expressive, MIT, copyright 2026 Grenish rai. See licenses/expressive-MIT.txt.
/** Spacing tokens: a 4px-based scale. */

export const defaultSpacing = {
  none: 0,
  "3xs": 2,
  "2xs": 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 24,
  xl: 32,
  "2xl": 48,
  "3xl": 64,
} as const;

export type SpacingTokens = Record<string, number>;

/** Material 3 system spacing, in CSS pixels at the default web scale.
 * Existing semantic names remain available; use these for new measurements.
 */
export const materialSpacing = {
  0: 0, 25: 2, 50: 4, 75: 6, 100: 8, 125: 10, 150: 12, 175: 14,
  200: 16, 250: 20, 300: 24, 400: 32, 450: 36, 500: 40,
  600: 48, 700: 56, 800: 64, 900: 72,
} as const;
