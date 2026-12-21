import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import { Slider, SliderFormResetContext, type SliderProps } from "./slider";
import type { SliderColor, SliderEvent, SliderHandle, SliderSize } from "./slider-types";
import { MaterialFluidProvider } from "./provider";

const ElementBase = (typeof HTMLElement === "undefined" ? class {} : HTMLElement) as typeof HTMLElement;
const number = (value: unknown, fallback: number) => value !== null && value !== "" && Number.isFinite(Number(value)) ? Number(value) : fallback;
const flag = (element: Element, name: string) => element.hasAttribute(name) && element.getAttribute(name) !== "false";

/** Optional light-DOM slider adapter, with independent native-style live/default endpoints. */
export class MaterialFluidSliderElement extends ElementBase {
  static formAssociated = true;
  static observedAttributes = ["value", "second-value", "min", "max", "step", "disabled", "range", "centered", "ticks", "show-value", "color", "size", "orientation", "top-to-bottom", "label", "label-position", "icon", "icon-position", "inset-icon", "inset-icon-at-min", "aria-label", "name", "form", "dir", "theme", "locale", "motion", "accent-seed", "color-preset", "snap-to-steps", "mode"];
  private reactRoot?: Root;
  private mount?: HTMLDivElement;
  private handle: SliderHandle | null = null;
  private internals?: ElementInternals;
  private fallbackInputs: HTMLInputElement[] = [];
  private ownerForm: HTMLFormElement | null = null;
  private pending = false;
  private completion: Promise<void> = Promise.resolve();
  private dirty = false;
  private secondDirty = false;
  private live = 40;
  private upper = 100;
  private inheritedDisabled = false;
  private programmatic = false;
  private dead = false;
  private labels?: SliderProps<number>["tickLabels"];
  private formatter?: (value: number) => string;
  constructor() { super(); if (typeof this.attachInternals === "function") this.internals = this.attachInternals(); }
  get updateComplete() { return this.completion; }
  connectedCallback() {
    this.dead = false;
    if (!this.mount) { this.mount = this.ownerDocument.createElement("div"); this.append(this.mount); }
    if (!this.reactRoot) this.reactRoot = createRoot(this.mount);
    this.style.display ||= "block";
    if (!this.dirty) this.live = this.defaultValue;
    if (!this.secondDirty) this.upper = this.defaultSecondValue;
    this.addEventListener("input", this.stopInnerEvent, true); this.addEventListener("change", this.stopInnerEvent, true);
    this.schedule();
  }
  disconnectedCallback() {
    this.ownerForm?.removeEventListener("reset", this.reset); this.ownerForm = null;
    this.removeEventListener("input", this.stopInnerEvent, true); this.removeEventListener("change", this.stopInnerEvent, true);
    queueMicrotask(() => { if (!this.isConnected) { this.reactRoot?.unmount(); this.reactRoot = undefined; this.handle = null; } });
  }
  attributeChangedCallback(name: string) {
    if (name === "value" && !this.dirty) this.live = this.defaultValue;
    if (name === "second-value" && !this.secondDirty) this.upper = this.defaultSecondValue;
    this.schedule();
  }
  private stopInnerEvent = (event: Event) => { if (event.target !== this) event.stopPropagation(); };
  private schedule() {
    if (this.pending || !this.isConnected || !this.reactRoot || this.dead) return;
    this.pending = true;
    this.completion = new Promise(resolve => queueMicrotask(() => {
      this.pending = false;
      if (this.isConnected && this.reactRoot && !this.dead) {
        flushSync(() => this.renderSlider());
        this.live = this.handle?.getValue() ?? this.live;
        this.upper = this.handle?.getSecondValue() ?? this.upper;
        this.syncForm();
      }
      resolve();
    }));
  }
  private apply(work: (handle: SliderHandle) => void) {
    this.programmatic = true;
    try { if (this.handle && !this.dead) flushSync(() => work(this.handle!)); }
    finally { this.programmatic = false; }
    this.live = this.handle?.getValue() ?? this.live; this.upper = this.handle?.getSecondValue() ?? this.upper;
    this.syncForm(); this.schedule();
  }
  private detail(event: SliderEvent) {
    this.live = event.value; if (event.secondValue !== null) this.upper = event.secondValue;
    this.syncForm(); return event.detail;
  }
  private emit(type: string, event: SliderEvent) {
    if (!this.dead) this.dispatchEvent(new CustomEvent(type, { detail: this.detail(event), bubbles: true, composed: true }));
  }
  private renderSlider() {
    const outer = this.parentElement?.closest<HTMLElement>(".mf-root");
    const theme = this.getAttribute("theme") ?? outer?.dataset.theme;
    const locale = this.getAttribute("locale") ?? outer?.lang;
    this.reactRoot?.render(<MaterialFluidProvider theme={theme === "light" || theme === "dark" ? theme : "system"}
      locale={locale === "fa" ? "fa" : "en"} dir={this.getAttribute("dir") === "rtl" ? "rtl" : this.getAttribute("dir") === "ltr" ? "ltr" : undefined}
      
      colorPreset={(this.getAttribute("color-preset") ?? outer?.dataset.colorPreset) === "standard" ? "standard" : "neutral"}
      accentSeed={this.getAttribute("accent-seed") ?? "#eedd96"}>
      <SliderFormResetContext.Provider value={false}><Slider ref={node => { this.handle = node as SliderHandle | null; }} label={this.label} ariaLabel={this.getAttribute("aria-label") ?? undefined}
        value={this.live} secondValue={this.upper} range={this.range} centered={this.centered} min={this.min} max={this.max} step={this.step}
        size={this.size} color={this.color} mode={this.getAttribute("mode") === "continuous" ? "continuous" : this.getAttribute("mode") === "stepped" ? "stepped" : undefined} disabled={this.isDisabled()} ticks={this.ticks} showValue={this.showValue}
        tickLabels={this.labels} valueFormatter={this.formatter} orientation={this.orientation} topToBottom={this.topToBottom}
        labelPosition={this.labelPosition} icon={this.icon} iconPosition={this.iconPosition} insetIcon={this.insetIcon} insetIconAtMin={this.insetIconAtMin}
        snapToSteps={!this.hasAttribute("snap-to-steps") || flag(this, "snap-to-steps")}
        onValueChange={value => { if (!this.programmatic && value !== this.live) this.dirty = true; this.live = value; this.syncForm(); }}
        onSecondValueChange={value => { if (!this.programmatic && value !== this.upper) this.secondDirty = true; this.upper = value; this.syncForm(); }}
        onInput={event => this.emit("input", event)} onChange={event => this.emit("change", event)}
        onStart={event => this.emit("start", event)} onEnd={event => this.emit("end", event)}
        on={{ focus: event => this.emit("focus", event), blur: event => this.emit("blur", event) }} /></SliderFormResetContext.Provider>
    </MaterialFluidProvider>);
  }
  private syncForm() {
    const form = this.form;
    if (!this.internals && form !== this.ownerForm) { this.ownerForm?.removeEventListener("reset", this.reset); this.ownerForm = form; form?.addEventListener("reset", this.reset); }
    const values = this.range ? [this.live, this.upper] : [this.live];
    if (this.internals?.setFormValue) {
      if (!this.name || this.isDisabled()) this.internals.setFormValue(null);
      else if (!this.range) this.internals.setFormValue(String(this.live), String(this.live));
      else { const data = new FormData(); values.forEach(value => data.append(this.name, String(value))); this.internals.setFormValue(data, values.join(" ")); }
    } else {
      this.fallbackInputs.forEach(input => input.remove()); this.fallbackInputs = [];
      if (this.name && !this.isDisabled()) values.forEach(value => { const input = this.ownerDocument.createElement("input"); input.type = "hidden"; input.name = this.name; input.value = String(value); const formId = this.getAttribute("form"); if (formId) input.setAttribute("form", formId); this.append(input); this.fallbackInputs.push(input); });
    }
  }
  private restoreDefaults() {
    const low = this.defaultValue, high = this.defaultSecondValue;
    this.dirty = this.secondDirty = false; this.live = low; this.upper = high;
    this.apply(handle => { if (this.range) handle.setSecondValue(handle.getMax()); handle.setValue(low); if (this.range) handle.setSecondValue(high); });
    this.dirty = this.secondDirty = false;
  }
  private reset = (event: Event) => queueMicrotask(() => { if (!event.defaultPrevented && !this.dead) this.restoreDefaults(); });
  formResetCallback() { this.restoreDefaults(); }
  formDisabledCallback(disabled: boolean) { this.inheritedDisabled = disabled; this.schedule(); this.syncForm(); }
  formStateRestoreCallback(state: string | File | null) {
    if (typeof state !== "string") return;
    const [low, high] = state.split(" ").map(Number); if (!Number.isFinite(low)) return;
    this.dirty = true; this.live = low;
    if (this.range && Number.isFinite(high)) { this.secondDirty = true; this.upper = high; }
    this.apply(handle => { if (this.range && Number.isFinite(high)) handle.setSecondValue(handle.getMax()); handle.setValue(low); if (this.range && Number.isFinite(high)) handle.setSecondValue(high); });
  }
  get form(): HTMLFormElement | null { const id = this.getAttribute("form"); const form = this.internals?.form ?? (id ? this.ownerDocument.getElementById(id) : this.closest("form")); return form instanceof HTMLFormElement ? form : null; }
  get name() { return this.getAttribute("name") ?? ""; } set name(value: string) { this.setAttribute("name", value); }
  get defaultValue() { return number(this.getAttribute("value"), 40); } set defaultValue(value: number) { if (Number.isFinite(value)) this.setAttribute("value", String(value)); }
  get defaultSecondValue() { return number(this.getAttribute("second-value"), this.max); } set defaultSecondValue(value: number) { if (Number.isFinite(value)) this.setAttribute("second-value", String(value)); }
  get value() { return this.handle?.getValue() ?? this.live; }
  set value(value: number) { if (!Number.isFinite(value)) return; this.dirty = true; this.live = value; this.apply(handle => handle.setValue(value)); }
  get secondValue() { return this.range ? this.handle?.getSecondValue() ?? this.upper : null; }
  set secondValue(value: number | null) { if (value === null || !Number.isFinite(value) || !this.range) return; this.secondDirty = true; this.upper = value; this.apply(handle => handle.setSecondValue(value)); }
  get min() { return number(this.getAttribute("min"), 0); } set min(value: number) { if (Number.isFinite(value)) { this.setAttribute("min", String(value)); this.apply(handle => handle.setMin(value)); } }
  get max() { return number(this.getAttribute("max"), 100); } set max(value: number) { if (Number.isFinite(value)) { this.setAttribute("max", String(value)); this.apply(handle => handle.setMax(value)); } }
  get step() { return number(this.getAttribute("step"), 1); } set step(value: number) { if (Number.isFinite(value)) { this.setAttribute("step", String(Math.max(0, value))); this.apply(handle => handle.setStep(value)); } }
  get disabled() { return flag(this, "disabled"); } set disabled(value: boolean) { this.toggleAttribute("disabled", value); }
  get range() { return flag(this, "range"); } set range(value: boolean) { this.toggleAttribute("range", value); }
  get centered() { return flag(this, "centered"); } set centered(value: boolean) { this.toggleAttribute("centered", value); }
  get ticks() { return flag(this, "ticks"); } set ticks(value: boolean) { this.toggleAttribute("ticks", value); }
  get showValue() { return flag(this, "show-value"); } set showValue(value: boolean) { this.toggleAttribute("show-value", value); }
  get color(): SliderColor { const color = this.getAttribute("color"); return color === "secondary" || color === "tertiary" || color === "error" ? color : "primary"; } set color(value: SliderColor) { this.setAttribute("color", value); }
  get size(): SliderSize { const size = this.getAttribute("size"); return size === "xs" || size === "sm" || size === "xl" || size === "lg" ? size : "md"; } set size(value: SliderSize) { this.setAttribute("size", value); }
  get orientation() { return this.getAttribute("orientation") === "vertical" ? "vertical" : "horizontal"; } set orientation(value: "vertical" | "horizontal") { this.setAttribute("orientation", value); }
  get topToBottom() { return flag(this, "top-to-bottom"); } set topToBottom(value: boolean) { this.toggleAttribute("top-to-bottom", value); }
  get label() { return this.getAttribute("label") ?? ""; } set label(value: string) { this.setAttribute("label", value); }
  get labelPosition() { return this.getAttribute("label-position") === "end" ? "end" : "start"; } set labelPosition(value: "start" | "end") { this.setAttribute("label-position", value); }
  get icon() { return this.getAttribute("icon") ?? ""; } set icon(value: string) { this.setAttribute("icon", value); }
  get iconPosition() { return this.getAttribute("icon-position") === "end" ? "end" : "start"; } set iconPosition(value: "start" | "end") { this.setAttribute("icon-position", value); }
  get insetIcon() { return this.getAttribute("inset-icon") ?? ""; } set insetIcon(value: string) { this.setAttribute("inset-icon", value); }
  get insetIconAtMin() { return this.getAttribute("inset-icon-at-min") ?? ""; } set insetIconAtMin(value: string) { this.setAttribute("inset-icon-at-min", value); }
  get tickLabels() { return this.labels; } set tickLabels(value: SliderProps<number>["tickLabels"]) { this.labels = value; this.schedule(); }
  get valueFormatter() { return this.formatter; } set valueFormatter(value: ((value: number) => string) | undefined) { this.formatter = value; this.schedule(); }
  getValue() { return this.value; } setValue(value: number, triggerEvent = false) { this.value = value; if (triggerEvent) this.apply(handle => handle.setValue(value, true)); return this; }
  getSecondValue() { return this.secondValue; } setSecondValue(value: number, triggerEvent = false) { this.secondValue = value; if (triggerEvent && this.range) this.apply(handle => handle.setSecondValue(value, true)); return this; }
  getMin() { return this.handle?.getMin() ?? this.min; } setMin(value: number) { this.min = value; return this; }
  getMax() { return this.handle?.getMax() ?? this.max; } setMax(value: number) { this.max = value; return this; }
  getStep() { return this.handle?.getStep() ?? this.step; } setStep(value: number) { this.step = value; return this; }
  enable() { this.disabled = false; return this; } disable() { this.disabled = true; return this; } isDisabled() { return this.disabled || this.inheritedDisabled; }
  getColor() { return this.color; } setColor(value: SliderColor) { this.color = value; return this; }
  getSize() { return this.size; } setSize(value: SliderSize) { this.size = value; return this; }
  showTicks(value: boolean) { this.ticks = value; return this; } showCurrentValue(value: boolean) { this.showValue = value; return this; }
  getLabel() { return this.label; } setLabel(value: string) { this.label = value; return this; }
  getIcon() { return this.icon; } setIcon(value: string) { this.icon = value; return this; }
  setInsetIcon(icon: string, atMin?: string) { this.insetIcon = icon; if (atMin !== undefined) this.insetIconAtMin = atMin; return this; }
  on(type: string, listener: EventListener) { this.addEventListener(type, listener); return this; } off(type: string, listener: EventListener) { this.removeEventListener(type, listener); return this; }
  override focus(options?: FocusOptions) { this.querySelector<HTMLElement>('[role="slider"]')?.focus(options); }
  destroy() { this.dead = true; this.handle?.destroy(); this.remove(); }
}
export function defineMaterialFluidSlider(tagName = "mf-slider", registry: CustomElementRegistry = globalThis.customElements) {
  if (!registry) throw new Error("MaterialFluid elements require a browser CustomElementRegistry.");
  if (!registry.get(tagName)) registry.define(tagName, tagName === "mf-slider" ? MaterialFluidSliderElement : class extends MaterialFluidSliderElement {});
  return tagName;
}
declare global { interface HTMLElementTagNameMap { "mf-slider": MaterialFluidSliderElement; } }
