import { motionTransition } from "./bounded-motion";
import { CheckboxResetContext } from "./checkbox-reset-context";
import { useToggleGroupApi, type ToggleGroupChange } from "./toggle-group-api";
export type { ToggleGroupHandle, ToggleGroupChange, ToggleGroupEvents } from "./toggle-group-api";
import { SelectionIcon } from "./selection-icon";
import { ButtonCompositionContext } from "./internal-motion";
import {
  isButtonToggleVariant,
  normalizeButtonSize,
  type ButtonSize,
  type ButtonSizeInput,
  type IconButtonWidth,
} from "./component-policy";
import { selectionTransition } from "./selection-motion";
import { motionEngine } from "./motion-engine";
import { ButtonRipple } from "./button-ripple";
import {
  QUICK_PRESS_DURATION_MS,
  QUICK_PRESS_THRESHOLD_MS,
  useButtonPressAnimation,
} from "./button-press";
import {
  useAppearanceProps,
  useComponentAppearance,
  type AppearanceProps,
  type ComponentVariant,
} from "./appearance";
import {
  createContext,
  Children,
  Fragment,
  isValidElement,
  forwardRef,
  useContext,
  useRef,
  useState,
  useLayoutEffect,
  useEffect,
  useCallback,
  useId,
  type CSSProperties,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";
import {
  animate,
  AnimatePresence,
  motion,
  useMotionValue,
  useTransform,
  useMotionValueEvent,
  type MotionValue,
} from "motion/react";
import * as Check from "@radix-ui/react-checkbox";
import type * as RadioPrimitive from "@radix-ui/react-radio-group";
import { useMaterialFluid } from "./provider";
import { cx, useControllable, setRef } from "./utils";
import { AnimatedIcon, type IconName } from "./icons";
import { useButtonGeometry } from "./button-geometry";
import { CircularWave } from "./wavy-progress";

const ButtonPressProgressContext = createContext<MotionValue<number> | null>(
  null,
);

/** Lets nested visual affordances follow the physical press depth of their Button. */
export const useButtonPressProgress = () =>
  useContext(ButtonPressProgressContext);
export interface ButtonProps
  extends
    ButtonHTMLAttributes<HTMLButtonElement>,
    Omit<AppearanceProps, "variant" | "size"> {
  variant?: ComponentVariant | "filled" | "tonal" | "outlined" | "text";
  size?: ButtonSizeInput;
  text?: string;
  icon?: ReactNode;
  selectedIcon?: ReactNode;
  emphasize?: boolean;
  expandOnSelect?: boolean;
  iconPosition?: "start" | "end";
  ariaLabel?: string;
  toggle?: boolean;
  /** Keep a toggle Primary in both states, independently of its appearance. */
  selected?: boolean;
  defaultSelected?: boolean;
  toggleOnClick?: boolean;
  onSelectedChange?: (selected: boolean) => void;
  onSelectionChange?: (detail: { selected: boolean; value: string }) => void;
  active?: boolean;
  progress?:
    | number
    | null
    | boolean
    | { value?: number; indeterminate?: boolean; label?: string };
  showProgress?: boolean;
  indeterminate?: boolean;
  progressLabel?: string;
  loadingText?: string;
  loading?: boolean;
  success?: boolean;
  leading?: ReactNode;
  trailing?: ReactNode;
}
// Keep the same compositing surface at rest and during a press. Dropping to
// transform:none repaints fractional-height buttons with different edge rounding.
function buttonTransform(_values: unknown, transform: string) {
  return transform === "none" ? "translateZ(0)" : `translateZ(0) ${transform}`;
}
type ButtonNativeCallbacks = Pick<ButtonHTMLAttributes<HTMLButtonElement>, "onAnimationStart" | "onDrag" | "onDragStart" | "onDragEnd">;
const NativeButtonSurface = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { nativeCallbacks: ButtonNativeCallbacks }>(function NativeButtonSurface({nativeCallbacks, ...props}, ref) {
  return <button {...props} {...nativeCallbacks} ref={ref} />;
});
// Motion owns gesture callbacks; native React events use a separate forwarding path.
const ButtonSurface = /* @__PURE__ */ motion.create(NativeButtonSurface);
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(rawProps, ref) {
    const defaults = useComponentAppearance();
    const composition = useContext(ButtonCompositionContext);
    const sizeMotion = composition.size ? undefined : false;
    const pressMotion:
      | {
          scale?: number;
          stiffness?: number;
          damping?: number;
          mass?: number;
          radiusDepthRatio?: number;
        }
      | undefined = composition.press ? undefined : { scale: 1 };
    const rippleOptions = composition.ripple ? undefined : false;
    const {
      variant = "filled",
      size = "md",
      loading = false,
      success = false,
      leading,
      trailing,
      children,
      text,
      icon,
      selectedIcon,
      iconPosition = "start",
      ariaLabel,
      toggle: toggleRequested = false,
      emphasize = false,
      expandOnSelect = false,
      selected: controlledSelected,
      defaultSelected = false,
      toggleOnClick = true,
      onSelectedChange,
      onSelectionChange,
      active = false,
      progress,
      showProgress,
      indeterminate,
      progressLabel,
      loadingText,
      color,
      className,
      ...props
    } = useAppearanceProps(
      {
        ...rawProps,
        size: normalizeButtonSize(rawProps.size ?? defaults.size ?? "md"),
        variant: rawProps.variant ?? defaults.variant ?? "filled",
      },
      {
        preserveVariant: true,
        preserveSize: true,
      },
    );

    const toggle =
      toggleRequested &&
      (composition.selection || isButtonToggleVariant(variant, emphasize) || Boolean(className?.includes("mf-icon-button") && ["filled", "primary"].includes(variant)));
    const {
      motion: mode,
      reducedMotion,
      buttonMotion,
      locale,
      dir: providerDir,
    } = useMaterialFluid();
    const dir = props.dir === 'ltr' || props.dir === 'rtl' ? props.dir : providerDir;
    const [selected, setSelected] = useControllable(
      controlledSelected,
      defaultSelected,
      onSelectedChange,
    );
    const progressVisible =
      loading ||
      (showProgress ?? (progress !== undefined && progress !== false));
    const progressOptions =
      typeof progress === "object" && progress !== null ? progress : undefined;
    const progressValue = Math.max(
      0,
      Math.min(
        100,
        Number.isFinite(progressOptions?.value ?? progress)
          ? Number(progressOptions?.value ?? progress)
          : 0,
      ),
    );
    const progressUnknown =
      indeterminate ??
      progressOptions?.indeterminate ??
      (typeof progress !== "number" && progressOptions?.value === undefined);
    const label =
      loading && loadingText !== undefined ? loadingText : (children ?? text);
    const effectivePressMotion = pressMotion ?? {
      scale: 1 - buttonMotion.pressDepth / 100,
      stiffness: buttonMotion.stiffness,
      damping: buttonMotion.damping,
      mass: buttonMotion.mass,
      radiusDepthRatio: buttonMotion.radiusDepthRatio,
    };
    const effectiveSizeMotion = sizeMotion ?? {
      damping: buttonMotion.sizeDamping,
    };
    const effectiveRipple =
      rippleOptions === false
        ? false
        : (rippleOptions ?? {
            duration: buttonMotion.rippleDuration / 1000,
            opacity: buttonMotion.rippleOpacity / 100,
            easeOutStrength: buttonMotion.rippleFastStart / 100,
            releaseSpeed: buttonMotion.rippleReleaseSpeed,
          });
    const expressive = mode === "expressive" && !reducedMotion;
    const progressIndicator = (
      <span
        className="mf-button-loader"
        role="progressbar"
        aria-label={
          progressLabel ??
          progressOptions?.label ??
          (locale === "fa" ? "پیشرفت" : "Progress")
        }
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progressUnknown ? undefined : progressValue}
      >
        {progressUnknown ? (
          <CircularWave animated={expressive} />
        ) : (
          <svg
            className="mf-button-determinate"
            viewBox="0 0 40 40"
            aria-hidden="true"
          >
            <circle className="mf-wave-track" cx="20" cy="20" r="15" />
            <circle
              cx="20"
              cy="20"
              r="15"
              strokeDasharray={`${progressValue * 0.9424778} 94.24778`}
            />
          </svg>
        )}
      </span>
    );
    const node = useRef<HTMLButtonElement | null>(null);
    const geometry = useButtonGeometry(node, {
      expressive,
      enabled: sizeMotion !== false || expandOnSelect,
      stiffness: effectivePressMotion.stiffness,
      damping:
        (effectiveSizeMotion === false
          ? undefined
          : effectiveSizeMotion.damping) ?? 40,
      mass: effectivePressMotion.mass,
      className,
      style: props.style,
      size,
    });
    const restRadius = useMotionValue(999);
    const explicitRadius = typeof props.style?.borderRadius === 'number' ? props.style.borderRadius : undefined;
    const [radiusMeasured, setRadiusMeasured] = useState(false);
    const pressScale = useMotionValue(1);
    const { press: startPressMotion, release: releasePressMotion, targetScale } =
      useButtonPressAnimation(pressScale, expressive, effectivePressMotion, node);
    // Keep the content's final transform at identity while the surface compresses.
    const contentScale = useTransform(pressScale, (value) =>
      value > 0 ? 1 / value : 1,
    );
    const pressProgress = useTransform(pressScale, (value) => {
      const pressedScale = targetScale.get();
      return Math.max(
        0,
        Math.min(1, (1 - value) / Math.max(0.001, 1 - pressedScale)),
      );
    });
    const autoFill = toggle && (selectedIcon == null || selectedIcon === "");
    const selectionContent = (content: ReactNode): ReactNode =>
      !autoFill
        ? content
        : Children.map(content, (child) => {
            if (
              isValidElement<import("./icons").AnimatedIconProps>(child) &&
              child.type === AnimatedIcon
            )
              return (
                <SelectionIcon
                  name={child.props.name ?? "plus"}
                  selected={selected}
                  className={child.props.className}
                  style={child.props.style}
                />
              );
            return child;
          });
    const displayedIcon =
      toggle && selected && selectedIcon != null && selectedIcon !== ""
        ? selectedIcon
        : icon;
    const renderedIcon =
      typeof displayedIcon === "string" ? (
        autoFill ? (
          <SelectionIcon name={displayedIcon as IconName} selected={selected} />
        ) : (
          <AnimatedIcon name={displayedIcon as IconName} />
        )
      ) : (
        selectionContent(displayedIcon)
      );
    const rippleProgress = useMotionValue(0);
    const rippleLevels = useRef(new Map<number, number>());
    const updateRippleProgress = useCallback(
      (id: number, value: number) => {
        if (value > 0) rippleLevels.current.set(id, value);
        else rippleLevels.current.delete(id);
        rippleProgress.set(Math.max(0, ...rippleLevels.current.values()));
      },
      [rippleProgress],
    );
    const spaceHeld = useRef(false);
    const linkedRadius = useTransform(() => {
      const radius =
        composition.radius === undefined
          ? (geometry.ready ? geometry.radius.get() : restRadius.get())
          : typeof composition.radius === "number"
            ? composition.radius
            : composition.radius.get();
      const depth = reducedMotion
        ? 0
        : 1 - pressScale.get();
      const reduction = Math.max(
        0,
        Math.min(1, depth * (effectivePressMotion?.radiusDepthRatio ?? 5)),
      );
      return `${Math.max(Math.min(6, radius), radius * (1 - reduction))}px`;
    });
    const shapeRadius = useTransform(() => {
      const radius = linkedRadius.get(),
        depth = reducedMotion ? 0 : pressProgress.get();
      const corners = composition.corners;
      if (!corners) return String(radius);
      const outer = parseFloat(String(radius)),
        baseInner = Math.max(
          4,
          (typeof corners.inner === "number"
            ? corners.inner
            : corners.inner.get()) *
            (1 - Number(depth) * 0.5),
        ),
        // Pressed connected corners reach the same radius as an ordinary Button.
        rounding = 1 - (1 - depth) * (1 - (corners.rounded?.get() ?? 0)),
        inner = baseInner + (outer - baseInner) * rounding;
      const first =
        corners.vertical || dir !== "rtl" ? corners.first : corners.last;
      const last =
        corners.vertical || dir !== "rtl" ? corners.last : corners.first;
      const values = corners.vertical
        ? [
            first ? outer : inner,
            first ? outer : inner,
            last ? outer : inner,
            last ? outer : inner,
          ]
        : [
            first ? outer : inner,
            last ? outer : inner,
            last ? outer : inner,
            first ? outer : inner,
          ];
      return values.map((value) => `${value}px`).join(" ");
    });
    const successRippleEnabled = useRef(effectiveRipple !== false);
    successRippleEnabled.current = effectiveRipple !== false;
    const rippleId = useRef(0);
    const [ripples, setRipples] = useState<
      {
        id: number;
        x: number;
        y: number;
        diameter: number;
        released: boolean;
      }[]
    >([]);
    useEffect(() => {
      if (!success || loading) return;
      const button = node.current;
      if (!button) return;
      startPressMotion("success");
      const releaseSuccess = () => releasePressMotion("success");
      const releaseTimer = window.setTimeout(releaseSuccess, 80);
      if (successRippleEnabled.current) {
        const x = button.offsetWidth / 2;
        const y = button.offsetHeight / 2;
        const diameter =
          2 *
          Math.hypot(
            Math.max(x, button.offsetWidth - x),
            Math.max(y, button.offsetHeight - y),
          );
        setRipples((current) => [
          ...current,
          { id: ++rippleId.current, x, y, diameter, released: true },
        ]);
      }
      return () => {
        window.clearTimeout(releaseTimer);
        releaseSuccess();
      };
    }, [success, loading, startPressMotion, releasePressMotion]);
    useLayoutEffect(() => {
      const button = node.current;
      if (!button) return;
      const measure = () => {
        const authoredRadius = explicitRadius ?? (button.classList.contains("mf-icon-button")
          ? Number.POSITIVE_INFINITY
          : parseFloat(getComputedStyle(button).getPropertyValue("--mf-ui-radius")) || 24);
        restRadius.set(
          Math.min(
            authoredRadius,
            button.offsetHeight / 2,
            button.offsetWidth / 2,
          ),
        );
      };
      measure();
      const authoredRadius = typeof composition.radius === "number" ? composition.radius : composition.radius?.get();
      linkedRadius.set(`${authoredRadius ?? restRadius.get()}px`);
      setRadiusMeasured(true);
      if (typeof ResizeObserver === "undefined") {
        window.addEventListener("resize", measure);
        return () => window.removeEventListener("resize", measure);
      }
      const observer = new ResizeObserver(measure);
      observer.observe(button);
      return () => observer.disconnect();
    }, [restRadius, linkedRadius, explicitRadius, composition.radius]);
    const release = () => {
      releasePressMotion();
      setRipples((current) =>
        current.map((ripple) =>
          ripple.released ? ripple : { ...ripple, released: true },
        ),
      );
    };
    const keyboardPointer = (type: "down" | "up" | "cancel") => {
      node.current?.dispatchEvent(
        new PointerEvent(`pointer${type}`, {
          bubbles: true,
          isPrimary: true,
          pointerId: -1,
        }),
      );
    };
    return (
      <ButtonSurface
        {...props}
        data-action-color={!toggleRequested && color === "neutral" ? "neutral" : undefined}
        ref={(element) => {
          node.current = element;
          setRef(ref, element);
        }}
        type={props.type ?? "button"}
        disabled={props.disabled || loading}
        aria-label={
          props["aria-label"] ??
          ariaLabel ??
          (progressVisible && typeof label === "string" ? label : undefined)
        }
        aria-busy={
          loading ||
          (progressVisible && (progressUnknown || progressValue < 100)) ||
          undefined
        }
        aria-pressed={toggle ? selected : props["aria-pressed"]}
        data-toggle={toggle || undefined}
        data-emphasize={(toggle && emphasize) || undefined}
        data-expand-on-select={(toggle && expandOnSelect) || undefined}
        data-active={active || undefined}
        onClick={(event) => {
          props.onClick?.(event);
          if (
            event.defaultPrevented ||
            props.disabled ||
            loading ||
            !toggle ||
            !toggleOnClick
          )
            return;
          setSelected(!selected);
          onSelectionChange?.({
            selected: !selected,
            value: String(props.value ?? ""),
          });
        }}
        data-success={success || undefined}
        className={cx(
          "mf-button",
          renderedIcon &&
            (label === undefined || label === null || label === "") &&
            !leading &&
            !trailing &&
            "mf-button--icon-only",
          `mf-button--${variant}`,
          `mf-size--${size}`,
          className,
        )}
        transformTemplate={expressive ? buttonTransform : undefined}
        data-mf-sized={geometry.ready || undefined}
        style={{
          ...props.style,
          ...geometry.style,
          scale: pressScale,
          transformOrigin: "center",
          borderRadius: radiusMeasured
            ? shapeRadius
            : props.style?.borderRadius,
        }}
        onTapStart={(event) => {
          if (props.disabled || loading) return;
          startPressMotion();
          if (!node.current) return;
          const box = node.current.getBoundingClientRect();
          const trustedPointer = event.isTrusted && "clientX" in event;
          const x = trustedPointer
            ? ((event.clientX - box.left) * node.current.offsetWidth) /
              box.width
            : node.current.offsetWidth / 2;
          const y =
            trustedPointer && "clientY" in event
              ? ((event.clientY - box.top) * node.current.offsetHeight) /
                box.height
              : node.current.offsetHeight / 2;
          if (effectiveRipple === false) return;
          const diameter =
            2 *
            Math.hypot(
              Math.max(x, node.current.offsetWidth - x),
              Math.max(y, node.current.offsetHeight - y),
            );
          setRipples((current) => [
            ...current,
            {
              id: ++rippleId.current,
              x,
              y,
              diameter,
              released: false,
            },
          ]);
        }}
        onTap={release}
        onTapCancel={release}
        onKeyDown={(event) => {
          props.onKeyDown?.(event);
          if ((event.key === "Enter" || event.key === " ") && event.repeat)
            event.preventDefault();
          if (
            event.key === " " &&
            !event.repeat &&
            !event.defaultPrevented &&
            !props.disabled &&
            !loading
          ) {
            spaceHeld.current = true;
            keyboardPointer("down");
          }
        }}
        onKeyUp={(event) => {
          props.onKeyUp?.(event);
          if (event.key === " " && spaceHeld.current) {
            spaceHeld.current = false;
            keyboardPointer("up");
          }
        }}
        onBlur={(event) => {
          props.onBlur?.(event);
          if (spaceHeld.current) {
            spaceHeld.current = false;
            keyboardPointer("cancel");
          }
          release();
        }}
        onAnimationStart={undefined}
        onDrag={undefined}
        onDragStart={undefined}
        onDragEnd={undefined}
        nativeCallbacks={{onAnimationStart: props.onAnimationStart, onDrag: props.onDrag, onDragStart: props.onDragStart, onDragEnd: props.onDragEnd}}
      >
        <ButtonPressProgressContext.Provider value={pressProgress}>
          {ripples.map((ripple) => (
            <ButtonRipple
              key={ripple.id}
              {...ripple}
              animated={!reducedMotion}
              onProgress={(value) => updateRippleProgress(ripple.id, value)}
              options={effectiveRipple || undefined}
              onFinished={() => {
                setRipples((current) =>
                  current.filter((item) => item.id !== ripple.id),
                );
              }}
            />
          ))}
          <motion.span
            className="mf-button-content"
            style={{ scale: contentScale }}
          >
            {iconPosition === "start"
              ? progressVisible
                ? progressIndicator
                : (selectionContent(leading) ??
                  (renderedIcon && (
                    <span className="mf-action-icon">{renderedIcon}</span>
                  )))
              : selectionContent(leading)}
            {selectionContent(label)}
            {iconPosition === "end" &&
              (progressVisible
                ? progressIndicator
                : renderedIcon && (
                    <span className="mf-action-icon">{renderedIcon}</span>
                  ))}
            {selectionContent(trailing)}
          </motion.span>
        </ButtonPressProgressContext.Provider>
      </ButtonSurface>
    );
  },
);
export type IconButtonProps = Omit<
  ButtonProps,
  "leading" | "trailing" | "ariaLabel"
