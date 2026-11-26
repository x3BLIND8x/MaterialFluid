// State and event adaptation of Floor Material chips, MIT.
// See licenses/floor-material-MIT.txt. Rendering uses MaterialFluid primitives.
import type { ReactNode } from "react";
import type {
  ChipConfig, ChipEvents, ChipHandle, ChipType, ChipsApi, ChipsEvents,
  ChipsEventHandlers, ChipsChangePayload, ChipsValue,
} from "./chips-types";

class Listeners<Events extends object> {
  private listeners: { [K in keyof Events]?: Set<(payload: Events[K]) => void> } = {};
  private omitted = new Set<unknown>();
  constructor(private alive: () => boolean) {}
  on<K extends keyof Events>(event: K, callback: (payload: Events[K]) => void) {
    (this.listeners[event] ??= new Set()).add(callback);
    this.omitted.delete(callback);
  }
  off<K extends keyof Events>(event: K, callback: (payload: Events[K]) => void) {
    this.listeners[event]?.delete(callback);
    this.omitted.add(callback);
  }
  config<Payload>(callback: ((payload: Payload) => void) | undefined, payload: Payload) {
    if (this.alive() && callback && !this.omitted.has(callback)) callback(payload);
  }
  emit<K extends keyof Events>(event: K, payload: Events[K]) {
    for (const callback of [...(this.listeners[event] ?? [])]) {
      if (!this.alive()) break;
      if (this.listeners[event]?.has(callback)) callback(payload);
    }
  }
  clear() { this.listeners = {}; this.omitted.clear(); }
  has<K extends keyof Events>(event: K) { return !!this.listeners[event]?.size; }
}

interface ChipOwner {
  disabled: boolean;
  select(chip: ChipState): void;
  activate(chip: ChipState): void;
  remove(chip: ChipState, notify: boolean): void;
  mutate<T>(work: () => T): T;
}

let chipSequence = 0;

