export const notificationPositions = ['top-left', 'top-center', 'top-right', 'bottom-left', 'bottom-center', 'bottom-right'] as const;
export type NotificationPosition = (typeof notificationPositions)[number];
export interface NotificationViewportOptions {
  /** Physical viewport corner or center; defaults to bottom-right in both directions. */
  position?: NotificationPosition;
  /** Maximum simultaneous floating notifications; defaults to three. */
  maxVisible?: number;
  /** Stack height in CSS pixels, capped by the available viewport. */
  maxHeight?: number;
}
/** Fit a prefix into the available height, reserving room for queued-count feedback. */
export function fitNotificationCount(
  heights: number[],
  budget: number,
  gap = 8,
  badgeHeight = 48,
  maxVisible = 3,
) {
  if (!heights.length) return 0;
  const limit = Number.isFinite(maxVisible)
    ? Math.max(1, Math.floor(maxVisible))
    : 3;
  const total =
    heights.reduce((sum, height) => sum + height, 0) +
    gap * (heights.length - 1);
  const available =
    total <= budget && heights.length <= limit
      ? budget
      : Math.max(0, budget - badgeHeight - gap);
  // If a readable card and the history action cannot both fit, show history only.
  if ((total > budget || heights.length > limit) && available < 80) return 0;
  let used = 0;
  let count = 0;
  for (const height of heights.slice(0, limit)) {
    const next = used + (count ? gap : 0) + height;
    if (count && next > available) break;
    used = next;
    count++;
  }
  return Math.max(1, count);
}
export function notificationBudget(viewportHeight: number, maxHeight?: number) {
  const available = Math.max(
    48,
    Math.min(viewportHeight - 32, viewportHeight * 0.65),
  );
  const requested =
    typeof maxHeight === "number" && Number.isFinite(maxHeight)
      ? Math.max(48, maxHeight)
      : 560;
  return Math.min(available, requested);
}