> & {
  width?: IconButtonWidth;
  selectedLabel?: string;
} & (
    | { label: string; ariaLabel?: string }
    | { label?: string; ariaLabel: string }
    | { label?: string; ariaLabel?: string; "aria-label": string }
  );
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  function IconButton(
    {
      label,
      ariaLabel,
      selectedLabel,
      className,
      variant,
      width = "default",
      selectedIcon,
      icon,
      children,
      selected: controlledSelected,
      defaultSelected = false,
      onSelectedChange,
      ...props
    },
    ref,
  ) {
    const defaults = useComponentAppearance();
    const effectiveVariant = variant ?? defaults.variant ?? "filled";
    const [selected, setSelected] = useControllable(
      controlledSelected,
      defaultSelected,
      onSelectedChange,
    );
    const toggled =
      props.toggle &&
      (isButtonToggleVariant(effectiveVariant, props.emphasize) || ["filled", "primary"].includes(effectiveVariant)) &&
      selected;
    const showSelectedIcon =
      toggled && selectedIcon != null && selectedIcon !== "";
    return (
      <Button
        {...props}
        ref={ref}
        variant={effectiveVariant}
        aria-label={
          toggled && selectedLabel
            ? selectedLabel
            : (label ?? ariaLabel ?? props["aria-label"])
        }
        icon={showSelectedIcon ? selectedIcon : icon}
        selectedIcon={selectedIcon}
        selected={selected}
        onSelectedChange={setSelected}
        className={cx("mf-icon-button", `mf-icon-button--${width}`, className)}
      >
        {showSelectedIcon ? undefined : children}
      </Button>
    );
  },
);
export { FAB, fabColors } from "./fab";
export type {
  FABProps,
  FABHandle,
  FABColor,
  FABSize,
  FABVariant,
  FABPosition,
  FABPlacement,
  FABEvent,
  FABEventType,
} from "./fab";
export interface ToggleProps extends Omit<ButtonProps, "variant"> {
  /** Use the shared square icon-action surface; provide an aria-label. */
  iconOnly?: boolean;
  pressed?: boolean;
  defaultPressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
}
export const Toggle = forwardRef<HTMLButtonElement, ToggleProps>(
  function Toggle(
    {
      iconOnly = false,
      pressed,
      defaultPressed = false,
      onPressedChange,
      className,
      onClick,
      ...props
    },
    ref,
  ) {
    const [active, set] = useControllable(
      pressed,
      defaultPressed,
      onPressedChange,
    );
    return (
      <Button
        {...props}
        ref={ref}
        aria-pressed={active}
        variant={active ? "primary" : "outline"}
        className={cx("mf-toggle", iconOnly && "mf-icon-button", className)}
        onClick={(e) => {
          onClick?.(e);
          if (!e.defaultPrevented) set(!active);
        }}
      />
    );
  },
);
export { ButtonGroup, ButtonGroupItem } from "./button-group";
export type {
  ButtonGroupProps,
  ButtonGroupItemProps,
  ButtonGroupHandle,
  ButtonGroupValue,
  ButtonGroupChangeDetail,
  ButtonGroupVariant,
  ButtonGroupKind,
  ButtonGroupDensity,
  ButtonGroupSelection,
} from "./button-group";

