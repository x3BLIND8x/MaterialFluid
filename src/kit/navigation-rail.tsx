import { DestinationSelection } from "./destination-selection";
import { Children, Fragment, forwardRef, isValidElement, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type HTMLAttributes, type ReactNode } from "react";
import { motion, useMotionValue, useTransform } from "motion/react";
import { useAppearanceProps, useSizePolicy, type AppearanceProps } from "./appearance";
import { useMaterialFluid } from "./provider";
import { IconButton } from "./controls";
import { AnimatedIcon, type IconName } from "./icons";
import { SelectionIcon } from "./selection-icon";
import { IconSwap } from "./icon-swap";
import { ButtonRipple } from "./button-ripple";
import { useButtonPressAnimation } from "./button-press";
import { boundedMotionCurve } from "./bounded-motion";
import { lockPickerModal } from "./picker-modal";
import { RailHeaderCompactContext } from "./internal-motion";
import { cx, setRef } from "./utils";
import { localizeDigits } from "./numerals";
import { NavigationRailModel, nextRailDestination, railBadge, railExpandedWidth, railClass, type NavigationRailBadge, type NavigationRailEvents, type NavigationRailItemConfig, type NavigationRailLayout, type NavigationRailListeners, type NavigationRailSelectEvent } from "./navigation-rail-state";
import "./navigation-rail.css";
import './navigation-modal-motion.css';
export type { NavigationRailBadge, NavigationRailEvents, NavigationRailItemConfig, NavigationRailLayout, NavigationRailListeners, NavigationRailSelectEvent } from "./navigation-rail-state";

