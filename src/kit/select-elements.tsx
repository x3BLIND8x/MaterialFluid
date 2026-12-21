import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import { Select, type SelectHandle, type SelectOption } from "./select";
import { parseInputFieldAppearance, parseMenuAppearance } from "./input-appearance";
import { MaterialFluidProvider } from "./provider";
import { findSelectOption, selectOptionEntries } from "./select-options";

const ElementBase = (typeof HTMLElement === "undefined" ? class {} : HTMLElement) as typeof HTMLElement;
export class MaterialFluidSelectElement extends ElementBase {
  static observedAttributes = ["field-appearance", "menu-appearance", "options", "value", "label", "aria-label", "placeholder", "supporting-text", "error", "disabled", "required", "name", "form", "size", "density", "leading-icon", "placement", "layer", "max-height", "auto-flip", "theme", "locale", "motion", "dir"];
  private root?: Root;
  private mount?: HTMLDivElement;
  private handle: SelectHandle | null = null;
  private choices?: SelectOption[];
  private live: string | null = null;
  private dirty = false;
  private queued = false;
  private dead = false;
  private errorMessage?: string;
  private completion = Promise.resolve();
  private observer?: MutationObserver;
  private owner: HTMLFormElement | null = null;
  private flag(name: string) { return this.hasAttribute(name) && this.getAttribute(name) !== "false"; }
  private captureValue() {
    if (this.handle && this.handle.getValue() !== this.live) { this.live = this.handle.getValue(); this.dirty = true; }
  }
  get updateComplete() { return this.completion; }
  connectedCallback() {
    this.dead = false;
    this.setAttribute("data-mf-select", "");
    if (!this.dirty) this.live = this.defaultValue;
    if (!this.mount) {
      this.mount = document.createElement("div");
      this.mount.addEventListener("change", event => event.stopPropagation());
      this.mount.addEventListener("input", event => event.stopPropagation());
    }
    if (!this.mount.isConnected) this.append(this.mount);
    this.root ??= createRoot(this.mount);
    this.observer = new MutationObserver(records => {
      if (records.some(record => !this.mount?.contains(record.target) && record.target !== this.mount)) this.schedule();
    });
    this.observer.observe(this, { childList: true, subtree: true, attributes: true, characterData: true });
    this.schedule();
  }
  disconnectedCallback() {
    this.captureValue();
    this.owner?.removeEventListener("reset", this.reset);
    this.observer?.disconnect();
    queueMicrotask(() => { if (!this.isConnected) { this.root?.unmount(); this.root = undefined; this.handle = null; } });
  }
  attributeChangedCallback(name: string) {
    this.captureValue();
    if (name === "options") this.choices = undefined;
    if (name === "value" && !this.dirty) this.live = this.defaultValue;
    this.schedule();
  }
  private reset = (event: Event) => queueMicrotask(() => {
    if (!event.defaultPrevented) { this.dirty = false; this.live = this.defaultValue; this.schedule(); }
  });
  private declarations(parent: Element = this): SelectOption[] {
    return Array.from(parent.children).filter(child => child.localName === `${this.localName}-option`).map(child => {
      const submenu = this.declarations(child);
      const text = child.getAttribute("label") ?? child.getAttribute("text") ?? Array.from(child.childNodes).filter(node => !(node instanceof Element && node.localName === `${this.localName}-option`)).map(node => node.textContent).join("").trim();
      return { id: child.getAttribute("value") ?? text, text,
        disabled: child.hasAttribute("disabled") && child.getAttribute("disabled") !== "false", icon: child.getAttribute("icon") ?? undefined,
        hasSubmenu: submenu.length > 0, submenu: submenu.length ? submenu : undefined };
    });
  }
  private schedule() {
    if (!this.isConnected || !this.root || this.queued || this.dead) return;
    this.queued = true;
    this.completion = new Promise(resolve => queueMicrotask(() => {
      this.queued = false;
      if (this.isConnected && this.root && !this.dead) {
        const outer = this.parentElement?.closest<HTMLElement>(".mf-root");
        const dispatch = (name: "change" | "open" | "close", detail: unknown) => this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }));
        flushSync(() => this.root!.render(<MaterialFluidProvider
          theme={(this.getAttribute("theme") ?? outer?.dataset.theme) === "dark" ? "dark" : "light"}
          locale={(this.getAttribute("locale") ?? outer?.lang) === "fa" ? "fa" : "en"}
          >
          <Select ref={node => { this.handle = node as SelectHandle | null; }} label={this.getAttribute("label") ?? ""} ariaLabel={this.getAttribute("aria-label") ?? undefined}
            options={this.options} value={this.live ?? ""} onValueChange={value => { this.live = value || null; this.dirty = true; this.schedule(); }}
            placeholder={this.getAttribute("placeholder") ?? undefined} supportingText={this.getAttribute("supporting-text") ?? undefined}
            error={this.flag("error") ? this.errorMessage ?? true : false} disabled={this.disabled} required={this.required} name={this.getAttribute("name") ?? undefined} form={this.getAttribute("form") ?? undefined}
            size={this.size} fieldAppearance={parseInputFieldAppearance(this.getAttribute("field-appearance"))} menuAppearance={parseMenuAppearance(this.getAttribute("menu-appearance"))} density={this.getAttribute("density") ?? undefined} leadingIcon={this.getAttribute("leading-icon") ?? undefined}
            dir={this.getAttribute("dir") === "rtl" ? "rtl" : undefined} placement={this.getAttribute("placement") ?? undefined} layer={this.getAttribute("layer") === "top" ? "top" : undefined}
            menu={{ maxHeight: this.getAttribute("max-height") ?? undefined, autoFlip: this.getAttribute("auto-flip") !== "false" }}
            on={{ change: event => dispatch("change", { value: event.value, text: event.text, option: event.option }), open: () => dispatch("open", {}), close: () => dispatch("close", {}) }} />
        </MaterialFluidProvider>));
        const owner = this.querySelector("select")?.form ?? null;
        if (owner !== this.owner) { this.owner?.removeEventListener("reset", this.reset); this.owner = owner; owner?.addEventListener("reset", this.reset); }
      }
      resolve();
    }));
  }
  get options(): SelectOption[] {
    if (this.choices) return [...this.choices];
    if (this.hasAttribute("options")) { try { const items: unknown = JSON.parse(this.getAttribute("options")!); return Array.isArray(items) ? items.filter(option => option && typeof option.id === "string" && typeof option.text === "string") : []; } catch { return []; } }
    return this.declarations();
  }
  set options(value: SelectOption[]) { this.choices = [...value]; this.schedule(); }
  get value() { return this.handle ? this.handle.getValue() : this.live; }
  set value(value: string | null) { this.live = findSelectOption(selectOptionEntries(this.options), value)?.option.id ?? null; this.dirty = true; this.handle?.setValue(this.live); this.schedule(); }
  get defaultValue() { return this.getAttribute("value") || null; }
  set defaultValue(value: string | null) { if (value === null) this.removeAttribute("value"); else this.setAttribute("value", value); }
  get disabled() { return this.flag("disabled"); }
  set disabled(value: boolean) { this.toggleAttribute("disabled", value); }
  get required() { return this.flag("required"); }
  set required(value: boolean) { this.toggleAttribute("required", value); }
  get size(): "sm" | "md" | "lg" { const size = this.getAttribute("size"); return size === "sm" || size === "lg" ? size : size === "md" ? "md" : this.getAttribute("density") === "compact" ? "sm" : "md"; }
  set size(value: "sm" | "md" | "lg") { this.setAttribute("size", value); }
  get element() { return this.handle?.element ?? null; }
  getValue() { return this.value; }
  setValue(value: string | null | undefined) { this.value = value ?? null; return this; }
  clear() { return this.setValue(null); }
  getText() { return this.handle?.getText() ?? ""; }
  getSelectedOption() { return this.handle?.getSelectedOption() ?? null; }
  getOptions() { return this.options; }
  setOptions(options: SelectOption[]) { this.options = options; this.handle?.setOptions(options); this.live = this.handle?.getValue() ?? null; return this; }
  open(interactionType?: "mouse" | "keyboard") { this.handle?.open(interactionType); return this; }
  close() { this.handle?.close(); return this; }
  isOpen() { return this.handle?.isOpen() ?? false; }
  enable() { this.disabled = false; this.handle?.enable(); return this; }
  disable() { this.disabled = true; this.handle?.disable(); return this; }
  isDisabled() { return this.handle?.isDisabled() ?? this.disabled; }
  setDensity(value: string) { this.setAttribute("density", value); this.size = value === "compact" ? "sm" : "md"; return this; }
  getDensity() { return this.getAttribute("density") ?? (this.size === "sm" ? "compact" : "default"); }
  setError(value: boolean, message?: string) { this.errorMessage = value ? message : undefined; this.toggleAttribute("error", value); this.handle?.setError(value, message); this.schedule(); return this; }
  clearError() { return this.setError(false); }
  on(name: "change" | "open" | "close", handler: EventListener) { this.addEventListener(name, handler); return this; }
  off(name: "change" | "open" | "close", handler: EventListener) { this.removeEventListener(name, handler); return this; }
  override focus(options?: FocusOptions) { this.handle?.focus(options); }
  checkValidity() { return this.querySelector("select")?.checkValidity() ?? true; }
  reportValidity() { return this.querySelector("select")?.reportValidity() ?? true; }
  destroy() { this.dead = true; this.handle?.destroy(); this.remove(); }
}
export class MaterialFluidSelectOptionElement extends ElementBase {
  connectedCallback() { this.hidden = true; }
}
export function defineMaterialFluidSelect(tagName = "mf-select", registry: CustomElementRegistry = globalThis.customElements) {
  if (!registry) throw new Error("MaterialFluid elements require a browser CustomElementRegistry.");
  const optionTag = `${tagName}-option`;
  if (!registry.get(optionTag)) registry.define(optionTag, optionTag === "mf-select-option" ? MaterialFluidSelectOptionElement : class extends MaterialFluidSelectOptionElement {});
  if (!registry.get(tagName)) registry.define(tagName, tagName === "mf-select" ? MaterialFluidSelectElement : class extends MaterialFluidSelectElement {});
  return tagName;
}
declare global { interface HTMLElementTagNameMap { "mf-select": MaterialFluidSelectElement; "mf-select-option": MaterialFluidSelectOptionElement; } }
