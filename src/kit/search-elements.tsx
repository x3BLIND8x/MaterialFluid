import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import { Search } from "./search";
import { parseInputFieldAppearance, parseMenuAppearance } from "./input-appearance";
import type { SearchEvent, SearchEvents, SearchHandle, SearchStateEvent, SearchSuggestion, SearchSuggestionInput, SearchTrailingItem, SearchVariant, SearchViewMode } from "./search-types";
import { MaterialFluidProvider } from "./provider";

const ElementBase = (typeof HTMLElement === "undefined" ? class {} : HTMLElement) as typeof HTMLElement;
export interface SearchElementEvents extends SearchEvents { change: SearchEvents["submit"]; select: SearchEvents["suggestionSelect"]; open: SearchEvents["expand"]; close: SearchEvents["collapse"]; }
const aliases = { change: "submit", select: "suggestionSelect", open: "expand", close: "collapse" } as const;
const eventName = (name: keyof SearchElementEvents): keyof SearchEvents => name in aliases ? aliases[name as keyof typeof aliases] : name as keyof SearchEvents;

export class MaterialFluidSearchElement extends ElementBase {
  static observedAttributes = ["field-appearance", "menu-appearance", "value", "open", "placeholder", "aria-label", "label", "name", "form", "disabled", "required", "readonly", "autocomplete", "maxlength", "variant", "view-mode", "min-width", "max-width", "full-width", "no-clear-button", "no-expand-on-focus", "no-collapse-on-blur", "leading-icon", "trailing-icon", "trailing-label", "suggestions", "size", "theme", "locale", "motion", "accent-seed", "color-preset", "dir"];
  private root?: Root;
  private mount?: HTMLDivElement;
  private handle: SearchHandle | null = null;
  private observer?: MutationObserver;
  private fieldsets?: MutationObserver;
  private entries?: SearchSuggestionInput[];
  private trailing?: SearchTrailingItem[];
  private live = "";
  private dirty = false;
  private dead = false;
  private queued = false;
  private reflecting = false;
  private formDisabled = false;
  private completion = Promise.resolve();
  private owner: HTMLFormElement | null = null;
  private subscriptions = new Map<keyof SearchEvents, Set<SearchEvents[keyof SearchEvents]>>();
  private flag(name: string) { return this.hasAttribute(name) && this.getAttribute(name) !== "false"; }
  private refreshDisabled = () => {
    let disabled = false;
    for (let parent = this.parentElement; parent; parent = parent.parentElement) {
      if (parent.localName !== "fieldset" || !parent.hasAttribute("disabled")) continue;
      const legend = Array.from(parent.children).find(child => child.localName === "legend");
      if (!legend?.contains(this)) disabled = true;
    }
    if (disabled === this.formDisabled) return;
    this.formDisabled = disabled;
    if (disabled || this.disabled) this.handle?.collapse().disable(); else this.handle?.enable();
    this.schedule();
  };
  private observeFieldsets() {
    this.fieldsets?.disconnect(); this.fieldsets = new MutationObserver(this.refreshDisabled);
    for (let parent = this.parentElement; parent; parent = parent.parentElement) if (parent.localName === "fieldset") this.fieldsets.observe(parent, { attributes: true, attributeFilter: ["disabled"], childList: true });
    this.refreshDisabled();
  }
  private captureValue() { if (this.handle && this.handle.getValue() !== this.live) { this.live = this.handle.getValue(); this.dirty = true; } }
  get updateComplete() { return this.completion; }
  private attach = (node: HTMLInputElement | null) => {
    this.handle = node as SearchHandle | null;
    if (this.handle) for (const [name, handlers] of this.subscriptions) for (const handler of handlers) this.handle.on(name, handler);
  };
  connectedCallback() {
    this.dead = false; this.setAttribute("data-mf-search", "");
    if (!this.dirty) this.live = this.defaultValue;
    if (!this.mount) {
      this.mount = document.createElement("div");
      for (const name of ["input", "change"]) this.mount.addEventListener(name, event => event.stopPropagation());
      this.mount.addEventListener("click", event => {
        const item = (event.target as Element).closest?.("[data-search-trailing-id]");
        if (item && !this.isDisabled()) this.dispatchEvent(new CustomEvent("action", { detail: { value: item.getAttribute("data-search-trailing-id") }, bubbles: true, composed: true }));
      });
    }
    if (this.mount.parentElement !== this) this.append(this.mount);
    this.root ??= createRoot(this.mount);
    this.observer = new MutationObserver(records => { if (records.some(record => !this.mount?.contains(record.target) && record.target !== this.mount)) this.schedule(); });
    this.observer.observe(this, { childList: true, subtree: true, characterData: true, attributes: true });
    this.observeFieldsets();
    this.schedule();
  }
  disconnectedCallback() {
    this.captureValue(); this.observer?.disconnect(); this.fieldsets?.disconnect(); this.owner?.removeEventListener("reset", this.reset);
    queueMicrotask(() => { if (!this.isConnected) { this.root?.unmount(); this.root = undefined; this.handle = null; } });
  }
  attributeChangedCallback(name: string) {
    if (this.reflecting) return;
    this.captureValue();
    if (name === "value" && !this.dirty) this.live = this.defaultValue;
    if (name === "suggestions") this.entries = undefined;
    if (name === "open") { if (this.flag("open")) this.handle?.expand(); else this.handle?.collapse(); if (this.handle) this.reflect(this.handle.isExpanded()); }
    if (name === "disabled") { if (this.disabled || this.formDisabled) this.handle?.collapse().disable(); else this.handle?.enable(); }
    if (name === "view-mode") this.handle?.setViewMode(this.viewMode);
    if (name === "variant") this.handle?.setVariant(this.variant);
    if (["trailing-icon", "trailing-label"].includes(name)) this.trailing = undefined;
    this.schedule();
  }
  private reset = (event: Event) => queueMicrotask(() => { if (!event.defaultPrevented) { this.dirty = false; this.live = this.defaultValue; this.handle?.setValue(this.live); this.schedule(); } });
  private reportValue = (name: "input" | "change" | "select", event: SearchEvent) => {
    this.live = event.value; this.dirty = true; this.schedule();
    this.dispatchEvent(new CustomEvent(name, { detail: { value: event.value }, bubbles: true, composed: true }));
  };
  private onInput = (event: SearchEvent) => this.reportValue("input", event);
  private onSubmit = (event: SearchEvent) => this.reportValue("change", event);
  private onSelect = (event: SearchEvent) => this.reportValue("select", event);
  private reflect = (open: boolean) => {
    this.reflecting = true; try { this.toggleAttribute("open", open); } finally { this.reflecting = false; }
  };
  private onExpand = (_event: SearchStateEvent) => { this.reflect(true); this.dispatchEvent(new CustomEvent("open", { detail: null, bubbles: true, composed: true })); };
  private onCollapse = (_event: SearchStateEvent) => { this.reflect(false); this.dispatchEvent(new CustomEvent("close", { detail: null, bubbles: true, composed: true })); };
  private getTrailing(): SearchTrailingItem[] {
    return this.trailing ?? [
      ...(this.getAttribute("trailing-icon") ? [{ id: "trailing-icon", type: "icon" as const, content: this.getAttribute("trailing-icon"), ariaLabel: this.getAttribute("trailing-label") ?? "Search action" }] : []),
    ];
  }
  private schedule() {
    if (!this.root || !this.isConnected || this.queued || this.dead) return;
    this.queued = true;
    this.completion = new Promise(resolve => queueMicrotask(() => {
      this.queued = false;
      if (this.root && this.isConnected && !this.dead) {
        const outer = this.parentElement?.closest<HTMLElement>(".mf-root"), theme = this.getAttribute("theme") ?? outer?.dataset.theme, locale = this.getAttribute("locale") ?? outer?.lang;
        const trailing = this.getTrailing();
        flushSync(() => this.root!.render(<MaterialFluidProvider theme={theme === "dark" ? "dark" : "light"} locale={locale === "fa" ? "fa" : "en"} 
          accentSeed={this.getAttribute("accent-seed") ?? undefined} colorPreset={(this.getAttribute("color-preset") ?? outer?.dataset.colorPreset) === "standard" ? "standard" : "neutral"}>
          <Search ref={this.attach} value={this.live} defaultValue={this.defaultValue} initialState={this.flag("open") ? "view" : "bar"} label={this.getAttribute("label") ?? undefined} ariaLabel={this.getAttribute("aria-label") ?? undefined}
            placeholder={this.getAttribute("placeholder") ?? undefined} suggestions={this.suggestions} trailingItems={trailing} leadingIcon={this.getAttribute("leading-icon") ?? undefined}
            name={this.getAttribute("name") ?? undefined} form={this.getAttribute("form") ?? undefined} disabled={this.disabled || this.formDisabled} required={this.flag("required")} readOnly={this.flag("readonly")} autoComplete={this.getAttribute("autocomplete") ?? "off"}
            maxLength={this.hasAttribute("maxlength") ? Number(this.getAttribute("maxlength")) : undefined} size={this.size} dir={this.getAttribute("dir") === "rtl" ? "rtl" : undefined}
            variant={this.variant} fieldAppearance={parseInputFieldAppearance(this.getAttribute("field-appearance"))} menuAppearance={parseMenuAppearance(this.getAttribute("menu-appearance"))} viewMode={this.viewMode} fullWidth={this.flag("full-width")} showClearButton={!this.flag("no-clear-button")} expandOnFocus={!this.flag("no-expand-on-focus")} collapseOnBlur={!this.flag("no-collapse-on-blur")}
            onInput={this.onInput} onSubmit={this.onSubmit} onSuggestionSelect={this.onSelect} onExpand={this.onExpand} onCollapse={this.onCollapse} />
        </MaterialFluidProvider>));
        if (this.handle) this.reflect(this.handle.isExpanded());
        for (const edge of ["min", "max"] as const) {
          const value = this.getAttribute(`${edge}-width`);
          this.handle?.element.style.setProperty(`--mf-search-${edge}-width`, value ? /^\d+(\.\d+)?$/.test(value) ? `${value}px` : value : edge === "min" ? "360px" : "720px");
        }
        const owner = this.handle?.input.form ?? null;
        if (owner !== this.owner) { this.owner?.removeEventListener("reset", this.reset); this.owner = owner; owner?.addEventListener("reset", this.reset); }
      }
      resolve();
    }));
  }
  get suggestions(): SearchSuggestionInput[] {
    if (this.entries) return [...this.entries];
    if (this.hasAttribute("suggestions")) { try { const value: unknown = JSON.parse(this.getAttribute("suggestions")!); return Array.isArray(value) ? value.filter(item => typeof item === "string" || (item && typeof item.text === "string")) : []; } catch { return []; } }
    return Array.from(this.children).filter(child => child.localName === `${this.localName}-suggestion`).map(child => ({ text: child.getAttribute("label") ?? child.textContent?.trim() ?? "", value: child.getAttribute("value") ?? undefined, icon: child.getAttribute("icon") ?? undefined, group: child.getAttribute("group") ?? undefined, supportingText: child.getAttribute("supporting-text") ?? undefined }));
  }
  set suggestions(value: SearchSuggestionInput[]) { this.entries = [...value]; this.handle?.setSuggestions(value); this.schedule(); }
  get value() { return this.handle?.getValue() ?? this.live; }
  set value(value: string) { this.live = String(value ?? ""); this.dirty = true; this.handle?.setValue(this.live); this.schedule(); }
  get defaultValue() { return this.getAttribute("value") ?? ""; }
  set defaultValue(value: string) { this.setAttribute("value", value); }
  get open() { return this.handle?.isExpanded() ?? this.flag("open"); }
  set open(value: boolean) { this.toggleAttribute("open", value); }
  get disabled() { return this.flag("disabled"); }
  set disabled(value: boolean) { this.toggleAttribute("disabled", value); }
  get variant(): SearchVariant { return this.getAttribute("variant") === "divided" ? "divided" : "contained"; }
  set variant(value: SearchVariant) { this.setAttribute("variant", value); }
  get viewMode(): SearchViewMode { const value = this.getAttribute("view-mode"); return value === "fullscreen" || value === "adaptive" ? value : "docked"; }
  set viewMode(value: SearchViewMode) { this.setAttribute("view-mode", value); }
  get size(): "sm" | "md" | "lg" { const value = this.getAttribute("size"); return value === "sm" || value === "lg" ? value : "md"; }
  set size(value: "sm" | "md" | "lg") { this.setAttribute("size", value); }
  get element() { return this.handle?.element ?? null; }
  get input() { return this.handle?.input ?? null; }
  get form() { return this.input?.form ?? null; }
  get name() { return this.getAttribute("name") ?? ""; }
  set name(value: string) { this.setAttribute("name", value); }
  get validity() { return this.input?.validity; }
  get validationMessage() { return this.input?.validationMessage ?? ""; }
  get willValidate() { return this.input?.willValidate ?? false; }
  getValue() { return this.value; }
  setValue(value: string, triggerEvent = false) { this.live = String(value ?? ""); this.dirty = true; this.handle?.setValue(this.live, triggerEvent); this.schedule(); return this; }
  getPlaceholder() { return this.handle?.getPlaceholder() ?? this.getAttribute("placeholder") ?? "Search"; }
  setPlaceholder(value: string) { this.setAttribute("placeholder", value); this.handle?.setPlaceholder(value); return this; }
  show() { return this.expand(); }
  close() { return this.collapse(); }
  expand() { this.open = true; return this; }
  collapse() { this.open = false; return this; }
  isExpanded() { return this.open; }
  getState() { return this.open ? "view" as const : "bar" as const; }
  getViewMode() { return this.handle?.getViewMode() ?? this.viewMode; }
  setViewMode(value: SearchViewMode) { this.viewMode = value; return this; }
  getVariant() { return this.handle?.getVariant() ?? this.variant; }
  setVariant(value: SearchVariant) { this.variant = value; return this; }
  getSuggestions(): SearchSuggestion[] { return this.handle?.getSuggestions() ?? this.suggestions.map(item => typeof item === "string" ? { text: item, value: item } : { ...item, value: item.value ?? item.text }); }
  setSuggestions(value: SearchSuggestionInput[]) { this.suggestions = value; return this; }
  clearSuggestions() { return this.setSuggestions([]); }
  setLeadingIcon(value: string) { this.setAttribute("leading-icon", value); this.handle?.setLeadingIcon(value); return this; }
  setTrailingItems(items: SearchTrailingItem[]) { this.trailing = [...items]; this.handle?.setTrailingItems(items); this.schedule(); return this; }
  addTrailingItem(item: SearchTrailingItem) { return this.setTrailingItems([...this.getTrailing(), item]); }
  removeTrailingItem(id: string) { const items = this.getTrailing(), index = items.findIndex(item => item.id === id); return this.setTrailingItems(items.filter((_, i) => i !== index)); }
  clear() { this.value = ""; this.handle?.clear(); return this; }
  submit() { this.handle?.submit(); return this; }
  override focus(options?: FocusOptions) { this.handle?.focus(options); return this; }
  override blur() { this.handle?.blur(); return this; }
  enable() { this.disabled = false; return this; }
  disable() { this.disabled = true; return this; }
  isDisabled() { return this.handle?.isDisabled() ?? this.disabled; }
  on<K extends keyof SearchElementEvents>(event: K, handler: SearchElementEvents[K]) {
    const name = eventName(event); let handlers = this.subscriptions.get(name); if (!handlers) this.subscriptions.set(name, handlers = new Set());
    handlers.add(handler); this.handle?.on(name, handler); return this;
  }
  off<K extends keyof SearchElementEvents>(event: K, handler: SearchElementEvents[K]) { const name = eventName(event); this.subscriptions.get(name)?.delete(handler); this.handle?.off(name, handler); return this; }
  checkValidity() { return this.input?.checkValidity() ?? true; }
  reportValidity() { return this.input?.reportValidity() ?? true; }
  destroy() { this.dead = true; this.handle?.destroy(); this.owner?.removeEventListener("reset", this.reset); this.subscriptions.clear(); this.remove(); }
}
export class MaterialFluidSearchSuggestionElement extends ElementBase { connectedCallback() { this.hidden = true; } }
export function defineMaterialFluidSearch(tagName = "mf-search", registry: CustomElementRegistry = globalThis.customElements) {
  if (!registry) throw new Error("MaterialFluid elements require a browser CustomElementRegistry.");
  const suggestionTag = `${tagName}-suggestion`;
  if (!registry.get(suggestionTag)) registry.define(suggestionTag, suggestionTag === "mf-search-suggestion" ? MaterialFluidSearchSuggestionElement : class extends MaterialFluidSearchSuggestionElement {});
  if (!registry.get(tagName)) registry.define(tagName, tagName === "mf-search" ? MaterialFluidSearchElement : class extends MaterialFluidSearchElement {});
  return tagName;
}
declare global { interface HTMLElementTagNameMap { "mf-search": MaterialFluidSearchElement; "mf-search-suggestion": MaterialFluidSearchSuggestionElement; } }