/** Internal mutable model: getters and source callbacks observe a coherent state synchronously. */
export class ChipState implements ChipHandle {
  readonly key = ++chipSequence;
  config: ChipConfig;
  alive = true;
  private currentRoot: HTMLElement | null = null;
  private currentButton: HTMLButtonElement | null = null;
  private currentSecondary: HTMLButtonElement | null = null;
  private retainedRoot: HTMLElement | null = null;
  private retainedButton: HTMLButtonElement | null = null;
  private retainedSecondary: HTMLButtonElement | null = null;
  get root() { return this.currentRoot; }
  set root(node: HTMLElement | null) { this.currentRoot = node; if (node) this.retainedRoot = node; }
  get button() { return this.currentButton; }
  set button(node: HTMLButtonElement | null) { this.currentButton = node; if (node) this.retainedButton = node; }
  get secondary() { return this.currentSecondary; }
  set secondary(node: HTMLButtonElement | null) { this.currentSecondary = node; if (node) this.retainedSecondary = node; }
  selected: boolean;
  disabled: boolean;
  label: string;
  leading: ReactNode;
  trailing: ReactNode;
  classes = new Set<string>();
  private value: string | null;
  private events = new Listeners<ChipEvents>(() => this.alive && (!this.owner || this.ownerAlive()));
  private ownerAlive = () => true;
  constructor(config: ChipConfig, private changed: () => void, private owner?: ChipOwner) {
    this.config = config;
    this.label = config.label ?? "";
    this.value = config.value ?? null;
    this.selected = this.selectable && !!config.selected;
    this.disabled = !!config.disabled;
    this.leading = config.leadingIcon ?? config.icon;
    this.trailing = this.getType() === "suggestion" ? undefined : config.trailingIcon;
  }
  setOwnerAlive(isAlive: () => boolean) { this.ownerAlive = isAlive; }
  get selectable() { return this.getType() === "filter" || this.getType() === "input"; }
  get compound() { return this.getType() === "input" || this.getType() === "filter" && (!!this.config.onTrailingClick || !!this.config.menuItems); }
  get element() {
    const element = this.root ?? this.retainedRoot;
    if (!element) throw new Error("Chip has not mounted.");
    return element;
  }
  get action() {
    const action = this.button ?? this.retainedButton;
    if (!action) throw new Error("Chip has not mounted.");
    return action;
  }
  get trailingAction() { return this.getType() === "filter" ? this.secondary ?? this.retainedSecondary ?? undefined : undefined; }
  getType(): ChipType { return this.config.type ?? "filter"; }
  getValue() {
    if (this.value === null && this.label) {
      this.value = this.label.replace(/ Theme$/, "").toLowerCase().replace(/\s+/g, "-");
    }
    return this.value;
  }
  private update(work: () => void) {
    if (!this.alive || !this.ownerAlive()) return;
    if (this.owner) this.owner.mutate(work); else work();
  }
  setValue(value: string) { this.update(() => { this.value = value; this.changed(); }); return this; }
  enable() { if (this.alive) { this.disabled = false; this.changed(); } return this; }
  disable() { if (this.alive) { this.disabled = true; this.changed(); } return this; }
  isDisabled() { return this.disabled || !!this.owner?.disabled; }
  getLabel() { return this.label; }
  getText() { return this.getLabel(); }
  setLabel(label: string) { if (this.alive) { this.label = label; this.changed(); } return this; }
  setText(label: string) { return this.setLabel(label); }
  getIcon() { return this.leading; }
  setIcon(icon: ReactNode) { return this.setLeadingIcon(icon); }
  setLeadingIcon(icon: ReactNode) { if (this.alive) { this.leading = icon; this.changed(); } return this; }
  setTrailingIcon(icon: ReactNode) {
    if (this.alive) { this.trailing = this.getType() === "suggestion" ? undefined : icon; this.changed(); }
    return this;
  }
  isSelected() { return this.selected; }
  setSelected(selected: boolean) {
    this.update(() => {
      this.selected = this.selectable && selected;
      if (this.selected) this.owner?.select(this);
      this.changed();
    });
    return this;
  }
  toggleSelected() { return this.setSelected(!this.selected); }
  focus() {
    if (this.alive && !this.isDisabled()) (this.root?.hasAttribute("tabindex") ? this.root : this.button)?.focus();
    return this;
  }
  addClass(...classes: string[]) {
    if (this.alive) { classes.flatMap(value => value.split(/\s+/)).filter(Boolean).forEach(value => this.classes.add(value)); this.changed(); }
    return this;
  }
  on<K extends keyof ChipEvents>(event: K, handler: (payload: ChipEvents[K]) => void) { this.events.on(event, handler); return this; }
  off<K extends keyof ChipEvents>(event: K, handler: (payload: ChipEvents[K]) => void) { this.events.off(event, handler); return this; }
  forward<K extends "keydown" | "focus" | "blur">(type: K, event: ChipEvents[K]["event"]) {
    if (this.root && this.alive && this.ownerAlive()) {
      // The native event type is correlated with K at the public binding boundary.
      this.events.emit(type, { event, originalEvent: event, element: this.root } as ChipEvents[K]);
    }
  }
  activate(event: MouseEvent) {
    if (!this.alive || !this.ownerAlive() || this.isDisabled() || !this.root) return;
    const before = this.selected;
    const payload = { event, originalEvent: event, element: this.root };
    this.events.config(this.config.onClick, payload);
    if (!this.alive || !this.ownerAlive()) return;
    if (this.owner) this.owner.activate(this);
    this.events.emit("click", payload);
    if (!this.alive || !this.ownerAlive()) return;
    if (!this.owner && this.selectable) this.toggleSelected();
    if (before !== this.selected) {
      const change = { selected: this.selected, value: this.getValue(), chip: this };
      this.events.config(this.config.onChange, change);
      this.events.emit("change", change);
    }
    if (!this.owner && this.selectable && this.alive && this.ownerAlive()) this.config.onSelect?.(this);
  }
  requestRemove() {
    if (!this.alive || !this.ownerAlive() || this.isDisabled() || this.getType() !== "input") return;
    this.events.config(this.config.onRemove, this);
    this.events.emit("remove", this);
    if (!this.alive || !this.ownerAlive()) return;
    if (this.owner) this.owner.remove(this, true);
    else this.destroy();
  }
  activateTrailing() {
    if (!this.alive || !this.ownerAlive() || this.isDisabled()) return;
    if (this.getType() === "input") this.requestRemove();
    else if (this.getType() === "filter" && this.config.onTrailingClick) {
      this.events.config(this.config.onTrailingClick, this);
      this.events.emit("trailing", this);
    }
  }
  destroy() {
    if (!this.alive) return;
    if (this.owner) this.owner.remove(this, false);
    else this.dispose();
  }
  dispose() { this.alive = false; this.events.clear(); this.changed(); }
}

