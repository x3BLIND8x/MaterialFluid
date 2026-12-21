import { motionTransition } from "./bounded-motion";
import {
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from "react";
import {
  animate,
  useMotionValue,
  useTransform,
  type MotionStyle,
} from "motion/react";

/** Floating surfaces follow a Button's layout box, independently of its centered press scale. */
export function getButtonRestingRect(element: HTMLElement): DOMRect {
  const rect = element.getBoundingClientRect();
  if (!element.classList.contains("mf-button")) return rect;
  const transform = element.ownerDocument.defaultView?.getComputedStyle(element).transform;
  if (!transform || transform === "none") return rect;
  const matrix = new DOMMatrixReadOnly(transform);
  // Button press uses a positive centered scale; preserve unrelated transforms.
  if (matrix.b !== 0 || matrix.c !== 0 || matrix.a <= 0 || matrix.d <= 0) return rect;
  const width = rect.width / matrix.a, height = rect.height / matrix.d;
  return new DOMRect(rect.x + (rect.width - width) / 2, rect.y + (rect.height - height) / 2, width, height);
}

/** Animate the layout box itself so adjacent content participates in the spring. */
export function useButtonGeometry(
  node: RefObject<HTMLButtonElement | null>,
  {
    expressive,
    enabled = true,
    stiffness = 460,
    damping = 40,
    mass = 1,
    className,
    style,
    size,
  }: {
    expressive: boolean;
    enabled?: boolean;
    stiffness?: number;
    damping?: number;
    mass?: number;
    className?: string;
    style?: CSSProperties;
    size: string;
  },
) {
  // Reduced motion uses native CSS layout; no intrinsic animation probe.
  const active = enabled && expressive;
  const width = useMotionValue(0),
    height = useMotionValue(0);
  const paddingTop = useMotionValue(0),
    paddingBottom = useMotionValue(0);
  const paddingLeft = useMotionValue(0),
    paddingRight = useMotionValue(0);
  const fontSize = useMotionValue(0),
    lineHeight = useMotionValue(0),
    gap = useMotionValue(0);
  const iconSize = useMotionValue(0);
  const contentWidth = useMotionValue(0);
  const radius = useMotionValue(0);
  const values = useMemo(
    () => ({
      width,
      height,
      paddingTop,
      paddingBottom,
      paddingLeft,
      paddingRight,
      fontSize,
      lineHeight,
      gap,
      iconSize,
      contentWidth,
      radius,
    }),
    [
      width,
      height,
      paddingTop,
      paddingBottom,
      paddingLeft,
      paddingRight,
      fontSize,
      lineHeight,
      gap,
      iconSize,
      contentWidth,
      radius,
    ],
  );
  const lineHeightStyle = useTransform(lineHeight, (value) => `${value}px`);
  const iconStyle = useTransform(iconSize, (value) => `${value}px`);
  const contentWidthStyle = useTransform(contentWidth, (value) => `${value}px`);
  const [ready, setReady] = useState(false);
  const [contentWraps, setContentWraps] = useState(false);
  const initialized = useRef(false);
  const goals = useRef<string>("");
  const animations = useRef<ReturnType<typeof animate>[]>([]);
  const animationFrame = useRef(0);
  const measure = useCallback(() => {
    const button = node.current;
    if (!active || !button?.parentElement) return;
    // Hidden overlays have no layout, including ordinary [hidden] containers.
    // Their first visible measurement is initialization, not a resize from zero.
    const dialog = button.closest("dialog");
    if (!button.getClientRects().length || (dialog && !dialog.open && !(typeof dialog.showPopover === "function" && dialog.matches(":popover-open")))) {
      initialized.current = false;
      return;
    }
    // Measure authored CSS without the inline geometry currently being animated.
    // The clone is inert, invisible and removed synchronously before paint.
    const probe = button.cloneNode(true) as HTMLButtonElement;
    probe.removeAttribute("id");
    probe.removeAttribute("data-mf-sized");
    probe.inert = true;
    for (const key of [
      ...Object.keys(values).filter((key) => key !== "iconSize" && key !== "contentWidth" && key !== "radius"),
      "minHeight",
    ]) {
      const cssKey = key.replace(
        /[A-Z]/g,
        (letter) => `-${letter.toLowerCase()}`,
      );
      probe.style.removeProperty(cssKey);
      const authored = style?.[key as keyof CSSProperties];
      if (authored !== undefined)
        probe.style.setProperty(
          cssKey,
          typeof authored === "number" && key !== "lineHeight"
            ? `${authored}px`
            : String(authored),
        );
    }
    // Measure a numeric radius supplied by the caller independently of the live press transform.
    const authoredRadius = typeof style?.borderRadius === 'number' ? style.borderRadius : undefined;
    probe.style.removeProperty("--mf-button-icon-size");
    for(const reveal of probe.querySelectorAll<HTMLElement>("[data-mf-reveal-open]"))reveal.style.width=reveal.dataset.mfRevealOpen==="true"?"max-content":"0px";
    const position = button.style.position;
    const authoredPosition = getComputedStyle(button).position;
    Object.assign(probe.style, {
      position: authoredPosition,
      visibility: "hidden",
      pointerEvents: "none",
      transform: "none",
      transition: "none",
      animation: "none",
    });
    // The clone has no outer press transform; remove its content compensation too.
    const content = probe.querySelector<HTMLElement>(":scope > .mf-button-content");
    if (content) {
      content.style.transform = "none";
      // Measure real wrapping, independent of the live single-line guard.
      content.style.whiteSpace = "inherit";
    }
    // Replace our layout participation for this synchronous probe. Unlike an
    // absolute clone, this preserves flex/grid sizing and percentage constraints.
    // The real button stays connected and focusable throughout.
    button.style.position = "absolute";
    button.parentElement.insertBefore(probe, button);
    const css = getComputedStyle(probe);
    const next = Object.fromEntries(
      Object.keys(values).map((key) => [
        key,
        key === "radius"
          ? Math.min(authoredRadius ?? (probe.classList.contains("mf-icon-button") ? Infinity : parseFloat(css.getPropertyValue("--mf-ui-radius")) || 24), parseFloat(css.width) / 2, parseFloat(css.height) / 2)
          : key === "contentWidth"
          ? (content?.getBoundingClientRect().width ?? 0) + .5
          : key === "iconSize"
          ? ((probe.querySelector(":scope > .mf-button-content > :is(.mf-action-icon, .mf-button-loader, .mf-animated-icon, .mf-icon-swap)") ?? probe.querySelector(".mf-animated-icon"))?.getBoundingClientRect()
              .width ?? 0)
          : parseFloat(css[key as keyof CSSStyleDeclaration] as string) || 0,
      ]),
    ) as Record<keyof typeof values, number>;
    const contentLineHeight = content ? parseFloat(getComputedStyle(content).lineHeight) : 0;
    const wraps = !!content && contentLineHeight > 0 && content.getBoundingClientRect().height > contentLineHeight * 1.5;
    setContentWraps(wraps);
    probe.remove();
    button.style.position = position;
    const signature = JSON.stringify([next, expressive]);
    if (goals.current === signature) return;
    goals.current = signature;
    animations.current.forEach((animation) => animation.stop());
    cancelAnimationFrame(animationFrame.current);
    const shouldAnimate = initialized.current && expressive;
    const start = () => { animations.current = (Object.keys(values) as (keyof typeof values)[]).map(
      (key) => {
        if (!shouldAnimate) values[key].jump(next[key]);
        return animate(
          values[key],
          next[key],
          shouldAnimate
            ? key === "fontSize" || key === "lineHeight" || key === "contentWidth" || key === "gap" || key === "iconSize"
              ? { type: "tween", duration: .24, ease: "easeOut" }
              : { ...motionTransition("spatial"), startTime: performance.now() }
            : { duration: 0 },
        );
      },
    ); };
    // Begin after the owner's synchronous render/measure work, so its cost does
    // not consume the first half of the resize before the browser can paint.
    if (shouldAnimate) animationFrame.current = requestAnimationFrame(start);
    else start();
    initialized.current = true;
    setReady(true);
  }, [node, values, style, expressive, stiffness, damping, mass, active]);
  useLayoutEffect(() => {
    if (active) return;
    animations.current.forEach(animation => animation.stop());
    cancelAnimationFrame(animationFrame.current);
    goals.current = "";
    initialized.current = false;
  }, [active]);
  useLayoutEffect(() => {
    if (!active) return;
    let cancelled = false;
    let frame = 0;
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(() => { frame = 0; if (!cancelled) measure(); });
    };
    const button = node.current;
    const contentObserver =
      button && typeof MutationObserver !== "undefined"
        ? new MutationObserver(records => {
          const decorative = (target: Node) => target instanceof Element && !!target.closest(".mf-button-ripple");
          if (records.some(record => !decorative(record.target) && (record.type !== "childList" || [...record.addedNodes, ...record.removedNodes].some(target => !decorative(target))))) schedule();
        })
        : undefined;
    contentObserver?.observe(button!, {
      attributes: true,
      attributeFilter: ["aria-pressed", "data-expand-on-select", "data-mf-reveal-open", "data-fab-menu-close"],
      childList: true,
      characterData: true,
      subtree: true,
    });
    // Embedded actions inherit field metrics even when their own size stays sm.
    const ancestorObserver = typeof MutationObserver !== "undefined"
      ? new MutationObserver(schedule) : undefined;
    for (let ancestor = button?.parentElement; ancestor; ancestor = ancestor.parentElement) {
      ancestorObserver?.observe(ancestor, { attributes: true, attributeFilter: ancestor.classList.contains("mf-root") ? ["class", "style", "open", "hidden", "popover"] : ["class", "open", "hidden", "popover"] });
      if (ancestor.classList.contains("mf-root")) break;
    }
    // rem-based typography can change without resizing the containing block.
    // Observe only the document root; observing button styles would feed the animation back into measurement.
    const rootObserver = typeof MutationObserver !== "undefined" ? new MutationObserver(schedule) : undefined;
    if (button?.ownerDocument.documentElement) rootObserver?.observe(button.ownerDocument.documentElement, { attributes: true, attributeFilter: ["class", "style"] });
    const fonts = button?.ownerDocument.fonts;
    fonts?.addEventListener("loadingdone", schedule);
    measure();
    // Observe the containing block, never our animated box (which would loop).
    let container = button?.parentElement;
    while (container && getComputedStyle(container).display.startsWith("inline") && container.parentElement) container = container.parentElement;
    let containerWidth = -1;
    const containerObserver = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(entries => {
      const next = entries[0]?.contentRect.width;
      if (next !== undefined && Math.abs(next - containerWidth) > .5) { containerWidth = next; schedule(); }
    });
    if (container) containerObserver?.observe(container);
    window.addEventListener("resize", schedule);
    void document.fonts?.ready.then(() => {
      if (!cancelled) measure();
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      contentObserver?.disconnect();
      ancestorObserver?.disconnect();
      rootObserver?.disconnect();
      fonts?.removeEventListener("loadingdone", schedule);
      containerObserver?.disconnect();
      window.removeEventListener("resize", schedule);
    };
    // Actual text/artwork mutations are observed above. React element identities
    // change on parent renders even when their DOM and geometry stay identical.
  }, [measure, className, size, active]);
  useLayoutEffect(
    () => () => { cancelAnimationFrame(animationFrame.current); animations.current.forEach((animation) => animation.stop()); },
    [],
  );
  return {
    ready: active && ready,
    radius,
    style: active && ready
      ? ({
          ...values,
          // Preserve externally authored widths instead of replacing %/calc with pixels.
          ...(style?.width !== undefined ? {width: style.width} : {}),
          radius: undefined,
          iconSize: undefined,
          contentWidth: undefined,
          "--mf-button-content-width": contentWidthStyle,
          "--mf-button-content-white-space": contentWraps ? "normal" : "nowrap",
          lineHeight: lineHeightStyle,
          "--mf-button-icon-size": iconStyle,
          minHeight: 0,
        } as MotionStyle)
      : {},
  };
}
