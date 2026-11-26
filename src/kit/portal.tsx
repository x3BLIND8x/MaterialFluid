import { createPortal } from "react-dom";
import {
  Children,
  cloneElement,
  isValidElement,
  useLayoutEffect,
  useRef,
  type ReactElement,
  type ReactNode,
} from "react";
import { appearanceClasses } from "./appearance";
import { cx } from "./utils";
import { useMaterialFluid } from "./provider";
/** Preserve the provider tree while escaping clipping ancestors in the top layer. */
export function TopLayer({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  const element = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = element.current;
    if (!enabled || !node?.showPopover) return;
    node.showPopover();
    return () => { if (node.matches(":popover-open")) node.hidePopover(); };
  }, [enabled]);
  return enabled ? <div ref={element} popover="manual" className="mf-menu-top-layer">{children}</div> : <>{children}</>;
}
function PortalScope({ source, children }: { source?: HTMLElement | null; children: ReactNode }) {
  const scope = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = scope.current;
    if (!node || !source) return;
    const sync = () => {
      for (const attribute of Array.from(node.attributes)) if (attribute.name !== "data-mf-portal-scope") node.removeAttribute(attribute.name);
      for (const attribute of Array.from(source.attributes)) if (attribute.name !== "id") node.setAttribute(attribute.name, attribute.value);
      node.classList.add("mf-root"); node.style.display = "contents";
    };
    sync();
    const observer = new MutationObserver(sync); observer.observe(source, { attributes: true });
    return () => observer.disconnect();
  }, [source]);
  return <div ref={scope} data-mf-portal-scope="" className="mf-root" style={{ display: "contents" }}>{children}</div>;
}
export function Portal({
  children,
  className,
  container,
}: {
  children: ReactNode;
  className?: string;
  container?: HTMLElement | null;
}) {
  const { portalContainer } = useMaterialFluid();
  const target = container ?? portalContainer;
  const appearance = appearanceClasses(className);
  const content = appearance ? Children.map(children, child => {
    if (!isValidElement(child)) return child;
    const element = child as ReactElement<{ className?: string }>;
    return cloneElement(element, { className: cx(element.props.className, appearance) });
  }) : children;
  return target
    ? createPortal(
        container && target !== portalContainer ? <PortalScope source={portalContainer}>{content}</PortalScope> : content,
        target,
      )
    : null;
}