export interface ChoiceOption {
  value: string;
  label: ReactNode;
  ariaLabel?: string;
  disabled?: boolean;
  icon?: ReactNode;
}
export type ToggleGroupVariant = "filled" | "tonal" | "elevated" | "outlined" | "ghost";
export interface ToggleGroupProps extends Omit<AppearanceProps, "variant" | "size"> {
  variant?: ToggleGroupVariant;
  size?: ButtonSize;
  iconOnly?: boolean;
  options: ChoiceOption[];
  value?: string;
  /** Initial selection and native form reset value. */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  label: string;
  className?: string;
  disabled?: boolean;
  /** Keep the selection when the active option is activated again. Defaults to true. */
  required?: boolean;
  orientation?: "horizontal" | "vertical";
  equalWidth?: boolean;
  align?: "left" | "center" | "right";
  name?: string;
  form?: string;
  dir?: "ltr" | "rtl";
  onChange?: (detail: ToggleGroupChange) => void;
}
export const ToggleGroup = forwardRef<HTMLDivElement, ToggleGroupProps>(
  function ToggleGroup(rawProps, ref) {
    const controller = useToggleGroupApi(rawProps, ref);
    const variant = controller.props.variant ?? "filled";
    const {
      iconOnly = false,
      options,
      label,
      className,
      size,
      disabled,
      required = true,
      orientation = "horizontal",
      align = "left",
      equalWidth: requestedEqualWidth,
      name,
      form,
      dir,
    } = useAppearanceProps(
      {
        ...controller.props,
        variant: "primary",
      },
      { preserveSize: true },
    );

    const selected = controller.selected;
    const equalWidth = orientation === "vertical" || requestedEqualWidth;
    const { motion: mode, reducedMotion, buttonMotion, dir: providerDir } = useMaterialFluid();
    const [preview, setPreview] = useState<string | null>(null);
    const pillPress = useMotionValue(1);
    const pillScale = useTransform(pillPress, (value) => Math.min(1, value));
    const pillRadius = useMotionValue(999);
    const pressedRadius = useTransform(() => {
      const radius = pillRadius.get();
      const depth = Math.max(
        0,
        Math.min(1, (1 - pillPress.get()) * buttonMotion.radiusDepthRatio),
      );
      return `${Math.max(Math.min(6, radius), radius * (1 - depth))}px`;
    });
    const { press: startPillPress, release: releasePillPress } =
      useButtonPressAnimation(
        pillPress,
        mode === "expressive" && !reducedMotion,
        {
          scale: 1 - buttonMotion.pressDepth / 100,
          stiffness: buttonMotion.stiffness,
          damping: buttonMotion.damping,
          mass: buttonMotion.mass,
        },
      );
    const pointer = useRef<{
      id: number;
      startX: number;
      startY: number;
      moved: boolean;
    } | null>(null);
    const suppressClickUntil = useRef(0);
    const displayed = preview ?? selected;
    const choose = controller.choose;
    const groupElement = useRef<HTMLDivElement | null>(null);
    const attachGroup = useCallback(
      (element: HTMLDivElement | null) => {
        groupElement.current = element;
        controller.attach(element);
      },
      [controller.attach],
    );
    const [pillBounds, setPillBounds] = useState<{
      x: number;
      y: number;
      width: number;
      height: number;
    } | null>(null);
    useLayoutEffect(() => {
      if (pillBounds) {
        pillRadius.set(Math.min(pillBounds.width, pillBounds.height) / 2);
      }
    }, [pillBounds, pillRadius]);
    useLayoutEffect(() => {
      const group = groupElement.current;
      if (!group) return;
      const items = Array.from(
        group.querySelectorAll<HTMLButtonElement>(".mf-segment"),
      );
      const measure = () => {
        const item = items.find((button) => button.dataset.value === displayed);
        const next = item
          ? {
              x: item.offsetLeft,
              y: item.offsetTop,
              width: item.offsetWidth,
              height: item.offsetHeight,
            }
          : null;
        setPillBounds((previous) =>
          JSON.stringify(previous) === JSON.stringify(next) ? previous : next,
        );
      };
      measure();
      if (typeof ResizeObserver === "undefined") {
        window.addEventListener("resize", measure);
        return () => window.removeEventListener("resize", measure);
      }
      const observer = new ResizeObserver(measure);
      observer.observe(group);
      items.forEach((item) => observer.observe(item));
      return () => observer.disconnect();
    }, [displayed, options, size, orientation, equalWidth, dir, providerDir]);
    const optionAt = (group: HTMLDivElement, x: number, y: number) =>
      Array.from(group.querySelectorAll<HTMLButtonElement>(".mf-segment")).find(
        (button) => {
          const bounds = button.getBoundingClientRect();
          return (
            !button.matches(":disabled") &&
            x >= bounds.left &&
            x <= bounds.right &&
            y >= bounds.top &&
            y <= bounds.bottom
          );
        },
      )?.dataset.value;
    const finish = (
      group: HTMLDivElement,
      cancel: boolean,
      x?: number,
      y?: number,
    ) => {
      const active = pointer.current;
      if (!active) return;
      pointer.current = null;
      if (!cancel && x !== undefined && y !== undefined) {
        const next = optionAt(group, x, y);
        if (next !== undefined) {
          if (active.moved) choose(next, false);
          else choose(next);
        }
      }
      suppressClickUntil.current = performance.now() + 400;
      setPreview(null);
      releasePillPress();
      if (group.hasPointerCapture(active.id))
        group.releasePointerCapture(active.id);
    };
    if (controller.destroyed) return null;
    const enabledOptions = options.filter(option => !disabled && !option.disabled);
    const tabValue = enabledOptions.find(option => option.value === selected)?.value ?? enabledOptions[0]?.value;
    return (
      <motion.div
        ref={attachGroup}
        role="group"
        aria-label={label}
        aria-disabled={disabled || undefined}
        data-orientation={orientation}
        data-toggle-group-variant={variant}
        data-equal-width={equalWidth || undefined}
        data-required={required || undefined}
        data-previewing={preview !== null || undefined}
        dir={dir}
        className={cx("mf-toggle-group", className)}
        style={{"--mf-group-align":align} as CSSProperties}
        onPointerDown={(event) => {
          // Button's keyboard press animation emits pointer events without a pointer type.
          if (disabled || !event.pointerType || !event.isPrimary || event.button !== 0)
            return;
          const next = optionAt(
            event.currentTarget,
            event.clientX,
            event.clientY,
          );
          if (next === undefined) return;
          pointer.current = {
            id: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            moved: false,
          };
          event.currentTarget.setPointerCapture(event.pointerId);
          setPreview(next);
          startPillPress();
        }}
        onPointerMove={(event) => {
          const active = pointer.current;
          if (active?.id !== event.pointerId) return;
          if (
            Math.hypot(
              event.clientX - active.startX,
              event.clientY - active.startY,
            ) > 4
          )
            active.moved = true;
          if (
            event.pointerType === "touch" &&
            (orientation === "vertical" ? Math.abs(event.clientX - active.startX) > Math.max(8, Math.abs(event.clientY - active.startY)) : Math.abs(event.clientY - active.startY) > Math.max(8, Math.abs(event.clientX - active.startX)))
          ) {
            finish(event.currentTarget, true);
            return;
          }
          const next = optionAt(
            event.currentTarget,
            event.clientX,
            event.clientY,
          );
          if (next !== undefined) setPreview(next);
        }}
        onPointerUp={(event) =>
          finish(event.currentTarget, false, event.clientX, event.clientY)
        }
        onPointerCancel={(event) => finish(event.currentTarget, true)}
        onLostPointerCapture={(event) => finish(event.currentTarget, true)}
        onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget))
            releasePillPress();
        }}
      >
        {name && <input data-toggle-group-value="" type="hidden" name={name} form={form} value={selected} disabled={disabled || !selected} />}
        <AnimatePresence initial={false}>{pillBounds && (
          <motion.span
            key="selection"
            className="mf-selection mf-toggle-group-selection"
            aria-hidden="true"
            initial={false}
            animate={{ ...pillBounds, opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: mode === "expressive" && !reducedMotion ? .16 : 0, ease: [.2, 0, 0, 1] } }}
            style={{
              borderRadius: pressedRadius,
              scale: pillScale,
              transformOrigin: "center",
            }}
            transition={
              mode === "expressive" && !reducedMotion
                ? selectionTransition
                : { duration: 0 }
            }
          />
        )}</AnimatePresence>
        <ButtonCompositionContext.Provider
          value={{ size: false, color: false, press: false, ripple: false }}
        >
          {options.map((option) => (
            <Button
              key={option.value}
              variant="ghost"
              size={size}
              type="button"
              disabled={disabled || option.disabled}
              aria-pressed={selected === option.value}
              data-preview-selected={displayed === option.value}
              aria-label={option.ariaLabel ?? (iconOnly && typeof option.label === "string" ? option.label : undefined)}
              tabIndex={option.value === tabValue ? 0 : -1}
              title={iconOnly ? option.ariaLabel : undefined}
              data-icon-only={iconOnly || undefined}
              data-value={option.value}
              onClick={(event) => {
                if (
                  event.detail === 0 ||
                  performance.now() >= suppressClickUntil.current
                )
                  choose(option.value);
              }}
              onKeyDown={(event) => {
                const forward = orientation === "vertical" ? "ArrowDown" : (dir ?? providerDir) === "rtl" ? "ArrowLeft" : "ArrowRight";
                const backward = orientation === "vertical" ? "ArrowUp" : (dir ?? providerDir) === "rtl" ? "ArrowRight" : "ArrowLeft";
                if ([forward, backward, "Home", "End"].includes(event.key)) {
                  event.preventDefault();
                  const index = enabledOptions.findIndex(item => item.value === option.value);
                  const target = event.key === "Home" ? enabledOptions[0] : event.key === "End" ? enabledOptions.at(-1) : enabledOptions[(index + (event.key === forward ? 1 : -1) + enabledOptions.length) % enabledOptions.length];
                  if (target) {
                    choose(target.value, false);
                    Array.from(groupElement.current?.querySelectorAll<HTMLButtonElement>(".mf-segment") ?? []).find(button => button.dataset.value === target.value)?.focus();
                  }
                  return;
                }
                if (
                  !event.repeat &&
                  (event.key === " " || event.key === "Enter")
                )
                  startPillPress();
              }}
              onKeyUp={(event) => {
                if (event.key === " " || event.key === "Enter")
                  releasePillPress();
              }}
              className="mf-segment"
            >
              {option.icon && <span className="mf-action-icon" aria-hidden="true">{typeof option.icon === "string" ? <AnimatedIcon name={option.icon as IconName} /> : option.icon}</span>}
              {(!iconOnly || !option.icon) && <span className="mf-segment-label" data-label={typeof option.label === "string" ? option.label : undefined}><span>{option.label}</span></span>}
            </Button>
          ))}
        </ButtonCompositionContext.Provider>
      </motion.div>
    );
  },
);
/** Selection fill blends selected state and physical press depth, like Toggle. */
export function ChoiceFill({
  active,
  partial = false,
  radio = false,
  radioPreview,
  onReadyChange,
}: {
  active: boolean;
  partial?: boolean;
  radio?: boolean;
  radioPreview?: "incoming" | "outgoing";
  onReadyChange?: (ready: boolean) => void;
}) {
  const element = useRef<Element | null>(null);
  const selected = useMotionValue(active ? 1 : 0);
  const pressed = useMotionValue(0);
  const outerScale = useMotionValue(1);
  const radioEmphasis = useMotionValue(1);
  const markRevealed = useRef(active);
  const fillHeld = useRef(false);
  const activeRef = useRef(active);
  activeRef.current = active;
  const partialRef = useRef(partial);
  partialRef.current = partial;
  const { motion: mode, reducedMotion, buttonMotion } = useMaterialFluid();
  const fluid = mode === "expressive" && !reducedMotion;
  const radius = useTransform([selected, pressed], ([value, depth]: number[]) =>
    Math.max(
      0,
      Math.min(
        75,
        75 * (value * (1 - depth * 0.75) + (1 - value) * depth * 0.25),
      ),
    ),
  );
  const clipPath = useTransform(
    radius,
    (value) => `circle(${value}% at 50% 50%)`,
  );
  const dotRadius = useTransform(
    [selected, pressed, radioEmphasis],
    ([value, depth, emphasis]: number[]) =>
      Math.min(6, Math.max(0, value * 6 * emphasis * (1 - depth * 0.3))),
  );
  useEffect(() => {
    const animation = animate(
      radioEmphasis,
      fluid && radioPreview === "outgoing" ? 0.9 : 1,
      fluid ? motionTransition("spatial") : { duration: 0 },
    );
    return () => animation.stop();
  }, [radioPreview, fluid, radioEmphasis]);
  const previousPreview = useRef(radioPreview);
  useEffect(() => {
    const wasOutgoing = previousPreview.current === "outgoing";
    previousPreview.current = radioPreview;
    if (!radio || (radioPreview !== "outgoing" && !wasOutgoing)) return;
    const animation = animate(
      outerScale,
      fluid && radioPreview === "outgoing" ? 0.96 : 1,
      fluid ? motionTransition("feedback") : { duration: 0 },
    );
    return () => animation.stop();
  }, [radioPreview, radio, fluid, outerScale, buttonMotion]);
  const revealMark = useCallback(() => {
    // Reveal once per activation/released press. Spring undershoot must not
    // undo that reveal; the next physical press or uncheck explicitly resets it.
    if (activeRef.current && !fillHeld.current && !markRevealed.current &&
        pressed.get() <= .001 && radius.get() >= Math.SQRT1_2 * 100) {
      markRevealed.current = true;
      onReadyChange?.(true);
    }
  }, [onReadyChange, pressed, radius]);
  useMotionValueEvent(radius, "change", revealMark);
  // Radius clamps at 75%, so its last change can precede press settling.
  useMotionValueEvent(pressed, "change", revealMark);
  useEffect(() => {
    if (
      !fluid ||
      partial ||
      (selected.get() === (active ? 1 : 0) && pressed.get() === 0)
    ) {
      selected.set(active ? 1 : 0);
      markRevealed.current = active;
      onReadyChange?.(active);
      return;
    }
    if (!active) {
      markRevealed.current = false;
      onReadyChange?.(false);
    } else revealMark();
    const animation = animate(
      selected,
      active ? 1 : 0,
      fluid && !partial ? motionTransition("spatial") : { duration: 0 },
    );
    return () => animation.stop();
  }, [active, fluid, partial, selected, pressed, radius, onReadyChange, radio, revealMark]);
  useEffect(() => {
    const button = element.current?.closest<HTMLElement>("button, .mf-card-choice");
    if (!button) return;
    const pressTarget = button;
    const visualTarget = button.matches(".mf-card-choice") ? element.current?.closest<HTMLElement>(".mf-card-choice-mark") ?? button : button;
    let animation: ReturnType<typeof animate> | undefined;
    let outerAnimation: ReturnType<typeof animate> | undefined;
    let sequence = 0;
    let pressedAt = 0;
    let releaseTimer: ReturnType<typeof setTimeout> | undefined;
    let holding = false;
    let pointerHeld = false;
    const originalTransform = visualTarget.style.transform;
    const spring = motionTransition("feedback");
    outerScale.set(1);
    const unsubscribeOuter = outerScale.on("change", (value) => {
      visualTarget.style.transform =
        `${originalTransform} scale(${radio ? Math.min(1, value) : value})`.trim();
    });
    const depth = Math.min(0.18, buttonMotion.pressDepth / 50);
    pressed.set(0);
    const down = (event: Event) => {
      if (!fluid || button.matches(":disabled, [data-disabled]") || button.closest("fieldset:disabled")) return;
      if (
        event instanceof KeyboardEvent &&
        (event.repeat || ![" ", "Enter"].includes(event.key))
      )
        return;
      if (typeof PointerEvent !== "undefined" && event instanceof PointerEvent && event.button !== 0) return;
      sequence++;
      clearTimeout(releaseTimer);
      pressedAt = performance.now();
      holding = true;
      fillHeld.current = true;
      markRevealed.current = false;
      onReadyChange?.(false);
      pointerHeld = typeof PointerEvent !== "undefined" && event instanceof PointerEvent;
      const outerFrom = outerScale.get();
      outerAnimation?.stop();
      outerAnimation =
        outerFrom < 0.98
          ? animate(outerScale, [outerFrom, 1, 1 - depth], {
              duration: 0.08,
              times: [0, 0.25, 1],
              ease: "easeOut",
            })
          : animate(outerScale, 1 - depth, spring);
      if (partialRef.current) return;
      const fillFrom = pressed.get();
      animation?.stop();
      animation =
        fillFrom > 0.1
          ? animate(pressed, [fillFrom, 0, 1], {
              duration: 0.08,
              times: [0, 0.25, 1],
              ease: "easeOut",
            })
          : animate(pressed, 1, motionTransition("spatial"));
    };
    const up = (event: Event) => {
      // Clicking label text can blur its button while the pointer is still held.
      if (event.type === "blur" && pointerHeld) return;
      if (event instanceof KeyboardEvent && ![" ", "Enter"].includes(event.key))
        return;
      if (!holding) return;
      holding = false;
      fillHeld.current = false;
      pointerHeld = false;
      const current = sequence;
      const elapsed = performance.now() - pressedAt;
      const release = () => {
        if (sequence !== current) return;
        outerAnimation?.stop();
        outerAnimation = animate(outerScale, 1, spring);
        if (!partialRef.current) {
          animation?.stop();
          animation = animate(pressed, 0, motionTransition("spatial"));
        } else revealMark();
      };
      if (elapsed < QUICK_PRESS_THRESHOLD_MS) {
        releaseTimer = setTimeout(
          release,
          Math.max(0, QUICK_PRESS_DURATION_MS - elapsed),
        );
      } else release();
    };
    const delegatedPress = (event: Event) => (event as CustomEvent<boolean>).detail ? down(event) : up(event);
    button.addEventListener("mf-control-press", delegatedPress);
    pressTarget.addEventListener("pointerdown", down);
    button.addEventListener("keydown", down);
    button.addEventListener("blur", up);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    window.addEventListener("keyup", up);
    return () => {
      animation?.stop();
      outerAnimation?.stop();
      clearTimeout(releaseTimer);
      fillHeld.current = false;
      sequence++;
      unsubscribeOuter();
      outerScale.set(1);
      visualTarget.style.transform = originalTransform;
      button.removeEventListener("mf-control-press", delegatedPress);
      pressTarget.removeEventListener("pointerdown", down);
      button.removeEventListener("keydown", down);
      button.removeEventListener("blur", up);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("keyup", up);
    };
  }, [fluid, pressed, radio, buttonMotion, outerScale, onReadyChange, revealMark]);
  if (radio)
    return (
      <svg
        ref={(node) => {
          element.current = node;
        }}
        className="mf-radio-artwork"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <circle
          className="mf-radio-ring"
          cx="12"
          cy="12"
          r="11"
          strokeWidth="2"
        />
        <motion.circle
          className="mf-radio-center"
          cx="12"
          cy="12"
          r={dotRadius}
        />
      </svg>
    );
  return (
    <motion.span
      ref={(node) => {
        element.current = node;
      }}
      aria-hidden="true"
      className="mf-choice-fill"
      style={{ clipPath }}
    />
  );
}

