import { useSizePolicy } from "./appearance";
import {
  CircularWave,
} from "./wavy-progress";
export type { ProgressWaveOptions } from "./wavy-progress";
import { useSizeDimensions } from "./size-motion";
import {
  useAppearanceProps,
  type AppearanceProps,
  type ComponentSize,
} from "./appearance";
import {
  forwardRef,
  useRef,
  type HTMLAttributes,
  type ReactNode,
} from "react";
export { NotificationCenter, useNotifications } from "./notifications";
export type {
  NotificationInput,
  NotificationAction,
  NotificationRecord,
  NotificationCenterProps,
} from "./notifications";
import { cx, setRef } from "./utils";
import { AnimatedIcon } from "./icons";
import { useMaterialFluid } from "./provider";
export {Alert} from './alert';
export type {AlertProps,AlertHandle,AlertAction,AlertTone,AlertEvent} from './alert';
export {Toast} from './toast';
export type {ToastProps,ToastHandle} from './toast';
export {Snackbar,clearSnackbars} from './snackbar';
export type {SnackbarProps,SourceSnackbarProps} from './snackbar';
export type * from './snackbar-types';
export {Progress,type ProgressProps,type ProgressHandle,type ProgressVariant,type ProgressShape,type ProgressThickness,type ProgressDetail} from './progress';
export type {ProgressSegment} from './progress-legacy';
export interface SpinnerProps
  extends HTMLAttributes<HTMLSpanElement>, Omit<AppearanceProps, "size"> {
  label: string;
  size?: number | ComponentSize;
}
export const Spinner = forwardRef<HTMLSpanElement, SpinnerProps>(
  function Spinner(rawProps, ref) {
    const {
      label,
      size: requestedSize = 28,
      className,
      ...props
    } = useAppearanceProps(rawProps, { preserveSize: true });
    const size =
      typeof requestedSize === "number"
        ? requestedSize
        : { sm: 16, md: 28, lg: 40 }[requestedSize];
    const { motion: mode, reducedMotion, buttonMotion } = useMaterialFluid();
    const node = useRef<HTMLSpanElement>(null);
    const diameter = useSizeDimensions(node, size, {
      expressive: mode === "expressive" && !reducedMotion,
      stiffness: buttonMotion.stiffness,
      damping: buttonMotion.sizeDamping,
      mass: buttonMotion.mass,
      style: props.style,
    });

    return (
      <span
        {...props}
        ref={(element) => {
          node.current = element;
          setRef(ref, element);
        }}
        role="status"
        aria-label={label}
        className={cx("mf-spinner", className)}
        style={{ width: diameter, height: diameter, ...props.style }}
      >
        <CircularWave animated={mode === "expressive" && !reducedMotion} />
        <span className="mf-sr">{label}</span>
      </span>
    );
  },
);
export interface SkeletonProps
  extends HTMLAttributes<HTMLDivElement>, AppearanceProps {
  width?: string | number;
  height?: string | number;
  rounded?: boolean;
}
export const Skeleton = forwardRef<HTMLDivElement, SkeletonProps>(
  function Skeleton(rawProps, ref) {
    const {
      width = "100%",
      height = 20,
      rounded = false,
      className,
      ...props
    } = useAppearanceProps(
      useSizePolicy("skeleton", { ...rawProps, variant: "outline" }),
    );

    return (
      <div
        {...props}
        ref={ref}
        aria-hidden="true"
        className={cx(
          "mf-skeleton",
          rounded && "mf-skeleton--round",
          className,
        )}
        style={{ width, height, ...props.style }}
      />
    );
  },
);
export interface EmptyStateProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "title">, AppearanceProps {
  title: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  action?: ReactNode;
}
export const EmptyState = forwardRef<HTMLDivElement, EmptyStateProps>(
  function EmptyState(rawProps, ref) {
    const { title, description, icon, action, className, ...props } =
      useAppearanceProps(
        useSizePolicy("empty-state", { ...rawProps, variant: "outline" }),
      );

    return (
      <div {...props} ref={ref} className={cx("mf-empty", className)}>
        {icon ?? <AnimatedIcon name="search" size={32} />}
        <h3>{title}</h3>
        {description && <p>{description}</p>}
        {action}
      </div>
    );
  },
);
