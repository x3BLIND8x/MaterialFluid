// Time Picker behavior adapted from floor/material (MIT); see THIRD_PARTY_NOTICES.md.
export type TimePickerType = "dial" | "input" | "wheel";
export type TimePickerFormat = "12h" | "24h";
export type TimePickerOrientation = "vertical" | "horizontal";
export type TimePickerUnit = "hour" | "minute" | "second";
export interface TimeValue { hours: number; minutes: number; seconds: number; period: "AM" | "PM"; }
export interface TimePickerStateConfig {
  value?: string; type?: TimePickerType; format?: TimePickerFormat; orientation?: TimePickerOrientation;
  title?: string; ariaLabel?: string; showSeconds?: boolean; minTime?: string; maxTime?: string;
  minuteStep?: number; secondStep?: number; disabled?: boolean; readOnly?: boolean;
}
export interface TimePickerStateEvents {
  input: (event: { value: string; draftValue: string }) => void;
  change: (event: { value: string }) => void;
  confirm: (event: { value: string }) => void;
  cancel: () => void; open: () => void; close: () => void;
}
const digits = (text: string) => text.replace(/[۰-۹٠-٩]/g, digit => String(digit.charCodeAt(0) - (digit >= "۰" ? 1776 : 1632)));
const at = (hours: number, minutes: number, seconds = 0): TimeValue => ({ hours, minutes, seconds, period: hours >= 12 ? "PM" : "AM" });
export function parsePickerTime(value: string): TimeValue | null {
  const text = digits(value);
  if (!/^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(text)) return null;
  const [hours, minutes, seconds = 0] = text.split(":").map(Number); return at(hours, minutes, seconds);
}
export const formatPickerTime = (value: TimeValue, seconds = false) => [value.hours, value.minutes, ...(seconds ? [value.seconds] : [])].map(part => String(part).padStart(2, "0")).join(":");
const total = (value: TimeValue) => value.hours * 3600 + value.minutes * 60 + value.seconds;
const split = (value: number) => at(Math.floor(value / 3600), Math.floor(value % 3600 / 60), value % 60);
const stepOf = (value?: number) => Math.min(60, Math.max(1, Math.floor(value ?? 1) || 1));
export const roundTimeStep = (value: number, step: number) => Math.min(Math.round(value / step) * step, 59 - 59 % step);

