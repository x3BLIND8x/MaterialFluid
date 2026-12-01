import { useLayoutEffect, useRef, useState, type ReactNode, type Ref } from "react";
import { AnimatePresence, motion, useMotionValue, useTransform } from "motion/react";
import { useMaterialFluid } from "./provider";
import { useButtonPressAnimation } from "./button-press";
import { selectionTransition } from "./selection-motion";
import { cx, setRef } from "./utils";
import "./destination-selection.css";

/** Shared travelling selection and press silhouette for destination controls. */
export function DestinationSelection({ value, children, className, selectionClassName, id, listRef, orientation = "horizontal", compact = false, inset = 0, transitionDelay = 0 }: {
  value: string | null; children: (displayed: string | null) => ReactNode; className: string; id?: string;
  listRef?: Ref<HTMLDivElement>; orientation?: "horizontal" | "vertical"; compact?: boolean; inset?: number; selectionClassName?: string; transitionDelay?: number;
}) {
  const group = useRef<HTMLDivElement>(null);
  const { motion: mode, reducedMotion, buttonMotion } = useMaterialFluid();
  const animated = mode === "expressive" && !reducedMotion;
  const [preview, setPreview] = useState<string | null>(null);
  const displayed = preview ?? value;
  const [bounds, setBounds] = useState<{ x: number; y: number; width: number; height: number } | null>(null);
  const pressValue = useMotionValue(1), restRadius = useMotionValue(999);
  const scale = useTransform(pressValue, value => Math.min(1, value));
  const radius = useTransform(() => {
    const rest = restRadius.get(), depth = Math.max(0, Math.min(1, (1 - pressValue.get()) * buttonMotion.radiusDepthRatio));
    return `${Math.max(Math.min(6, rest), rest * (1 - depth))}px`;
  });
  const { press, release } = useButtonPressAnimation(pressValue, animated, {
    scale: 1 - buttonMotion.pressDepth / 100, stiffness: buttonMotion.stiffness, damping: buttonMotion.damping, mass: buttonMotion.mass,
  });
  const pointer = useRef<{ id: number; x: number; y: number } | null>(null), suppressUntil = useRef(0);
  const itemAt = (x: number, y: number) => Array.from(group.current?.querySelectorAll<HTMLElement>("[data-id]") ?? []).find(item => {
    const r = item.getBoundingClientRect();
    return !item.hasAttribute("disabled") && item.getAttribute("aria-disabled") !== "true" && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  });
  const finish = (cancel: boolean, x?: number, y?: number) => {
    const active = pointer.current; if (!active) return;
    pointer.current = null;
    const target = !cancel && x !== undefined && y !== undefined ? itemAt(x, y) : undefined;
    setPreview(null); release();
    if (group.current?.hasPointerCapture(active.id)) group.current.releasePointerCapture(active.id);
    suppressUntil.current = performance.now() + 400;
    if (target) { target.focus({ preventScroll: true }); target.click(); }
  };
  useLayoutEffect(() => {
    const root = group.current; if (!root) return;
    const measure = () => {
      const item = Array.from(root.querySelectorAll<HTMLElement>("[data-id]")).find(item => item.dataset.id === displayed);
      const next = item && item.offsetWidth && item.offsetHeight ? {
        x: item.offsetLeft + (compact ? (item.offsetWidth - 56) / 2 : inset),
        y: item.offsetTop + (compact ? 4 : 0),
        width: compact ? 56 : Math.max(0, item.offsetWidth - inset * 2), height: compact ? 32 : item.offsetHeight,
      } : null;
      setBounds(old => JSON.stringify(old) === JSON.stringify(next) ? old : next);
      if (next) restRadius.set(Math.min(next.width, next.height) / 2);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const resize = new ResizeObserver(measure); resize.observe(root);
    root.querySelectorAll("[data-id]").forEach(item => resize.observe(item));
    const mutations = new MutationObserver(() => { root.querySelectorAll("[data-id]").forEach(item => resize.observe(item)); measure(); });
    mutations.observe(root, { childList: true, subtree: true });
    return () => { resize.disconnect(); mutations.disconnect(); };
  }, [displayed, compact, inset, restRadius]);
  return <div ref={node => { group.current = node; setRef(listRef, node); }} id={id} className={cx("mf-destination-list", className)}
    onPointerDown={event => {
      if (event.defaultPrevented || !event.pointerType || !event.isPrimary || event.button !== 0) return;
      const target = itemAt(event.clientX, event.clientY); if (!target) return;
      press(); if (target.tagName === "A") return;
      pointer.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
      setPreview(target.dataset.id!); event.currentTarget.setPointerCapture(event.pointerId);
    }}
    onPointerMove={event => {
      const active = pointer.current; if (!active || active.id !== event.pointerId) return;
      const along = orientation === "horizontal" ? Math.abs(event.clientX - active.x) : Math.abs(event.clientY - active.y);
      const across = orientation === "horizontal" ? Math.abs(event.clientY - active.y) : Math.abs(event.clientX - active.x);
      if (event.pointerType === "touch" && across > Math.max(8, along)) { finish(true); return; }
      const target = itemAt(event.clientX, event.clientY); if (target) setPreview(target.dataset.id!);
    }}
    onPointerUp={event => { finish(false, event.clientX, event.clientY); release(); }}
    onPointerCancel={() => { finish(true); release(); }} onLostPointerCapture={() => finish(true)}
    onPointerLeave={() => { if (!pointer.current) release(); }}
    onClickCapture={event => { if (event.nativeEvent.isTrusted && event.detail > 0 && performance.now() < suppressUntil.current) { event.preventDefault(); event.stopPropagation(); } }}
    onKeyDown={event => { if (event.key === "Escape") finish(true); if (!event.repeat && (event.key === "Enter" || event.key === " ")) press(); }}
    onKeyUp={event => { if (event.key === "Enter" || event.key === " ") release(); }}
    onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) release(); }}>
    <AnimatePresence initial={false}>{bounds && <motion.span key="selection" className={cx("mf-destination-selection", selectionClassName)} aria-hidden="true" data-transition-delay={transitionDelay || undefined} initial={false}
      animate={{ ...bounds, opacity: 1 }} exit={{ opacity: 0, transition: { duration: animated ? .16 : 0, ease: [.2, 0, 0, 1] } }}
      style={{ borderRadius: radius, scale, transformOrigin: "center" }} transition={animated ? { ...selectionTransition, delay: transitionDelay } : { duration: 0 }} />}</AnimatePresence>
    {children(displayed)}
  </div>;
}
