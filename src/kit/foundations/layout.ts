/** Material 3 window-width breakpoints, in CSS pixels. */
export const materialBreakpoints = { compact: 0, medium: 600, expanded: 840, large: 1200, extraLarge: 1600 } as const;
export type MaterialBreakpoint = keyof typeof materialBreakpoints;
/** Classify the available window width, not the physical device. */
export function materialBreakpointFor(width: number): MaterialBreakpoint {
  if (!Number.isFinite(width) || width < 0) throw new RangeError("Width must be a non-negative finite number.");
  if (width >= materialBreakpoints.extraLarge) return "extraLarge";
  if (width >= materialBreakpoints.large) return "large";
  if (width >= materialBreakpoints.expanded) return "expanded";
  if (width >= materialBreakpoints.medium) return "medium";
  return "compact";
}
