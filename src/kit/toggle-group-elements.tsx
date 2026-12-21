import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import { ToggleGroup, type ChoiceOption, type ToggleGroupHandle, type ToggleGroupChange, type ToggleGroupVariant } from "./controls";
import { MaterialFluidProvider } from "./provider";
import { buttonSizes, type ButtonSize } from "./component-policy";

const ElementBase = (typeof HTMLElement === "undefined" ? class {} : HTMLElement) as typeof HTMLElement;
export class MaterialFluidToggleGroupElement extends ElementBase {
  static observedAttributes = ["options", "value", "default-value", "label", "size", "variant", "disabled", "required", "orientation", "align", "equal-width", "icon-only", "name", "form", "dir", "theme", "locale", "motion", "accent-seed", "color-preset"];
  private root?: Root;
  private handle: ToggleGroupHandle | null = null;
  private choices?: ChoiceOption[];
  private live = "";
  private dirty = false;
  private pending = false;
  private completion = Promise.resolve();
  private ownerForm: HTMLFormElement | null = null;
  private dead = false;
  get updateComplete() { return this.completion; }
  private flag(name: string) { return this.hasAttribute(name) && this.getAttribute(name) !== "false"; }
  connectedCallback() {
    this.dead = false;
    if (!this.dirty) this.live = this.getAttribute("value") ?? this.defaultValue;
    this.root ??= createRoot(this);
    this.schedule();
  }
  disconnectedCallback() {
    this.ownerForm?.removeEventListener("reset", this.reset);
    queueMicrotask(() => { if (!this.isConnected) { this.root?.unmount(); this.root = undefined; this.handle = null; } });
  }
  attributeChangedCallback(name: string) {
    if (name === "value" && !this.dirty) this.live = this.getAttribute("value") ?? this.defaultValue;
    if (name === "default-value" && !this.dirty && !this.hasAttribute("value")) this.live = this.defaultValue;
    this.schedule();
  }
  private reset = (event: Event) => queueMicrotask(() => {
    if (event.defaultPrevented) return;
    this.dirty = false; this.live = this.getAttribute("value") ?? this.defaultValue; this.schedule();
  });
  private schedule() {
    if (!this.isConnected || !this.root || this.pending || this.dead) return;
    this.pending = true;
    this.completion = new Promise(resolve => queueMicrotask(() => {
      this.pending = false;
      if (this.isConnected && this.root && !this.dead) {
        const outer = this.parentElement?.closest<HTMLElement>(".mf-root");
        flushSync(() => this.root!.render(<MaterialFluidProvider
          theme={(this.getAttribute("theme") ?? outer?.dataset.theme) === "dark" ? "dark" : "light"}
          locale={(this.getAttribute("locale") ?? outer?.lang) === "fa" ? "fa" : "en"}
          
          accentSeed={this.getAttribute("accent-seed") ?? undefined}
          colorPreset={(this.getAttribute("color-preset") ?? outer?.dataset.colorPreset) === "neutral" ? "neutral" : "standard"}>
          <ToggleGroup ref={node => { this.handle = node as ToggleGroupHandle | null; }} label={this.label} options={this.options}
            value={this.live} defaultValue={this.getAttribute("default-value") ?? undefined} size={this.size} required={this.required} disabled={this.disabled}
            variant={this.variant} iconOnly={this.iconOnly} orientation={this.orientation} align={this.align} equalWidth={this.equalWidth}
            name={this.getAttribute("name") ?? undefined} form={this.getAttribute("form") ?? undefined}
            dir={this.getAttribute("dir") === "rtl" ? "rtl" : undefined}
            onChange={detail => {
              this.live = detail.value; this.dirty = true; this.schedule();
              this.dispatchEvent(new CustomEvent<ToggleGroupChange>("change", { detail, bubbles: true, composed: true }));
            }} />
        </MaterialFluidProvider>));
        const form = this.querySelector("input")?.form ?? this.closest("form");
        if (form !== this.ownerForm) {
          this.ownerForm?.removeEventListener("reset", this.reset);
          this.ownerForm = form; form?.addEventListener("reset", this.reset);
        }
      }
      resolve();
    }));
  }
  get options(): ChoiceOption[] {
    if (this.choices) return this.choices.map(option => ({ ...option }));
    try { const items: unknown = JSON.parse(this.getAttribute("options") ?? "[]"); return Array.isArray(items) ? items.filter(item => item && typeof item.value === "string" && typeof item.label === "string") : []; } catch { return []; }
  }
  set options(value: ChoiceOption[]) { this.choices = value.map(option => ({ ...option })); this.schedule(); }
  get value() { return this.live; }
  set value(value: string) { this.live = String(value); this.dirty = true; this.schedule(); }
  get defaultValue() { return this.getAttribute("default-value") ?? this.getAttribute("value") ?? ""; }
  set defaultValue(value: string) { this.setAttribute("default-value", value); }
  get label() { return this.getAttribute("label") ?? "Options"; }
  set label(value: string) { this.setAttribute("label", value); }
  get size(): ButtonSize { return buttonSizes.find(size => size === this.getAttribute("size")) ?? "md"; }
  set size(value: ButtonSize) { this.setAttribute("size", value); }
  get variant(): ToggleGroupVariant {
    const value = this.getAttribute("variant");
    return value === "outlined" || value === "tonal" || value === "elevated" || value === "ghost" ? value : "filled";
  }
  set variant(value: ToggleGroupVariant) { this.setAttribute("variant", value); }
  get disabled() { return this.flag("disabled"); }
  set disabled(value: boolean) { this.toggleAttribute("disabled", value); }
  get required() { return this.getAttribute("required") !== "false"; }
  set required(value: boolean) { this.setAttribute("required", String(value)); }
  get orientation(): "horizontal" | "vertical" { return this.getAttribute("orientation") === "vertical" ? "vertical" : "horizontal"; }
  set orientation(value: "horizontal" | "vertical") { this.setAttribute("orientation", value); }
  get align(): "left" | "center" | "right" { const value=this.getAttribute("align");return value==="center"||value==="right"?value:"left"; }
  set align(value: "left" | "center" | "right") { this.setAttribute("align",value); }
  get equalWidth() { return this.orientation === "vertical" || this.flag("equal-width"); }
  set equalWidth(value: boolean) { this.toggleAttribute("equal-width", value); }
  get iconOnly() { return this.flag("icon-only"); }
  set iconOnly(value: boolean) { this.toggleAttribute("icon-only", value); }
  get element() { return this.handle; }
  getValue() { return this.value; }
  setValue(value: string) { this.value = value; return this; }
  getDefaultValue() { return this.defaultValue; }
  setDefaultValue(value: string) { this.defaultValue = value; return this; }
  getOptions() { return this.options; }
  setOptions(options: ChoiceOption[]) { this.options = options; return this; }
  setOptionDisabled(value: string, disabled: boolean) { this.options = this.options.map(option => option.value === value ? { ...option, disabled } : option); return this; }
  setRequired(value: boolean) { this.required = value; return this; }
  isRequired() { return this.required; }
  enable() { this.disabled = false; return this; }
  disable() { this.disabled = true; return this; }
  isDisabled() { return this.disabled; }
  on(event: "change", handler: EventListener) { this.addEventListener(event, handler); return this; }
  off(event: "change", handler: EventListener) { this.removeEventListener(event, handler); return this; }
  override focus(options?: FocusOptions) { (this.querySelector<HTMLButtonElement>('button[aria-pressed="true"]:not(:disabled)') ?? this.querySelector<HTMLButtonElement>('button:not(:disabled)'))?.focus(options); }
  destroy() { this.dead = true; this.ownerForm?.removeEventListener("reset", this.reset); this.root?.unmount(); this.root = undefined; this.handle = null; }
}
export function defineMaterialFluidToggleGroup(tag = "mf-toggle-group", registry: CustomElementRegistry = globalThis.customElements) {
  if (!registry) throw new Error("MaterialFluid elements require a browser CustomElementRegistry.");
  if (!registry.get(tag)) registry.define(tag, tag === "mf-toggle-group" ? MaterialFluidToggleGroupElement : class extends MaterialFluidToggleGroupElement {});
  return tag;
}
declare global { interface HTMLElementTagNameMap { "mf-toggle-group": MaterialFluidToggleGroupElement; } }