export interface NavigationRailItemProps extends Omit<NavigationRailItemConfig, "id" | "label"> {
  value: string;
  label?: ReactNode;
  children?: ReactNode;
}
/** Declarative destination; rendering and lifecycle belong to NavigationRail. */
export function NavigationRailItem(_props: NavigationRailItemProps) { return null; }
type LegacyRailItem = Omit<NavigationRailItemConfig, "id"> & { value: string; id?: string };
export interface NavigationRailProps extends Omit<HTMLAttributes<HTMLElement>, "defaultValue" | "onChange" | "onSelect">, AppearanceProps {
  items?: readonly (NavigationRailItemConfig | LegacyRailItem)[];
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string) => void;
  onChange?: (event: { detail: { value: string | null } }) => void;
  label?: string;
  ariaLabel?: string;
  selectionId?: string;
  expanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  layout?: NavigationRailLayout;
  hideWhenCollapsed?: boolean;
  expandedWidth?: number;
  showToggle?: boolean;
  expandLabel?: string;
  collapseLabel?: string;
  expandIcon?: ReactNode;
  collapseIcon?: ReactNode;
  header?: ReactNode;
  onSelect?: (event: NavigationRailSelectEvent) => void;
  onExpand?: (event: { expanded: true }) => void;
  onCollapse?: (event: { expanded: false }) => void;
  on?: NavigationRailListeners;
}
export interface NavigationRailMethods {
  readonly element: HTMLElement;
  readonly dialogElement: HTMLDialogElement | null;
  expand(): NavigationRailHandle;
  collapse(): NavigationRailHandle;
  toggle(): NavigationRailHandle;
  isExpanded(): boolean;
  setActive(id: string | null): NavigationRailHandle;
  getActive(): string | null;
  getValue(): string | null;
  setItems(items: readonly NavigationRailItemConfig[]): NavigationRailHandle;
  getItems(): NavigationRailItemConfig[];
  setBadge(id: string, badge?: NavigationRailBadge, label?: string): NavigationRailHandle;
  getClass(part: string): string;
  on<K extends keyof NavigationRailEvents>(event: K, handler: (event: NavigationRailEvents[K]) => void): NavigationRailHandle;
  off<K extends keyof NavigationRailEvents>(event: K, handler: (event: NavigationRailEvents[K]) => void): NavigationRailHandle;
  destroy(): void;
  lifecycle: { destroy(): void };
}
export type NavigationRailHandle = HTMLElement & NavigationRailMethods;
function declarations(children: ReactNode): NavigationRailItemConfig[] {
  return Children.toArray(children).flatMap(child => {
    if (!isValidElement(child)) return [];
    if (child.type === Fragment) return declarations((child.props as { children: ReactNode }).children);
    if (child.type !== NavigationRailItem) return [];
    const { value, label, children: text, ...rest } = child.props as NavigationRailItemProps;
    return [{ ...rest, id: value, label: label ?? text }];
  });
}
function artwork(icon: ReactNode) { return typeof icon === "string" ? icon ? <AnimatedIcon name={icon as IconName} /> : null : icon; }
function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  return isValidElement(node) ? textOf((node.props as { children?: ReactNode }).children) : "";
}
export function RailDestination({ item, model, expanded, animated, badgeText=false, sharedSelection=false }: { item: NavigationRailItemConfig; model: {select(id:string,event:MouseEvent):unknown}; expanded: boolean; animated: boolean; badgeText?:boolean; sharedSelection?:boolean }) {
  const { buttonMotion, locale } = useMaterialFluid();
  const scale = useMotionValue(1), frame = useRef<HTMLSpanElement>(null);
  const { press, release } = useButtonPressAnimation(scale, animated, { scale: 1 - buttonMotion.pressDepth / 100 });
  const radius = useTransform(scale, value => `calc(var(--mf-ui-radius,24px) * ${Math.max(.3, 1 - Math.max(0, 1 - value) * buttonMotion.radiusDepthRatio)})`);
  const silhouette = useTransform(scale, value => Math.min(1, value));
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number; diameter: number; released: boolean }[]>([]);
  const sequence = useRef(0);
  const end = () => { release(); setRipples(old => old.map(ripple => ({ ...ripple, released: true }))); };
  useEffect(() => {
    window.addEventListener("pointerup", end); window.addEventListener("pointercancel", end);
    return () => { window.removeEventListener("pointerup", end); window.removeEventListener("pointercancel", end); };
  });
  const start = (clientX?: number, clientY?: number) => {
    if (item.disabled || sharedSelection) return;
    press(); const node = frame.current; if (!node) return;
    const rect = node.getBoundingClientRect(), x = clientX === undefined ? rect.width / 2 : (clientX - rect.left) * node.offsetWidth / rect.width;
    const y = clientY === undefined ? rect.height / 2 : (clientY - rect.top) * node.offsetHeight / rect.height;
    setRipples(old => [...old, { id: ++sequence.current, x, y, diameter: 2 * Math.hypot(Math.max(x, node.offsetWidth - x), Math.max(y, node.offsetHeight - y)), released: false }]);
  };
  const badge = badgeText&&typeof item.badge==='string'?{visible:!!item.badge,dot:false,text:item.badge}:railBadge(item.badge), label = textOf(item.label), badgeName = item.badgeLabel || (badge.dot ? locale === "fa" ? "اعلان جدید" : "New notification" : localizeDigits(badge.text, locale));
  const selected = !!item.active, selectedIcon = item.selectedIcon ?? item.activeIcon;
  const content = <>
    {sharedSelection && <span className="mf-rail-hover" aria-hidden="true"/>}
    {!sharedSelection && <motion.span ref={frame} className="mf-rail-indicator" data-mf-ripple-frame="" aria-hidden="true" style={{ scale: silhouette, borderRadius: radius }}>
      <span className="mf-rail-indicator-fill" />
      {ripples.map(ripple => <ButtonRipple key={ripple.id} {...ripple} animated={animated} onProgress={() => {}} onFinished={() => setRipples(old => old.filter(value => value.id !== ripple.id))} />)}
    </motion.span>}
    <span className="mf-rail-icon" aria-hidden="true">{selectedIcon ? <IconSwap identity={selected ? "on" : "off"} size={24}>{artwork(selected ? selectedIcon : item.icon)}</IconSwap> : typeof item.icon === "string" && item.icon ? <SelectionIcon name={item.icon as IconName} selected={selected} style={{ width: 24, height: 24 }} /> : item.icon}</span>
    <span className="mf-rail-label">{item.label}</span>
    {badge.visible && <span className={cx("mf-rail-badge", badge.dot && "mf-rail-badge--dot")} aria-hidden="true">{localizeDigits(badge.text, locale)}</span>}
  </>;
  const shared: HTMLAttributes<HTMLElement> & { "data-id": string; "data-expanded": boolean } = {
    className: cx("mf-rail-item", item.className), "data-id": item.id, "data-expanded": expanded,
    "aria-current": selected ? "page" : undefined, "aria-label": label ? `${label}${badge.visible ? `, ${badgeName}` : ""}` : undefined,
    "aria-disabled": item.disabled || undefined,
    onClick: event => model.select(item.id, event.nativeEvent),
    onPointerDown: event => { if (event.button === 0) start(event.clientX, event.clientY); },
    onPointerLeave: end, onBlur: end,
    onKeyDown: event => { if (!event.repeat && (event.key === "Enter" || event.key === " ") && (!item.href || event.key === "Enter")) start(); },
    onKeyUp: event => { if (event.key === "Enter" || event.key === " ") end(); },
  };
  return item.href ? <a {...shared} href={item.disabled || /^\s*(?:javascript|vbscript|data):/i.test(item.href) ? undefined : item.href} role={item.disabled ? "link" : undefined} tabIndex={item.disabled ? -1 : undefined}>{content}</a>
    : <button {...shared} type="button" disabled={item.disabled}>{content}</button>;
}

