import { forwardRef, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type HTMLAttributes } from "react";
import { useAppearanceProps, useSizePolicy, type AppearanceProps } from "./appearance";
import { IconButton } from "./controls";
import { useMaterialFluid } from "./provider";
import { DestinationSelection } from "./destination-selection";
import { PaginationModel, paginationPages, type PaginationChangeEvent } from "./pagination-state";
import { cx, setRef } from "./utils";
import "./pagination.css";
export type { PaginationChangeEvent, PaginationEvents } from "./pagination-state";
export interface PaginationProps extends Omit<HTMLAttributes<HTMLElement>, "onChange" | "defaultValue">, AppearanceProps {
  page?: number; defaultPage?: number; totalPages: number; onPageChange?: (page: number) => void;
  onChange?: (event: { detail: PaginationChangeEvent }) => void;
  on?: { change?: (event: PaginationChangeEvent) => void };
  label?: string; ariaLabel?: string; disabled?: boolean; siblingCount?: number; boundaryCount?: number;
  showFirstLast?: boolean; hideWhenSinglePage?: boolean;
}
export interface PaginationHandle extends HTMLElement {
  readonly element: HTMLElement; getPage(): number; setPage(page: number): PaginationHandle;
  getTotalPages(): number; setTotalPages(count: number): PaginationHandle;
  next(): PaginationHandle; previous(): PaginationHandle; first(): PaginationHandle; last(): PaginationHandle;
  setDisabled(disabled: boolean): PaginationHandle; isDisabled(): boolean;
  on(name: "change", callback: (event: PaginationChangeEvent) => void): PaginationHandle;
  off(name: "change", callback: (event: PaginationChangeEvent) => void): PaginationHandle;
  getClass(part: string): string; destroy(): void; lifecycle: { destroy(): void };
}
export const Pagination = forwardRef<HTMLElement | PaginationHandle, PaginationProps>(function Pagination(rawProps, ref) {
  const { page, defaultPage = 1, totalPages, disabled = false, siblingCount = 1, boundaryCount = 1, showFirstLast = false,
    hideWhenSinglePage = false, label, ariaLabel, onPageChange: _pageChange, onChange: _change, on: _on, className, size, ...native
  } = useAppearanceProps(useSizePolicy("pagination", { ...rawProps, variant: "ghost" }), { preserveSize: true });
  const { locale, dir } = useMaterialFluid(), fa = locale === "fa";
  const [model] = useState(() => new PaginationModel(page ?? defaultPage, totalPages, disabled));
  useSyncExternalStore(model.subscribe, model.getVersion, model.getVersion);
  const root = useRef<PaginationHandle>(null), latest = useRef(rawProps); latest.current = rawProps;
  const [destroyed, setDestroyed] = useState(false), mounted = useRef(false), previous = useRef({ page, totalPages, disabled });
  const [windowSize, setWindowSize] = useState({ width: Infinity, itemWidth: 48 });
  const current = model.getPage(), count = model.getTotalPages(), blocked = model.isDisabled();
  useLayoutEffect(() => {
    if (previous.current.totalPages !== totalPages) model.setTotalPages(totalPages);
    if (previous.current.page !== page && page !== undefined) model.setPage(page);
    if (previous.current.disabled !== disabled) model.setDisabled(disabled);
    previous.current = { page, totalPages, disabled };
  }, [page, totalPages, disabled, model]);
  useLayoutEffect(() => { const change = (event: PaginationChangeEvent) => { latest.current.onPageChange?.(event.page); latest.current.onChange?.({ detail: event }); latest.current.on?.change?.(event); }; model.on(change); return () => model.off(change); }, [model]);
  useLayoutEffect(() => {
    const node = root.current; if (!node || destroyed) return;
    const destroy = () => { model.destroy(); setDestroyed(true); };
    Object.defineProperty(node, "element", { configurable: true, get: () => node });
    Object.assign(node, {
      getPage: () => model.getPage(), getTotalPages: () => model.getTotalPages(), isDisabled: () => model.isDisabled(),
      setPage: (page: number) => { model.setPage(page); return node; }, setTotalPages: (count: number) => { model.setTotalPages(count); return node; },
      next: () => { model.setPage(model.getPage() + 1); return node; }, previous: () => { model.setPage(model.getPage() - 1); return node; },
      first: () => { model.setPage(1); return node; }, last: () => { model.setPage(model.getTotalPages()); return node; },
      setDisabled: (value: boolean) => { model.setDisabled(value); return node; },
      on: (_name: "change", callback: (event: PaginationChangeEvent) => void) => { model.on(callback); return node; },
      off: (_name: "change", callback: (event: PaginationChangeEvent) => void) => { model.off(callback); return node; },
      getClass: (part: string) => part === "root" ? "mf-pagination" : part === "selection" ? "mf-destination-selection" : part === "item" ? "mf-page-button" : "mf-pagination-items",
      destroy, lifecycle: { destroy },
    }); setRef(ref, node); return () => setRef(ref, null);
  }, [model, ref, destroyed]);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; queueMicrotask(() => { if (!mounted.current) model.destroy(); }); }; }, [model]);
  useLayoutEffect(() => {
    const node = root.current, parent = node?.parentElement; if (!node || !parent || destroyed) return;
    const measure = () => {
      const container = getComputedStyle(parent), style = getComputedStyle(node);
      const content = parent.clientWidth - parseFloat(container.paddingLeft) - parseFloat(container.paddingRight);
      const arrows = Array.from(node.querySelectorAll<HTMLButtonElement>(":scope > button"));
      const width = Math.max(0, content - arrows.reduce((total, button) => total + button.offsetWidth, 0) - arrows.length * (parseFloat(style.columnGap) || 0) - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - 2);
      const itemWidth = Math.max(1, ...Array.from(node.querySelectorAll<HTMLElement>(".mf-page-button"), item => item.offsetWidth));
      setWindowSize(old => old.width === width && old.itemWidth === itemWidth ? old : { width, itemWidth });
    };
    measure(); if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure); observer.observe(parent); node.querySelectorAll("button").forEach(button => observer.observe(button));
    return () => observer.disconnect();
  }, [current, count, rawProps.size, showFirstLast, destroyed]);
  if (destroyed) return null;
  let siblings = Math.min(3, Math.max(0, Math.floor(siblingCount) || 0)), boundaries = Math.min(2, Math.max(0, Math.floor(boundaryCount) || 0));
  let pages = paginationPages(current, count, siblings, boundaries);
  const fits = () => pages.reduce<number>((width, page) => width + (page === "gap" ? 24 : windowSize.itemWidth), Math.max(0, pages.length - 1) * 4) <= windowSize.width;
  while (!fits() && (boundaries || siblings)) { if (boundaries) boundaries--; else siblings--; pages = paginationPages(current, count, siblings, boundaries); }
  const arrow = (direction: "previous" | "next", end = false) => {
    const previous = direction === "previous", target = previous ? (end ? 1 : current - 1) : (end ? count : current + 1);
    const name = previous ? (end ? (fa ? "صفحه اول" : "First page") : (fa ? "صفحه قبل" : "Previous page")) : (end ? (fa ? "صفحه آخر" : "Last page") : (fa ? "صفحه بعد" : "Next page"));
    const left = previous !== (dir === "rtl");
    return <IconButton variant="ghost" size={size} label={name} title={name} icon={end ? (left ? "first_page" : "last_page") : (left ? "arrow-left" : "arrow-right")} disabled={blocked || (previous ? current === 1 : current === count)} onClick={event => model.select(target, event.nativeEvent)} />;
  };
  return <nav {...native} ref={root} hidden={native.hidden || (hideWhenSinglePage && count === 1)} aria-label={ariaLabel ?? label ?? (fa ? "صفحه‌بندی" : "Pagination")} aria-disabled={blocked || undefined} className={cx("mf-pagination", className)}
    onKeyDown={event => { native.onKeyDown?.(event); if (event.defaultPrevented) return; const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>("button:not(:disabled)")), index = buttons.indexOf(event.target as HTMLButtonElement); if (index < 0) return; const step = event.key === (dir === "rtl" ? "ArrowLeft" : "ArrowRight") ? 1 : event.key === (dir === "rtl" ? "ArrowRight" : "ArrowLeft") ? -1 : 0; const next = event.key === "Home" ? 0 : event.key === "End" ? buttons.length - 1 : step ? (index + step + buttons.length) % buttons.length : -1; if (next >= 0) { event.preventDefault(); buttons[next].focus(); } }}>
    {showFirstLast && arrow("previous", true)}{arrow("previous")}
    <DestinationSelection value={String(current)} className="mf-pagination-items">{displayed => pages.map((page, index) => page === "gap" ? <span key={`gap-${index}`} className="mf-pagination-gap" aria-hidden="true">…</span> :
      <button key={page} type="button" className="mf-page-button mf-nav-item" data-id={String(page)} disabled={blocked} aria-current={current === page ? "page" : undefined} data-preview={displayed === String(page) || undefined} aria-label={`${fa ? "صفحه" : "Page"} ${page.toLocaleString(locale)}`} onClick={event => model.select(page, event.nativeEvent)}><span>{page.toLocaleString(locale)}</span></button>)}</DestinationSelection>
    {arrow("next")}{showFirstLast && arrow("next", true)}
  </nav>;
});
