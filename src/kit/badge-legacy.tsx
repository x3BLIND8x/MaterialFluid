import {forwardRef,type HTMLAttributes} from 'react';
import {useAppearanceProps,useSizePolicy,type AppearanceProps} from './appearance';
import {miscColorStyle,statusColors,type MiscColor} from './misc-colors';
import {useMaterialFluid} from './provider';
import {cx} from './utils';
export interface LegacyBadgeProps
  extends HTMLAttributes<HTMLSpanElement>, AppearanceProps {
  /** A notification dot keeps its accessible name without displaying text. */
  presentation?: "label" | "dot";
  color?: MiscColor;
  tone?: "neutral" | "primary" | "success" | "error" | "warning" | "info";
}
export const LegacyBadge = forwardRef<HTMLSpanElement, LegacyBadgeProps>(
  function Badge(rawProps, ref) {
    const { locale } = useMaterialFluid();
    const {
      tone = "primary",
      color,
      presentation = "label",
      children,
      className,
      ...props
    } = useAppearanceProps(useSizePolicy("badge", { ...rawProps, variant: "outline" }));

    return (
      <span
        {...props}
        ref={ref}
        data-presentation={presentation}
        role={props.role ?? (presentation === "dot" ? "img" : undefined)}
        aria-label={props['aria-label'] ?? (presentation === "dot" ? (typeof children === "string" ? children : locale === "fa" ? "اعلان جدید" : "New notification") : undefined)}
        data-color={color ?? (tone in statusColors ? statusColors[tone as keyof typeof statusColors] : undefined)}
        style={{ ...((color || tone in statusColors) ? miscColorStyle(color ?? statusColors[tone as keyof typeof statusColors]) : {}), ...props.style }}
        className={cx("mf-badge", `mf-tone--${tone}`, className)}
      >{presentation === "label" ? children : null}</span>
    );
  },
);
