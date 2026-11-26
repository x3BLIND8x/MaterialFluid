import { useLayoutEffect, useRef } from "react";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import { NavigationRail, type NavigationRailHandle, type NavigationRailEvents, type NavigationRailItemConfig, type NavigationRailLayout, type NavigationRailBadge } from "./navigation-rail";
import { copyRailItems, railExpandedWidth, railClass } from "./navigation-rail-state";
import { MaterialFluidProvider } from "./provider";
const ElementBase = (typeof HTMLElement === "undefined" ? class {} : HTMLElement) as typeof HTMLElement;
function ProjectedHeader({ node, home }: { node: HTMLElement; home: HTMLElement }) {
  const target = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const marker = document.createComment("MaterialFluid rail header"), container = target.current; home.insertBefore(marker, home.querySelector("[data-mf-rail-mount]")); container?.append(node);
    return () => { if (node.parentNode === container) marker.replaceWith(node); else marker.remove(); };
  }, [node, home]);
  return <div ref={target} className="mf-rail-projected-header" />;
}
export class MaterialFluidNavigationRailItemElement extends ElementBase {
  connectedCallback() { this.hidden = true; }
  get value() { return this.getAttribute("value") ?? this.getAttribute("label") ?? this.textContent?.trim() ?? ""; }
  set value(value: string) { this.setAttribute("value", value); }
  get label() { return this.getAttribute("label") ?? this.textContent?.trim() ?? ""; }
  set label(value: string) { this.setAttribute("label", value); }
  get icon() { return this.getAttribute("icon") ?? ""; }
  set icon(value: string) { this.setAttribute("icon", value); }
  get selectedIcon() { return this.getAttribute("selected-icon"); }
  set selectedIcon(value: string | null) { if (value === null) this.removeAttribute("selected-icon"); else this.setAttribute("selected-icon", value); }
  get disabled() { return this.hasAttribute("disabled") && this.getAttribute("disabled") !== "false"; }
  set disabled(value: boolean) { this.toggleAttribute("disabled", value); }
}
/** Optional light-DOM adapter. Declarations and app-owned header nodes are retained. */
export class MaterialFluidNavigationRailElement extends ElementBase {
  static observedAttributes = ["value", "expanded", "layout", "hide-when-collapsed", "expanded-width", "no-toggle", "expand-label", "collapse-label", "expand-icon", "collapse-icon", "aria-label", "label", "size", "theme", "locale", "motion", "dir", "accent-seed", "color-preset"];
  private root?: Root;
  private mount?: HTMLDivElement;
  private handle: NavigationRailHandle | null = null;
  private entries?: NavigationRailItemConfig[];
  private header?: HTMLElement;
  private live: string | null = null;
  private dirty = false;
  private reflecting = false;
  private queued = false;
  private dead = false;
  private completion: Promise<void> = Promise.resolve();
  private observer?: MutationObserver;
  private subscriptions = new Map<keyof NavigationRailEvents, Set<(event: never) => void>>();
  get updateComplete() { return this.completion; }
  private flag(name: string) { return this.hasAttribute(name) && this.getAttribute(name) !== "false"; }
  private declarations() { return Array.from(this.children).filter((child): child is MaterialFluidNavigationRailItemElement => child.localName === `${this.localName}-item`); }
  private readItems() {
    if (this.entries) return this.entries.map(item => ({ ...item }));
    const ids = new Set<string>();
    return this.declarations().flatMap(child => {
      if (!child.value || !child.label || ids.has(child.value)) return [];
      ids.add(child.value); const badge = child.getAttribute("badge");
      return [{ id: child.value, label: child.label, icon: child.icon, selectedIcon: child.selectedIcon, href: child.getAttribute("href") ?? undefined, disabled: child.disabled, badge: badge === null ? undefined : badge === "" ? true : badge, badgeLabel: child.getAttribute("badge-label") ?? undefined }];
    });
  }
  private capture() { if (this.handle) this.live = this.handle.getActive(); }
  connectedCallback() {
    this.dead = false; if (!this.dirty) this.live = this.defaultValue;
    this.header ??= Array.from(this.children).find((node): node is HTMLElement => node instanceof HTMLElement && node.getAttribute("slot") === "header");
    if (!this.mount) { this.mount = document.createElement("div"); this.mount.dataset.mfRailMount = ""; }
    if (this.mount.parentNode !== this) this.append(this.mount); this.root ??= createRoot(this.mount);
    this.observer?.disconnect(); this.observer = new MutationObserver(records => {
      const replacement = records.flatMap(record => [...record.addedNodes]).find((node): node is HTMLElement => node instanceof HTMLElement && node.getAttribute("slot") === "header");
      if (replacement) this.header = replacement;
      if (records.some(record => record.target !== this.mount && !this.mount?.contains(record.target) || [...record.addedNodes].some(node => node instanceof HTMLElement && node.getAttribute("slot") === "header") || !!this.header && !this.header.isConnected)) this.schedule();
    });
    this.observer.observe(this, { subtree: true, childList: true, attributes: true, characterData: true }); this.schedule();
  }
  disconnectedCallback() {
    this.capture(); this.observer?.disconnect();
    queueMicrotask(() => { if (!this.isConnected) { this.root?.unmount(); this.root = undefined; this.handle = null; } });
  }
  attributeChangedCallback(name: string) {
    if (this.reflecting) return;
    if (name === "value" && !this.dirty) this.live = this.defaultValue;
    this.schedule();
  }
  private attach = (handle: NavigationRailHandle | null) => {
    this.handle = handle;
    if (handle) for (const [name, callbacks] of this.subscriptions) for (const callback of callbacks) handle.on(name, callback as (event: NavigationRailEvents[typeof name]) => void);
  };
  private expandedEvent(expanded: boolean) {
    this.reflecting = true; this.toggleAttribute("expanded", expanded); this.reflecting = false;
    this.schedule();
    this.dispatchEvent(new CustomEvent(expanded ? "expand" : "collapse", { detail: null, bubbles: true, composed: true }));
  }
  private schedule() {
    if (!this.root || !this.isConnected || this.queued || this.dead) return;
    this.queued = true;
    this.completion = new Promise(resolve => queueMicrotask(() => {
      this.queued = false;
      if (this.root && this.isConnected && !this.dead) {
        const outer = this.parentElement?.closest<HTMLElement>(".mf-root"), items = this.readItems();
        if (!this.dirty) this.live = this.defaultValue;
        if (this.live !== null && !items.some(item => item.id === this.live && !item.disabled)) this.live = null;
        this.header = Array.from(this.children).find((node): node is HTMLElement => node instanceof HTMLElement && node.getAttribute("slot") === "header") ?? (this.header?.isConnected ? this.header : undefined);
        flushSync(() => this.root!.render(<MaterialFluidProvider theme={(this.getAttribute("theme") ?? outer?.dataset.theme) === "dark" ? "dark" : "light"} locale={(this.getAttribute("locale") ?? outer?.dataset.locale) === "fa" ? "fa" : "en"}  colorPreset={(this.getAttribute("color-preset") ?? outer?.dataset.colorPreset) === "standard" ? "standard" : "neutral"} accentSeed={this.getAttribute("accent-seed") ?? undefined}>
          <NavigationRail ref={this.attach} items={items} value={this.live} expanded={this.expanded} layout={this.layout} hideWhenCollapsed={this.hideWhenCollapsed} expandedWidth={this.expandedWidth} showToggle={!this.flag("no-toggle")} size={this.size} ariaLabel={this.getAttribute("aria-label") ?? this.getAttribute("label") ?? undefined} expandLabel={this.getAttribute("expand-label") ?? undefined} collapseLabel={this.getAttribute("collapse-label") ?? undefined} expandIcon={this.getAttribute("expand-icon") ?? undefined} collapseIcon={this.getAttribute("collapse-icon") ?? undefined} header={this.header ? <ProjectedHeader node={this.header} home={this} /> : undefined} dir={this.getAttribute("dir") === "rtl" ? "rtl" : this.getAttribute("dir") === "ltr" ? "ltr" : undefined}
            onValueChange={value => { this.live = value; this.dirty = true; this.schedule(); }}
            onSelect={event => { this.live = event.value; this.dirty = true; this.dispatchEvent(new CustomEvent("change", { detail: { value: event.value }, bubbles: true, composed: true })); }}
            onExpand={() => this.expandedEvent(true)} onCollapse={() => this.expandedEvent(false)} />
        </MaterialFluidProvider>));
      }
      resolve();
    }));
  }
  get element() { return this.handle; }
  get dialogElement() { return this.handle?.dialogElement ?? null; }
  get lifecycle() { return { destroy: () => this.destroy() }; }
  get value() { return this.handle?.getActive() ?? this.live; }
  set value(value: string | null) { this.setActive(value); }
  get defaultValue() { return this.getAttribute("value"); }
  set defaultValue(value: string | null) { if (value === null) this.removeAttribute("value"); else this.setAttribute("value", value); }
  get expanded() { return this.flag("expanded"); }
  set expanded(value: boolean) { this.toggleAttribute("expanded", value); }
  get layout(): NavigationRailLayout { return this.getAttribute("layout") === "modal" ? "modal" : "standard"; }
  set layout(value: NavigationRailLayout) { this.setAttribute("layout", value); }
  get hideWhenCollapsed() { return this.flag("hide-when-collapsed"); }
  set hideWhenCollapsed(value: boolean) { this.toggleAttribute("hide-when-collapsed", value); }
  get expandedWidth() { return railExpandedWidth(this.hasAttribute("expanded-width") ? Number(this.getAttribute("expanded-width")) : undefined); }
  set expandedWidth(value: number) { this.setAttribute("expanded-width", String(value)); }
  get size(): "sm" | "md" | "lg" { const size = this.getAttribute("size"); return size === "sm" || size === "lg" ? size : "md"; }
  set size(value: "sm" | "md" | "lg") { this.setAttribute("size", value); }
  expand() { if (this.handle) this.handle.expand(); else this.expanded = true; return this; }
  collapse() { if (this.handle) this.handle.collapse(); else this.expanded = false; return this; }
  toggle() { return this.expanded ? this.collapse() : this.expand(); }
  isExpanded() { return this.handle?.isExpanded() ?? this.expanded; }
  getActive() { return this.value; }
  getValue() { return this.value; }
  setActive(value: string | null) {
    if (value !== null && !this.readItems().some(item => item.id === value && !item.disabled)) return this;
    this.dirty = true; this.live = value; this.handle?.setActive(value); this.schedule(); return this;
  }
  getItems() { return this.handle?.getItems() ?? this.readItems(); }
  setItems(items: readonly NavigationRailItemConfig[]) {
    this.entries = copyRailItems(items); this.dirty = true; this.live = this.entries.find(item => item.active)?.id ?? null;
    this.handle?.setItems(this.entries); this.schedule(); return this;
  }
  setBadge(id: string, badge?: NavigationRailBadge, label?: string) {
    if (this.entries) this.entries = this.entries.map(item => item.id === id ? { ...item, badge, badgeLabel: label } : item);
    else {
      const item = this.declarations().find(item => item.value === id);
      if (item) { if (badge === undefined || badge === false) item.removeAttribute("badge"); else item.setAttribute("badge", badge === true ? "" : String(badge)); if (label === undefined) item.removeAttribute("badge-label"); else item.setAttribute("badge-label", label); }
    }
    this.handle?.setBadge(id, badge, label); this.schedule(); return this;
  }
  getClass(part: string) { return railClass(part); }
  on<K extends keyof NavigationRailEvents>(name: K, callback: (event: NavigationRailEvents[K]) => void) {
    const callbacks = this.subscriptions.get(name) ?? new Set(); callbacks.add(callback as (event: never) => void); this.subscriptions.set(name, callbacks); this.handle?.on(name, callback); return this;
  }
  off<K extends keyof NavigationRailEvents>(name: K, callback: (event: NavigationRailEvents[K]) => void) { this.subscriptions.get(name)?.delete(callback as (event: never) => void); this.handle?.off(name, callback); return this; }
  override focus(options?: FocusOptions) { this.handle?.querySelector<HTMLElement>('[aria-current="page"]:not([aria-disabled="true"]),button:not(:disabled),a[href]')?.focus(options); }
  destroy() { this.dead = true; this.observer?.disconnect(); this.root?.unmount(); this.root = undefined; this.handle = null; this.subscriptions.clear(); this.remove(); }
}
export function defineMaterialFluidNavigationRail(tag = "mf-navigation-rail", registry: CustomElementRegistry = globalThis.customElements) {
  if (!registry) throw new Error("MaterialFluid elements require a browser CustomElementRegistry.");
  const itemTag = `${tag}-item`;
  if (!registry.get(itemTag)) registry.define(itemTag, itemTag === "mf-navigation-rail-item" ? MaterialFluidNavigationRailItemElement : class extends MaterialFluidNavigationRailItemElement {});
  if (!registry.get(tag)) registry.define(tag, tag === "mf-navigation-rail" ? MaterialFluidNavigationRailElement : class extends MaterialFluidNavigationRailElement {});
  return tag;
}
declare global { interface HTMLElementTagNameMap { "mf-navigation-rail": MaterialFluidNavigationRailElement; "mf-navigation-rail-item": MaterialFluidNavigationRailItemElement; } }
