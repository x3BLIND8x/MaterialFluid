// Behavioral adaptation of Floor Material Search, MIT. See licenses/floor-material-MIT.txt.
import type { ReactNode } from "react";
import type { SearchEvent, SearchEvents, SearchHandle, SearchModelConfig, SearchState, SearchSuggestion, SearchSuggestionInput, SearchTrailingItem, SearchVariant, SearchViewMode } from "./search-types";

export function normalizeSearchSuggestions(items: readonly SearchSuggestionInput[]): SearchSuggestion[] {
  return items.map(item => typeof item === "string" ? { text: item, value: item } : { ...item, value: item.value ?? item.text });
}
/** Literal fragments, rendered as text/strong by Search; no markup or regular-expression parsing. */
export function searchMatch(text: string, query: string): { before: string; match: string; after: string } {
  const index = query ? text.toLocaleLowerCase().indexOf(query.toLocaleLowerCase()) : -1;
  return index < 0 ? { before: text, match: "", after: "" } : { before: text.slice(0, index), match: text.slice(index, index + query.length), after: text.slice(index + query.length) };
}
export function searchGroupBreaks(items: readonly SearchSuggestion[]): boolean[] {
  let current: string | undefined;
  return items.map(item => {
    const divider = !!item.group && current !== undefined && item.group !== current;
    if (item.group) current = item.group;
    return divider;
  });
}

