import {sliderTickValues} from "./slider-ticks";
// MaterialFluid authored split-track geometry and physical pointer engine.
import { forwardRef, useState, useEffect, useRef, useCallback, useLayoutEffect, useId, type ReactNode } from "react";
import { animate, useMotionValueEvent } from "motion/react";
import * as Slide from "@radix-ui/react-slider";
import { useAppearanceProps, type AppearanceProps } from "./appearance";
import { useMaterialFluid } from "./provider";
import { cx, useControllable, setRef } from "./utils";
import { useCurveValue } from "./curve-value";
import { motionProfiles } from "./bounded-motion";
import { RollingNumber } from "./rolling-number";
import { SourceTooltip } from "./tooltip";
import type { SliderColor, SliderSize } from "./slider-types";

export interface SliderSurfaceProps
  extends
    Slide.SliderProps,
    Omit<AppearanceProps, "variant" | "labelPosition" | "size"> {
  size?:SliderSize;
  labelPosition?: "top" | "start" | "end";
  centered?: boolean;
  ticks?: boolean;
  tickLabels?: string[] | Record<number, string>;
  valueFormatter?: (value: number) => string;
  color?: SliderColor;
  icon?: ReactNode;
  iconPosition?: "start" | "end";
  insetIcon?: ReactNode;
  insetIconAtMin?: ReactNode;
  topToBottom?: boolean;
  snapToSteps?: boolean;
  label: string;
  showValue?: boolean;
  mode?: "continuous" | "stepped";
  /** Private facade bridge; motion remains wholly owned by this surface. */
  interaction?: {
    event(event: Event): void;
    start(event: PointerEvent): void;
    end(event: Event, canceled: boolean): void;
    key(event: KeyboardEvent, index: number): boolean;
  };
}
export const SliderSurface = forwardRef<HTMLSpanElement, SliderSurfaceProps>(
  function SliderSurface(rawProps, ref) {
    const {
      label,
      showValue = true,
      centered = false,
      ticks = false,
      tickLabels,
      valueFormatter,
      color = "primary",
      icon,
      iconPosition: _iconPosition,
      insetIcon,
      insetIconAtMin,
      topToBottom = false,
      snapToSteps = true,
      mode: requestedMode,
      interaction,
      "aria-valuetext": ariaValueText,
      value,
      defaultValue = [40],
      onValueChange,
      className,
      ...props
    } = useAppearanceProps({
      ...rawProps,
      labelPosition: "top",
      variant: "outline",
    });

    // Consume the source direction option before forwarding native props.
    if (topToBottom && props.orientation === "vertical") props.inverted = true;
    const [current, set] = useControllable(value, defaultValue, onValueChange);
    const [editingValue, setEditingValue] = useState<{index:number; text:string} | null>(null);
    const [positionReady, setPositionReady] = useState(false);
    useEffect(() => {
      let second = 0;
      const first = requestAnimationFrame(() => {
        second = requestAnimationFrame(() => setPositionReady(true));
      });
      return () => {
        cancelAnimationFrame(first);
        cancelAnimationFrame(second);
      };
    }, []);
    const { dir, motion: mode, reducedMotion } = useMaterialFluid();
    const fluid = mode === "expressive" && !reducedMotion;
    const sliderMode =
      props.step !== undefined && props.step <= 0 ? "continuous" : requestedMode ?? (props.step === undefined ? "continuous" : "stepped");
    const step =
      sliderMode === "stepped"
        ? (props.step ?? 1)
        : ((props.max ?? 100) - (props.min ?? 0)) / 10000;
    const sliderElement = useRef<HTMLSpanElement | null>(null);
    const tooltipId = useId().replace(/\W/g, "");
    const attachSlider = useCallback(
      (node: HTMLSpanElement | null) => {
        sliderElement.current = node;
        setRef(ref, node);
      },
      [ref],
    );
    const [usableLength, setUsableLength] = useState(0);
    useLayoutEffect(() => {
      const element = sliderElement.current;
      if (!element) return;
      const thumbs = Array.from(
        element.querySelectorAll<HTMLElement>(".mf-slider-thumb"),
      );
      const measure = () => {
        const vertical = props.orientation === "vertical";
        const length = vertical ? element.clientHeight : element.clientWidth;
        const handle = Math.max(
          0,
          ...thumbs.map((thumb) =>
            vertical ? thumb.offsetHeight : thumb.offsetWidth,
          ),
        );
        setUsableLength(Math.max(0, length - handle));
      };
      measure();
      const observer = new ResizeObserver(measure);
      observer.observe(element);
      thumbs.forEach((thumb) => observer.observe(thumb));
      return () => observer.disconnect();
    }, [props.orientation, current.length]);
    const intervals = Math.ceil(((props.max ?? 100) - (props.min ?? 0)) / step);
    const snapMotion =
      sliderMode === "stepped" &&
      intervals > 0 &&
      Number.isFinite(intervals) &&
      usableLength / intervals >= 14;
    const [dragging, setDragging] = useState(false);
    const [pointerFocused, setPointerFocused] = useState(false);
    const [wheelMotion, setWheelMotion] = useState(false);
    const [keyboardHeld, setKeyboardHeld] = useState(false);
    const [keyboardMotion, setKeyboardMotion] = useState(false);
    const [pointerMotion, setPointerMotion] = useState(false);
    const [pointerDisplay, setPointerDisplay] = useState<{
      index: number;
      value: number;
    } | null>(null);
    const pointerVisual = useRef<{ index: number; value: number } | null>(null);
    const showPointer = useCallback(
      (display: { index: number; value: number } | null) => {
        pointerVisual.current = display;
        setPointerDisplay(display);
      },
      [],
    );
    // Damping ratio .7 gives the reference demo's .3 bounce, with physical
    // parameters so retargeting preserves velocity instead of restarting a tween.
    const pointerSpring = useCurveValue(0);
    const pointerFollow = useRef<ReturnType<typeof animate> | null>(null);
    useEffect(() => () => pointerFollow.current?.stop(), []);
    const pointerSpringRange = useRef<{
      index: number;
      low: number;
      high: number;
      target: number;
    } | null>(null);
    const wheelMotionTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
      undefined,
    );
    const keyboardMotionTimer = useRef<
      ReturnType<typeof setTimeout> | undefined
    >(undefined);
    const wheelCommitTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    useEffect(
      () => () => {
        clearTimeout(wheelMotionTimer.current);
        clearTimeout(keyboardMotionTimer.current);
        clearTimeout(wheelCommitTimer.current);
        pointerSpring.stop();
      },
      [pointerSpring],
    );
    const clearPointerAnimation = () => {
      pointerSpringRange.current = null;
      pointerSpring.jump(pointerSpring.get());
      showPointer(null);
      setPointerMotion(false);
    };
    useEffect(() => {
      if (!fluid) {
        pointerSpringRange.current = null;
        pointerSpring.jump(pointerSpring.get());
        showPointer(null);
        setPointerMotion(false);
      }
    }, [fluid, showPointer, pointerSpring]);
    const wheelDelta = useRef(0);
    const activeThumb = useRef(0);
    const minimum = props.min ?? 0;
    const maximum = props.max ?? 100;
    const commitValue = () => {
      if (!editingValue) return;
      const parsed=Number(editingValue.text.trim());
      if (editingValue.text.trim() && Number.isFinite(parsed)) {
        const index=editingValue.index, gap=sliderMode === 'stepped' ? step*(props.minStepsBetweenThumbs ?? 0) : 0;
        const low=index>0 ? current[index-1]+gap : minimum, high=index<current.length-1 ? current[index+1]-gap : maximum;
        const snapped=sliderMode === 'stepped' && snapToSteps ? minimum+Math.round((parsed-minimum)/step)*step : parsed;
        const next=[...current];next[index]=Math.max(low,Math.min(high,Number(snapped.toFixed(8))));
        set(next);props.onValueCommit?.(next);
      }
      setEditingValue(null);
    };
    // Values stay quantized for consumers; the held handle follows the pointer freely.
    const displayValues = current.map((value, index) =>
      pointerDisplay?.index === index ? pointerDisplay.value : value,
    );
    const orderedPositions = displayValues.map((value) =>
      maximum === minimum
        ? 0
        : Math.max(
            0,
            Math.min(100, ((value - minimum) / (maximum - minimum)) * 100),
          ),
    );
    const positions = props.inverted
      ? orderedPositions.map((position) => 100 - position).reverse()
      : orderedPositions;
    const isCentered = centered && current.length === 1;
    const stops = [0, ...positions, 100];
    // Keep the zero-width middle segment at rest: removing it reuses its DOM
    // node for the right track and starts an unrelated width transition.
    if (isCentered) stops.push(50);
    stops.sort((a, b) => a - b);
    const tickStep = props.step ?? 1;
    const showTicks = ticks && sliderMode === "stepped";
    const tickValues = showTicks ? sliderTickValues(minimum,maximum,tickStep,usableLength) : [];
    const tickPosition = (tick: number) => {
      const position = maximum === minimum ? 0 : (tick - minimum) / (maximum - minimum) * 100;
      return props.inverted ? 100 - position : position;
    };
    const tickIsActive = (tick: number) => current.length > 1
      ? tick >= current[0] && tick <= current[current.length - 1]
      : isCentered
        ? tick >= Math.min(current[0], (minimum + maximum) / 2) && tick <= Math.max(current[0], (minimum + maximum) / 2)
        : tick <= current[0];
    const vertical = props.orientation === "vertical";
    const pointerDrag = useRef<{
      id: number;
      index: number;
      values: number[];
      initial: number[];
      display: number;
    } | null>(null);
    useMotionValueEvent(pointerSpring, "change", (value) => {
      const range = pointerSpringRange.current;
      if (range && ((range.target === range.low && value <= range.low) ||
        (range.target === range.high && value >= range.high))) {
        // Endpoints are hard stops: discard momentum on first contact so the
        // spring cannot return into the track during its settling tail.
        pointerSpringRange.current = null;
        pointerFollow.current?.stop();
        pointerSpring.jump(range.target);
        showPointer(pointerDrag.current ? { index: range.index, value: range.target } : null);
        if (!pointerDrag.current) setPointerMotion(false);
        return;
      }
      if (range)
        showPointer({
          index: range.index,
          value: Math.max(range.low, Math.min(range.high, value)),
        });
    });
    useMotionValueEvent(pointerSpring, "animationComplete", () => {
      const range = pointerSpringRange.current;
      if (
        !pointerDrag.current &&
        range &&
        Math.abs(pointerSpring.get() - range.target) < 0.001
      ) {
        pointerSpringRange.current = null;
        showPointer(null);
        setPointerMotion(false);
      }
    });
    const pressedIndex = dragging
      ? pointerDrag.current?.index
      : keyboardHeld
        ? activeThumb.current
        : undefined;
    const pressedPosition =
      pressedIndex === undefined
        ? undefined
        : props.inverted
          ? current.length - 1 - pressedIndex
          : pressedIndex;
    const updatePointer = (x: number, y: number, follow = true) => {
      const drag = pointerDrag.current;
      const track = sliderElement.current?.querySelector(".mf-slider-track");
      if (!drag || !track) return;
      const rect = track.getBoundingClientRect();
      let fraction = vertical
        ? (rect.bottom - y) / rect.height
        : (x - rect.left) / rect.width;
      if (!vertical && (props.dir ?? dir) === "rtl") fraction = 1 - fraction;
      if (props.inverted) fraction = 1 - fraction;
      const gap = step * (props.minStepsBetweenThumbs ?? 0);
      const low = drag.index > 0 ? drag.values[drag.index - 1] + gap : minimum;
      const high =
        drag.index < drag.values.length - 1
          ? drag.values[drag.index + 1] - gap
          : maximum;
      const raw =
        minimum + Math.max(0, Math.min(1, fraction)) * (maximum - minimum);
      const snapped = snapToSteps ? minimum + Math.round((raw - minimum) / step) * step : raw;
      const allowedLow = snapToSteps ? minimum + Math.ceil((low - minimum) / step - 1e-8) * step : low;
      const allowedHigh = snapToSteps ? minimum + Math.floor((high - minimum) / step + 1e-8) * step : high;
      const next = Number(
        Math.min(high, allowedHigh, Math.max(low, allowedLow, snapped)).toFixed(
          8,
        ),
      );
      if (!Number.isFinite(next)) return;
      drag.display = fluid ? Math.min(high, Math.max(low, raw)) : next;
      if (follow && fluid) springPointer(drag, drag.display);
      if (next === drag.values[drag.index]) return;
      drag.values = drag.values.map((value, index) =>
        index === drag.index ? next : value,
      );
      set(drag.values);
    };
    const springPointer = (
      drag: NonNullable<typeof pointerDrag.current>,
      target: number,
    ) => {
      const gap = step * (props.minStepsBetweenThumbs ?? 0);
      const low = drag.index > 0 ? drag.values[drag.index - 1] + gap : minimum;
      const high =
        drag.index < drag.values.length - 1
          ? drag.values[drag.index + 1] - gap
          : maximum;
      pointerSpringRange.current = { index: drag.index, low, high, target };
      pointerFollow.current?.stop();
      if (pointerDrag.current) {
        // A moving target must retain velocity. Restarting the finite easing
        // at every pointer sample repeatedly restarts its near-zero slope.
        pointerFollow.current = animate(pointerSpring, target, {
          type: "spring", ...motionProfiles.spatial,
        });
      } else {
        pointerFollow.current = null;
        pointerSpring.setTarget(target);
      }
    };
    const finishPointer = (element: HTMLSpanElement, commit: boolean, event: Event) => {
      const drag = pointerDrag.current;
      if (!drag) return;
      pointerDrag.current = null;
      setDragging(false);
      const target = drag.values[drag.index];
      const from =
        pointerVisual.current?.index === drag.index
          ? pointerVisual.current.value
          : target;
      if (
        fluid &&
        (Math.abs(from - target) > 1e-8 || pointerSpring.isAnimating())
      ) {
        springPointer(drag, target);
      } else clearPointerAnimation();
      if (element.hasPointerCapture(drag.id))
        element.releasePointerCapture(drag.id);
      if (commit && String(drag.initial) !== String(drag.values))
        props.onValueCommit?.(drag.values);
      interaction?.end(event, !commit);
    };
    useEffect(() => {
      const element = sliderElement.current;
      if (!element || props.disabled || !current.length) return;
      const wheel = (event: WheelEvent) => {
        if (event.ctrlKey || (!event.deltaY && !event.deltaX)) return;
        event.preventDefault();
        interaction?.event(event);
        const delta =
          (Math.abs(event.deltaX) > Math.abs(event.deltaY)
            ? -event.deltaX
            : event.deltaY) *
          (event.deltaMode === 1
            ? 16
            : event.deltaMode === 2
              ? element.clientHeight
              : 1);
        if (Math.sign(delta) !== Math.sign(wheelDelta.current))
          wheelDelta.current = 0;
        wheelDelta.current += delta;
        if (Math.abs(wheelDelta.current) < 40) return;
        const direction = wheelDelta.current > 0 ? -1 : 1;
        wheelDelta.current %= 40;
        const thumbs = Array.from(
          element.querySelectorAll<HTMLElement>(".mf-slider-thumb"),
        );
        const targetIndex = thumbs.findIndex(
          (thumb) =>
            thumb === event.target || thumb.contains(event.target as Node),
        );
        const vertical = props.orientation === "vertical";
        const pointerPosition = vertical ? event.clientY : event.clientX;
        const nearest = thumbs.reduce(
          (best, thumb, i) => {
            const rect = thumb.getBoundingClientRect();
            const center = vertical
              ? rect.top + rect.height / 2
              : rect.left + rect.width / 2;
            const distance = Math.abs(center - pointerPosition);
            if (distance < best.distance - 0.5) return { index: i, distance };
            if (Math.abs(distance - best.distance) <= 0.5) {
              // Coincident handles choose the endpoint on the pointer's side.
              const higher =
                Math.abs(pointerPosition - center) <= 0.5
                  ? direction > 0
                  : vertical
                    ? pointerPosition < center
                    : (props.dir ?? dir) === "rtl"
                      ? pointerPosition < center
                      : pointerPosition > center;
              if (higher ? i > best.index : i < best.index)
                return { index: i, distance };
            }
            return best;
          },
          { index: activeThumb.current, distance: Infinity },
        );
        const index = Math.min(
          current.length - 1,
          targetIndex < 0 ? nearest.index : targetIndex,
        );
        const increment =
          sliderMode === "stepped"
            ? step
            : Math.abs((props.max ?? 100) - (props.min ?? 0)) / 20;
        const gap = step * (props.minStepsBetweenThumbs ?? 0);
        const low = index > 0 ? current[index - 1] + gap : (props.min ?? 0);
        const high =
          index < current.length - 1
            ? current[index + 1] - gap
            : (props.max ?? 100);
        const base = props.min ?? 0;
        const allowedLow =
          sliderMode === "stepped"
            ? base + Math.ceil((low - base) / step - 1e-8) * step
            : low;
        const allowedHigh =
          sliderMode === "stepped"
            ? base + Math.floor((high - base) / step + 1e-8) * step
            : high;
        const next = Math.min(
          allowedHigh,
          Math.max(
            allowedLow,
            Number((current[index] + direction * increment).toFixed(8)),
          ),
        );
        if (next === current[index]) return;
        const values = current.map((value, i) => (i === index ? next : value));
        activeThumb.current = index;
        // Wheel targets share the thumb's live motion value. Retarget from its
        // current position/velocity rather than restarting a CSS easing.
        if (fluid) {
          const sameThumb = pointerSpringRange.current?.index === index;
          const from = sameThumb ? pointerSpring.get() : current[index];
          pointerFollow.current?.stop();
          if (!sameThumb) pointerSpring.jump(from);
          pointerSpringRange.current = { index, low, high, target: next };
          setPointerMotion(true);
          showPointer({ index, value: from });
          pointerFollow.current = animate(pointerSpring, next, { type: "spring", ...motionProfiles.spatial });
        } else clearPointerAnimation();
        clearTimeout(wheelMotionTimer.current);
        setWheelMotion(true);
        wheelMotionTimer.current = setTimeout(() => setWheelMotion(false), 420);
        set(values);
        clearTimeout(wheelCommitTimer.current);
        // Input stays live; commit once when the wheel gesture pauses, as for a
        // pointer release. Expensive controlled consumers need not rebuild per tick.
        wheelCommitTimer.current = setTimeout(() => {
          if (fluid && pointerSpringRange.current?.index === index && !pointerDrag.current) {
            pointerFollow.current?.stop(); pointerFollow.current = null;
            pointerSpring.setTarget(next);
          }
          props.onValueCommit?.(values);
        }, 120);
      };
      element.addEventListener("wheel", wheel, { passive: false });
      return () => element.removeEventListener("wheel", wheel);
    });
    return (
      <div className={cx("mf-slider-field", className)} data-slider-color={color} data-label-end={rawProps.labelPosition === "end" || undefined}>
        <div className="mf-field-heading">
          <span>{label}</span>
          {showValue && (
            <output>
              {current.map((value, index) => (
                <span key={index}>
                  {index > 0 && " – "}
                  {editingValue?.index === index ? <input className="mf-slider-value-input" autoFocus type="number" aria-label={`${label} ${current.length > 1 ? index + 1 : ''}`} value={editingValue.text} onChange={event=>setEditingValue({index,text:event.target.value})} onBlur={commitValue} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();event.currentTarget.blur();}else if(event.key==='Escape'){event.preventDefault();setEditingValue(null);}}}/> : <button type="button" className="mf-slider-value-edit" disabled={props.disabled} aria-label={`${label}: ${value}. Edit value`} onClick={()=>setEditingValue({index,text:String(value)})}>{valueFormatter ? valueFormatter(value) : <RollingNumber value={Math.round(value)} />}</button>}
                </span>
              ))}
            </output>
          )}
        </div>
        <div className="mf-slider-body">
        {icon && <span className="mf-slider-external-icon" aria-hidden="true">{icon}</span>}
        <Slide.Root
          {...props}
          dir={props.dir ?? dir}
          step={step}
          data-slider-mode={sliderMode}
          data-centered={isCentered || undefined}
          data-tick-labels={showTicks && tickLabels ? "true" : undefined}
          data-snap-motion={snapMotion ? "true" : "false"}
          data-wheel-motion={wheelMotion || undefined}
          data-key-held={keyboardHeld || undefined}
          data-keyboard-motion={keyboardMotion || undefined}
          data-pointer-motion={pointerMotion || undefined}
          data-fluid={fluid || undefined}
          data-position-ready={positionReady || undefined}
          data-dragging={dragging || undefined}
          data-pointer-focus={pointerFocused || undefined}
          onFocusCapture={(event) => {
            props.onFocusCapture?.(event);
            const thumbs = Array.from(
              event.currentTarget.querySelectorAll(".mf-slider-thumb"),
            );
            const index = thumbs.indexOf(event.target);
            if (index >= 0) activeThumb.current = index;
          }}
          onKeyDownCapture={(event) => {
            props.onKeyDownCapture?.(event);
            if (
              !event.defaultPrevented &&
              [
                "Tab",
                "ArrowLeft",
                "ArrowRight",
                "ArrowUp",
                "ArrowDown",
                "Home",
                "End",
                "PageUp",
                "PageDown",
              ].includes(event.key)
            )
              setPointerFocused(false);
            if (
              event.defaultPrevented ||
              props.disabled ||
              ![
                "ArrowLeft",
                "ArrowRight",
                "ArrowUp",
                "ArrowDown",
                "Home",
                "End",
                "PageUp",
                "PageDown",
              ].includes(event.key)
            )
              return;
            clearPointerAnimation();
            clearTimeout(keyboardMotionTimer.current);
            setKeyboardHeld(true);
            setKeyboardMotion(true);
            const targetThumb = (event.target as HTMLElement).closest(".mf-slider-thumb");
            const targetIndex = Array.from(event.currentTarget.querySelectorAll(".mf-slider-thumb")).indexOf(targetThumb as Element);
            if (targetIndex >= 0) activeThumb.current = targetIndex;
            interaction?.event(event.nativeEvent);
            if (interaction?.key(event.nativeEvent, activeThumb.current)) event.preventDefault();
          }}
          onKeyUpCapture={(event) => {
            props.onKeyUpCapture?.(event);
            if (
              ![
                "ArrowLeft",
                "ArrowRight",
                "ArrowUp",
                "ArrowDown",
                "Home",
                "End",
                "PageUp",
                "PageDown",
              ].includes(event.key)
            )
              return;
            setKeyboardHeld(false);
            clearTimeout(keyboardMotionTimer.current);
            keyboardMotionTimer.current = setTimeout(
              () => setKeyboardMotion(false),
              420,
            );
          }}
          onBlurCapture={(event) => {
            props.onBlurCapture?.(event);
            if (event.currentTarget.contains(event.relatedTarget)) return;
            setPointerFocused(false);
            setKeyboardHeld(false);
            setKeyboardMotion(false);
            clearTimeout(keyboardMotionTimer.current);
          }}
          onPointerDownCapture={(event) => {
            props.onPointerDownCapture?.(event);
            if (
              event.defaultPrevented ||
              props.disabled ||
              !event.isPrimary ||
              event.button !== 0 ||
              !current.length
            )
              return;
            event.preventDefault();
            setPointerFocused(true);
            const thumbs = Array.from(
              event.currentTarget.querySelectorAll<HTMLElement>(
                ".mf-slider-thumb",
              ),
            );
            const target = (event.target as HTMLElement).closest(
              ".mf-slider-thumb",
            );
            let index = target ? thumbs.indexOf(target as HTMLElement) : -1;
            if (index < 0) {
              const pointer = vertical ? event.clientY : event.clientX;
              index = thumbs.reduce(
                (nearest, thumb, i) => {
                  const rect = thumb.getBoundingClientRect();
                  const center = vertical
                    ? rect.top + rect.height / 2
                    : rect.left + rect.width / 2;
                  return Math.abs(center - pointer) < nearest.distance
                    ? { index: i, distance: Math.abs(center - pointer) }
                    : nearest;
                },
                { index: 0, distance: Infinity },
              ).index;
            }
            activeThumb.current = index;
            const from =
              pointerVisual.current?.index === index
                ? pointerVisual.current.value
                : current[index];
            if (pointerSpringRange.current?.index !== index) {
              pointerSpringRange.current = null;
              pointerSpring.jump(from);
            }
            if (fluid) showPointer({ index, value: from });
            interaction?.event(event.nativeEvent);
            pointerDrag.current = {
              id: event.pointerId,
              index,
              values: [...current],
              initial: [...current],
              display: current[index],
            };
            interaction?.start(event.nativeEvent);
            event.currentTarget.setPointerCapture(event.pointerId);
            thumbs[index]?.focus({ preventScroll: true });
            clearTimeout(wheelMotionTimer.current);
            clearTimeout(keyboardMotionTimer.current);
            setWheelMotion(false);
            setKeyboardHeld(false);
            setKeyboardMotion(false);
            setPointerMotion(true);
            setDragging(true);
            updatePointer(event.clientX, event.clientY);
          }}
          onPointerMoveCapture={(event) => {
            props.onPointerMoveCapture?.(event);
            if (
              pointerDrag.current?.id !== event.pointerId ||
              event.defaultPrevented
            )
              return;
            event.preventDefault();
            interaction?.event(event.nativeEvent);
            updatePointer(event.clientX, event.clientY);
          }}
          onPointerUpCapture={(event) => {
            props.onPointerUpCapture?.(event);
            if (pointerDrag.current?.id !== event.pointerId) return;
            event.preventDefault();
            interaction?.event(event.nativeEvent);
            updatePointer(event.clientX, event.clientY, false);
            finishPointer(event.currentTarget, true, event.nativeEvent);
          }}
          onPointerCancel={(event) => {
            props.onPointerCancel?.(event);
            finishPointer(event.currentTarget, false, event.nativeEvent);
          }}
          onLostPointerCapture={(event) => {
            props.onLostPointerCapture?.(event);
            finishPointer(event.currentTarget, false, event.nativeEvent);
          }}
          ref={attachSlider}
          value={current}
          onValueChange={set}
          onValueCommit={(values) => {
            setDragging(false);
            props.onValueCommit?.(values);
          }}
          className="mf-slider"
        >
          <Slide.Track className="mf-slider-track" style={isCentered ? {
            maskImage: `linear-gradient(to ${vertical ? "top" : (props.dir ?? dir) === "rtl" ? "left" : "right"}, black calc(${positions[0]}% - var(--mf-slider-gap)), transparent calc(${positions[0]}% - var(--mf-slider-gap)), transparent calc(${positions[0]}% + var(--mf-slider-gap)), black calc(${positions[0]}% + var(--mf-slider-gap)))`,
          } : undefined}>
            {stops.slice(0, -1).map((start, index) => {
              const end = stops[index + 1];
              const active =
                isCentered
                  ? start >= Math.min(positions[0], 50) && end <= Math.max(positions[0], 50) && end > start
                  : current.length === 1
                    ? index === (props.inverted ? 1 : 0)
                    : index > 0 && index < current.length;
              return (
                <span
                  key={index}
                  aria-hidden="true"
                  className={cx(
                    "mf-slider-segment",
                    active && "mf-slider-range",
                  )}
                  data-edge-start={index === 0 || undefined}
                  data-edge-end={index === stops.length - 2 || undefined}
                  data-center-start={isCentered && start === 50 && !positions.includes(50) || undefined}
                  data-center-end={isCentered && end === 50 && !positions.includes(50) || undefined}
                  data-round-start={start === 0 || undefined}
                  data-round-end={end === 100 || undefined}
                  data-pressed-start={
                    pressedPosition !== undefined && positions[pressedPosition] === start || undefined
                  }
                  data-pressed-end={pressedPosition !== undefined && positions[pressedPosition] === end || undefined}
                  style={
                    vertical
                      ? { bottom: `${start}%`, height: `${end - start}%` }
                      : {
                          insetInlineStart: `${start}%`,
                          width: `${end - start}%`,
                        }
                  }
                >
                  <span className="mf-slider-piece" />
                </span>
              );
            })}
            {tickValues.map((tick, index) => {
              const text = Array.isArray(tickLabels) ? tickLabels[Math.round((tick - minimum) / tickStep)] : tickLabels?.[tick];
              const at = tickPosition(tick);
              const insetVisible = insetIcon && current.length === 1 && !isCentered;
              const insetAtEnd = !!props.inverted;
              const insetClearance = 8 + (className?.includes("mf-scale--xl") ? 32 : className?.includes("mf-scale--lg") || className?.includes("mf-scale--md") ? 24 : 12) + 4;
              const behindIcon = insetVisible && usableLength > 0 && (insetAtEnd ? 100 - at : at) * usableLength / 100 <= insetClearance;
              const covered = tick === minimum || tick === maximum || (isCentered && Math.abs(at - 50) < 1e-8) || behindIcon || (usableLength > 0 && positions.some(position => Math.abs(position - at) * usableLength / 100 < 10));
              return <span key={index} aria-hidden="true" className="mf-slider-tick" data-active={tickIsActive(tick) || undefined} data-covered={covered || undefined} style={vertical ? { bottom: `${at}%` } : { insetInlineStart: `${at}%` }}>
                {text !== undefined && <span className="mf-slider-tick-label">{text}</span>}
              </span>;
            })}
            {insetIcon && current.length === 1 && !isCentered && <span className="mf-slider-inset-icon" data-inactive={orderedPositions[0]*usableLength/100 < 8+(className?.includes('mf-scale--xl')?32:className?.includes('mf-scale--lg')||className?.includes('mf-scale--md')?24:12) || undefined} data-inverted={props.inverted || undefined} style={orderedPositions[0]*usableLength/100 < 8+(className?.includes('mf-scale--xl')?32:className?.includes('mf-scale--lg')||className?.includes('mf-scale--md')?24:12) ? vertical ? (props.inverted ? {top:`${orderedPositions[0]*usableLength/100+10}px`,bottom:'auto'} : {bottom:`${orderedPositions[0]*usableLength/100+10}px`}) : (props.inverted ? {insetInlineEnd:`${orderedPositions[0]*usableLength/100+10}px`,insetInlineStart:'auto'} : {insetInlineStart:`${orderedPositions[0]*usableLength/100+10}px`}) : undefined} aria-hidden="true">
              {current[0] === minimum && insetIconAtMin ? insetIconAtMin : insetIcon}
            </span>}
          </Slide.Track>
          {current.map((value, i) => (
            <Slide.Thumb
              key={i}
              id={`${tooltipId}-thumb-${i}`}
              className="mf-slider-thumb"
              style={
                pointerDisplay?.index === i && maximum !== minimum
                  ? {
                      translate: (() => {
                        let offset =
                          ((pointerDisplay.value - value) /
                            (maximum - minimum)) *
                          usableLength;
                        if (props.inverted) offset *= -1;
                        if (vertical) return `0 ${-offset}px`;
                        if ((props.dir ?? dir) === "rtl") offset *= -1;
                        return `${offset}px 0`;
                      })(),
                    }
                  : undefined
              }
              data-active={activeThumb.current === i || undefined}
              data-pressed={pressedIndex === i || undefined}
              aria-disabled={props.disabled || undefined}
              aria-valuetext={ariaValueText ?? valueFormatter?.(value)}
              aria-valuemin={i > 0 ? current[i - 1] : minimum}
              aria-valuemax={i < current.length - 1 ? current[i + 1] : maximum}
              aria-label={
                current.length > 1
                  ? `${props["aria-label"] ?? label} ${i === 0 ? "minimum" : "maximum"}`
                  : props["aria-label"] ?? label
              }
            >
              <span className="mf-slider-handle" aria-hidden="true" />
            </Slide.Thumb>
          ))}
        </Slide.Root>
        {showValue && !props.disabled && current.map((value,i)=><SourceTooltip key={i} for={`${tooltipId}-thumb-${i}`} text={valueFormatter ? valueFormatter(value) : String(Math.round(value))} position="top" showOnHover={false} showOnFocus={false}/>)}
        </div>
      </div>
    );
  },
);
