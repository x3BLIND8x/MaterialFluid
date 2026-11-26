export const topAppBarTypes = ['small', 'center', 'medium', 'large'] as const;
export type TopAppBarType = typeof topAppBarTypes[number];
export interface TopAppBarStateOptions {
  type?: TopAppBarType;
  compressible?: boolean;
  scrollable?: boolean;
  scrollThreshold?: number;
  onScroll?: (scrolled: boolean) => void;
}
export interface TopAppBarSnapshot {
  type: TopAppBarType;
  scrolled: boolean;
  compressed: boolean;
}
export function normalizeTopAppBarType(value: unknown): TopAppBarType {
  return topAppBarTypes.includes(value as TopAppBarType) ? value as TopAppBarType : 'small';
}
/** Shared scroll policy: imperative state is quiet; window transitions notify once. */
export class TopAppBarModel {
  private options: TopAppBarStateOptions;
  private snapshot: TopAppBarSnapshot;
  private listeners = new Set<() => void>();
  private dead = false;
  constructor(options: TopAppBarStateOptions = {}) {
    this.options = {...options};
    this.snapshot = {type: normalizeTopAppBarType(options.type), scrolled: false, compressed: false};
  }
  getSnapshot = () => this.snapshot;
  subscribe = (listener: () => void) => {if (!this.dead) this.listeners.add(listener); return () => {this.listeners.delete(listener);};};
  private commit(type: TopAppBarType, scrolled: boolean) {
    if (this.dead) return false;
    const compressed = this.options.compressible !== false && scrolled && (type === 'medium' || type === 'large');
    if (type === this.snapshot.type && scrolled === this.snapshot.scrolled && compressed === this.snapshot.compressed) return false;
    this.snapshot = {type, scrolled, compressed};
    for (const listener of [...this.listeners]) if (!this.dead && this.listeners.has(listener)) listener();
    return true;
  }
  configure(options: TopAppBarStateOptions) {
    this.options = {...options};
    this.commit(normalizeTopAppBarType(options.type), this.snapshot.scrolled);
    return this;
  }
  setType(type: TopAppBarType) {this.commit(normalizeTopAppBarType(type), this.snapshot.scrolled); return this;}
  setScrollState(scrolled: boolean) {this.commit(this.snapshot.type, scrolled); return this;}
  trackScroll(offset: number) {
    if (this.dead || this.options.scrollable === false || !Number.isFinite(offset)) return this;
    const threshold = Number.isFinite(this.options.scrollThreshold) ? this.options.scrollThreshold! : 4;
    const scrolled = offset > threshold;
    const changed = scrolled !== this.snapshot.scrolled;
    this.commit(this.snapshot.type, scrolled);
    if (changed && !this.dead && this.snapshot.scrolled === scrolled) this.options.onScroll?.(scrolled);
    return this;
  }
  destroy() {this.dead = true; this.listeners.clear();}
}
