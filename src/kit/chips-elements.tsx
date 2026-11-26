import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import { Chips } from "./chips";
import { Avatar } from "./surfaces";
import { MaterialFluidProvider } from "./provider";
import type { MenuItem } from "./overlays";
import type { ChipConfig, ChipHandle, ChipType, ChipsHandle, ChipsValue } from "./chips-types";

const ElementBase = (typeof HTMLElement === "undefined" ? class {} : HTMLElement) as typeof HTMLElement;
const flag = (element: Element, name: string) => element.hasAttribute(name) && element.getAttribute(name) !== "false";
const types: readonly ChipType[] = ["assist", "filter", "input", "suggestion"];

/** A declaration owned by mf-chips; labels stay in the host and render once. */
export class MaterialFluidChipElement extends ElementBase {
  private content?: MenuItem[];
  get autoFlip(){return this.getAttribute("auto-flip")!=="false";}
  set autoFlip(value:boolean){this.setAttribute("auto-flip",String(value));}
  get layer(){return this.getAttribute("layer")==="top"?"top":undefined;}
  set layer(value:"top"|undefined){if(value)this.setAttribute("layer",value);else this.removeAttribute("layer");}
  get menuItems() { return this.content; }
  set menuItems(items: MenuItem[] | undefined) {
    this.content = items;
    this.dispatchEvent(new Event("mf-chip-content-change", { bubbles: true }));
  }
  connectedCallback() { this.hidden = true; }
  get value() { return this.getAttribute("value") ?? this.label; }
  set value(value: string) { this.setAttribute("value", value); }
  get label() { return this.getAttribute("label") ?? this.textContent?.trim() ?? ""; }
  set label(value: string) { this.setAttribute("label", value); }
  get variant(): ChipType { const value = this.getAttribute("variant"); return types.includes(value as ChipType) ? value as ChipType : "filter"; }
  set variant(value: ChipType) { this.setAttribute("variant", value); }
  get selected() { return flag(this, "selected"); }
  set selected(value: boolean) { this.toggleAttribute("selected", value); }
  get disabled() { return flag(this, "disabled"); }
  set disabled(value: boolean) { this.toggleAttribute("disabled", value); }
  get icon() { return this.getAttribute("icon") ?? ""; }
  set icon(value: string) { this.setAttribute("icon", value); }
  get trailingIcon() { return this.getAttribute("trailing-icon") ?? ""; }
  set trailingIcon(value: string) { this.setAttribute("trailing-icon", value); }
  get avatar() { return this.getAttribute("avatar") ?? ""; }
  set avatar(value: string) { this.setAttribute("avatar", value); }
  get removeLabel() { return this.getAttribute("remove-label") ?? ""; }
  set removeLabel(value: string) { this.setAttribute("remove-label", value); }
}

