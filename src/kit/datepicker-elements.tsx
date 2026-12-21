import {datePickerShortcutOptions} from "./datepicker-shortcuts";
import {isCalendarSystem} from "./calendar-engine";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import { DatePicker, type DatePickerEvents, type DatePickerHandle } from "./datepicker";
import { parseInputFieldAppearance, parseMenuAppearance } from "./input-appearance";
import { MaterialFluidProvider } from "./provider";
import { normalizePickerValue, pickerIso, type DatePickerInput, type DatePickerSelectionMode, type DatePickerVariant, type DatePickerView } from "./datepicker-values";
import type { DatePickerSpecialDate } from "./datepicker-state";
const ElementBase = (typeof HTMLElement === "undefined" ? class {} : HTMLElement) as typeof HTMLElement;

export class MaterialFluidDatePickerElement extends ElementBase {
  static observedAttributes = ["field-appearance", "menu-appearance", "value", "label", "aria-label", "placeholder", "variant", "selection-mode", "shortcuts", "initial-view", "date-view", "no-input", "presentation", "open-on-field-click", "date-format", "locale", "calendar", "min", "max", "disabled", "readonly", "required", "supporting-text", "name", "form", "open", "close-on-select", "special-dates", "leading-icon", "trailing-icon", "size", "theme", "motion", "accent-seed", "color-preset", "dir"];
  private root?: Root;
  private mount?: HTMLDivElement;
  private handle: DatePickerHandle | null = null;
  private live = "";
  private dirty = false;
  private queued = false;
  private reflecting = false;
  private quietState = false;
  private dead = false;
  private inheritedDisabled = false;
  private fieldsets?: MutationObserver;
  private owner: HTMLFormElement | null = null;
  private completion = Promise.resolve();
  private specials?: DatePickerSpecialDate[];
  private subscriptions = new Map<keyof DatePickerEvents, Set<DatePickerEvents[keyof DatePickerEvents]>>();
  private flag(name: string) { return this.hasAttribute(name) && this.getAttribute(name) !== "false"; }
  get updateComplete() { return this.completion; }
  private attach = (node: HTMLButtonElement | null) => {
    this.handle = node as DatePickerHandle | null;
    if (this.handle) for (const [name, handlers] of this.subscriptions) for (const handler of handlers) this.handle.on(name, handler);
  };
  private capture() { if (this.handle) { const value = pickerIso(this.handle.getValue(),this.selectionMode); if (value !== this.live) { this.live = value; this.dirty = true; } } }
  private reflect(open: boolean) { this.reflecting = true; try { this.toggleAttribute("open", open); } finally { this.reflecting = false; } }
  private emit(name: string, detail: unknown) { this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true })); }
  private changed: DatePickerEvents["change"] = event => { this.live = event.iso; this.dirty = true; this.schedule(); this.emit("change", { value: event.iso, date: event.value }); };
  private opened: DatePickerEvents["open"] = event => { this.reflect(true); if (!this.quietState) this.emit("open", { value: pickerIso(event.value,this.selectionMode) }); };
  private closed: DatePickerEvents["close"] = event => { this.reflect(false); if (!this.quietState) this.emit("close", { value: pickerIso(event.value) }); };
  private refreshDisabled = () => {
    let disabled = false;
    for (let parent = this.parentElement; parent; parent = parent.parentElement) {
      if (parent.localName !== "fieldset" || !parent.hasAttribute("disabled")) continue;
      const legend = Array.from(parent.children).find(child => child.localName === "legend"); if (!legend?.contains(this)) disabled = true;
    }
    if (disabled === this.inheritedDisabled) return;
    this.inheritedDisabled = disabled;
    if (disabled || this.disabled) this.handle?.disable(); else this.handle?.enable(); this.schedule();
  };
  connectedCallback() {
    this.dead = false; this.setAttribute("data-mf-datepicker", "");
    if (!this.dirty) this.live = this.defaultValue;
    if (!this.mount) {
      this.mount = document.createElement("div");
      for (const name of ["input", "change"]) this.mount.addEventListener(name, event => event.stopPropagation());
    }
    if (this.mount.parentElement !== this) this.append(this.mount);
    this.root ??= createRoot(this.mount);
    this.fieldsets?.disconnect(); this.fieldsets = new MutationObserver(this.refreshDisabled);
    for (let parent = this.parentElement; parent; parent = parent.parentElement) if (parent.localName === "fieldset") this.fieldsets.observe(parent, { attributes: true, attributeFilter: ["disabled"], childList: true });
    this.refreshDisabled(); this.schedule();
  }
  disconnectedCallback() {
    this.capture(); this.fieldsets?.disconnect(); this.owner?.removeEventListener("reset", this.reset);
    queueMicrotask(() => { if (!this.isConnected) { this.root?.unmount(); this.root = undefined; this.handle = null; this.owner = null; } });
  }
  attributeChangedCallback(name: string) {
    if (this.reflecting) return;
    this.capture();
    if (name === "value" && !this.dirty) this.live = this.defaultValue;
    if (name === "special-dates") this.specials = undefined;
    if (name === "open") this.applyOpen();
    if (name === "disabled") { if (this.disabled || this.inheritedDisabled) this.handle?.disable(); else this.handle?.enable(); }
    if (name === "readonly") this.handle?.setReadOnly(this.readOnly);
    this.schedule();
  }
  private applyOpen() {
    if (!this.handle) return;
    this.quietState = true;
    try { if (this.open) this.handle.open(); else this.handle.close(); this.reflect(this.handle.isOpen()); } finally { this.quietState = false; }
  }
  private reset = (event: Event) => queueMicrotask(() => { if (!event.defaultPrevented) { this.dirty = false; this.live = this.defaultValue; this.schedule(); } });
  private syncValue() {
    if (!this.handle) return;
    const expected = this.live && this.selectionMode === "range" && !this.live.includes("/") ? `${this.live}/${this.live}` : this.live;
    if (this.live) this.handle.setValue(this.live); else this.handle.clear();
    if (pickerIso(this.handle.getValue()) !== expected) this.handle.clear();
    this.live = pickerIso(this.handle.getValue());
  }
  private schedule() {
    if (!this.root || !this.isConnected || this.queued || this.dead) return;
    this.queued = true;
    this.completion = new Promise(resolve => queueMicrotask(() => {
      this.queued = false;
      if (this.root && this.isConnected && !this.dead) {
        const outer = this.parentElement?.closest<HTMLElement>(".mf-root"), locale = this.getAttribute("locale") ?? outer?.dataset.locale ?? "en";
        const theme = this.getAttribute("theme") ?? outer?.dataset.theme ?? "light";
        flushSync(() => this.root!.render(<MaterialFluidProvider locale={locale.startsWith("fa") ? "fa" : "en"} theme={theme === "dark" ? "dark" : theme === "system" ? "system" : "light"}  accentSeed={this.getAttribute("accent-seed") ?? undefined} colorPreset={(this.getAttribute("color-preset") ?? outer?.dataset.colorPreset) === "standard" ? "standard" : "neutral"}>
          <DatePicker ref={this.attach} value={this.live} defaultValue={this.defaultValue} label={this.getAttribute("label") ?? undefined} ariaLabel={this.getAttribute("aria-label") ?? undefined} placeholder={this.getAttribute("placeholder") ?? undefined}
            shortcuts={datePickerShortcutOptions.filter(option=>(this.getAttribute("shortcuts")??"").split(/[\s,]+/).includes(option.id)).map(option=>option.id)} presentation={this.getAttribute("presentation")==="button"?"button":"field"} dateView={this.getAttribute("date-view")==="wheel"?"wheel":"calendar"} openOnFieldClick={this.flag("open-on-field-click")} variant={this.variant} selectionMode={this.selectionMode} initialView={this.initialView} dateFormat={this.getAttribute("date-format") ?? undefined} locale={locale} calendar={isCalendarSystem(this.getAttribute("calendar")) ? this.getAttribute("calendar") as import("./calendar-engine").CalendarSystem : undefined} allowInput={!this.hasAttribute("no-input")}
            name={this.getAttribute("name") ?? undefined} form={this.getAttribute("form") ?? undefined} min={this.getAttribute("min") ?? undefined} max={this.getAttribute("max") ?? undefined} specialDates={this.specialDates}
            size={this.size} fieldAppearance={parseInputFieldAppearance(this.getAttribute("field-appearance"))} menuAppearance={parseMenuAppearance(this.getAttribute("menu-appearance"))} disabled={this.disabled || this.inheritedDisabled} readOnly={this.readOnly} required={this.required} closeOnSelect={this.flag("close-on-select")} supportingText={this.getAttribute("supporting-text") ?? undefined}
            leadingIcon={this.getAttribute("leading-icon") ?? undefined} trailingIcon={this.getAttribute("trailing-icon") ?? undefined}
            onValueChange={value => { this.live = value ?? ""; this.dirty = true; }} onChange={this.changed} onOpen={this.opened} onClose={this.closed} />
        </MaterialFluidProvider>));
        this.syncValue(); this.applyOpen();
        const owner = this.handle?.element.querySelector<HTMLInputElement>("[data-date-picker-value]")?.form ?? null;
        if (owner !== this.owner) { this.owner?.removeEventListener("reset", this.reset); this.owner = owner; owner?.addEventListener("reset", this.reset); }
      }
      resolve();
    }));
  }
  get value() { this.capture(); return this.live; }
  set value(value: string) { this.live = String(value ?? ""); this.dirty = true; this.syncValue(); this.schedule(); }
  get defaultValue() { return this.getAttribute("value") ?? ""; }
  set defaultValue(value: string) { this.setAttribute("value", value); }
  get open() { return this.flag("open"); } set open(value: boolean) { this.toggleAttribute("open", !!value); }
  get disabled() { return this.flag("disabled"); } set disabled(value: boolean) { this.toggleAttribute("disabled", !!value); }
  get readOnly() { return this.flag("readonly"); } set readOnly(value: boolean) { this.toggleAttribute("readonly", !!value); }
  get required() { return this.flag("required"); } set required(value: boolean) { this.toggleAttribute("required", !!value); }
  get variant(): DatePickerVariant { const value = this.getAttribute("variant"); return value === "modal" || value === "fullscreen" ? value : "docked"; }
  set variant(value: DatePickerVariant) { this.setAttribute("variant", value); }
  get selectionMode(): DatePickerSelectionMode { const value=this.getAttribute("selection-mode");return value==="range"||value==="multiple"?value:"single"; }
  set selectionMode(value: DatePickerSelectionMode) { this.setAttribute("selection-mode", value); }
  get initialView(): DatePickerView { const value = this.getAttribute("initial-view"); return value === "month" || value === "year" ? value : "day"; }
  set initialView(value: DatePickerView) { this.setAttribute("initial-view", value); }
  get size(): "sm" | "md" | "lg" { const value = this.getAttribute("size"); return value === "sm" || value === "lg" ? value : "md"; }
  set size(value: "sm" | "md" | "lg") { this.setAttribute("size", value); }
  get specialDates(): DatePickerSpecialDate[] { if (this.specials) return this.specials; try { const value: unknown = JSON.parse(this.getAttribute("special-dates") ?? "[]"); return Array.isArray(value) ? value.filter((item): item is DatePickerSpecialDate => !!item && typeof item === "object" && typeof item.date === "string") : []; } catch { return []; } }
  set specialDates(value: DatePickerSpecialDate[]) { this.specials = value.map(item => ({ ...item })); this.schedule(); }
  get input() { return this.handle?.input ?? null; }
  get element() { return this.handle?.element ?? null; }
  get calendar() { return this.handle?.calendar; }
  get form() { return this.element?.querySelector<HTMLInputElement>("[data-date-picker-value]")?.form ?? null; }
  get validity() { return this.element?.querySelector<HTMLInputElement>("[data-date-picker-value]")?.validity; }
  get validationMessage() { return this.element?.querySelector<HTMLInputElement>("[data-date-picker-value]")?.validationMessage ?? ""; }
  get name() { return this.getAttribute("name") ?? ""; } set name(value: string) { this.setAttribute("name", value); }
  show() { this.handle?.open(); this.reflect(this.handle?.isOpen() ?? false); return this; }
  close() { this.handle?.close(); this.reflect(false); return this; }
  isOpen() { return this.handle?.isOpen() ?? false; }
  getValue() { return this.handle?.getValue() ?? normalizePickerValue(this.live, this.selectionMode); }
  setValue(value: DatePickerInput | null) { if (this.handle) { this.handle.setValue(value); this.live = pickerIso(this.handle.getValue()); this.dirty = true; this.schedule(); } else this.value = pickerIso(normalizePickerValue(value, this.selectionMode),this.selectionMode); return this; }
  clear() { this.value = ""; return this; }
  getFormattedValue() { return this.handle?.getFormattedValue() ?? ""; }
  enable() { this.disabled = false; return this; } disable() { this.disabled = true; return this; }
  isDisabled() { return this.disabled || this.inheritedDisabled; }
  setReadOnly(value: boolean) { this.readOnly = value; return this; } isReadOnly() { return this.readOnly; }
  setRequired(value: boolean) { this.required = value; return this; }
  setMinDate(value?: Date | string) { if (value === undefined) this.removeAttribute("min"); else this.setAttribute("min", value instanceof Date ? pickerIso(value) : value); return this; }
  setMaxDate(value?: Date | string) { if (value === undefined) this.removeAttribute("max"); else this.setAttribute("max", value instanceof Date ? pickerIso(value) : value); return this; }
  setSupportingText(value: string | null) { if (value === null) this.removeAttribute("supporting-text"); else this.setAttribute("supporting-text", value); return this; }
  setAriaLabel(value: string) { this.setAttribute("aria-label", value); return this; }
  checkValidity() { return this.handle?.checkValidity() ?? (!this.required || !!this.value); }
  reportValidity() { return this.handle?.reportValidity() ?? this.checkValidity(); }
  override focus(options?: FocusOptions) { if(this.getAttribute("presentation")==="button")this.handle?.focus(options);else this.input?.focus(options); }
  override blur() { if(this.getAttribute("presentation")==="button")this.handle?.blur();else this.input?.blur(); }
  on<K extends keyof DatePickerEvents>(name: K, callback: DatePickerEvents[K]) { const set = this.subscriptions.get(name) ?? new Set(); set.add(callback); this.subscriptions.set(name, set); this.handle?.on(name, callback); return this; }
  off<K extends keyof DatePickerEvents>(name: K, callback: DatePickerEvents[K]) { this.subscriptions.get(name)?.delete(callback); this.handle?.off(name, callback); return this; }
  destroy() { this.dead = true; this.fieldsets?.disconnect(); this.owner?.removeEventListener("reset", this.reset); this.root?.unmount(); this.root = undefined; this.handle = null; this.subscriptions.clear(); this.remove(); }
}
export function defineMaterialFluidDatePicker(tagName = "mf-datepicker", registry: CustomElementRegistry = globalThis.customElements) {
  if (!registry) return;
  if (!registry.get(tagName)) registry.define(tagName, tagName === "mf-datepicker" ? MaterialFluidDatePickerElement : class extends MaterialFluidDatePickerElement {});
}
declare global { interface HTMLElementTagNameMap { "mf-datepicker": MaterialFluidDatePickerElement; } }