const CheckboxSurface=motion.create(forwardRef<HTMLButtonElement,{nativeProps:ButtonHTMLAttributes<HTMLButtonElement>} & Omit<ButtonHTMLAttributes<HTMLButtonElement>,"onDrag"|"onDragStart"|"onDragEnd"|"onAnimationStart">>(function CheckboxSurface({nativeProps,...props},ref){return <button {...nativeProps} {...props} ref={ref}/>;}));
export interface CheckboxChangePayload {
  checked: boolean;
  value: boolean;
  valueAttribute: string;
  nativeEvent?: Event;
}
export interface CheckboxTapPayload {
  clientX: number;
  clientY: number;
  pageX: number;
  pageY: number;
  target: EventTarget;
  preventDefault: () => void;
  stopPropagation: () => void;
  type: string;
}
export interface CheckboxSwipePayload {
  direction: "left" | "right";
  deltaX: number;
  deltaY: number;
}
export interface CheckboxEvents {
  change: (payload: CheckboxChangePayload) => void;
  tap: (payload: CheckboxTapPayload) => void;
  swipe: (payload: CheckboxSwipePayload) => void;
}
export interface CheckboxProps
  extends
    Omit<Check.CheckboxProps, "checked" | "onCheckedChange" | "onChange">,
    Omit<AppearanceProps, "variant" | "labelPosition"> {
  labelPosition?: "start" | "end";
  label?: ReactNode;
  ariaLabel?: string;
  error?: boolean;
  indeterminate?: boolean;
  checked?: boolean | "indeterminate";
  onCheckedChange?: (checked: boolean | "indeterminate") => void;
  onChange?: (payload: CheckboxChangePayload) => void;
}

