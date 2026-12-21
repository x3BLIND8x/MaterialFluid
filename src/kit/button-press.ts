import { useCallback, useEffect, useRef, type RefObject } from "react";
import { boundedMotionCurve, motionTransition } from "./bounded-motion";
import { animate, useMotionValue, type MotionValue } from "motion/react";

const pressPeak = Math.max(1, ...boundedMotionCurve("feedback").points.map(([, value]) => value));

function constrainedPressScale(requested: number, element?: HTMLElement | null) {
  const depth = Math.max(0, Math.min(1, 1 - requested));
  if (!element || element.offsetWidth <= 0 || element.offsetHeight <= 0) return 1 - depth;
  const width = element.offsetWidth;
  let allowed = depth;
  const css = element.ownerDocument.defaultView?.getComputedStyle(element);
  const padding = css ? Math.min(parseFloat(css.paddingLeft), parseFloat(css.paddingRight)) : 0;
  // Keep the authored depth until its peak would consume the text inset.
  // Leave a small clearance rather than attenuating every non-square button.
  if (padding > 0) allowed = Math.min(allowed, 2 * Math.max(0, padding - 2) / (width * pressPeak));
  return 1 - allowed;
}

export const QUICK_PRESS_THRESHOLD_MS = 50;
export const QUICK_PRESS_DURATION_MS = 100;

/** Event-driven press motion so rapid down/up pairs cannot be merged by React rendering. */
export function useButtonPressAnimation(
  scale: MotionValue<number>,
  expressive: boolean,
  settings?: { scale?: number; stiffness?: number; damping?: number; mass?: number } | false,
  element?: RefObject<HTMLElement | null>,
) {
  const options = useRef({ expressive, depth: settings ? (settings.scale ?? .94) : .94,
    stiffness: settings ? (settings.stiffness ?? 460) : 460,
    damping: settings ? (settings.damping ?? 12) : 12,
    mass: settings ? (settings.mass ?? 1) : 1 });
  options.current = { expressive, depth: settings ? (settings.scale ?? .94) : .94,
    stiffness: settings ? (settings.stiffness ?? 460) : 460,
    damping: settings ? (settings.damping ?? 12) : 12,
    mass: settings ? (settings.mass ?? 1) : 1 };
  const targetScale = useMotionValue(options.current.depth);
  const animation = useRef<ReturnType<typeof animate> | null>(null);
  const releaseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pressedAt = useRef(0);
  const holding = useRef(false);
  const owners = useRef(new Set<string>());
  const sequence = useRef(0);

  const press = useCallback((owner: unknown = "user") => {
    if (!options.current.expressive) return;
    owners.current.add(typeof owner === "string" ? owner : "user");
    if (holding.current) return;
    sequence.current++;
    if (releaseTimer.current !== null) clearTimeout(releaseTimer.current);
    releaseTimer.current = null;
    const { expressive } = options.current;
    const depth = constrainedPressScale(options.current.depth, element?.current);
    targetScale.set(depth);
    if (!expressive) return;
    holding.current = true;
    pressedAt.current = performance.now();
    const from = scale.get();
    animation.current?.stop();
    if (from < .985 && depth < .985) {
      // A new tap needs a fresh contour even while the previous one is still held.
      animation.current = animate(scale, [from, 1, depth], { duration: .08, times: [0, .25, 1], ease: "easeOut" });
    } else {
      animation.current = animate(scale, depth,
        motionTransition("feedback"));
    }
  }, [scale, element, targetScale]);

  const release = useCallback((owner: unknown = "user") => {
    owners.current.delete(typeof owner === "string" ? owner : "user");
    if (owners.current.size) return;
    if (!holding.current) return;
    holding.current = false;
    owners.current.clear();
    const current = sequence.current;
    const elapsed = performance.now() - pressedAt.current;
    const returnToRest = () => {
      if (sequence.current !== current) return;
      animation.current?.stop();
      animation.current = animate(scale, 1,
        motionTransition("feedback"));
      releaseTimer.current = null;
    };
    if (elapsed < QUICK_PRESS_THRESHOLD_MS) {
      releaseTimer.current = setTimeout(returnToRest, Math.max(0, QUICK_PRESS_DURATION_MS - elapsed));
    } else returnToRest();
  }, [scale]);

  useEffect(() => {
    if (expressive) return;
    sequence.current++;
    holding.current = false;
    owners.current.clear();
    if (releaseTimer.current !== null) clearTimeout(releaseTimer.current);
    releaseTimer.current = null;
    animation.current?.stop();
    scale.set(1);
  }, [expressive, scale]);
  useEffect(() => () => {
    sequence.current++;
    holding.current = false;
    owners.current.clear();
    if (releaseTimer.current !== null) clearTimeout(releaseTimer.current);
    animation.current?.stop();
  }, []);

  return { press, release, targetScale };
}