export class TimePickerModel {
  config: TimePickerStateConfig;
  private committed: TimeValue;
  private draft: TimeValue;
  private empty: boolean;
  private opened = false;
  private dead = false;
  private version = 0;
  private gesture?: string;
  private observers = new Set<() => void>();
  private listeners: { [K in keyof TimePickerStateEvents]: Set<TimePickerStateEvents[K]> } = { input: new Set(), change: new Set(), confirm: new Set(), cancel: new Set(), open: new Set(), close: new Set() };
  constructor(config: TimePickerStateConfig = {}) {
    this.config = { ...config };
    const now = new Date();
    this.committed = parsePickerTime(config.value ?? "") ?? at(now.getHours(), now.getMinutes(), config.showSeconds ? now.getSeconds() : 0);
    this.draft = { ...this.committed }; this.empty = config.value === "";
  }
  subscribe = (callback: () => void) => { this.observers.add(callback); return () => { this.observers.delete(callback); }; };
  getVersion = () => this.version;
  private update() { if (!this.dead) { this.version++; this.observers.forEach(callback => callback()); } }
  private emit<K extends keyof TimePickerStateEvents>(name: K, ...args: Parameters<TimePickerStateEvents[K]>) {
    if (this.dead) return;
    for (const callback of [...this.listeners[name]]) (callback as (...values: Parameters<TimePickerStateEvents[K]>) => void)(...args);
  }
  on<K extends keyof TimePickerStateEvents>(name: K, callback: TimePickerStateEvents[K]) { if (!this.dead) this.listeners[name].add(callback); return this; }
  off<K extends keyof TimePickerStateEvents>(name: K, callback: TimePickerStateEvents[K]) { this.listeners[name].delete(callback); return this; }
  getValue() { return this.empty ? "" : formatPickerTime(this.committed, this.config.showSeconds); }
  getTimeObject() { return { ...this.committed }; }
  getDraft() { return { ...this.draft }; }
  getDraftValue() { return formatPickerTime(this.draft, this.config.showSeconds); }
  isOpen() { return this.opened; }
  isDisabled() { return !!this.config.disabled; }
  open() { if (!this.dead && !this.opened && !this.isDisabled() && !this.config.readOnly) { this.draft = { ...this.committed }; this.opened = true; this.update(); this.emit("open"); } return this; }
  close() { if (!this.dead && this.opened) { this.opened = false; this.gesture = undefined; this.update(); this.emit("close"); } return this; }
  toggle() { return this.opened ? this.close() : this.open(); }
  cancel() { if (!this.dead && this.opened) { this.draft = { ...this.committed }; this.gesture = undefined; this.update(); this.emit("cancel"); this.close(); } return this; }
  confirm() {
    if (this.dead || !this.opened || this.isDisabled() || this.config.readOnly) return this;
    this.settle(); const before = this.getValue(); this.committed = { ...this.draft }; this.empty = false; this.update();
    const value = this.getValue(); if (before !== value) this.emit("change", { value });
    this.emit("confirm", { value }); this.close(); return this;
  }
  configure(patch: Partial<TimePickerStateConfig>) { if (!this.dead && Object.entries(patch).some(([key,value]) => this.config[key as keyof TimePickerStateConfig] !== value)) { Object.assign(this.config,patch); this.update(); } return this; }
  setValue(value: string) {
    if (this.dead) return this;
    if (value === "") { this.empty = true; this.update(); return this; }
    const parsed = parsePickerTime(value); if (!parsed) return this;
    this.empty = false; this.committed = parsed; this.draft = { ...parsed }; this.gesture = undefined; this.update(); return this;
  }
  /** Commit a user-edited field through the same steps, limits and change events as the dialog. */
  commitEntry(value:string) {
    if (this.dead || this.isDisabled() || this.config.readOnly) return this;
    const parsed=value ? parsePickerTime(value) : null;
    if (value && !parsed) return this;
    const before=this.getValue();
    if (parsed) {
      this.draft=at(parsed.hours,roundTimeStep(parsed.minutes,this.minuteStep),roundTimeStep(parsed.seconds,this.secondStep));
      this.settle(); this.committed={...this.draft}; this.empty=false;
    } else this.empty=true;
    this.update();
    if (before!==this.getValue()) this.emit("change",{value:this.getValue()});
    return this;
  }
  enable() { if (!this.dead) { this.config.disabled = false; this.update(); } return this; }
  disable() { if (!this.dead) { this.cancel(); this.config.disabled = true; this.update(); } return this; }
  setType(type: TimePickerType) { if (!this.dead && (type === "dial" || type === "input" || type === "wheel")) { this.config.type = type; this.update(); } return this; }
  getType() { return this.config.type ?? "dial"; }
  setFormat(format: TimePickerFormat) { if (!this.dead && (format === "12h" || format === "24h")) { this.config.format = format; this.update(); } return this; }
  getFormat() { return this.config.format ?? "12h"; }
  setOrientation(orientation: TimePickerOrientation) { if (!this.dead && (orientation === "vertical" || orientation === "horizontal")) { this.config.orientation = orientation; this.update(); } return this; }
  getOrientation() { return this.config.orientation ?? "vertical"; }
  setTitle(title: string) { if (!this.dead) { this.config.title = title; this.update(); } return this; }
  getTitle() { return this.config.title ?? ""; }
  setAriaLabel(label: string) { if (!this.dead) { this.config.ariaLabel = label; this.update(); } return this; }
  get minuteStep() { return stepOf(this.config.minuteStep); }
  get secondStep() { return stepOf(this.config.secondStep); }
  get limits() { return { min: total(parsePickerTime(this.config.minTime ?? "") ?? at(0, 0)), max: total(parsePickerTime(this.config.maxTime ?? "") ?? at(23, 59, 59)) }; }
  private reachable(from: number, to = from) { const { min, max } = this.limits; return from <= max && to >= min; }
  periodAllowed(period: "AM" | "PM") { return period === "AM" ? this.reachable(0, 43199) : this.reachable(43200, 86399); }
  allowed(unit: TimePickerUnit, value: number) {
    if (!Number.isInteger(value)) return false;
    if (unit === "hour") {
      if (this.getFormat() === "12h" ? value < 1 || value > 12 : value < 0 || value > 23) return false;
      const hour = this.getFormat() === "24h" ? value : value % 12 + (this.draft.period === "PM" ? 12 : 0);
      return this.reachable(hour * 3600, hour * 3600 + 3599);
    }
    if (value < 0 || value > 59) return false;
    const hour = this.draft.hours * 3600;
    return unit === "minute" ? value % this.minuteStep === 0 && this.reachable(hour + value * 60, hour + value * 60 + 59)
      : value % this.secondStep === 0 && this.reachable(hour + this.draft.minutes * 60 + value);
  }
  private notifyDraft(before: string) { this.update(); if (this.getDraftValue() !== before && this.opened) this.emit("input", { value: this.getValue(), draftValue: this.getDraftValue() }); }
  private settle() {
    const { min, max } = this.limits, minuteStep = this.minuteStep, secondStep = this.secondStep;
    const down = (value: number) => { const t = split(value); return t.minutes % minuteStep ? t.hours * 3600 + (t.minutes - t.minutes % minuteStep) * 60 + 59 - 59 % secondStep : value - t.seconds % secondStep; };
    const up = (value: number) => { const t = split(value); if (t.minutes % minuteStep) return Math.min(86399, t.hours * 3600 + (t.minutes + minuteStep - t.minutes % minuteStep) * 60); const seconds = t.seconds % secondStep ? t.seconds + secondStep - t.seconds % secondStep : t.seconds; return Math.min(86399, seconds < 60 ? t.hours * 3600 + t.minutes * 60 + seconds : t.hours * 3600 + (t.minutes + minuteStep) * 60); };
    const value = total(this.draft); if (value < min) this.draft = split(Math.min(up(min), max)); else if (value > max) this.draft = split(Math.max(down(max), min));
  }
  edit(unit: TimePickerUnit, text: string | number, commit = false, notify = true) {
    if (this.dead || this.isDisabled() || this.config.readOnly) return this;
    const normalized = digits(String(text)); if (!/^-?\d+$/.test(normalized)) { if (commit) this.update(); return this; }
    const number = Number(normalized); if (!Number.isFinite(number)) return this;
    const before = this.getDraftValue();
    if (unit === "hour") { const hour = this.getFormat() === "24h" ? Math.max(0, Math.min(23, number)) : (number < 1 ? 12 : number > 12 ? 1 : number) % 12 + (this.draft.period === "PM" ? 12 : 0); this.draft = at(hour, this.draft.minutes, this.draft.seconds); }
    else { const value = Math.max(0, Math.min(59, number)); this.draft[unit === "minute" ? "minutes" : "seconds"] = commit ? roundTimeStep(value, unit === "minute" ? this.minuteStep : this.secondStep) : value; }
    if (commit) this.settle(); if (notify) this.notifyDraft(before); else this.update(); return this;
  }
  pick(unit: TimePickerUnit, value: number, notify = true) { if (this.allowed(unit, value)) this.edit(unit, value, true, notify); return this; }
  setPeriod(period: "AM" | "PM") { if (this.dead || this.isDisabled() || this.config.readOnly || !this.periodAllowed(period)) return this; const before = this.getDraftValue(); this.draft = at(this.draft.hours % 12 + (period === "PM" ? 12 : 0), this.draft.minutes, this.draft.seconds); this.settle(); this.notifyDraft(before); return this; }
  beginGesture() { this.gesture = this.getDraftValue(); }
  endGesture() { if (this.gesture !== undefined) { const before = this.gesture; this.gesture = undefined; this.notifyDraft(before); } }
  destroy() { if (this.dead) return; this.close(); this.dead = true; Object.values(this.listeners).forEach(set => set.clear()); this.observers.clear(); }
}
