// Slider state/event adaptation of Floor Material, MIT.
// See licenses/floor-material-MIT.txt. MaterialFluid owns the rendered geometry/motion.
import type { ReactNode } from "react";
import {normalizeSliderSize} from './slider-types';
import type { SliderApi, SliderColor, SliderEvent, SliderEventHandlers, SliderEventType, SliderSize } from "./slider-types";

export interface SliderModelConfig {
  value?: number | number[];
  secondValue?: number;
  range?: boolean;
  centered?: boolean;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  color?: SliderColor;
  size?: SliderSize;
  label?: string;
  icon?: ReactNode;
  insetIcon?: ReactNode;
  insetIconAtMin?: ReactNode;
  ticks?: boolean;
  showValue?: boolean;
  snapToSteps?: boolean;
  orientation?: "horizontal" | "vertical";
  topToBottom?: boolean;
  on?: SliderEventHandlers;
  onModelChange?: (values: number[]) => void;
  onEvent?: (type: SliderEventType, event: SliderEvent) => void;
}
const finite = (value: number | undefined, fallback: number) => typeof value === "number" && Number.isFinite(value) ? value : fallback;
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

export class SliderModel implements SliderApi {
  config: SliderModelConfig;
  alive = true;
  root: HTMLElement | null = null;
  binding?: SliderApi;
  values: number[];
  min: number;
  max: number;
  step: number;
  stepExplicit: boolean;
  disabled: boolean;
  inheritedDisabled = false;
  color: SliderColor;
  size: SliderSize;
  label: string;
  icon: ReactNode;
  insetIcon: ReactNode;
  insetIconAtMin: ReactNode;
  ticks: boolean;
  showValue: boolean;
  private revision = 0;
  private subscriptions = new Set<() => void>();
  private listeners = new Map<SliderEventType, Set<(event: SliderEvent) => void>>();
  private blocked = new Map<SliderEventType, Set<(event: SliderEvent) => void>>();
  private synchronization = 0;
  private depth = 0;
  constructor(config: SliderModelConfig = {}) {
    this.config = config;
    this.min = finite(config.min, 0);
    this.max = Math.max(this.min, finite(config.max, 100));
    this.step = Math.max(0, finite(config.step, 1));
    this.stepExplicit = config.step !== undefined;
    this.disabled = !!config.disabled;
    this.color = config.color ?? "primary";
    this.size = normalizeSliderSize(config.size);
    this.label = config.label ?? "";
    this.icon = config.icon;
    this.insetIcon = config.insetIcon;
    this.insetIconAtMin = config.insetIconAtMin;
    this.ticks = !!config.ticks;
    this.showValue = config.showValue !== false;
    const input = Array.isArray(config.value) ? [...config.value] : [finite(config.value, 40)];
    if (!input.length) input.push(this.min);
    if (config.range && input.length < 2) input.push(finite(config.secondValue, this.max));
    this.values = input.map(value => clamp(finite(value, this.min), this.min, this.max)).sort((a, b) => a - b);
  }
  get element() { if (!this.root) throw new Error("Slider has not mounted."); return this.root; }
  subscribe = (callback: () => void) => { this.subscriptions.add(callback); return () => { this.subscriptions.delete(callback); }; };
  snapshot = () => this.revision;
  changed = () => { this.revision++; this.subscriptions.forEach(callback => callback()); };
  synchronize<T>(work: () => T): T {
    this.synchronization++;
    try { return work(); } finally { this.synchronization--; }
  }
  private update(work: () => void) {
    if (!this.alive) return;
    const outer = this.depth === 0, before = outer ? JSON.stringify(this.values) : "";
    this.depth++;
    try { work(); } finally {
      this.depth--;
      if (outer) {
        this.changed();
        if (!this.synchronization && before !== JSON.stringify(this.values)) this.config.onModelChange?.([...this.values]);
      }
    }
  }
  private quantize(value: number) {
    return this.step > 0 ? this.min + Math.round((value - this.min) / this.step) * this.step : value;
  }
  private bounds(index: number): [number, number] {
    return [index > 0 ? this.values[index - 1] : this.min, index < this.values.length - 1 ? this.values[index + 1] : this.max];
  }
  private assign(index: number, value: number, snap: boolean) {
    if (!Number.isFinite(value) || index < 0 || index >= this.values.length) return;
    const [low, high] = this.bounds(index);
    const inRange = clamp(value, this.min, this.max);
    const result = clamp(snap ? this.quantize(inRange) : inRange, low, high);
    this.values = this.values.map((current, i) => i === index ? Number(result.toFixed(10)) : current);
  }
  getValue() { return this.values[0]; }
  getSecondValue() { return this.values[1] ?? null; }
  setValue(value: number, triggerEvent = false) {
    if (!this.alive) return this;
    this.update(() => this.assign(0, value, true));
    if (triggerEvent) this.emit("change");
    return this;
  }
  setSecondValue(value: number, triggerEvent = false) {
    if (!this.alive || this.values.length < 2) return this;
    this.update(() => this.assign(1, value, true));
    if (triggerEvent) this.emit("change");
    return this;
  }
  getMin() { return this.min; }
  getMax() { return this.max; }
  getStep() { return this.step; }
  setMin(value: number) {
    if (Number.isFinite(value)) this.update(() => {
      this.min = value; this.max = Math.max(this.max, value);
      this.values = this.values.map(current => clamp(current, this.min, this.max));
    });
    return this;
  }
  setMax(value: number) {
    if (Number.isFinite(value)) this.update(() => {
      this.max = value; this.min = Math.min(this.min, value);
      this.values = this.values.map(current => clamp(current, this.min, this.max));
    });
    return this;
  }
  setStep(value: number) { if (Number.isFinite(value)) this.update(() => { this.step = Math.max(0, value); this.stepExplicit = true; }); return this; }
  enable() { this.update(() => { this.disabled = false; }); return this; }
  disable() { this.update(() => { this.disabled = true; }); return this; }
  isDisabled() { return this.disabled || this.inheritedDisabled; }
  getColor() { return this.color; }
  setColor(color: SliderColor) { this.update(() => { this.color = color; }); return this; }
  getSize() { return this.size; }
  setSize(size: SliderSize) { this.update(() => { this.size = normalizeSliderSize(size); }); return this; }
  showTicks(show: boolean) { this.update(() => { this.ticks = show; }); return this; }
  showCurrentValue(show: boolean) { this.update(() => { this.showValue = show; }); return this; }
  getLabel() { return this.label; }
  setLabel(label: string) { this.update(() => { this.label = label; }); return this; }
  getIcon() { return this.icon; }
  setIcon(icon: ReactNode) { this.update(() => { this.icon = icon; }); return this; }
  setInsetIcon(icon: ReactNode, atMin?: ReactNode) {
    this.update(() => { this.insetIcon = icon; if (atMin !== undefined) this.insetIconAtMin = atMin; });
    return this;
  }
  on(type: SliderEventType, handler: (event: SliderEvent) => void) {
    if (this.alive) { const set = this.listeners.get(type) ?? new Set(); set.add(handler); this.listeners.set(type, set); this.blocked.get(type)?.delete(handler); }
    return this;
  }
  off(type: SliderEventType, handler: (event: SliderEvent) => void) {
    this.listeners.get(type)?.delete(handler);
    const set = this.blocked.get(type) ?? new Set(); set.add(handler); this.blocked.set(type, set);
    return this;
  }
  emit(type: SliderEventType, originalEvent: Event | null = null) {
    if (!this.alive) return;
    const payload: SliderEvent = {
      slider: this.binding ?? this, value: this.getValue(), secondValue: this.getSecondValue(), originalEvent,
      detail: this.getSecondValue() === null ? { value: this.getValue() } : { value: this.getValue(), secondValue: this.getSecondValue()! },
      defaultPrevented: false, preventDefault() { this.defaultPrevented = true; },
    };
    const configured = this.config.on?.[type];
    if (configured && !this.blocked.get(type)?.has(configured)) configured(payload);
    if (this.alive) this.config.onEvent?.(type, payload);
    for (const handler of [...(this.listeners.get(type) ?? [])]) {
      if (!this.alive) break;
      if (handler !== configured && this.listeners.get(type)?.has(handler)) handler(payload);
    }
    return payload;
  }
  /** Private renderer bridge: values are already quantized by the owner's pointer engine. */
  receive(values: number[], originalEvent: Event | null = null, notify = true) {
    this.update(() => {
      const next = values.map((value, index) => clamp(finite(value, this.values[index] ?? this.min), this.min, this.max));
      this.values = next.length ? next.sort((a, b) => a - b) : [this.min];
    });
    if (notify) this.emit("input", originalEvent);
  }
  /** Source keyboard rules; return false for a key that belongs to the surrounding page. */
  key(key: string, index: number, rtl: boolean, shift: boolean, event: KeyboardEvent) {
    if (!this.alive || this.isDisabled() || index < 0 || index >= this.values.length) return false;
    const vertical = this.config.orientation === "vertical";
    const sign = vertical ? this.config.topToBottom ? -1 : 1 : rtl ? -1 : 1;
    const step = this.step || 1, increment = shift ? step * 10 : step;
    const page = Math.min(10, Math.max(1, Math.floor(Math.max(1, Math.floor((this.max - this.min) / step)) / 10))) * step;
    const positive = vertical ? "ArrowUp" : "ArrowRight", negative = vertical ? "ArrowDown" : "ArrowLeft";
    const current = this.values[index];
    let target: number;
    if (key === positive) target = current + sign * increment;
    else if (key === negative) target = current - sign * increment;
    else if (key === "ArrowUp" || key === "ArrowRight") target = current + increment;
    else if (key === "ArrowDown" || key === "ArrowLeft") target = current - increment;
    else if (key === "PageUp") target = current + (vertical ? sign : 1) * page;
    else if (key === "PageDown") target = current - (vertical ? sign : 1) * page;
    else if (key === "Home") target = this.min;
    else if (key === "End") target = this.max;
    else return false;
    event.preventDefault();
    this.update(() => this.assign(index, target, false));
    this.emit("input", event); this.emit("change", event);
    return true;
  }
  destroy() {
    if (!this.alive) return;
    this.alive = false; this.listeners.clear(); this.blocked.clear(); this.changed();
  }
}