export function CheckboxTick({ size = 16 }: { size?: number }) {
  const { motion: mode, reducedMotion } = useMaterialFluid();
  const animated = mode === "expressive" && !reducedMotion;
  return <svg className="mf-checkbox-tick" data-icon-name="check" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
    <motion.path d="M5 13l4 4L19 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"
      initial={animated ? { pathLength: 0, opacity: 0 } : false} animate={{ pathLength: 1, opacity: 1 }}
      transition={{ duration: animated ? 0.18 : 0, ease: "easeOut" }} />
  </svg>;
}
export interface CheckboxHandle extends HTMLButtonElement {
  element: HTMLLabelElement | null;
  input: HTMLInputElement | null;
  check(): CheckboxHandle;
  uncheck(): CheckboxHandle;
  toggle(): CheckboxHandle;
  isChecked(): boolean;
  setIndeterminate(state: boolean): CheckboxHandle;
  setError(error: boolean): CheckboxHandle;
  getValue(): boolean;
  setValue(value: boolean | string): CheckboxHandle;
  getValueAttribute(): string;
  setValueAttribute(value: string): CheckboxHandle;
  getLabel(): string;
  setLabel(label: ReactNode): CheckboxHandle;
  enable(): CheckboxHandle;
  disable(): CheckboxHandle;
  isDisabled(): boolean;
  on<K extends keyof CheckboxEvents>(
    event: K,
    listener: CheckboxEvents[K],
  ): CheckboxHandle;
  off<K extends keyof CheckboxEvents>(
    event: K,
    listener: CheckboxEvents[K],
  ): CheckboxHandle;
  destroy(): void;
}
export const Checkbox = forwardRef<
  HTMLButtonElement | CheckboxHandle,
  CheckboxProps
