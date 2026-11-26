export interface PaginationChangeEvent { page: number; previousPage: number; originalEvent: Event; }
export interface PaginationEvents { change: PaginationChangeEvent; }
export function paginationCount(value: number) { return Number.isFinite(value) ? Math.max(1, Math.floor(value)) : 1; }
export function paginationPage(value: number, total: number) { return Math.min(paginationCount(total), Math.max(1, Number.isFinite(value) ? Math.floor(value) : 1)); }
export function paginationPages(page: number, total: number, siblings = 1, boundaries = 1): (number | "gap")[] {
  const count = paginationCount(total), current = paginationPage(page, count), pages = new Set<number>([current]);
  siblings = Math.min(3, Math.max(0, Math.floor(siblings) || 0)); boundaries = Math.min(2, Math.max(0, Math.floor(boundaries) || 0));
  for (let i = 1; i <= boundaries; i++) { pages.add(i); pages.add(count - i + 1); }
  for (let i = current - siblings; i <= current + siblings; i++) if (i > 0 && i <= count) pages.add(i);
  const sorted = [...pages].filter(page => page > 0 && page <= count).sort((a, b) => a - b), result: (number | "gap")[] = [];
  sorted.forEach((page, index) => { const previous = sorted[index - 1]; if (index && page - previous === 2) result.push(previous + 1); else if (index && page - previous > 2) result.push("gap"); result.push(page); });
  return result;
}
export class PaginationModel {
  private page: number; private total: number; private disabled: boolean; private dead = false; private version = 0;
  private observers = new Set<() => void>(); private listeners = new Set<(event: PaginationChangeEvent) => void>();
  constructor(page = 1, total = 1, disabled = false) { this.total = paginationCount(total); this.page = paginationPage(page, this.total); this.disabled = disabled; }
  subscribe = (callback: () => void) => { this.observers.add(callback); return () => { this.observers.delete(callback); }; };
  getVersion = () => this.version;
  private update() { this.version++; this.observers.forEach(callback => callback()); }
  getPage() { return this.page; } getTotalPages() { return this.total; } isDisabled() { return this.disabled; }
  setPage(page: number) { if (this.dead) return; const next = paginationPage(page, this.total); if (next !== this.page) { this.page = next; this.update(); } }
  setTotalPages(total: number) { if (this.dead) return; const count = paginationCount(total), page = paginationPage(this.page, count); if (count !== this.total || page !== this.page) { this.total = count; this.page = page; this.update(); } }
  setDisabled(disabled: boolean) { if (!this.dead && disabled !== this.disabled) { this.disabled = disabled; this.update(); } }
  select(page: number, originalEvent: Event) { const previousPage = this.page; if (this.dead || this.disabled || originalEvent.defaultPrevented) return; this.setPage(page); if (previousPage !== this.page) this.listeners.forEach(callback => callback({ page: this.page, previousPage, originalEvent })); }
  on(callback: (event: PaginationChangeEvent) => void) { if (!this.dead) this.listeners.add(callback); }
  off(callback: (event: PaginationChangeEvent) => void) { this.listeners.delete(callback); }
  destroy() { this.dead = true; this.listeners.clear(); this.observers.clear(); }
}
