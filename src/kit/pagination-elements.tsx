import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import { Pagination, type PaginationHandle, type PaginationChangeEvent } from "./pagination";
import { MaterialFluidProvider } from "./provider";
import { paginationCount, paginationPage } from "./pagination-state";
const ElementBase = (typeof HTMLElement === "undefined" ? class {} : HTMLElement) as typeof HTMLElement;
export class MaterialFluidPaginationElement extends ElementBase {
  static observedAttributes = ["page", "total-pages", "disabled", "sibling-count", "boundary-count", "show-first-last", "hide-when-single-page", "aria-label", "size", "theme", "locale", "dir", "motion", "color-preset", "accent-seed"];
  private root?: Root; private mount?: HTMLDivElement; private handle: PaginationHandle | null = null;
  private live: number | null = null; private pending = false; private dead = false; private completion = Promise.resolve();
  get updateComplete() { return this.completion; }
  connectedCallback() { if (this.dead) return; this.mount ??= document.createElement("div"); this.mount.dataset.mfPaginationMount = ""; this.append(this.mount); this.root ??= createRoot(this.mount); this.schedule(); }
  disconnectedCallback() { this.live = this.page; queueMicrotask(() => { if (!this.isConnected) { this.root?.unmount(); this.root = undefined; this.handle = null; } }); }
  attributeChangedCallback(name: string) { if (name === "page") this.live = null; this.schedule(); }
  private flag(name: string) { return this.hasAttribute(name) && this.getAttribute(name) !== "false"; }
  private number(name: string, fallback: number) { const value = this.getAttribute(name); return value === null || !Number.isFinite(Number(value)) ? fallback : Number(value); }
  private schedule() {
    if (this.pending || !this.isConnected || this.dead) return;
    this.pending = true; this.completion = new Promise(resolve => queueMicrotask(() => {
      this.pending = false;
      if (this.root && this.isConnected && !this.dead) flushSync(() => this.root!.render(<MaterialFluidProvider
        locale={this.getAttribute("locale") === "fa" ? "fa" : "en"} theme={this.getAttribute("theme") === "dark" ? "dark" : this.getAttribute("theme") === "light" ? "light" : "system"}
        motion="expressive" dir={this.getAttribute("dir") === "rtl" ? "rtl" : this.getAttribute("dir") === "ltr" ? "ltr" : undefined}
        colorPreset={this.getAttribute("color-preset") === "neutral" ? "neutral" : undefined} accentSeed={this.getAttribute("accent-seed") ?? undefined}>
        <Pagination ref={node => { this.handle = node as PaginationHandle | null; }} page={this.live ?? this.defaultPage} totalPages={this.totalPages} disabled={this.disabled}
          siblingCount={this.siblingCount} boundaryCount={this.boundaryCount} showFirstLast={this.showFirstLast} hideWhenSinglePage={this.hideWhenSinglePage}
          ariaLabel={this.getAttribute("aria-label") ?? undefined} size={this.size} onChange={({ detail }) => { this.live = detail.page; this.dispatchEvent(new CustomEvent("change", { detail, bubbles: true, composed: true })); }} />
      </MaterialFluidProvider>)); resolve();
    }));
  }
  get element() { return this.handle; }
  get defaultPage() { return this.number("page", 1); } set defaultPage(value: number) { this.setAttribute("page", String(value)); }
  get page() { return this.handle?.getPage() ?? paginationPage(this.live ?? this.defaultPage, this.totalPages); } set page(value: number) { this.setPage(value); }
  get totalPages() { return paginationCount(this.number("total-pages", 1)); } set totalPages(value: number) { this.setTotalPages(value); }
  get disabled() { return this.flag("disabled"); } set disabled(value: boolean) { this.toggleAttribute("disabled", value); }
  get siblingCount() { return this.number("sibling-count", 1); } set siblingCount(value: number) { this.setAttribute("sibling-count", String(value)); }
  get boundaryCount() { return this.number("boundary-count", 1); } set boundaryCount(value: number) { this.setAttribute("boundary-count", String(value)); }
  get showFirstLast() { return this.flag("show-first-last"); } set showFirstLast(value: boolean) { this.toggleAttribute("show-first-last", value); }
  get hideWhenSinglePage() { return this.flag("hide-when-single-page"); } set hideWhenSinglePage(value: boolean) { this.toggleAttribute("hide-when-single-page", value); }
  get size(): "sm" | "md" | "lg" { const value = this.getAttribute("size"); return value === "sm" || value === "lg" ? value : "md"; } set size(value: "sm" | "md" | "lg") { this.setAttribute("size", value); }
  getPage() { return this.page; } getTotalPages() { return this.totalPages; }
  setPage(value: number) { this.live = paginationPage(value, this.totalPages); this.handle?.setPage(this.live); this.schedule(); return this; }
  setTotalPages(value: number) { const count = paginationCount(value); this.handle?.setTotalPages(count); if (this.live !== null) this.live = paginationPage(this.live, count); this.setAttribute("total-pages", String(count)); return this; }
  next() { return this.setPage(this.page + 1); } previous() { return this.setPage(this.page - 1); } first() { return this.setPage(1); } last() { return this.setPage(this.totalPages); }
  setDisabled(value: boolean) { this.disabled = value; return this; } isDisabled() { return this.disabled; }
  on(name: "change", callback: (event: CustomEvent<PaginationChangeEvent>) => void) { this.addEventListener(name, callback as EventListener); return this; }
  off(name: "change", callback: (event: CustomEvent<PaginationChangeEvent>) => void) { this.removeEventListener(name, callback as EventListener); return this; }
  getClass(part: string) { return this.handle?.getClass(part) ?? (part === "root" ? "mf-pagination" : "mf-pagination-items"); }
  get lifecycle() { return { destroy: () => this.destroy() }; }
  destroy() { if (this.dead) return; this.dead = true; this.handle?.destroy(); this.root?.unmount(); this.root = undefined; this.handle = null; }
}
export function defineMaterialFluidPagination(tag = "mf-pagination", registry: CustomElementRegistry | undefined = typeof customElements === "undefined" ? undefined : customElements) {
  if (registry && !registry.get(tag)) registry.define(tag, class extends MaterialFluidPaginationElement {});
}
declare global { interface HTMLElementTagNameMap { "mf-pagination": MaterialFluidPaginationElement; } }