>(function Checkbox(rawProps, ref) {
  const [overrides, setOverrides] = useState<Partial<CheckboxProps>>({}),
    [destroyed, setDestroyed] = useState(false);
  const appearance:CheckboxProps & {variant:"outline"}={...rawProps,...overrides,labelPosition:overrides.labelPosition??rawProps.labelPosition??"end",variant:"outline"};
  const labelPosition=appearance.labelPosition??"end";
  const {
    label,
    children,
    ariaLabel,
    className,
    checked,
    defaultChecked = false,
    onCheckedChange,
    onChange,
    indeterminate = false,
    error = false,
    name,
    value = "on",
    required = false,
    disabled = false,
    form,
    asChild: _asChild,
    ...props
  } = useAppearanceProps(appearance);
  const [state, setChecked] = useControllable<boolean | "indeterminate">(
      checked,
      defaultChecked,
      onCheckedChange,
    ),
    [marker, setMarker] = useState(indeterminate);
  useLayoutEffect(() => setMarker(indeterminate), [indeterminate]);
  const current = state === "indeterminate" || marker ? "indeterminate" : state,
    selected = state === true;
  const initial = useRef({
    state: rawProps.defaultChecked ?? rawProps.checked ?? false,
    mixed: rawProps.indeterminate ?? false,
  });
  const root = useRef<HTMLLabelElement>(null),
    button = useRef<HTMLButtonElement>(null),
    input = useRef<HTMLInputElement>(null),
    alive = useRef(true);
  const snapshot = useRef({
    selected,
    mixed: current === "indeterminate",
    disabled,
    value,
    label: label ?? children,
    controlled: checked !== undefined,
  });
  snapshot.current = {
    selected,
    mixed: current === "indeterminate",
    disabled,
    value,
    label: label ?? children,
    controlled: checked !== undefined,
  };
  const callbacks = useRef({ onChange, setChecked });
  callbacks.current = { onChange, setChecked };
  const listeners = useRef(
    new Map<keyof CheckboxEvents, Set<CheckboxEvents[keyof CheckboxEvents]>>(),
  );
  const [fillReady, setFillReady] = useState(current === true);
  const { motion: mode, reducedMotion, colorDesign } = useMaterialFluid(),
    animated = mode === "expressive" && !reducedMotion;
  const gesture = useRef<{ x: number; y: number; at: number } | null>(null);
  function emit<K extends keyof CheckboxEvents>(
    event: K,
    payload: Parameters<CheckboxEvents[K]>[0],
  ) {
    if (!alive.current) return;
    for (const listener of listeners.current.get(event) ?? [])
      (listener as (data: Parameters<CheckboxEvents[K]>[0]) => void)(payload);
  }
  function update(next: boolean) {
    if (!alive.current) return;
    setMarker(false);
    snapshot.current.mixed = false;
    if(input.current){input.current.indeterminate=false;if(!snapshot.current.controlled)input.current.checked=next;}
    if (!snapshot.current.controlled) snapshot.current.selected = next;
    callbacks.current.setChecked(next);
  }
  function activate(nativeEvent: Event, next = !snapshot.current.selected) {
    if (!alive.current || snapshot.current.disabled) return;
    update(next);
    const payload: CheckboxChangePayload = {
      checked: next, value: next, valueAttribute: String(snapshot.current.value), nativeEvent,
    };
    callbacks.current.onChange?.(payload);
    emit("change", payload);
  }
  useLayoutEffect(() => {
    if (input.current) {
      input.current.defaultChecked = initial.current.state === true;
      input.current.checked = selected;
      input.current.indeterminate = current === "indeterminate";
    }
  }, [selected, current]);
    const groupOwnsReset = useContext(CheckboxResetContext);
    useEffect(() => {
      const owner = input.current?.form;
      if (groupOwnsReset) return;
    if (!owner) return;
      const reset = (event: Event) => queueMicrotask(() => {
        if (event.defaultPrevented || !alive.current) return;
      setMarker(initial.current.mixed);
      callbacks.current.setChecked(initial.current.state);
      });
    owner.addEventListener("reset", reset);
    return () => owner.removeEventListener("reset", reset);
    }, [form, groupOwnsReset]);
  useLayoutEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      listeners.current.clear();
    };
  }, []);
  if (destroyed) return null;
  return (
    <label
      ref={root}
      className={cx("mf-choice", className)}
      data-checkbox=""
      data-label-position={labelPosition}
      data-error={error && !selected || undefined}
      onClick={event => {
        if (!event.defaultPrevented && !(event.target as Element).closest("button,input,a,select,textarea")) {
          event.preventDefault();
          if (!disabled && event.target === event.currentTarget) activate(event.nativeEvent);
        }
      }}
    >
      <CheckboxSurface
        nativeProps={props} style={props.style}
        ref={(node) => {
          button.current = node;
          if (!node) {
            setRef(ref, null);
            return;
          }
          const handle = node as CheckboxHandle;
          const patch = (change: Partial<CheckboxProps>) => {
            if (alive.current)
              setOverrides((previous) => ({ ...previous, ...change }));
            return handle;
          };
          Object.assign(handle, {
            check: () => {
              update(true);
              return handle;
            },
            uncheck: () => {
              update(false);
              return handle;
            },
            toggle: () => {
              update(!snapshot.current.selected);
              return handle;
            },
            isChecked: () => snapshot.current.selected,
            getValue: () => snapshot.current.selected,
            setValue: (next: boolean | string) => {
              update(next === true || next === "true" || next === "1");
              return handle;
            },
            getValueAttribute: () => snapshot.current.value,
            setValueAttribute: (next: string) => {
              snapshot.current.value = next;
              return patch({ value: next });
            },
            setIndeterminate: (next: boolean) => {
              snapshot.current.mixed = next;
              if(input.current)input.current.indeterminate=next;
              setMarker(next);
              if (state === "indeterminate" && !next)
                callbacks.current.setChecked(snapshot.current.selected);
              return handle;
            },
            setError: (next: boolean) => patch({ error: next }),
            getLabel: () =>
              typeof snapshot.current.label === "string"
                ? snapshot.current.label
                : (root.current?.querySelector(".mf-checkbox-label")
                    ?.textContent ?? ""),
            setLabel: (next: ReactNode) => {
              snapshot.current.label = next;
              return patch({ label: next });
            },
            enable: () => {
              snapshot.current.disabled = false;
              if(input.current)input.current.disabled=false;
              node.disabled = false;
              return patch({ disabled: false });
            },
            disable: () => {
              snapshot.current.disabled = true;
              if(input.current)input.current.disabled=true;
              node.disabled = true;
              return patch({ disabled: true });
            },
            isDisabled: () => snapshot.current.disabled,
            on: <K extends keyof CheckboxEvents>(
              name: K,
              listener: CheckboxEvents[K],
            ) => {
              if (alive.current) {
                if (!listeners.current.has(name))
                  listeners.current.set(name, new Set());
                listeners.current.get(name)!.add(listener);
              }
              return handle;
            },
            off: <K extends keyof CheckboxEvents>(
              name: K,
              listener: CheckboxEvents[K],
            ) => {
              listeners.current.get(name)?.delete(listener);
              return handle;
            },
            destroy: () => {
              alive.current = false;
              listeners.current.clear();
              setDestroyed(true);
            },
          });
          Object.defineProperties(handle,{element:{configurable:true,get:()=>root.current},input:{configurable:true,get:()=>input.current}});
          setRef(ref, handle);
        }}
        type="button" value={value} form={form}
        role="checkbox"
        aria-checked={current === "indeterminate" ? "mixed" : selected}
        aria-required={required || undefined}
        aria-invalid={!selected && (error || props["aria-invalid"]) || undefined}
        aria-label={props["aria-label"] ?? ariaLabel}
        disabled={disabled}
        data-state={
          current === "indeterminate"
            ? "indeterminate"
            : selected
              ? "checked"
              : "unchecked"
        }
        data-disabled={disabled || undefined}
        className="mf-checkbox"
        initial={false}
        animate={{ borderRadius: current === false ? "25%" : "50%" }}
        transition={motionEngine.layout(animated)}
        onClick={(event) => {
          props.onClick?.(event);
          if (!event.defaultPrevented && !disabled) {
            // Cancel the label's implicit activation, including clicks on SVG marks.
            event.preventDefault();
            activate(event.nativeEvent);
          }
        }}
        onKeyDown={(event) => {
          props.onKeyDown?.(event);
          if (event.defaultPrevented) return;
          if (event.key === "Enter") {
            event.preventDefault();
            input.current?.form?.requestSubmit();
          } else if (event.key === " ") {
            event.preventDefault();
            if (!event.repeat && !disabled) activate(event.nativeEvent);
          }
        }}
        onPointerDown={(event) => {
          props.onPointerDown?.(event);
          gesture.current =
            !disabled && event.pointerType === "touch"
              ? { x: event.clientX, y: event.clientY, at: performance.now() }
              : null;
        }}
        onPointerUp={(event) => {
          props.onPointerUp?.(event);
          const start = gesture.current;
          gesture.current = null;
          if (!start || disabled) return;
          const dx = event.clientX - start.x,
            dy = event.clientY - start.y;
          if (Math.abs(dx) >= 50 && Math.abs(dx) > Math.abs(dy))
            emit("swipe", {
              direction: dx < 0 ? "left" : "right",
              deltaX: dx,
              deltaY: dy,
            });
          else if (
            Math.hypot(dx, dy) < 10 &&
            performance.now() - start.at < 250
          )
            emit("tap", {
              clientX: event.clientX,
              clientY: event.clientY,
              pageX: event.pageX,
              pageY: event.pageY,
              target: event.target,
              preventDefault: () => event.preventDefault(),
              stopPropagation: () => event.stopPropagation(),
              type: event.type,
            });
        }}
        onPointerCancel={(event) => {
          gesture.current = null;
          props.onPointerCancel?.(event);
        }}
      >
        <ChoiceFill
          active={
            current === true ||
            (current === "indeterminate" && colorDesign === "material")
          }
          partial={current === "indeterminate" && colorDesign !== "material"}
          onReadyChange={setFillReady}
        />
        <span
          className="mf-checkbox-mark"
          data-state={current === "indeterminate" ? "indeterminate" : undefined}
          data-ready={
            (current === "indeterminate" &&
              (colorDesign !== "material" || fillReady)) ||
            (current === true && fillReady)
              ? "true"
              : undefined
          }
        >
          {current === true && <CheckboxTick />}
          {current === "indeterminate" && (
            <svg
              className="mf-checkbox-minus"
              data-icon-name="minus"
              viewBox="0 0 24 24"
              width="16"
              height="16"
              aria-hidden="true"
            >
              <motion.path
                d="M6 12h12"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                initial={animated ? { pathLength: 0, opacity: 0 } : false}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: animated ? 0.18 : 0, ease: "easeOut" }}
              />
            </svg>
          )}
        </span>
      </CheckboxSurface>
      <input
        ref={input}
        className="mf-checkbox-native"
        type="checkbox"
        tabIndex={-1}
        aria-hidden="true"
        name={name}
        value={value}
        form={form}
        checked={selected}
        disabled={disabled}
        required={required}
        aria-invalid={error && !selected || undefined}
        onInvalid={(event) => {
          event.preventDefault();
          button.current?.focus();
        }}
        onChange={(event) => {
          if(!alive.current)return;
          activate(event.nativeEvent, event.currentTarget.checked);
        }}
      />
      {label !== undefined || children !== undefined ? (
        <span className="mf-checkbox-label">{label ?? children}</span>
      ) : null}
    </label>
  );
});
export interface RadioOptionConfig extends ChoiceOption {
  labelBefore?: boolean;
}
export interface RadioProps extends Omit<RadioOptionConfig, "label"> {
  label?: ReactNode;
  children?: ReactNode;
}
/** Declarative option, consumed by RadioGroup/Radios. */
export function Radio(_props: RadioProps) {
  return null;
}
function radioDeclarations(children: ReactNode): RadioOptionConfig[] {
  return Children.toArray(children).flatMap((child) => {
    if (!isValidElement(child)) return [];
    if (child.type === Fragment)
      return radioDeclarations(
        (child.props as { children?: ReactNode }).children,
      );
    if (child.type !== Radio) return [];
    const p = child.props as RadioProps;
    return [
      {
        value: p.value,
        label: p.label ?? p.children,
        disabled: p.disabled,
        labelBefore: p.labelBefore,
        ariaLabel: p.ariaLabel,
      },
    ];
  });
}
export interface RadiosChangePayload {
  value: string | null;
  originalEvent: Event | undefined;
  option: RadioOptionConfig | null;
}
export interface RadiosEvents {
  change: (event: RadiosChangePayload) => void;
}
export interface RadioItem {
  element: HTMLElement;
  input: HTMLInputElement;
  label: HTMLLabelElement;
  config: RadioOptionConfig;
  destroy: () => void;
}
export interface RadioGroupHandle extends HTMLDivElement {
  readonly element: HTMLDivElement;
  readonly radios: RadioItem[];
  readonly lifecycle: { destroy: () => void };
  getClass(name: string): string;
  getValue(): string | null;
  setValue(value: string | null): RadioGroupHandle;
  getSelected(): RadioOptionConfig | null;
  addOption(option: RadioOptionConfig): RadioGroupHandle;
  removeOption(value: string): RadioGroupHandle;
  enable(): RadioGroupHandle;
  disable(): RadioGroupHandle;
  isDisabled(): boolean;
  enableOption(value: string): RadioGroupHandle;
  disableOption(value: string): RadioGroupHandle;
  on<K extends keyof RadiosEvents>(
    name: K,
    callback: RadiosEvents[K],
  ): RadioGroupHandle;
  off<K extends keyof RadiosEvents>(
    name: K,
    callback: RadiosEvents[K],
  ): RadioGroupHandle;
  destroy(): void;
}
export interface RadioGroupProps
  extends
    Omit<RadioPrimitive.RadioGroupProps, "value" | "defaultValue" | "onChange">,
    Omit<AppearanceProps, "variant" | "labelPosition"> {
  labelPosition?: "start" | "end";
  labelBefore?: boolean;
  direction?: "horizontal" | "vertical";
  options?: RadioOptionConfig[];
  label?: string;
  ariaLabel?: string;
  form?: string;
  value?: string | null;
  defaultValue?: string | null;
  onChange?: (event: RadiosChangePayload) => void;
}
const RadioGroupImpl = forwardRef<
  HTMLDivElement,
  RadioGroupProps & { onNullableValueChange?: (value: string | null) => void }