/** Optional light-DOM adapter with native successful form values and dirty defaults. */
export class MaterialFluidChipsElement extends ElementBase {
  static observedAttributes = ["value", "selection", "selection-required", "disabled", "label", "label-position", "vertical", "align", "scrollable", "size", "name", "form", "aria-label", "dir", "theme", "locale", "motion", "accent-seed", "color-preset"];
  private reactRoot?: Root;
  private mount?: HTMLDivElement;
  private handle: ChipsHandle | null = null;
  private observer?: MutationObserver;
  private pending = false;
  private completion: Promise<void> = Promise.resolve();
  private dirty = false;
  private live: ChipsValue = [];
  private removed = new Set<string>();
  private extra: ChipConfig[] = [];
  private ownerForm: HTMLFormElement | null = null;
  private dead = false;
  private contentChanged = () => this.schedule();
  private reset = (event: Event) => queueMicrotask(() => {
    if (event.defaultPrevented || this.dead) return;
    this.dirty = false;
    this.live = this.defaults();
    if (this.handle) flushSync(() => this.handle?.setValue(this.live));
    this.dirty = false;
    this.schedule();
  });
  connectedCallback() {
    this.dead = false;
    this.addEventListener("mf-chip-content-change", this.contentChanged);
    if (!this.mount) {
      this.mount = document.createElement("div");
      this.mount.style.display = "contents";
      this.append(this.mount);
    }
    if (!this.reactRoot) this.reactRoot = createRoot(this.mount);
    this.observer?.disconnect();
    this.observer = new MutationObserver(records => {
      if (records.some(record => record.target !== this && !this.mount?.contains(record.target)
        || record.target === this && record.type === "childList")) this.schedule();
    });
    this.observer.observe(this, { childList: true, subtree: true, characterData: true, attributes: true,
      attributeFilter: ["value", "label", "variant", "icon", "trailing-icon", "avatar", "remove-label", "trailing-label", "trailing-menu", "selected", "disabled", "draggable", "aria-label"] });
    if (!this.dirty) this.live = this.defaults();
    this.schedule();
  }
  disconnectedCallback() {
    this.removeEventListener("mf-chip-content-change", this.contentChanged);
    this.observer?.disconnect();
    this.ownerForm?.removeEventListener("reset", this.reset); this.ownerForm = null;
    queueMicrotask(() => {
      if (!this.isConnected) { this.reactRoot?.unmount(); this.reactRoot = undefined; this.handle = null; }
    });
  }
  attributeChangedCallback(name: string) {
    if (name === "value" && !this.dirty) this.live = this.defaults();
    this.schedule();
  }
  get updateComplete() { return this.completion; }
  private declarations() {
    const childTag = this.localName.replace(/chips$/, "chip");
    return Array.from(this.children).filter(child => child.localName === childTag);
  }
  private read(): ChipConfig[] {
    const declarations = this.declarations();
    const values = new Set(declarations.map(child => child.getAttribute("value") ?? child.getAttribute("label") ?? child.textContent?.trim() ?? ""));
    for (const value of this.removed) if (!values.has(value)) this.removed.delete(value);
    return declarations.flatMap(child => {
      const label = child.getAttribute("label") ?? child.textContent?.trim() ?? "";
      const value = child.getAttribute("value") ?? label;
      if (this.removed.has(value)) return [];
      const variant = child.getAttribute("variant") as ChipType | null;
      const avatar = child.getAttribute("avatar");
      const menuItems = (child as MaterialFluidChipElement).menuItems;
      const menu = flag(child, "trailing-menu") || !!menuItems;
      const existing = this.handle?.getChips().find(chip => chip.getValue() === value);
      return [{
        type: variant && types.includes(variant) ? variant : "filter", label, value,
        ariaLabel: child.getAttribute("aria-label") ?? undefined,
        selected: this.dirty ? existing?.isSelected() ?? false : flag(child, "selected"), disabled: flag(child, "disabled"),
        leadingIcon: child.getAttribute("icon") ?? undefined, trailingIcon: child.getAttribute("trailing-icon") ?? undefined,
        avatar: avatar ? <Avatar name={avatar} tabIndex={-1} /> : undefined,
        removeLabel: child.getAttribute("remove-label") ?? undefined,
        trailingLabel: child.getAttribute("trailing-label") ?? undefined,
        trailingMenu: menu, menuItems, autoFlip:child.getAttribute("auto-flip")!=="false",layer:child.getAttribute("layer")==="top"?"top" as const:undefined, draggable: flag(child, "draggable"),
        onTrailingClick: menu ? (chip: ChipHandle) => this.emit("trailing", { value: chip.getValue(), chip }) : undefined,
      }];
    });
  }
  private parse(value: ChipsValue | undefined): ChipsValue {
    const values = value == null || value === "" ? [] : Array.isArray(value) ? [...value]
      : this.selection === "single" ? [value] : value.split(",").map(token => token.trim()).filter(Boolean);
    return this.selection === "single" ? values[0] ?? null : values;
  }
  private defaults(): ChipsValue {
    if (this.hasAttribute("value")) return this.parse(this.getAttribute("value"));
    const declared = this.declarations().filter(child => {
      const type = child.getAttribute("variant");
      const value = child.getAttribute("value") ?? child.getAttribute("label") ?? child.textContent?.trim() ?? "";
      return flag(child, "selected") && !this.removed.has(value) && (!type || type === "filter" || type === "input");
    }).map(child => child.getAttribute("value") ?? child.getAttribute("label") ?? child.textContent?.trim() ?? "");
    const values = [...declared, ...this.extra.filter(item => item.selected && (!item.type || item.type === "filter" || item.type === "input")).map(item => item.value ?? item.label ?? "")];
    return this.selection === "single" ? values.at(-1) ?? null : values;
  }
  private emit(name: string, detail: unknown) {
    if (!this.dead) this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }));
  }
  private schedule() {
    if (this.pending || !this.isConnected || !this.reactRoot || this.dead) return;
    this.pending = true;
    this.completion = new Promise(resolve => queueMicrotask(() => {
      this.pending = false;
      if (this.isConnected && this.reactRoot && !this.dead) {
        flushSync(() => this.renderChips());
        if (!this.dirty) { this.live = this.defaults(); flushSync(() => this.handle?.setValue(this.live)); this.dirty = false; }
        else this.live = this.handle?.getValue() ?? this.live;
        this.syncForm();
      }
      resolve();
    }));
  }
  private syncForm() {
    const specified = this.getAttribute("form");
    const candidate = specified ? this.ownerDocument.getElementById(specified) : this.closest("form");
    const owner = candidate instanceof HTMLFormElement ? candidate : null;
    if (owner !== this.ownerForm) {
      this.ownerForm?.removeEventListener("reset", this.reset);
      this.ownerForm = owner; owner?.addEventListener("reset", this.reset);
    }
  }
  private renderChips() {
    const outer = this.parentElement?.closest<HTMLElement>(".mf-root");
    const theme = this.getAttribute("theme") ?? outer?.dataset.theme;
    const locale = this.getAttribute("locale") ?? outer?.lang;
    this.reactRoot?.render(<MaterialFluidProvider theme={theme === "dark" || theme === "light" ? theme : "system"}
      locale={locale === "fa" ? "fa" : "en"} 
      colorPreset={this.getAttribute("color-preset") === "standard" ? "standard" : "neutral"}
      accentSeed={this.getAttribute("accent-seed") ?? "#eedd96"}>
      <Chips ref={node => { this.handle = node as ChipsHandle | null; }} chips={[...this.read(), ...this.extra]}
        label={this.label} labelPosition={this.labelPosition} selection={this.selection} defaultValue={this.live}
        selectionRequired={this.selectionRequired} disabled={this.disabled} vertical={this.vertical} align={this.align} scrollable={this.scrollable}
        size={this.size} name={this.name || undefined} form={this.getAttribute("form") ?? undefined}
        dir={this.getAttribute("dir") === "rtl" ? "rtl" : this.getAttribute("dir") === "ltr" ? "ltr" : undefined}
        aria-label={this.getAttribute("aria-label") ?? undefined}
        onValueChange={next => { this.dirty = true; this.live = next; }}
        onChange={payload => { this.dirty = true; this.live = payload.value; this.emit("change", payload); }}
        onReorder={chips => this.emit("reorder", { values: chips.map(chip => chip.getValue()) })}
        on={{ remove: payload => {
          this.dirty = true; this.live = payload.value; this.removed.add(payload.chipValue ?? "");
          this.emit("remove", { value: payload.value, chipValue: payload.chipValue, chip: payload.chip });
        }, add: payload => this.emit("add", payload) }} />
    </MaterialFluidProvider>);
  }
  get value(): ChipsValue { return this.handle?.getValue() ?? (this.dirty ? this.parse(this.live) : this.defaults()); }
  set value(value: ChipsValue) {
    this.dirty = true; this.live = this.parse(value);
    if (this.handle) flushSync(() => this.handle?.setValue(this.live));
    else this.schedule();
  }
  get defaultValue() { return this.defaults(); }
  set defaultValue(value: ChipsValue) { if (value === null) this.removeAttribute("value"); else this.setAttribute("value", Array.isArray(value) ? value.join(",") : value); }
  get selection(): "single" | "multiple" { return this.getAttribute("selection") === "single" ? "single" : "multiple"; }
  set selection(value: "single" | "multiple" | "multi") { this.setAttribute("selection", value); }
  get selectionRequired() { return flag(this, "selection-required"); }
  set selectionRequired(value: boolean) { this.toggleAttribute("selection-required", value); }
  get disabled() { return flag(this, "disabled"); }
  set disabled(value: boolean) { this.toggleAttribute("disabled", value); }
  get align(): "left" | "center" | "right" { const value=this.getAttribute("align");return value==="center"||value==="right"?value:"left"; }
  set align(value:"left"|"center"|"right") { this.setAttribute("align",value); }
  setAlign(value:"left"|"center"|"right") { this.align=value;return this; }
  get vertical() { return flag(this, "vertical"); }
  set vertical(value: boolean) { this.toggleAttribute("vertical", value); }
  get scrollable() { return flag(this, "scrollable"); }
  set scrollable(value: boolean) { this.toggleAttribute("scrollable", value); }
  get label() { return this.getAttribute("label") ?? ""; }
  set label(value: string) { this.setAttribute("label", value); }
  get labelPosition() { return this.getAttribute("label-position") === "end" ? "end" : "start"; }
  set labelPosition(value: "start" | "end") { this.setAttribute("label-position", value); }
  get size() { const value = this.getAttribute("size"); return value === "sm" || value === "lg" ? value : "md"; }
  set size(value: "sm" | "md" | "lg") { this.setAttribute("size", value); }
  get name() { return this.getAttribute("name") ?? ""; }
  set name(value: string) { this.setAttribute("name", value); }
  getValue() { return this.value; }
  setValue(value: ChipsValue | undefined) { this.value = value ?? null; return this; }
  getChips() { return this.handle?.getChips() ?? []; }
  getSelectedChips() { return this.handle?.getSelectedChips() ?? []; }
  getSelectedValues() { return this.handle?.getSelectedValues() ?? []; }
  addChip(config: ChipConfig) { this.extra.push(config); this.schedule(); return this; }
  removeChip(chipOrIndex: ChipHandle | number) { flushSync(() => this.handle?.removeChip(chipOrIndex)); this.live = this.value; this.dirty = true; return this; }
  selectByValue(value: string | string[], triggerEvent = false) {
    flushSync(() => this.handle?.selectByValue(value, triggerEvent)); this.live = this.value; this.dirty = true; return this;
  }
  clearSelection() { return this.setValue(null); }
  setScrollable(value: boolean) { this.scrollable = value; return this; }
  setVertical(value: boolean) { this.vertical = value; return this; }
  setLabel(value: string) { this.label = value; return this; }
  getLabel() { return this.label; }
  setLabelPosition(value: "start" | "end") { this.labelPosition = value; return this; }
  getLabelPosition() { return this.labelPosition; }
  scrollToChip(chipOrIndex: ChipHandle | number) { this.handle?.scrollToChip(chipOrIndex); return this; }
  enableKeyboardNavigation() { this.handle?.enableKeyboardNavigation(); return this; }
  get keyboard() { return this.handle?.keyboard ?? { enable() {}, disable() {} }; }
  enable() { this.disabled = false; return this; }
  disable() { this.disabled = true; return this; }
  on(name: string, callback: EventListener) { this.addEventListener(name, callback); return this; }
  off(name: string, callback: EventListener) { this.removeEventListener(name, callback); return this; }
  destroy() { this.dead = true; this.handle?.destroy(); this.remove(); }
}

export function defineMaterialFluidChips(tagName = "mf-chips", registry: CustomElementRegistry = globalThis.customElements) {
  if (!registry) throw new Error("MaterialFluid elements require a browser CustomElementRegistry.");
  const chipTag = tagName.replace(/chips$/, "chip");
  if (chipTag === tagName) throw new Error("The chip-set tag name must end with chips.");
  if (!registry.get(chipTag)) registry.define(chipTag, chipTag === "mf-chip" ? MaterialFluidChipElement : class extends MaterialFluidChipElement {});
  if (!registry.get(tagName)) registry.define(tagName, tagName === "mf-chips" ? MaterialFluidChipsElement : class extends MaterialFluidChipsElement {});
  return tagName;
}
declare global {
  interface HTMLElementTagNameMap {
    "mf-chips": MaterialFluidChipsElement;
    "mf-chip": MaterialFluidChipElement;
  }
}