export interface ChipSetConfig {
  multiSelect?: boolean;
  selectionRequired?: boolean;
  disabled?: boolean;
  label?: string;
  labelPosition?: "start" | "end";
  vertical?: boolean;
  align?: "left" | "center" | "right";
  scrollable?: boolean;
  onChange?: (event: ChipsChangePayload) => void;
  on?: ChipsEventHandlers;
  onValueChange?: (value: ChipsValue) => void;
}

export class ChipsState implements ChipsApi, ChipOwner {
  alive = true;
  root: HTMLDivElement | null = null;
  row: HTMLElement | null = null;
  items: ChipState[] = [];
  config: ChipSetConfig;
  label: string;
  position: "start" | "end";
  vertical: boolean;
  align: "left" | "center" | "right";
  scrollable: boolean;
  current: HTMLElement | null = null;
  pendingFocus = false;
  keyboardEnabled = true;
  private revision = 0;
  private subscribers = new Set<() => void>();
  private events = new Listeners<ChipsEvents>(() => this.alive);
  private pendingAdd: ChipState[] = [];
  private initialAdds: {chip: ChipState; selected: boolean}[] = [];
  private initialAddCount = 0;
  private initialAdvanceScheduled = false;
  initializing = false;
  private mutationDepth = 0;
  private synchronizationDepth = 0;
  constructor(config: ChipSetConfig = {}) {
    this.config = config;
    this.label = config.label ?? "";
    this.position = config.labelPosition ?? "start";
    this.vertical = !!config.vertical;
    this.align = config.align ?? "left";
    this.scrollable = !!config.scrollable;
  }
  get disabled() { return !!this.config.disabled; }
  get multiSelect() { return this.config.multiSelect !== false; }
  get element() { if (!this.root) throw new Error("Chips has not mounted."); return this.root; }
  subscribe = (callback: () => void) => { this.subscribers.add(callback); return () => { this.subscribers.delete(callback); }; };
  snapshot = () => this.revision;
  changed = () => { this.revision++; this.subscribers.forEach(callback => callback()); };
  /** Framework synchronization is silent; imperative changes request the controlled model once. */
  synchronize<T>(work: () => T): T {
    this.synchronizationDepth++;
    try { return work(); } finally { this.synchronizationDepth--; }
  }
  mutate<T>(work: () => T): T {
    const outer = this.mutationDepth === 0;
    const before = outer ? JSON.stringify(this.getSelectedValues()) : "";
    this.mutationDepth++;
    try { return work(); } finally {
      this.mutationDepth--;
      if (outer && this.alive && !this.synchronizationDepth && before !== JSON.stringify(this.getSelectedValues())) {
        this.config.onValueChange?.(this.getValue());
      }
    }
  }
  private emit<K extends keyof ChipsEvents>(type: K, payload: ChipsEvents[K]) {
    if (type === "change") this.events.config(this.config.onChange, payload as ChipsChangePayload);
    this.events.config(this.config.on?.[type], payload);
    this.events.emit(type, payload);
  }
  on<K extends keyof ChipsEvents>(type: K, handler: (payload: ChipsEvents[K]) => void) { this.events.on(type, handler); return this; }
  off<K extends keyof ChipsEvents>(type: K, handler: (payload: ChipsEvents[K]) => void) { this.events.off(type, handler); return this; }
  select(chip: ChipState) {
    if (!this.multiSelect) for (const item of this.items) if (item !== chip) item.selected = false;
  }
  activate(chip: ChipState) {
    if (!this.alive || !chip.alive || !chip.selectable || chip.isDisabled()) return;
    if (chip.selected && this.config.selectionRequired && this.getSelectedChips().length === 1) return;
    chip.toggleSelected();
    const payload = this.changePayload(chip.getValue());
    this.emit("change", payload);
    if (this.alive && chip.alive) chip.config.onSelect?.(chip);
  }
  private changePayload(changed: string | null): ChipsChangePayload {
    return { value: this.getValue(), selected: this.getSelectedValues(), changed };
  }
  addChip(config: ChipConfig) {
    if (!this.alive) return this;
    this.mutate(() => {
      const chip = new ChipState(config, this.changed, this);
      chip.setOwnerAlive(() => this.alive);
      this.items.push(chip);
      if (chip.selected) this.select(chip);
      this.pendingAdd.push(chip);
      this.changed();
    });
    return this;
  }
  /** Before paint, commit observed initial insertions one at a time, preserving SSR markup. */
  beginInitialAdds(value: ChipsValue | undefined) {
    if (this.items.length < 2 || (!this.config.on?.add && !this.events.has("add"))) return false;
    const requested = value === undefined ? null : Array.isArray(value) ? value : value === null ? [] : [value];
    this.initialAdds = this.items.map(chip => ({ chip, selected: chip.selectable && (requested ? requested.includes(chip.getValue() ?? "") : !!chip.config.selected) }));
    this.items = []; this.pendingAdd = []; this.initializing = true;
    return this.advanceInitialAdds();
  }
  advanceInitialAdds(resume = false) {
    if (!this.alive || this.pendingAdd.length) return this.initializing;
    if (!this.initialAdds.length) { this.initializing = false; return false; }
    // Observed insertions commit individually; yield before React's nested-update limit.
    if (!resume && this.initialAddCount > 0 && this.initialAddCount % 24 === 0) {
      if (!this.initialAdvanceScheduled) {
        this.initialAdvanceScheduled = true;
        queueMicrotask(() => { this.initialAdvanceScheduled = false; this.advanceInitialAdds(true); });
      }
      return true;
    }
    const next = this.initialAdds.shift();
    if (!next) { this.initializing = false; return false; }
    this.initialAddCount++;
    next.chip.selected = next.selected;
    this.items.push(next.chip);
    if (next.selected) this.select(next.chip);
    this.pendingAdd.push(next.chip); this.changed();
    return true;
  }
  /** DOM-backed events are dispatched after React inserts the new controls. */
  mounted(syncFocus = true) {
    if (this.initializing && this.row && this.row.children.length !== this.items.length) return false;
    const pending = this.pendingAdd;
    this.pendingAdd = pending.filter(chip => chip.alive && !chip.root?.isConnected);
    for (const chip of pending) if (this.alive && chip.alive && chip.root?.isConnected) {
      this.emit("add", { value: this.getValue(), chip });
    }
    if (syncFocus) this.syncTabStop();
    return this.pendingAdd.length === 0;
  }
  removeChip(chipOrIndex: ChipHandle | number) {
    const chip = typeof chipOrIndex === "number" ? this.items[chipOrIndex] : this.items.find(item => item === chipOrIndex);
    if (chip) this.remove(chip, true);
    return this;
  }
  remove(chip: ChipState, notify: boolean) {
    const index = this.items.indexOf(chip);
    if (!this.alive || index < 0) return;
    const focused = !!chip.root?.contains(chip.root.ownerDocument.activeElement);
    const chipValue = chip.getValue();
    this.mutate(() => {
      this.items.splice(index, 1);
      if (focused) {
        const next = this.items.slice(index).find(item => !item.isDisabled()) ?? this.items.slice(0, index).reverse().find(item => !item.isDisabled());
        this.current = next ? next.compound ? next.button : next.root : null;
        this.pendingFocus = true;
      }
      chip.dispose();
    });
    if (notify) this.emit("remove", { value: this.getValue(), chip, chipValue });
  }
  getChips() { return [...this.items]; }
  getSelectedChips() { return this.items.filter(item => item.selected); }
  getSelectedValues() { return this.getSelectedChips().map(item => item.getValue()); }
  getValue(): ChipsValue {
    const values = this.getSelectedValues().filter((value): value is string => value !== null);
    return this.multiSelect ? values : values[0] ?? null;
  }
  setValue(value: ChipsValue | undefined) {
    if (!this.alive) return this;
    this.mutate(() => {
      this.clearSelection();
      const values = (Array.isArray(value) ? value : [value]).filter((item): item is string => typeof item === "string" && item !== "");
      this.selectByValue(values);
    });
    return this;
  }
  selectByValue(value: string | string[], triggerEvent = false) {
    if (!this.alive) return this;
    const before = this.items.map(item => item.selected);
    const values = Array.isArray(value) ? value : [value];
    this.mutate(() => {
      if (!this.multiSelect) this.items.forEach(item => { item.selected = false; });
      for (const item of this.items) {
        const token = item.getValue();
        if (token !== null && values.includes(token)) item.setSelected(true);
      }
    });
    const changed = this.items.some((item, index) => item.selected !== before[index]);
    this.changed();
    if (changed && triggerEvent) this.emit("change", this.changePayload(null));
    return this;
  }
  clearSelection() { if (this.alive) this.mutate(() => { this.items.forEach(item => { item.selected = false; }); this.changed(); }); return this; }
  setScrollable(value: boolean) { if (this.alive) { this.scrollable = value; this.changed(); } return this; }
  setAlign(value: "left" | "center" | "right") { if(this.alive){this.align=value;this.changed();}return this; }
  setVertical(value: boolean) { if (this.alive) { this.vertical = value; this.changed(); } return this; }
  setLabel(value: string) { if (this.alive) { this.label = value; this.changed(); } return this; }
  getLabel() { return this.label; }
  setLabelPosition(value: "start" | "end") { if (this.alive) { this.position = value; this.changed(); } return this; }
  getLabelPosition() { return this.position; }
  targets() {
    return this.items.filter(item => item.alive && !item.isDisabled()).flatMap(item =>
      item.compound ? [item.button, item.secondary].filter((node): node is HTMLButtonElement => !!node) : item.root ? [item.root] : []);
  }
  syncTabStop() {
    const targets = this.targets();
    if (!this.current || !targets.includes(this.current)) this.current = targets[0] ?? null;
    for (const item of this.items) {
      if (item.root?.hasAttribute("tabindex")) item.root.tabIndex = -1;
      if (item.button) item.button.tabIndex = -1;
      if (item.secondary) item.secondary.tabIndex = -1;
    }
    if (this.current) this.current.tabIndex = 0;
    if (this.pendingFocus) { this.pendingFocus = false; this.current?.focus(); }
  }
  navigate(event: KeyboardEvent, rtl: boolean) {
    if (!this.alive || !this.keyboardEnabled || event.defaultPrevented) return;
    const targets = this.targets();
    if (!targets.length) return;
    const backward = this.vertical ? "ArrowUp" : rtl ? "ArrowRight" : "ArrowLeft";
    const forward = this.vertical ? "ArrowDown" : rtl ? "ArrowLeft" : "ArrowRight";
    const from = targets.indexOf(event.target as HTMLElement);
    let next: number;
    if (event.key === "Home") next = 0;
    else if (event.key === "End") next = targets.length - 1;
    else if (event.key === backward) next = Math.max(0, from - 1);
    else if (event.key === forward) next = Math.min(targets.length - 1, from + 1);
    else return;
    event.preventDefault(); event.stopPropagation();
    this.current = targets[from === -1 ? 0 : next];
    this.syncTabStop(); this.current.focus();
    const chip = this.items.find(item => item.root?.contains(this.current));
    if (chip) this.scrollToChip(chip);
  }
  scrollToChip(chipOrIndex: ChipHandle | number) {
    const chip = typeof chipOrIndex === "number" ? this.items[chipOrIndex] : this.items.find(item => item === chipOrIndex);
    if (!this.alive || !this.scrollable || !this.row || !chip?.root) return this;
    const box = this.row.getBoundingClientRect(), target = chip.root.getBoundingClientRect();
    this.row.scrollTo(this.vertical
      ? { top: this.row.scrollTop + target.top - box.top - box.height / 2 + target.height / 2 }
      : { left: this.row.scrollLeft + target.left - box.left - box.width / 2 + target.width / 2 });
    return this;
  }
  enableKeyboardNavigation() { this.keyboardEnabled = true; return this; }
  keyboard = { enable: () => { this.keyboardEnabled = true; }, disable: () => { this.keyboardEnabled = false; } };
  destroy() {
    if (!this.alive) return;
    this.alive = false;
    this.events.clear(); this.pendingAdd = [];
    this.initialAdds.forEach(item => item.chip.dispose()); this.initialAdds = []; this.initializing = false;
    this.items.forEach(item => item.dispose()); this.items = [];
    this.changed();
  }
}