>(function RadioGroup(rawProps, ref) {
  const [overrides, setOverrides] = useState<Partial<RadioGroupProps>>({}),
    configuration = { ...rawProps, ...overrides },
    labelPosition =
      configuration.labelPosition ??
      (configuration.labelBefore ? "start" : "end");
  const {
    options: givenOptions,
    children,
    label,
    ariaLabel,
    className,
    value,
    defaultValue,
    onValueChange,
    onNullableValueChange,
    onChange,
    direction,
    orientation = "horizontal",
    name,
    form,
    required,
    disabled,
    loop = true,
    asChild: _asChild,
    ...props
  } = useAppearanceProps({
    ...configuration,
    labelPosition,
    variant: "outline" as const,
  });
  const declarations = radioDeclarations(children);
  const options = givenOptions ?? declarations,
    orientationValue = direction ?? orientation,
    initial = useRef(
      defaultValue !== undefined ? defaultValue : (value ?? null),
    ),
    [internal, setInternal] = useState<string | null>(initial.current),
    controlled = value !== undefined;
  const selectedRaw = controlled ? (value ?? null) : internal,
    selected =
      selectedRaw !== null &&
      options.some((option) => option.value === selectedRaw)
        ? selectedRaw
        : null;
  const [preview, setPreview] = useState<string | null>(null),
    [destroyed, setDestroyed] = useState(false),
    root = useRef<HTMLDivElement>(null),
    inputs = useRef(new Map<string, HTMLInputElement>()),
    buttons = useRef(new Map<string, HTMLButtonElement>()),
    labels = useRef(new Map<string, HTMLLabelElement>()),
    alive = useRef(true),
    generated = useId();
  const { dir: ownerDir } = useMaterialFluid(),
    dir = props.dir ?? ownerDir;
  const latest = useRef({
    options,
    selected,
    disabled,
    controlled,
    onValueChange,
    onNullableValueChange,
    onChange,
  });
  latest.current = {
    options,
    selected,
    disabled,
    controlled,
    onValueChange,
    onNullableValueChange,
    onChange,
  };
  const listeners = useRef(new Set<RadiosEvents["change"]>());
  function apply(next: string | null) {
    if (!alive.current) return;
    const current = latest.current,
      previous = current.selected,
      known =
        next !== null &&
        current.options.some((option) => option.value === next),
      result = known ? next : null;
    if (!current.controlled) {
      current.selected = result;
      setInternal(result);
      for (const [value, input] of inputs.current)
        input.checked = result !== null && value === result;
    }
    if (previous !== result) {
      current.onValueChange?.(result ?? "");
      current.onNullableValueChange?.(result);
    }
    return result;
  }
  function activate(value: string) {
    const input = inputs.current.get(value);
    if (input && !input.matches(":disabled")) input.click();
  }
  function mutateOptions(next: RadioOptionConfig[]) {
    latest.current.options = next;
    setOverrides((previous) => ({ ...previous, options: next }));
    if (
      latest.current.selected !== null &&
      !next.some((option) => option.value === latest.current.selected)
    )
      apply(null);
  }
  function destroy() {
    alive.current = false;
    listeners.current.clear();
    setPreview(null);
    setDestroyed(true);
  }
  useLayoutEffect(() => {
    for (const [value, input] of inputs.current) {
      input.defaultChecked =
        initial.current !== null && value === initial.current;
      input.checked = selected !== null && value === selected;
    }
  }, [selected, options]);
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const change = (event: Event) => {
      if(!alive.current)return;
      const target = event.target;
      if (
        !(target instanceof HTMLInputElement) ||
        target.type !== "radio" ||
        !target.checked
      )
        return;
      const option = latest.current.options.find(
        (option) => inputs.current.get(option.value) === target,
      );
      if (!option || target.matches(":disabled")) return;
      apply(option.value);
      const payload = {
        value: option.value || null,
        originalEvent: event,
        option,
      };
      latest.current.onChange?.(payload);
      if (alive.current)
        for (const listener of listeners.current) listener(payload);
      if (latest.current.controlled)
        for (const [value, input] of inputs.current)
          input.checked =
            latest.current.selected !== null &&
            value === latest.current.selected;
    };
    element.addEventListener("change", change);
    return () => element.removeEventListener("change", change);
  }, [destroyed]);
  useEffect(() => {
    const owner = inputs.current.values().next().value?.form;
    if (!owner) return;
    const reset = (event: Event) => queueMicrotask(() => {
      if (event.defaultPrevented || !alive.current) return;
      apply(initial.current);
      setPreview(null);
    });
    owner.addEventListener("reset", reset);
    return () => owner.removeEventListener("reset", reset);
  }, [form, options.length, destroyed]);
  useEffect(() => {
    if (destroyed) return;
    alive.current = true;
    const reset = () => setPreview(null);
    window.addEventListener("pointerup", reset);
    window.addEventListener("pointercancel", reset);
    return () => {
      alive.current = false;
      listeners.current.clear();
      window.removeEventListener("pointerup", reset);
      window.removeEventListener("pointercancel", reset);
    };
  }, [destroyed]);
  function keydown(
    event: React.KeyboardEvent<HTMLButtonElement>,
    value: string,
  ) {
    if (event.defaultPrevented) return;
    const enabled = latest.current.options.filter(
        (option) =>
          !disabled &&
          !option.disabled &&
          !inputs.current.get(option.value)?.matches(":disabled"),
      ),
      index = enabled.findIndex((option) => option.value === value);
    let next = -1;
    const backward =
        orientationValue === "vertical"
          ? event.key === "ArrowUp"
          : event.key === (dir === "rtl" ? "ArrowRight" : "ArrowLeft"),
      forward =
        orientationValue === "vertical"
          ? event.key === "ArrowDown"
          : event.key === (dir === "rtl" ? "ArrowLeft" : "ArrowRight");
    if (event.key === "Home") next = 0;
    else if (event.key === "End") next = enabled.length - 1;
    else if (backward || forward) {
      const offset = index + (backward ? -1 : 1);
      next = loop
        ? (offset + enabled.length) % enabled.length
        : Math.max(0, Math.min(enabled.length - 1, offset));
    } else if (event.key === "Enter") {
      event.preventDefault();
      return;
    } else if (event.key === " ") {
      event.preventDefault();
      if (!event.repeat) activate(value);
      return;
    } else return;
    event.preventDefault();
    if (next >= 0 && enabled[next]) {
      buttons.current.get(enabled[next].value)?.focus();
      activate(enabled[next].value);
    }
  }
  const tabValue =
    options.find(
      (option) => option.value === selected && !disabled && !option.disabled,
    )?.value ?? options.find((option) => !disabled && !option.disabled)?.value;
  if (destroyed) return null;
  return (
    <div
      {...props}
      dir={dir}
      role="radiogroup"
      aria-label={props["aria-label"] ?? ariaLabel ?? label}
      aria-orientation={orientationValue}
      aria-required={required || undefined}
      aria-disabled={disabled || undefined}
      data-orientation={orientationValue}
      className={cx("mf-radio-group", className)}
      ref={(node) => {
        root.current = node;
        if (!node) {
          setRef(ref, null);
          return;
        }
        const handle = node as RadioGroupHandle;
        const disableGroup = (value: boolean) => {
          if (!alive.current) return handle;
          latest.current.disabled = value;
          for (const item of latest.current.options) {
            const disabled = value || !!item.disabled;
            const input = inputs.current.get(item.value),
              button = buttons.current.get(item.value);
            if (input) input.disabled = disabled;
            if (button) button.disabled = disabled;
          }
          setOverrides((previous) => ({ ...previous, disabled: value }));
          return handle;
        };
        const disableOption = (value: string, disabled: boolean) => {
          if (!alive.current) return handle;
          const next = latest.current.options.map((option) =>
            option.value === value ? { ...option, disabled } : option,
          );
          mutateOptions(next);
          const input = inputs.current.get(value),
            button = buttons.current.get(value);
          if (input) input.disabled = disabled || !!latest.current.disabled;
          if (button) button.disabled = disabled || !!latest.current.disabled;
          return handle;
        };
        Object.assign(handle, {
          getValue: () => latest.current.selected || null,
          getSelected: () =>
            latest.current.options.find(
              (option) => option.value === latest.current.selected,
            ) ?? null,
          setValue: (value: string | null) => {
            apply(value);
            return handle;
          },
          getClass: (name: string) =>
            (
              ({
                radios: "mf-radio-group",
                item: "mf-choice",
                input: "mf-radio-native",
                label: "mf-radio-item-label",
                control: "mf-radio",
                circle: "mf-radio-center",
                text: "mf-radio-label",
              }) as Record<string, string>
            )[name] ?? `mf-radio-${name}`,
          addOption: (option: RadioOptionConfig) => {
            if (alive.current)
              mutateOptions([...latest.current.options, option]);
            return handle;
          },
          removeOption: (value: string) => {
            if (alive.current)
              mutateOptions(
                latest.current.options.filter(
                  (option) => option.value !== value,
                ),
              );
            return handle;
          },
          enable: () => disableGroup(false),
          disable: () => disableGroup(true),
          isDisabled: () => !!latest.current.disabled,
          enableOption: (value: string) => disableOption(value, false),
          disableOption: (value: string) => disableOption(value, true),
          on: (_name: "change", callback: RadiosEvents["change"]) => {
            if (alive.current) listeners.current.add(callback);
            return handle;
          },
          off: (_name: "change", callback: RadiosEvents["change"]) => {
            listeners.current.delete(callback);
            return handle;
          },
          destroy,
        });
        Object.defineProperties(handle, {
          element: { get: () => node, configurable: true },
          lifecycle: { get: () => ({ destroy }), configurable: true },
          radios: {
            get: () =>
              latest.current.options.flatMap((config) => {
                const input = inputs.current.get(config.value),
                  label = labels.current.get(config.value);
                return input && label
                  ? [
                      {
                        element: label,
                        input,
                        label,
                        config,
                        destroy: () => handle.removeOption(config.value),
                      },
                    ]
                  : [];
              }),
            configurable: true,
          },
        });
        setRef(ref, handle);
      }}
    >
      {options.map((option, index) => (
        <label
          key={option.value}
          ref={(node) => {
            if (node) labels.current.set(option.value, node);
            else labels.current.delete(option.value);
          }}
          className="mf-choice mf-radio-item-label"
          data-label-position={
            option.labelBefore === undefined
              ? labelPosition
              : option.labelBefore
                ? "start"
                : "end"
          }
          onClick={(event) => {
            if (
              !(event.target as Element).closest(
                "button,input,a,select,textarea",
              )
            ) {
              event.preventDefault();
              if (event.target === event.currentTarget && !disabled && !option.disabled && !inputs.current.get(option.value)?.matches(":disabled")) activate(option.value);
            }
          }}
          onPointerDown={(event) => {
            const interactive = (event.target as Element).closest(
              "a,button,input,select,textarea",
            );
            if (
              interactive !== buttons.current.get(option.value)
            )
              return;
            if (
              event.button === 0 &&
              !disabled &&
              !option.disabled &&
              !inputs.current.get(option.value)?.matches(":disabled")
            )
              setPreview(option.value);
          }}
          onPointerUp={(event) => {
            if (event.button === 0 && preview === option.value && (event.target as Element).closest("button") === buttons.current.get(option.value)) {
              activate(option.value);
              setPreview(null);
            }
          }}
          onPointerCancel={() => setPreview(null)}
        >
          <button
            type="button"
            value={option.value}
            form={form}
            ref={(node) => {
              if (node) buttons.current.set(option.value, node);
              else buttons.current.delete(option.value);
            }}
            role="radio"
            aria-checked={selected === option.value}
            aria-label={option.ariaLabel}
            aria-labelledby={
              option.ariaLabel ? undefined : `${generated}-${index}-label`
            }
            disabled={disabled || option.disabled}
            tabIndex={option.value === tabValue ? 0 : -1}
            className="mf-radio"
            data-state={selected === option.value ? "checked" : "unchecked"}
            onClick={(event) => {
              event.preventDefault();
              activate(option.value);
            }}
            onKeyDown={(event) => keydown(event, option.value)}
          >
            <span className="mf-radio-dot">
              <ChoiceFill
                radio
                active={selected === option.value || preview === option.value}
                radioPreview={
                  preview !== null && preview !== selected
                    ? preview === option.value
                      ? "incoming"
                      : selected === option.value
                        ? "outgoing"
                        : undefined
                    : undefined
                }
              />
            </span>
          </button>
          <input
            className="mf-checkbox-native mf-radio-native"
            type="radio"
            aria-hidden="true"
            tabIndex={-1}
            name={name || generated}
            value={option.value}
            form={form}
            required={required}
            disabled={disabled || option.disabled}
            defaultChecked={initial.current === option.value}
            ref={(node) => {
              if (node) inputs.current.set(option.value, node);
              else inputs.current.delete(option.value);
            }}
            onInvalid={(event) => {
              event.preventDefault();
              const first = latest.current.options.find(
                (item) => !inputs.current.get(item.value)?.matches(":disabled"),
              );
              if (first) buttons.current.get(first.value)?.focus();
            }}
          />
          <span id={`${generated}-${index}-label`} className="mf-radio-label">
            {option.label}
          </span>
        </label>
      ))}
    </div>
  );
});
export const RadioGroup: React.ForwardRefExoticComponent<
  RadioGroupProps & React.RefAttributes<HTMLDivElement>
