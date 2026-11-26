// Navigation Rail contracts adapted from floor/material (MIT).
// See licenses/provenance/navigation-rail-source.json and THIRD_PARTY_NOTICES.md.
import type { ReactNode } from "react";

export type NavigationRailLayout = "standard" | "modal";
export type NavigationRailBadge = string | number | boolean;
export interface NavigationRailItemConfig {
  id: string;
  label: ReactNode;
  icon?: ReactNode;
  activeIcon?: ReactNode;
  selectedIcon?: ReactNode;
  href?: string;
  badge?: NavigationRailBadge;
  badgeLabel?: string;
  active?: boolean;
  disabled?: boolean;
  className?: string;
}
export interface NavigationRailSelectEvent {
  id: string;
  value: string;
  index: number;
  originalEvent: MouseEvent;
}
export interface NavigationRailEvents {
  select: NavigationRailSelectEvent;
  expand: { expanded: true };
  collapse: { expanded: false };
}
export type NavigationRailListeners = { [K in keyof NavigationRailEvents]?: (event: NavigationRailEvents[K]) => void };

export function railExpandedWidth(value?: number) {
  return Number.isFinite(value) ? Math.max(220, Math.min(360, value!)) : 280;
}
export function railClass(part: string) {
  const suffix = part.replace(/^navigation-rail/, "").replace(/^__/, "").replace(/^[-]+/, "");
  if (suffix === "active-indicator" || suffix === "indicator") return "mf-destination-selection";
  return !suffix || suffix === "root" ? "mf-rail" : `mf-rail-${suffix}`;
}

/** Caller objects are never mutated; validation is atomic before replacement. */
export function copyRailItems(items: readonly NavigationRailItemConfig[]): NavigationRailItemConfig[] {
  const ids = new Set<string>();
  let active = false;
  return items.map(item => {
    if (!item.id || ids.has(item.id) || item.label === undefined || item.label === null || item.label === "")
      throw new Error("NavigationRail destinations require unique IDs and labels");
    ids.add(item.id);
    const selected = !!item.active && !item.disabled && !active;
    active ||= selected;
    return { ...item, active: selected };
  });
}

/** Matches source Badge's four-character display and zero/empty clearing. */
export function railBadge(badge?: NavigationRailBadge) {
  if (badge === true) return { visible: true, dot: true, text: "" };
  if (badge === false || badge === undefined || badge === null || String(badge) === "" || String(badge) === "0")
    return { visible: false, dot: false, text: "" };
  const raw = String(badge), numeric = Number(badge);
  const text = raw.length <= 4 ? raw : Number.isNaN(numeric) ? raw.slice(0, 4) : numeric >= 1000 ? "999+" : `${raw.slice(0, 3)}+`;
  return { visible: true, dot: false, text };
}

/** Focus moves independently of selection. Every enabled destination stays tabbable. */
export function nextRailDestination(items: readonly NavigationRailItemConfig[], current: string, key: string) {
  const enabled = items.filter(item => !item.disabled), index = enabled.findIndex(item => item.id === current);
  if (index < 0) return null;
  switch (key) {
    case "ArrowDown": return enabled[(index + 1) % enabled.length].id;
    case "ArrowUp": return enabled[(index + enabled.length - 1) % enabled.length].id;
    case "Home": return enabled[0].id;
    case "End": return enabled.at(-1)!.id;
    default: return null;
  }
}

export class NavigationRailModel {
  private items: NavigationRailItemConfig[];
  private expanded: boolean;
  private dead = false;
  private version = 0;
  private observers = new Set<() => void>();
  private listeners: { [K in keyof NavigationRailEvents]: Set<(event: NavigationRailEvents[K]) => void> } = {
    select: new Set(), expand: new Set(), collapse: new Set(),
  };
  constructor(items: readonly NavigationRailItemConfig[] = [], expanded = false) {
    this.items = copyRailItems(items); this.expanded = expanded;
  }
  subscribe = (callback: () => void) => { this.observers.add(callback); return () => { this.observers.delete(callback); }; };
  getVersion = () => this.version;
  private update() { if (!this.dead) { this.version++; for (const callback of [...this.observers]) callback(); } }
  private emit<K extends keyof NavigationRailEvents>(name: K, event: NavigationRailEvents[K]) {
    for (const callback of [...this.listeners[name]]) { if (this.dead) break; callback(event); }
  }
  on<K extends keyof NavigationRailEvents>(name: K, callback: (event: NavigationRailEvents[K]) => void) { if (!this.dead) this.listeners[name].add(callback); return this; }
  off<K extends keyof NavigationRailEvents>(name: K, callback: (event: NavigationRailEvents[K]) => void) { this.listeners[name].delete(callback); return this; }
  isExpanded() { return this.expanded; }
  /** Quiet synchronization is used for controlled props and Web attributes. */
  setExpanded(value: boolean, notify = false) {
    if (!this.dead && value !== this.expanded) {
      this.expanded = value; this.update();
      if (notify) { if (value) this.emit("expand", { expanded: true }); else this.emit("collapse", { expanded: false }); }
    }
    return this;
  }
  expand() { return this.setExpanded(true, true); }
  collapse() { return this.setExpanded(false, true); }
  toggle() { return this.setExpanded(!this.expanded, true); }
  getActive() { return this.items.find(item => item.active)?.id ?? null; }
  getValue() { return this.getActive(); }
  setActive(id: string | null) {
    if (this.dead || (id !== null && !this.items.some(item => item.id === id && !item.disabled)) || id === this.getActive()) return this;
    this.items = this.items.map(item => ({ ...item, active: item.id === id })); this.update(); return this;
  }
  select(id: string, originalEvent: MouseEvent) {
    if (this.dead || originalEvent.defaultPrevented) return this;
    const index = this.items.findIndex(item => item.id === id), item = this.items[index];
    if (!item || item.disabled) { originalEvent.preventDefault(); return this; }
    if (item.href && (originalEvent.ctrlKey || originalEvent.metaKey || originalEvent.shiftKey || originalEvent.altKey || originalEvent.button !== 0)) return this;
    this.setActive(id); this.emit("select", { id, value: id, index, originalEvent }); return this;
  }
  getItems() { return this.items.map(item => ({ ...item })); }
  setItems(items: readonly NavigationRailItemConfig[]) {
    if (this.dead) return this;
    const next = copyRailItems(items); this.items = next; this.update(); return this;
  }
  setBadge(id: string, badge: NavigationRailBadge | undefined, badgeLabel?: string) {
    if (!this.dead && this.items.some(item => item.id === id)) {
      this.items = this.items.map(item => item.id === id ? { ...item, badge, badgeLabel } : item); this.update();
    }
    return this;
  }
  destroy() {
    if (this.dead) return;
    this.dead = true; this.observers.clear();
    this.listeners.select.clear(); this.listeners.expand.clear(); this.listeners.collapse.clear();
  }
}