export const NavigationRail = forwardRef<HTMLElement | NavigationRailHandle, NavigationRailProps>(function NavigationRail(rawProps, forwardedRef) {
  const { items: supplied, children, value, defaultValue, onValueChange: _onValueChange, onChange: _onChange, label, ariaLabel, selectionId: _selectionId, expanded: controlledExpanded, defaultExpanded = false, onExpandedChange: _onExpandedChange, layout = "standard", hideWhenCollapsed = false, expandedWidth, showToggle, expandLabel, collapseLabel, expandIcon = "menu", collapseIcon = "menu_open", header, onSelect: _onSelect, onExpand: _onExpand, onCollapse: _onCollapse, on: _on, className, ...native } = useAppearanceProps(useSizePolicy("navigation-rail",rawProps));
  const context = useMaterialFluid(), animated = context.motion === "expressive" && !context.reducedMotion;
  const legacy = !!supplied?.some(item => "value" in item && !item.id);
  const items = useMemo(() => supplied ? supplied.map(item => ({ ...item, id: item.id ?? (item as LegacyRailItem).value })) : declarations(children), [supplied, children]);
  const [model] = useState(() => {
    const initial = new NavigationRailModel(items, controlledExpanded ?? defaultExpanded);
    const selected = value !== undefined ? value : defaultValue !== undefined ? defaultValue : legacy ? items[0]?.id ?? null : undefined;
    if (selected !== undefined) initial.setActive(selected); return initial;
  });
  useSyncExternalStore(model.subscribe, model.getVersion, model.getVersion);
  const root = useRef<NavigationRailHandle>(null), list = useRef<HTMLDivElement>(null), opener = useRef<HTMLElement | null>(null), syncModal = useRef<(() => void) | null>(null), id = useId();
  const [destroyed, setDestroyed] = useState(false), destroying = useRef(false), latest = useRef(rawProps); latest.current = rawProps;
  const currentExpanded = model.isExpanded(), destinations = model.getItems();
  const [modalClosing, setModalClosing] = useState(false);
  const displayExpanded = layout === "modal" || currentExpanded;
  const previousExpanded = useRef(currentExpanded), [switching, setSwitching] = useState(false);
  useLayoutEffect(() => {
    if (layout === "modal" || previousExpanded.current === currentExpanded || !animated) { previousExpanded.current = currentExpanded; setSwitching(false); return; }
    previousExpanded.current = currentExpanded; setSwitching(true);
    const timer = setTimeout(() => setSwitching(false), boundedMotionCurve("spatial").duration); return () => clearTimeout(timer);
  }, [currentExpanded, animated, layout]);
  const previousItems = useRef(items), restoreDestinationFocus = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (previousItems.current === items) return;
    const focused = document.activeElement as HTMLElement | null;
    if (focused && list.current?.contains(focused)) restoreDestinationFocus.current = focused.closest<HTMLElement>("[data-id]")?.dataset.id ?? null;
    const current = model.getActive();
    model.setItems(items.map(item => ({ ...item, active: value !== undefined ? item.id === value : item.id === current })));
    previousItems.current = items;
  }, [model, items, value]);
  useLayoutEffect(() => { if (value !== undefined) model.setActive(value); });
  useLayoutEffect(() => { if (controlledExpanded !== undefined) model.setExpanded(controlledExpanded); });
  useLayoutEffect(() => {
    const select = (event: NavigationRailSelectEvent) => { latest.current.onValueChange?.(event.value); latest.current.onChange?.({ detail: { value: event.value } }); latest.current.onSelect?.(event); latest.current.on?.select?.(event); };
    const expand = (event: { expanded: true }) => { latest.current.onExpandedChange?.(true); latest.current.onExpand?.(event); latest.current.on?.expand?.(event); };
    const collapse = (event: { expanded: false }) => { latest.current.onExpandedChange?.(false); latest.current.onCollapse?.(event); latest.current.on?.collapse?.(event); };
    model.on("select", select).on("expand", expand).on("collapse", collapse);
    return () => { model.off("select", select).off("expand", expand).off("collapse", collapse); };
  }, [model]);
  useLayoutEffect(() => {
    const node = root.current; if (!node || destroyed) return;
    const notifySelection = () => { const next = model.getActive(); if (next !== null) latest.current.onValueChange?.(next); latest.current.onChange?.({ detail: { value: next } }); };
    const destroy = () => { if (destroying.current) return; destroying.current = true; model.destroy(); if (node instanceof HTMLDialogElement && node.open) node.close(); setDestroyed(true); setRef(forwardedRef, null); };
    const methods: NavigationRailMethods = {
      element: node, dialogElement: layout === "modal" ? node as unknown as HTMLDialogElement : null,
      expand: () => { model.expand(); return node; }, collapse: () => { model.collapse(); return node; }, toggle: () => { model.toggle(); return node; }, isExpanded: () => model.isExpanded(),
      setActive: value => { const previous = model.getActive(); model.setActive(value); if (previous !== model.getActive()) notifySelection(); return node; }, getActive: () => model.getActive(), getValue: () => model.getValue(),
      setItems: items => {
        const focused = document.activeElement as HTMLElement | null;
        if (focused && list.current?.contains(focused)) restoreDestinationFocus.current = focused.closest<HTMLElement>("[data-id]")?.dataset.id ?? null;
        const before = model.getActive(); model.setItems(items); if (before !== model.getActive()) notifySelection(); return node;
      }, getItems: () => model.getItems(), setBadge: (id, badge, label) => { model.setBadge(id, badge, label); return node; },
      getClass: railClass, on: (name, handler) => { model.on(name, handler); return node; }, off: (name, handler) => { model.off(name, handler); return node; }, destroy, lifecycle: { destroy },
    };
    Object.assign(node, methods); setRef(forwardedRef, node); return () => setRef(forwardedRef, null);
  }, [model, forwardedRef, layout, destroyed]);
  useLayoutEffect(() => {
    const node = root.current; if (!node || destroyed || layout !== "modal") return;
    const dialog = node as unknown as HTMLDialogElement;
    let unlock: (() => void) | undefined, wasOpen = false;
    let closeTimer: ReturnType<typeof setTimeout> | undefined;
    const releaseModal = () => {
      unlock?.(); unlock = undefined;
      if (wasOpen && opener.current?.isConnected) opener.current.focus(); wasOpen = false;
    };
    const finishClose = () => {
      closeTimer = undefined;
      if (dialog.open) dialog.close();
      if (dialog.matches(':popover-open')) dialog.hidePopover();
      releaseModal(); setModalClosing(false);
    };
    const sync = () => {
      if (model.isExpanded() && dialog.isConnected) {
        clearTimeout(closeTimer); closeTimer = undefined; setModalClosing(false);
        if (dialog.matches(':popover-open')) dialog.hidePopover();
        dialog.inert = false; dialog.removeAttribute('aria-hidden');
        if (!dialog.matches(":modal")) { if (dialog.open) dialog.close(); opener.current = document.activeElement as HTMLElement; dialog.showModal(); }
        if (!unlock) unlock = lockPickerModal(dialog.ownerDocument); wasOpen = true;
      } else if (dialog.open && animated && typeof dialog.showPopover === 'function') {
        // Keep the actual artwork in the top layer while releasing native modal inertness.
        setModalClosing(true); dialog.inert = true; dialog.setAttribute('aria-hidden','true');
        dialog.close(); releaseModal(); dialog.showPopover();
        closeTimer = setTimeout(finishClose, boundedMotionCurve("spatial").duration);
      } else if (!dialog.matches(':popover-open') || closeTimer === undefined) finishClose();
    };
    const cancel = (event: Event) => { event.preventDefault(); model.collapse(); };
    const close = () => { if (!destroying.current && !dialog.open && model.isExpanded()) model.collapse(); };
    dialog.addEventListener("cancel", cancel); dialog.addEventListener("close", close);
    const unsubscribe = model.subscribe(sync); syncModal.current = sync; sync();
    return () => { clearTimeout(closeTimer); syncModal.current = null; unsubscribe(); dialog.removeEventListener("cancel", cancel); dialog.removeEventListener("close", close); if (dialog.open) dialog.close(); if (dialog.matches(':popover-open')) dialog.hidePopover(); unlock?.(); if (wasOpen && opener.current?.isConnected) opener.current.focus(); };
  }, [model, layout, destroyed, animated]);
  useLayoutEffect(() => { syncModal.current?.(); });
  useEffect(() => () => { queueMicrotask(() => { if (!root.current?.isConnected) model.destroy(); }); }, [model]);
  useLayoutEffect(() => {
    if (!restoreDestinationFocus.current) return;
    const enabled = [...(list.current?.querySelectorAll<HTMLElement>('[data-id]:not([aria-disabled="true"])') ?? [])];
    (enabled.find(node => node.dataset.id === restoreDestinationFocus.current) ?? enabled[0] ?? root.current?.querySelector<HTMLElement>("button"))?.focus();
    restoreDestinationFocus.current = null;
  }, [destinations]);
  if (destroyed) return null;
  const resize = boundedMotionCurve("spatial"), popup = boundedMotionCurve("spatial");
  const hidden = !currentExpanded && hideWhenCollapsed && layout !== "modal", visibleToggle = showToggle ?? !legacy;
  const shared: HTMLAttributes<HTMLElement> & { "data-expanded": boolean; "data-motion": boolean; "data-layout": string; "data-switching": boolean; "data-closing": boolean } = {
    ...native, className: cx("mf-rail", className), "aria-label": ariaLabel ?? label ?? (context.locale === "fa" ? "پیمایش اصلی" : "Primary navigation"), "data-expanded": displayExpanded, "data-motion": animated, "data-layout": layout, "data-switching": layout !== "modal" && switching, "data-closing": layout === "modal" && modalClosing,
    inert: hidden || (layout === "modal" && modalClosing) || undefined, "aria-hidden": hidden || (layout === "modal" && modalClosing) || undefined, style: { ...native.style, "--mf-rail-width": `${railExpandedWidth(expandedWidth)}px`, "--mf-rail-duration": animated ? `${resize.duration}ms` : "0ms", "--mf-rail-easing": resize.easing, "--mf-rail-modal-duration": animated ? `${popup.duration}ms` : "0ms", "--mf-rail-modal-easing": popup.easing } as CSSProperties,
    onKeyDown: event => {
      native.onKeyDown?.(event); if (event.defaultPrevented) return;
      const target = (event.target as HTMLElement).closest<HTMLElement>("[data-id]");
      if (target && list.current?.contains(target) && !event.altKey && !event.ctrlKey && !event.metaKey) { const next = nextRailDestination(destinations, target.dataset.id!, event.key); if (next) { event.preventDefault(); [...list.current.querySelectorAll<HTMLElement>("[data-id]")].find(node => node.dataset.id === next)?.focus(); } }
      if (layout === "modal" && event.key === "Tab") {
        const focusable = [...event.currentTarget.querySelectorAll<HTMLElement>('button,a[href],input,select,textarea,[tabindex]')].filter(node => node.tabIndex >= 0 && !node.matches(':disabled,[aria-disabled="true"]') && node.getClientRects().length);
        const first = focusable[0], last = focusable.at(-1);
        if (event.shiftKey && (document.activeElement === first || document.activeElement === root.current)) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && (document.activeElement === last || document.activeElement === root.current)) { event.preventDefault(); first?.focus(); }
      }
    },
    onClick: event => { native.onClick?.(event); if (layout === "modal" && !event.defaultPrevented && event.target === event.currentTarget) { const rect = event.currentTarget.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) model.collapse(); } },
  };
  const body = <>
    {(visibleToggle || header) && <div className="mf-rail-header">{visibleToggle && <IconButton className="mf-rail-toggle" variant="ghost" label={displayExpanded ? collapseLabel ?? (context.locale === "fa" ? "بستن پیمایش" : "Collapse navigation") : expandLabel ?? (context.locale === "fa" ? "گسترش پیمایش" : "Expand navigation")} aria-expanded={displayExpanded} aria-controls={`${id}-items`} onClick={() => model.toggle()}>{artwork(displayExpanded ? collapseIcon : expandIcon)}</IconButton>}<RailHeaderCompactContext.Provider value={!displayExpanded}>{header}</RailHeaderCompactContext.Provider></div>}
    <DestinationSelection listRef={list} id={`${id}-items`} className="mf-rail-items" selectionClassName="mf-rail-selection" value={model.getActive()} orientation="vertical" compact={!displayExpanded} inset={displayExpanded?12:0} transitionDelay={animated && switching && displayExpanded ? .14 : 0}>{displayed=>destinations.map(item => <RailDestination key={item.id} item={{...item,active:item.id===displayed}} model={model} expanded={displayExpanded} animated={animated} sharedSelection />)}</DestinationSelection>
  </>;
  return layout === "modal" ? <dialog {...shared} popover="manual" ref={root as React.Ref<HTMLDialogElement>}>{body}</dialog> : <nav {...shared} hidden={hidden} ref={root}>{body}</nav>;
});
