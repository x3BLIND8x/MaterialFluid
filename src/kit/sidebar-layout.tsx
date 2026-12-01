import { forwardRef, useEffect, useState, type HTMLAttributes, type ReactNode } from "react";
import { cx } from "./utils";
import "./sidebar-layout.css";

export type SidebarVariant = "sidebar" | "floating" | "inset";
export interface SidebarLayoutProps extends HTMLAttributes<HTMLDivElement> {
  variant?: SidebarVariant;
  collapsed?: boolean;
  defaultCollapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  collapsible?: "icon" | "offcanvas" | "none";
  side?: "start" | "end";
  keyboardShortcut?: boolean;
  sidebar: ReactNode;
  children: ReactNode;
}
/** Composes navigation and the complete adjacent workspace. Collapse behavior is owned by the caller. */
export const SidebarLayout = forwardRef<HTMLDivElement, SidebarLayoutProps>(function SidebarLayout({ variant = "sidebar", collapsed, defaultCollapsed = false, onCollapsedChange, collapsible = "icon", side = "start", keyboardShortcut = false, sidebar, children, className, ...props }, ref) {
  const [uncontrolled, setUncontrolled] = useState(defaultCollapsed);
  const isCollapsed = collapsible !== "none" && (collapsed ?? uncontrolled);
  useEffect(() => {
    if (!keyboardShortcut || collapsible === "none") return;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if ((!event.metaKey && !event.ctrlKey) || event.altKey || event.shiftKey || event.key.toLowerCase() !== "b" || target?.isContentEditable || target?.closest("input, textarea, select, [contenteditable=true]")) return;
      event.preventDefault();
      const next = !isCollapsed;
      if (collapsed === undefined) setUncontrolled(next);
      onCollapsedChange?.(next);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [keyboardShortcut, collapsible, collapsed, isCollapsed, onCollapsedChange]);
  return <div {...props} ref={ref} className={cx("mf-sidebar-layout", className)} data-variant={variant} data-side={side} data-collapsible={collapsible} data-collapsed={isCollapsed || undefined}>{sidebar}<div className="mf-sidebar-workspace">{children}</div></div>;
});
export interface SidebarPanelProps extends HTMLAttributes<HTMLElement> { children: ReactNode; }
export const SidebarPanel = forwardRef<HTMLElement, SidebarPanelProps>(function SidebarPanel({className, children, ...props}, ref) {
  return <aside {...props} ref={ref} className={cx("mf-sidebar-panel", className)}>{children}</aside>;
});