> = RadioGroupImpl;
export interface RadiosProps extends Omit<RadioGroupProps, "onValueChange"> {
  onValueChange?: (value: string | null) => void;
}
/** Reference-compatible alias; existing RadioGroup keeps its horizontal default. */
export const Radios = forwardRef<HTMLDivElement, RadiosProps>(function Radios(
  { onValueChange, ...props },
  ref,
) {
  return (
    <RadioGroupImpl
      {...props}
      onNullableValueChange={onValueChange}
      onKeyDownCapture={(event) => {
        props.onKeyDownCapture?.(event);
        if (event.defaultPrevented || event.key !== "Enter") return;
        const button = (event.target as Element).closest<HTMLButtonElement>(
          'button[role="radio"]',
        );
        if (!button) return;
        event.preventDefault();
        if (event.repeat) return;
        const form = button.form;
        if (!form) return;
        const submitter = Array.from(form.elements).find(
          (element) =>
            (element instanceof HTMLButtonElement &&
              element.type === "submit") ||
            (element instanceof HTMLInputElement &&
              ["submit", "image"].includes(element.type)),
        ) as HTMLButtonElement | HTMLInputElement | undefined;
        if (submitter?.matches(":disabled")) return;
        form.requestSubmit(submitter);
      }}
      direction={props.direction ?? props.orientation ?? "vertical"}
      ref={ref}
    />
  );
});
export {Switch,type SwitchProps,type SwitchHandle,type SwitchChangePayload,type SwitchEvents,type SwitchTapPayload,type SwitchSwipePayload} from './switch';
export { Slider, type SliderProps, type SliderHandle, type SliderApi, type SliderEvent, type SliderColor, type SliderSize, type SliderValue } from "./slider";
export interface NativeInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
}
// Internal utility keeps native refs composable across public field wrappers.
export { setRef };

export { ExtendedFAB, extendedFABSizes } from "./extended-fab";
export type {
  ExtendedFABProps,
  ExtendedFABHandle,
  ExtendedFABSize,
  ExtendedFABWidth,
  ExtendedFABEvents,
} from "./extended-fab";