export class SearchModel {
  config: SearchModelConfig;
  destroyed = false;
  focused = false;
  activeIndex = -1;
  private value: string;
  private placeholder: string;
  private state: SearchState;
  private viewMode: SearchViewMode;
  private variant: SearchVariant;
  private disabled: boolean;
  private suggestions: SearchSuggestion[];
  private filteredCache?: { source: SearchSuggestion[]; query: string; items: SearchSuggestion[] };
  private leadingIcon: ReactNode;
  private trailingItems: SearchTrailingItem[];
  private component: SearchHandle | null = null;
  private nativeFocus?: (options?: FocusOptions) => void;
  private nativeBlur?: () => void;
  private disposeBinding?: () => void;
  private syncBinding?: () => void;
  private blurTimer?: ReturnType<typeof setTimeout>;
  private version = 0;
  private restoringFocus = 0;
  private observers = new Set<() => void>();
  private listeners = new Map<keyof SearchEvents, Set<SearchEvents[keyof SearchEvents]>>();
  private configured = new Map<keyof SearchEvents, Set<SearchEvents[keyof SearchEvents]>>();
  constructor(config: SearchModelConfig = {}) {
    this.config = { ...config };
    this.value = config.value ?? ""; this.placeholder = config.placeholder ?? "Search";
    this.disabled = !!config.disabled; this.state = this.disabled || config.behavior === "filter" ? "bar" : config.initialState ?? "bar";
    this.viewMode = config.viewMode ?? "docked"; this.variant = config.variant ?? "contained";
    this.suggestions = normalizeSearchSuggestions(config.suggestions ?? []);
    this.leadingIcon = config.leadingIcon ?? "search"; this.trailingItems = [...(config.trailingItems ?? [])];
    this.updateCallbacks(config);
  }
  updateCallbacks(config: SearchModelConfig) {
    if (this.destroyed) return;
    const next = new Map<keyof SearchEvents, Set<SearchEvents[keyof SearchEvents]>>();
    const add = (name: keyof SearchEvents, handler: SearchEvents[keyof SearchEvents] | undefined) => {
      if (!handler) return;
      let bucket = next.get(name); if (!bucket) next.set(name, bucket = new Set()); bucket.add(handler);
    };
    for (const [name, handler] of Object.entries(config.on ?? {})) add(name as keyof SearchEvents, handler);
    const pairs = [["input", config.onInput], ["submit", config.onSubmit], ["clear", config.onClear], ["suggestionSelect", config.onSuggestionSelect], ["expand", config.onExpand], ["collapse", config.onCollapse]] as const;
    for (const [name, handler] of pairs) add(name, handler);
    for (const [name, handlers] of this.configured) for (const handler of handlers) if (!next.get(name)?.has(handler)) this.off(name, handler);
    for (const [name, handlers] of next) for (const handler of handlers) if (!this.configured.get(name)?.has(handler)) this.on(name, handler);
    this.configured = next;
  }
  subscribe = (listener: () => void) => { this.observers.add(listener); return () => { this.observers.delete(listener); }; };
  getVersion = () => this.version;
  private changed() { this.syncBinding?.(); this.version++; for (const listener of this.observers) listener(); }
  private emit<K extends keyof SearchEvents>(name: K, detail: Parameters<SearchEvents[K]>[0]) {
    const listeners = this.listeners.get(name);
    for (const handler of [...(listeners ?? [])]) if (listeners?.has(handler)) (handler as (value: typeof detail) => void)(detail);
  }
  private event(name: Exclude<keyof SearchEvents, "expand" | "collapse">, originalEvent: Event | null = null, suggestion?: SearchSuggestion) {
    if (!this.component || this.destroyed) return;
    const detail: SearchEvent = { component: this.component, value: this.value, originalEvent, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, ...(suggestion ? { suggestion } : {}) };
    this.emit(name, detail); return detail;
  }
  on<K extends keyof SearchEvents>(name: K, handler: SearchEvents[K]) {
    if (this.destroyed) return this;
    let listeners = this.listeners.get(name); if (!listeners) this.listeners.set(name, listeners = new Set());
    listeners.add(handler); return this;
  }
  off<K extends keyof SearchEvents>(name: K, handler: SearchEvents[K]) { this.listeners.get(name)?.delete(handler); return this; }
  getValue() { return this.value; }
  setValue(value: string, triggerEvent = false, originalEvent: Event | null = null) {
    if (this.destroyed || value === this.value) return this;
    this.value = value; this.activeIndex = -1; this.changed();
    if (triggerEvent) this.event("input", originalEvent);
    return this;
  }
  getPlaceholder() { return this.placeholder; }
  setPlaceholder(value: string) { if (!this.destroyed) { this.placeholder = value; this.changed(); } return this; }
  getAccessibleName() { return this.config.ariaLabel || this.placeholder || "Search"; }
  getState() { return this.state; }
  isExpanded() { return this.state === "view"; }
  expand() {
    if (this.destroyed || this.isDisabled() || this.isExpanded() || this.restoringFocus || this.config.behavior === "filter") return this;
    this.state = "view"; this.changed();
    if (this.component) this.emit("expand", { component: this.component, state: this.state, viewMode: this.viewMode });
    return this;
  }
  collapse() {
    if (this.destroyed || !this.isExpanded()) return this;
    this.state = "bar"; this.activeIndex = -1; this.changed();
    if (this.component) this.emit("collapse", { component: this.component, state: this.state, viewMode: this.viewMode });
    return this;
  }
  getViewMode() { return this.viewMode; }
  setViewMode(value: SearchViewMode) { if (!this.destroyed && this.viewMode !== value) { this.viewMode = value; this.changed(); } return this; }
  getVariant() { return this.variant; }
  setVariant(value: SearchVariant) { if (!this.destroyed && this.variant !== value) { this.variant = value; this.changed(); } return this; }
  getSuggestions() { return [...this.suggestions]; }
  getFilteredSuggestions() {
    const query = this.value.trim().toLocaleLowerCase();
    if (this.filteredCache?.source === this.suggestions && this.filteredCache.query === query) return this.filteredCache.items;
    const minimum = Math.max(0, Math.floor(this.config.minCharacters ?? 0));
    const maximum = this.config.maxResults === undefined ? Infinity : Math.max(0, Math.floor(this.config.maxResults));
    const matched = query.length < minimum ? [] : query ? this.suggestions.filter(item => [item.text, item.value, item.supportingText].some(text => text?.toLocaleLowerCase().includes(query))) : this.suggestions;
    const items = matched.slice(0, maximum);
    this.filteredCache = { source:this.suggestions, query, items };
    return items;
  }
  refreshResultLimits() { this.filteredCache = undefined; this.activeIndex = -1; this.changed(); }
  setSuggestions(items: SearchSuggestionInput[]) { if (!this.destroyed) { this.suggestions = normalizeSearchSuggestions(items); this.activeIndex = -1; this.changed(); } return this; }
  clearSuggestions() { return this.setSuggestions([]); }
  getLeadingIcon() { return this.leadingIcon; }
  setLeadingIcon(icon: ReactNode) { if (!this.destroyed) { this.leadingIcon = icon; this.changed(); } return this; }
  getTrailingItems() { return [...this.trailingItems]; }
  setTrailingItems(items: SearchTrailingItem[]) { if (!this.destroyed) { this.trailingItems = [...items]; this.changed(); } return this; }
  addTrailingItem(item: SearchTrailingItem) { return this.setTrailingItems([...this.trailingItems, item]); }
  removeTrailingItem(id: string) { const index = this.trailingItems.findIndex(item => item.id === id); return this.setTrailingItems(this.trailingItems.filter((_, i) => i !== index)); }
  enable() { if (!this.destroyed) { this.disabled = false; this.changed(); } return this; }
  disable() { if (!this.destroyed) { this.disabled = true; this.changed(); } return this; }
  isDisabled() { return this.disabled || !!this.component?.matches(":disabled"); }
  focus(options?: FocusOptions) { if (!this.destroyed && !this.isDisabled()) this.nativeFocus?.(options); return this; }
  blur() { if (!this.destroyed) this.nativeBlur?.(); return this; }
  clear() { this.setValue(""); this.focus(); return this; }
  clearFromInteraction(originalEvent: Event | null = null) {
    if (this.destroyed || this.isDisabled()) return this;
    this.setValue("", true, originalEvent); this.focus(); this.event("clear", originalEvent); return this;
  }
  submit(originalEvent: Event | null = null) { if (!this.destroyed && !this.isDisabled() && this.value) this.event("submit", originalEvent); return this; }
  selectSuggestion(index: number, originalEvent: Event | null = null) {
    const suggestion = this.getFilteredSuggestions()[index];
    if (!suggestion || suggestion.disabled || this.destroyed || this.isDisabled()) return this;
    this.setValue(suggestion.value ?? suggestion.text); this.event("suggestionSelect", originalEvent, suggestion); this.collapse(); return this;
  }
  navigate(direction: -1 | 1) {
    const items = this.getFilteredSuggestions();
    if (!this.isExpanded() || this.isDisabled() || this.destroyed || !items.length) return this;
    let next = this.activeIndex;
    for (let count = 0; count <= items.length; count++) {
      next += direction;
      if (next < -1) next = items.length - 1;
      if (next >= items.length) next = -1;
      if (next === -1 || !items[next].disabled) break;
    }
    this.activeIndex = next;
    this.changed(); return this;
  }
  reportFocus(originalEvent: Event) {
    if (this.destroyed || this.isDisabled()) return;
    clearTimeout(this.blurTimer); this.focused = true; this.changed(); this.event("focus", originalEvent);
    if (this.config.expandOnFocus !== false) this.expand();
  }
  reportBlur(originalEvent: Event) {
    if (this.destroyed) return;
    this.focused = false; this.changed(); this.event("blur", originalEvent); this.scheduleBlurCollapse();
  }
  /** The surface also calls this when focus leaves a trailing control. */
  scheduleBlurCollapse() {
    clearTimeout(this.blurTimer);
    this.blurTimer = setTimeout(() => {
      const input = this.component, tree = input?.getRootNode();
      const active = tree && "activeElement" in tree ? (tree as Document | ShadowRoot).activeElement : input?.ownerDocument.activeElement;
      if (this.config.collapseOnBlur !== false && !this.component?.element.contains(active ?? null)) this.collapse();
    }, 150);
  }
  /** Closing a top-layer surface may restore focus; that must not reopen it. */
  withFocusRestore<T>(work: () => T): T {
    this.restoringFocus++;
    try { return work(); } finally { this.restoringFocus--; }
  }
  bind(input: HTMLInputElement, element: HTMLElement, onDestroy: () => void = () => element.remove(), onSync?: () => void): SearchHandle {
    this.disposeBinding?.();
    const api = input as SearchHandle;
    this.component = api;
    const prototype = input.ownerDocument.defaultView!.HTMLElement.prototype;
    this.nativeFocus = options => prototype.focus.call(input, options); this.nativeBlur = () => prototype.blur.call(input);
    Object.defineProperties(api, { element: { configurable: true, get: () => element }, input: { configurable: true, get: () => input } });
    const getters = ["getValue", "getPlaceholder", "getState", "isExpanded", "getViewMode", "getVariant", "getSuggestions", "isDisabled"] as const;
    for (const method of getters) Object.assign(api, { [method]: () => this[method]() });
    const methods = ["setValue", "setPlaceholder", "expand", "collapse", "setViewMode", "setVariant", "setSuggestions", "clearSuggestions", "setLeadingIcon", "setTrailingItems", "addTrailingItem", "removeTrailingItem", "focus", "blur", "clear", "submit", "enable", "disable", "on", "off"] as const;
    for (const method of methods) Object.assign(api, { [method]: (...args: unknown[]) => { Reflect.apply(this[method], this, args); return api; } });
    Object.assign(api, { destroy: () => { this.destroy(); onDestroy(); } });
    this.syncBinding = () => {
      if (input.value !== this.value) input.value = this.value;
      input.placeholder = this.placeholder; input.disabled = this.disabled;
      input.setAttribute("aria-label", this.getAccessibleName());
      if (this.config.behavior === "filter") input.removeAttribute("aria-expanded"); else input.setAttribute("aria-expanded", String(this.isExpanded()));
      if (this.config.name !== undefined) input.name = this.config.name;
      element.dataset.state = this.state; element.dataset.viewMode = this.viewMode; element.dataset.searchVariant = this.variant;
      onSync?.();
    };
    this.syncBinding(); this.disposeBinding = () => { this.syncBinding = undefined; this.nativeFocus = undefined; this.nativeBlur = undefined; this.component = null; };
    return api;
  }
  unbind() { this.disposeBinding?.(); clearTimeout(this.blurTimer); }
  destroy() {
    if (this.destroyed) return;
    this.collapse(); this.destroyed = true; clearTimeout(this.blurTimer); this.listeners.clear(); this.configured.clear(); this.changed();
    this.disposeBinding?.(); this.observers.clear();
  }
}
