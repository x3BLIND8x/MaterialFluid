import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import { TextField } from "./forms";
import { parseInputFieldAppearance, parseMenuAppearance } from "./input-appearance";
import type { CountryCode } from "./field-validation";
import type { TextFieldApi, TextFieldFocusPayload, TextFieldTrailingPayload, TextFieldValuePayload } from "./text-field-types";
import { MaterialFluidProvider } from "./provider";

const ElementBase = (typeof HTMLElement === "undefined" ? class {} : HTMLElement) as typeof HTMLElement;
type NativeField = HTMLInputElement | HTMLTextAreaElement;
type FieldHandle = NativeField & TextFieldApi;
type FieldEvent = "input" | "change" | "focus" | "blur" | "trailing";

/** Optional light-DOM adapter. The real native input owns forms and validation. */
export class MaterialFluidTextFieldElement extends ElementBase {
  static observedAttributes = ["field-appearance", "menu-appearance", "validate", "country-select", "country", "default-country", "type", "value", "label", "placeholder", "name", "form", "required", "disabled", "readonly", "hidden", "maxlength", "minlength", "min", "max", "step", "pattern", "autocomplete", "inputmode", "enterkeyhint", "rows", "size", "density", "leading-icon", "trailing-icon", "trailing-icon-label", "prefix-text", "suffix-text", "supporting-text", "error", "no-asterisk", "show-count", "aria-label", "aria-describedby", "aria-labelledby", "theme", "locale", "motion", "accent-seed", "color-preset"];
  private root?: Root;
  private mount?: HTMLDivElement;
  private handle: FieldHandle | null = null;
  private wired: FieldHandle | null = null;
  private pending = false;
  private completion = Promise.resolve();
  private live = "";
  private dirty = false;
  private dead = false;
  private ownerForm: HTMLFormElement | null = null;
  private displacedSupport?: { value: string | null };
  private registered = new Map<FieldEvent, Set<EventListener>>();
  get updateComplete() { return this.completion; }
  private flag(name: string) { return this.hasAttribute(name) && this.getAttribute(name) !== "false"; }
  private number(name: string) { const value = this.getAttribute(name); return value !== null && value !== "" && Number.isFinite(Number(value)) ? Number(value) : undefined; }
  override setAttribute(name: string, value: string) { super.setAttribute(name, value); return this; }
  override removeAttribute(name: string) { super.removeAttribute(name); return this; }
  connectedCallback() {
    this.dead = false;
    if (!this.dirty) this.live = this.defaultValue;
    if (!this.mount) { this.mount = this.ownerDocument.createElement("div"); this.append(this.mount); }
    this.root ??= createRoot(this.mount);
    this.style.display ||= "block";
    this.mount.addEventListener("input", this.stopInner); this.mount.addEventListener("change", this.stopInner);
    this.schedule();
  }
  disconnectedCallback() {
    this.captureValue();
    this.ownerForm?.removeEventListener("reset", this.reset); this.ownerForm = null;
    this.mount?.removeEventListener("input", this.stopInner); this.mount?.removeEventListener("change", this.stopInner);
    queueMicrotask(() => { if (!this.isConnected) { this.unwire(); this.root?.unmount(); this.root = undefined; this.handle = null; } });
  }
  attributeChangedCallback(name: string) {
    this.captureValue();
    if (name === "value" && !this.dirty) { this.live = this.defaultValue; this.applyValue(); }
    if (name === "type" && this.handle) this.live = this.handle.getValue();
    this.schedule();
  }
  private captureValue() {
    const value = this.handle?.getValue();
    if (value !== undefined && value !== this.live) { this.live = value; this.dirty = true; }
  }
  private stopInner = (event: Event) => { if (event.target !== this) event.stopPropagation(); };
  private dispatch(name: FieldEvent, detail: TextFieldValuePayload | TextFieldFocusPayload | TextFieldTrailingPayload) {
    if (!this.dead) this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }));
  }
  private inputEvent = (payload: TextFieldValuePayload) => { this.live = payload.value; this.dirty = true; this.dispatch("input", payload); };
  private changeEvent = (payload: TextFieldValuePayload) => { this.live = payload.value; this.dirty = true; this.dispatch("change", payload); };
  private focusEvent = (payload: TextFieldFocusPayload) => this.dispatch("focus", payload);
  private blurEvent = (payload: TextFieldFocusPayload) => this.dispatch("blur", payload);
  private trailingEvent = (payload: TextFieldTrailingPayload) => this.dispatch("trailing", payload);
  private unwire() {
    this.wired?.off("input", this.inputEvent).off("change", this.changeEvent).off("focus", this.focusEvent).off("blur", this.blurEvent).off("trailing", this.trailingEvent);
    this.wired = null;
  }
  private wire() {
    if (this.wired === this.handle) return;
    this.unwire(); this.wired = this.handle;
    this.wired?.on("input", this.inputEvent).on("change", this.changeEvent).on("focus", this.focusEvent).on("blur", this.blurEvent).on("trailing", this.trailingEvent);
  }
  private reset = (event: Event) => queueMicrotask(() => {
    if (event.defaultPrevented || this.dead) return;
    this.dirty = false; this.live = this.defaultValue; this.applyValue();
  });
  private applyValue(synchronous = false) {
    if (!this.handle || this.dead) return;
    const update = () => this.handle!.setValue(this.live);
    if (synchronous) flushSync(update); else update();
    this.live = this.handle.getValue();
  }
  private schedule() {
    if (!this.root || !this.isConnected || this.pending || this.dead) return;
    this.pending = true;
    this.completion = new Promise(resolve => queueMicrotask(() => {
      this.pending = false;
      if (this.root && this.isConnected && !this.dead) this.renderField();
      resolve();
    }));
  }
  private renderField() {
    const outer = this.parentElement?.closest<HTMLElement>(".mf-root");
    const props = {
      label: this.label, defaultValue: this.defaultValue, placeholder: this.getAttribute("placeholder") ?? undefined,
      name: this.getAttribute("name") ?? undefined, form: this.getAttribute("form") ?? undefined,
      required: this.required, disabled: this.disabled, readOnly: this.readOnly, hidden: this.hidden,
      maxLength: this.number("maxlength"), minLength: this.number("minlength"), pattern: this.getAttribute("pattern") ?? undefined,
      min: this.getAttribute("min") ?? undefined, max: this.getAttribute("max") ?? undefined, step: this.getAttribute("step") ?? undefined,
      autoComplete: this.getAttribute("autocomplete") ?? undefined,
      inputMode: this.getAttribute("inputmode") as React.HTMLAttributes<HTMLElement>["inputMode"] ?? undefined,
      enterKeyHint: this.getAttribute("enterkeyhint") as React.HTMLAttributes<HTMLElement>["enterKeyHint"] ?? undefined,
      size: this.size, fieldAppearance:parseInputFieldAppearance(this.getAttribute("field-appearance")), menuAppearance:parseMenuAppearance(this.getAttribute("menu-appearance")), density: this.density, error: this.error, noAsterisk: this.flag("no-asterisk"),
      showCount: this.hasAttribute("show-count") ? this.flag("show-count") : undefined,
      supportingText: this.getAttribute("supporting-text") ?? undefined,
      prefixText: this.getAttribute("prefix-text") ?? undefined, suffixText: this.getAttribute("suffix-text") ?? undefined,
      leadingIcon: this.getAttribute("leading-icon") ?? undefined, trailingIcon: this.getAttribute("trailing-icon") ?? undefined,
      trailingIconLabel: this.getAttribute("trailing-icon-label") ?? undefined,
      ariaLabel: this.getAttribute("aria-label") ?? undefined,
      "aria-describedby": this.getAttribute("aria-describedby") ?? undefined, "aria-labelledby": this.getAttribute("aria-labelledby") ?? undefined,
    };
    flushSync(() => this.root!.render(<MaterialFluidProvider
      theme={(this.getAttribute("theme") ?? outer?.dataset.theme) === "dark" ? "dark" : "light"}
      locale={(this.getAttribute("locale") ?? outer?.lang) === "fa" ? "fa" : "en"}
      
      accentSeed={this.getAttribute("accent-seed") ?? undefined}
      colorPreset={(this.getAttribute("color-preset") ?? outer?.dataset.colorPreset) === "neutral" ? "neutral" : "standard"}>
      {this.type === "multiline" ? <TextField multiline {...props} rows={this.number("rows")} ref={node => { this.handle = node as FieldHandle | null; }} />
        : <TextField {...props} validate={this.flag("validate")} countrySelect={this.flag("country-select")} country={this.getAttribute("country") as CountryCode ?? undefined} defaultCountry={this.getAttribute("default-country") as CountryCode ?? undefined} onCountryChange={country => { if (this.getAttribute("country") !== country) this.setAttribute("country", country); this.dispatchEvent(new CustomEvent("countrychange", { detail: { country }, bubbles: true, composed: true })); }} type={this.type} ref={node => { this.handle = node as FieldHandle | null; }} />}
    </MaterialFluidProvider>));
    this.wire();
    if (this.handle) this.handle.defaultValue = this.defaultValue;
    this.applyValue(true);
    const form = this.handle?.form ?? null;
    if (form !== this.ownerForm) { this.ownerForm?.removeEventListener("reset", this.reset); this.ownerForm = form; form?.addEventListener("reset", this.reset); }
  }
  get value() { return this.handle?.getValue() ?? this.live; }
  set value(value: string) { this.live = String(value ?? ""); this.dirty = true; this.applyValue(); this.schedule(); }
  get defaultValue() { return this.getAttribute("value") ?? ""; }
  set defaultValue(value: string) { this.setAttribute("value", value); }
  get type() { return this.getAttribute("type") ?? "text"; }
  get validate() { return this.flag("validate"); }
  set validate(value: boolean) { this.toggleAttribute("validate", value); }
  get countrySelect() { return this.flag("country-select"); }
  set countrySelect(value: boolean) { this.toggleAttribute("country-select", value); }
  get country() { return this.getAttribute("country") ?? this.getAttribute("default-country") ?? "US"; }
  set country(value: string) { this.setAttribute("country", value); }
  set type(value: string) { this.setAttribute("type", value); }
  get label() { return this.getAttribute("label") ?? ""; }
  set label(value: string) { this.setAttribute("label", value); }
  get disabled() { return this.flag("disabled"); }
  set disabled(value: boolean) { this.toggleAttribute("disabled", value); }
  get required() { return this.flag("required"); }
  set required(value: boolean) { this.toggleAttribute("required", value); }
  get readOnly() { return this.flag("readonly"); }
  set readOnly(value: boolean) { this.toggleAttribute("readonly", value); }
  get error() { return this.flag("error"); }
  set error(value: boolean) { this.toggleAttribute("error", value); }
  get size(): "sm" | "md" | "lg" { const value = this.getAttribute("size"); return value === "sm" || value === "md" || value === "lg" ? value : this.density === "compact" ? "sm" : "md"; }
  set size(value: "sm" | "md" | "lg") { this.setAttribute("size", value); }
  get density(): "default" | "compact" { return this.getAttribute("density") === "compact" ? "compact" : "default"; }
  set density(value: "default" | "compact") { this.setAttribute("density", value); this.setAttribute("size", value === "compact" ? "sm" : "md"); }
  get input() { return this.handle as NativeField | null; }
  get form() { return this.input?.form ?? null; }
  get name() { return this.getAttribute("name") ?? ""; }
  set name(value: string) { this.setAttribute("name", value); }
  get validity() { return this.input?.validity ?? null; }
  get validationMessage() { return this.input?.validationMessage ?? ""; }
  get willValidate() { return this.input?.willValidate ?? false; }
  get element(): HTMLElement { return this.handle?.element ?? this; }
  get field() { return this.handle?.field ?? null; }
  get leadingIcon() { return this.handle?.leadingIcon ?? null; }
  get trailingIcon() { return this.handle?.trailingIcon ?? null; }
  get supportingTextElement() { return this.handle?.supportingTextElement ?? null; }
  get prefixTextElement() { return this.handle?.prefixTextElement ?? null; }
  get suffixTextElement() { return this.handle?.suffixTextElement ?? null; }
  getValue() { return this.value; }
  setValue(value: string) { this.value = value; return this; }
  setVariant(_variant: "outlined") { return this; }
  getVariant() { return "outlined" as const; }
  setDensity(value: "default" | "compact") { this.density = value; return this; }
  getDensity() { return this.size === "sm" ? "compact" : "default"; }
  setLabel(value: string) { this.label = value; return this; }
  getLabel() { return this.label; }
  setLeadingIcon(value: string) { return this.setAttribute("leading-icon", value); }
  removeLeadingIcon() { return this.removeAttribute("leading-icon"); }
  setTrailingIcon(value: string, label?: string) { this.setAttribute("trailing-icon", value); if (label !== undefined) this.setAttribute("trailing-icon-label", label); return this; }
  removeTrailingIcon() { return this.removeAttribute("trailing-icon"); }
  setPrefixText(value: string) { return this.setAttribute("prefix-text", value); }
  removePrefixText() { return this.removeAttribute("prefix-text"); }
  setSuffixText(value: string) { return this.setAttribute("suffix-text", value); }
  removeSuffixText() { return this.removeAttribute("suffix-text"); }
  setSupportingText(value: string, error?: boolean) { this.displacedSupport = undefined; this.setAttribute("supporting-text", value); if (error !== undefined) this.error = error; return this; }
  removeSupportingText() { this.displacedSupport = undefined; return this.removeAttribute("supporting-text"); }
  setError(error: boolean, message?: string) {
    if (message !== undefined) {
      if (error && !this.displacedSupport) this.displacedSupport = { value: this.getAttribute("supporting-text") };
      this.setAttribute("supporting-text", message);
      if (!error) this.displacedSupport = undefined;
    } else if (!error && this.displacedSupport) {
      if (this.displacedSupport.value === null) this.removeAttribute("supporting-text"); else this.setAttribute("supporting-text", this.displacedSupport.value);
      this.displacedSupport = undefined;
    }
    this.error = error; return this;
  }
  isError() { return this.error; }
  setRequired(value: boolean) { this.required = value; return this; }
  isRequired() { return this.handle?.required ?? this.required; }
  enable() { this.disabled = false; return this; }
  disable() { this.disabled = true; return this; }
  isDisabled() { return this.disabled || !!this.handle?.isDisabled(); }
  updatePositions() { this.handle?.updatePositions(); return this; }
  checkValidity() { return this.input?.checkValidity() ?? true; }
  reportValidity() { return this.input?.reportValidity() ?? true; }
  setCustomValidity(message: string) { this.input?.setCustomValidity(message); return this; }
  select() { this.input?.select(); return this; }
  override focus(options?: FocusOptions) { this.input?.focus(options); }
  on(event: FieldEvent, handler: EventListener) { if (!this.dead) { this.addEventListener(event, handler); const set = this.registered.get(event) ?? new Set(); set.add(handler); this.registered.set(event, set); } return this; }
  off(event: FieldEvent, handler: EventListener) { this.removeEventListener(event, handler); this.registered.get(event)?.delete(handler); return this; }
  destroy() {
    if (this.dead) return;
    this.dead = true; this.unwire(); this.ownerForm?.removeEventListener("reset", this.reset); this.ownerForm = null;
    for (const [event, handlers] of this.registered) for (const handler of handlers) this.removeEventListener(event, handler);
    this.registered.clear(); this.root?.unmount(); this.root = undefined; this.handle = null;
  }
}
export function defineMaterialFluidTextField(tag = "mf-text-field", registry: CustomElementRegistry = globalThis.customElements) {
  if (!registry) throw new Error("MaterialFluid elements require a browser CustomElementRegistry.");
  if (!registry.get(tag)) registry.define(tag, tag === "mf-text-field" ? MaterialFluidTextFieldElement : class extends MaterialFluidTextFieldElement {});
  return tag;
}
declare global { interface HTMLElementTagNameMap { "mf-text-field": MaterialFluidTextFieldElement; } }
