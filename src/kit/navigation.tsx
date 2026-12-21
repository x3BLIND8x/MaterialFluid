import {Progress} from "./progress";
import { selectionTransition } from "./selection-motion";
import {useTabsController,type TabsControllerProps,type TabsHandle,type TabsIndicatorConfig} from './tabs-api';
import {Badge,type BadgeProps} from './surfaces';
import {miscColors,type MiscColor} from './misc-colors';
import {tabIdFor,tabPanelIdFor,tabBadgeIsDot,tabBadgeText} from './tabs-state';
import {localizeDigits} from './numerals';
import './tabs.css';
export {Tab} from './tabs-api';
export type {TabsHandle,TabHandle,TabProps,TabsChangeEvent,TabConfig,TabEvents,TabsVariant,TabState,TabBadgeConfig,TabsIndicatorConfig,TabsIndicatorHandle,TabBadgeHandle} from './tabs-api';
import { useSizePolicy } from "./appearance";
import { Tree, type TreeItem } from "./tree";
import { useAppearanceProps, useComponentAppearance, appearanceClasses, type AppearanceProps } from "./appearance";
import {
  forwardRef,
  useId,
  useEffect,
  useRef,
  useState,
  useLayoutEffect,
  type HTMLAttributes,
  type AnchorHTMLAttributes,
  type ReactNode,
} from "react";
import * as TabsPrimitive from "@radix-ui/react-tabs";
import { AnimatePresence, motion, useMotionValue, useTransform, type MotionValue } from "motion/react";
import { useMaterialFluid } from "./provider";
import { useControllable, cx } from "./utils";
import { GhostLink } from "./ghost-link";
import { Menu } from "./menu";
import { IconButton } from "./controls";
import { useButtonPressAnimation } from "./button-press";
import { AnimatedIcon,type IconName } from "./icons";
function NavigationSelection({ id, className, keepPill = false, pressScale,tabIndicator }: { id: string; className?: string; keepPill?: boolean; pressScale?: MotionValue<number>;tabIndicator?:{line:boolean;config:TabsIndicatorConfig;visible:boolean;color?:string;instant:boolean;revision:number} }) {
  const { motion: mode, reducedMotion, buttonMotion } = useMaterialFluid();
  const animated = mode === "expressive" && !reducedMotion;
  const element = useRef<HTMLSpanElement>(null);
  const ownScale = useMotionValue(1);
  const scale = pressScale ?? ownScale;
  const radius = useMotionValue(24);
  const [indicatorGeometry,setIndicatorGeometry]=useState<{left:number;width:number}|null>(null);
  const { press, release } = useButtonPressAnimation(ownScale, animated && !pressScale, { scale: 1 - buttonMotion.pressDepth / 100, stiffness: buttonMotion.stiffness, damping: buttonMotion.damping, mass: buttonMotion.mass });
  useEffect(() => {
    if (pressScale) return;
    const trigger = element.current?.parentElement;
    if (!trigger) return;
    const down = (event: PointerEvent) => { if (event.button === 0) press(); };
    const keyDown = (event: KeyboardEvent) => { if (!event.repeat && ["Enter", " "].includes(event.key)) press(); };
    const keyUp = (event: KeyboardEvent) => { if (["Enter", " "].includes(event.key)) release(); };
    trigger.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    trigger.addEventListener("pointerleave", release);
    trigger.addEventListener("keydown", keyDown);
    trigger.addEventListener("keyup", keyUp);
    trigger.addEventListener("blur", release);
    return () => {
      trigger.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
      trigger.removeEventListener("pointerleave", release);
      trigger.removeEventListener("keydown", keyDown);
      trigger.removeEventListener("keyup", keyUp);
      trigger.removeEventListener("blur", release);
    };
  }, [press, release, pressScale]);
  const boundedScale = useTransform(scale, value => Math.min(1, value));
  const pressedRadius = useTransform(() => Math.max(6, radius.get() * (1 - Math.max(0, 1 - scale.get()) * buttonMotion.radiusDepthRatio)));
  useLayoutEffect(() => {
    const node = element.current;
    if (!node) return;
    const measure = () => radius.set(Math.min(parseFloat(getComputedStyle(node).getPropertyValue("--mf-ui-radius")) || 24, node.offsetWidth / 2, node.offsetHeight / 2));
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure); observer.observe(node);
    return () => observer.disconnect();
  }, [radius]);
  useLayoutEffect(()=>{
    const node=element.current,parent=node?.parentElement;if(!node||!parent||!tabIndicator?.line){setIndicatorGeometry(null);return;}
    const label=parent.querySelector<HTMLElement>('.mf-tab-text');
    const measure=()=>{const box=parent.getBoundingClientRect(),text=label?.getBoundingClientRect(),strategy=tabIndicator.config.widthStrategy??'auto';let width:number;
      if(strategy==='fixed')width=tabIndicator.config.fixedWidth??40;
      else if(strategy==='dynamic')width=Math.max(box.width/2,30);
      else if(strategy==='content')width=text?Math.max(text.width,30):tabIndicator.config.fixedWidth??40;
      else width=text?Math.max(text.width-4,24):Math.max(box.width/2,30);
      const centeredOnText=!!text&&(strategy==='content'||strategy==='auto'),left=centeredOnText?text!.left-box.left+(text!.width-width)/2:(box.width-width)/2;
      setIndicatorGeometry(previous=>previous&&Math.abs(previous.left-left)<.1&&Math.abs(previous.width-width)<.1?previous:{left,width});
    };
    measure();parent.addEventListener('mf-tab-layout',measure);const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(measure);observer?.observe(parent);if(label)observer?.observe(label);
    return()=>{parent.removeEventListener('mf-tab-layout',measure);observer?.disconnect();};
  },[tabIndicator?.line,tabIndicator?.config.widthStrategy,tabIndicator?.config.fixedWidth,tabIndicator?.revision]);
  const indicatorStyle=tabIndicator?{opacity:tabIndicator.visible?1:0,backgroundColor:tabIndicator.color??(tabIndicator.line?'var(--mf-primary-plain-ink)':undefined),...(tabIndicator.line?{inset:'auto',top:'auto',bottom:0,left:indicatorGeometry?.left??0,right:'auto',width:indicatorGeometry?.width??'100%',height:tabIndicator.config.height??3}:{})}:{};
  return <motion.span ref={element} className={cx("mf-selection", className)} data-mf-tabs-indicator={tabIndicator?true:undefined} aria-hidden="true" initial={false}
    layoutId={animated ? id : undefined} style={{ scale: boundedScale, borderRadius: keepPill ? "var(--mf-ui-radius)" : pressedRadius,...indicatorStyle }}
    transition={animated&&!tabIndicator?.instant ? selectionTransition : { duration: 0 }} />;
}

export interface NavItem {
  value: string;
  label: ReactNode;
  icon?: ReactNode;
  disabled?: boolean;
  href?: string;
  className?: string;
}
export interface NavigationProps
  extends
    Omit<HTMLAttributes<HTMLElement>, "defaultValue" | "onChange">,
    AppearanceProps {
  items: NavItem[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  label: string;
  /** Share the moving indicator across visually grouped navigation lists. */
  selectionId?: string;
}
export interface TabsProps extends Omit<NavigationProps, "items"|"label"|"value"|"defaultValue"|"variant">,TabsControllerProps {
  variant?:"cards"|"pills"|"ghost"|"primary";
  label?:string;ariaLabel?:string;autoActivate?:boolean;scrollable?:boolean;
  orientation?:"horizontal"|"vertical";
}
export const Tabs = forwardRef<HTMLDivElement|TabsHandle, TabsProps>(
  function Tabs(rawProps, ref) {
    const controller=useTabsController(rawProps,ref);
    const {
      items:_items,tabs:_tabs,children:_children,groupId:_groupId,on:_on,onChange:_change,indicator:_indicator,responsive:_responsive,
      ariaLabel,autoActivate,scrollable,
      selectionId,
      orientation="horizontal",
      label,
      value:_value,
      defaultValue:_defaultValue,
      onValueChange:_onValueChange,
      className,
      ...props
    } = useAppearanceProps({ ...rawProps, variant: "primary" });

    const items=controller.tabs.map(tab=>{const config=tab.getConfig();return {...config,tab,value:tab.getValue(),label:config.text,disabled:tab.isDisabled()};});
    const selected=controller.selected,set=controller.select;
    const variant = rawProps.variant === "primary" || rawProps.variant === "pills" ? "pills" : "cards";
    const cardTabs = variant === "cards";
    const effectiveScrollable = cardTabs || (scrollable ?? false);
    const { dir, locale, motion: mode, reducedMotion, buttonMotion } = useMaterialFluid();
    const pressScale = useMotionValue(1);
    const [previewValue, setPreviewValue] = useState<string | null>(null);
    const indicatorTarget = previewValue === null ? controller.indicator.target : items.find(item => item.value === previewValue)?.tab;
    const drag = useRef<{ id: number; startX: number; startY: number; list: HTMLElement } | null>(null);
    const tabAt = (list: HTMLElement, x: number, y: number) => Array.from(list.querySelectorAll<HTMLButtonElement>('[role="tab"]')).find(tab => {
      const box = tab.getBoundingClientRect();
      return !tab.disabled && x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
    });
    const { press, release } = useButtonPressAnimation(pressScale, !cardTabs && mode === "expressive" && !reducedMotion, {
      scale: 1 - buttonMotion.pressDepth / 100, stiffness: buttonMotion.stiffness, damping: buttonMotion.damping, mass: buttonMotion.mass,
    });
    const finishDrag = (root: HTMLElement, cancel: boolean, x?: number, y?: number) => {
      const pointer = drag.current;
      if (!pointer) return;
      drag.current = null;
      setPreviewValue(null);
      if (!cancel && x !== undefined && y !== undefined) {
        const tab = tabAt(pointer.list, x, y);
        if (tab) { set(tab.dataset.mfTabValue!); tab.focus({ preventScroll: true }); }
      }
      if (root.hasPointerCapture(pointer.id)) root.releasePointerCapture(pointer.id);
      release();
    };
    useEffect(() => {
      window.addEventListener("pointerup", release);
      window.addEventListener("pointercancel", release);
      return () => { window.removeEventListener("pointerup", release); window.removeEventListener("pointercancel", release); };
    }, [release]);
    const id = useId();
    useLayoutEffect(() => {
      const list = controller.root.current?.querySelector<HTMLElement>(':scope > [role="tablist"]');
      if (!list) return;
      const tabs = Array.from(list.querySelectorAll<HTMLElement>(':scope > [role="tab"]'));
      const measure = () => {
        const style = getComputedStyle(list), vertical = orientation === 'vertical';
        // Resting layout determines scrolling; spring transforms must not create scrollbars.
        const content = tabs.reduce((total, tab) => total + (vertical ? tab.offsetHeight : tab.offsetWidth), 0)
          + Math.max(0, tabs.length - 1) * (parseFloat(vertical ? style.rowGap : style.columnGap) || 0)
          + (parseFloat(vertical ? style.paddingTop : style.paddingLeft) || 0)
          + (parseFloat(vertical ? style.paddingBottom : style.paddingRight) || 0);
        list.dataset.contentOverflow = String(content > (vertical ? list.clientHeight : list.clientWidth) + 1);
      };
      measure();
      const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
      observer?.observe(list);
      tabs.forEach(tab => observer?.observe(tab));
      return () => observer?.disconnect();
    });
    const ids=(item:typeof items[number])=>{const suffix=items.filter(other=>other.value===item.value).length>1?`-${item.tab.key}`:'';return {tab:tabIdFor(controller.groupId,item.value)+suffix,panel:tabPanelIdFor(controller.groupId,item.value)+suffix};};
    useLayoutEffect(()=>{
      const root=controller.root.current;if(!root)return;
      const document=root.ownerDocument;
      const linkPanels=()=>{const panels=Array.from(document.querySelectorAll<HTMLElement>('[role="tabpanel"]')),elements=new Map(Array.from(root.querySelectorAll<HTMLElement>('[data-mf-tab-key]')).map(element=>[element.dataset.mfTabKey,element]));
      for(const item of items){const element=elements.get(item.tab.key);if(!element)continue;const names=ids(item);
        const panel=panels.find(panel=>panel.getAttribute('aria-labelledby')===names.tab)??document.getElementById(names.panel);
        if(panel?.getAttribute('role')==='tabpanel'){if(!panel.id)panel.id=names.panel;element.setAttribute('aria-controls',panel.id);panel.hidden=controller.model.getActiveTab()!==item.tab;}
        else element.removeAttribute('aria-controls');
      }};
      linkPanels();
      const observer=new MutationObserver(records=>{if(records.some(record=>[...record.addedNodes,...record.removedNodes].some(node=>node instanceof Element&&(node.matches('[role="tabpanel"]')||node.querySelector('[role="tabpanel"]')))))linkPanels();});
      observer.observe(document.documentElement,{childList:true,subtree:true});return()=>observer.disconnect();
    });
    if(controller.destroyed)return null;
    return (
      <TabsPrimitive.Root
        orientation={orientation}
        {...props}
        ref={controller.root}
        activationMode={(autoActivate??controller.legacy)?'automatic':'manual'}
        dir={rawProps.dir==='rtl'||rawProps.dir==='ltr'?rawProps.dir:dir}
        value={selected}
        onValueChange={set}
        className={cx("mf-tabs", className)}
        data-hierarchy={cardTabs?"cards":"primary"}
        data-variant={variant}
        data-modern={!controller.legacy||undefined}
        data-scrollable={effectiveScrollable}
        data-indicator-line={!cardTabs&&controller.indicator.line||undefined}
        onPointerDownCapture={event => {
          props.onPointerDownCapture?.(event);
          const target = (event.target as HTMLElement).closest<HTMLButtonElement>('[role="tab"]');
          const list = target?.closest<HTMLElement>('[role="tablist"]');
          if (!event.defaultPrevented && event.button === 0 && event.isPrimary && target && !target.disabled && list === event.currentTarget.querySelector(':scope > [role="tablist"]')) {
            drag.current = { id: event.pointerId, startX: event.clientX, startY: event.clientY, list: list! };
            event.currentTarget.setPointerCapture(event.pointerId);
            setPreviewValue(target.dataset.mfTabValue!);
            press();
          }
        }}
        onPointerMove={event => {
          props.onPointerMove?.(event);
          const pointer = drag.current;
          if (!pointer || pointer.id !== event.pointerId || event.defaultPrevented) return;
          if (event.pointerType === "touch" && (orientation==="vertical"?Math.abs(event.clientX-pointer.startX)>Math.max(8,Math.abs(event.clientY-pointer.startY)):Math.abs(event.clientY-pointer.startY)>Math.max(8,Math.abs(event.clientX-pointer.startX)))) {
            finishDrag(event.currentTarget, true); return;
          }
          const tab = tabAt(pointer.list, event.clientX, event.clientY);
          setPreviewValue(tab?.dataset.mfTabValue ?? null);
        }}
        onPointerUp={event => { props.onPointerUp?.(event); finishDrag(event.currentTarget, false, event.clientX, event.clientY); }}
        onPointerCancel={event => { props.onPointerCancel?.(event); finishDrag(event.currentTarget, true); }}
        onLostPointerCapture={event => { props.onLostPointerCapture?.(event); if (drag.current?.id === event.pointerId) { drag.current = null; setPreviewValue(null); release(); } }}
        onPointerLeave={event => { props.onPointerLeave?.(event); if (!drag.current) release(); }}
        onBlurCapture={event => { props.onBlurCapture?.(event); if (!event.currentTarget.contains(event.relatedTarget)) release(); }}
        onKeyDownCapture={event => {
          props.onKeyDownCapture?.(event);
          if (!event.defaultPrevented && !event.repeat && (event.target as HTMLElement).closest('[role="tab"]') && ["Enter", " ", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) press();
        }}
        onKeyUpCapture={event => { props.onKeyUpCapture?.(event); if (["Enter", " ", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) release(); }}
      >
        <TabsPrimitive.List aria-label={ariaLabel??label??(locale==='fa'?'برگه‌ها':'Tabs')} className="mf-tab-list">
          {!indicatorTarget&&!controller.indicator.destroyed&&<span data-mf-tabs-indicator="" className="mf-tabs-indicator-empty" style={{opacity:controller.indicator.visible?1:0,backgroundColor:controller.indicator.color}} hidden aria-hidden="true"/>}
          {items.map((item) => (
            <TabsPrimitive.Trigger
              key={item.tab.key}
              id={ids(item).tab}
              value={item.value}
              data-mf-tab-value={item.value}
              data-mf-tab-key={item.tab.key}
              data-has-icon={!!item.icon||undefined}
              data-has-text={!!item.tab.getText()||undefined}
              data-indicator-active={controller.indicator.visible&&!controller.indicator.destroyed&&indicatorTarget===item.tab}
              disabled={item.disabled}
              className={cx('mf-tab',item.className,item.class)}
              aria-label={`${item.ariaLabel??(item.tab.getText()||item.value)}${item.tab.isBadgeVisible()?`, ${tabBadgeIsDot(item.badgeConfig)?(locale==='fa'?'اعلان جدید':'New notification'):localizeDigits(tabBadgeText(item.tab.getBadge(),item.badgeConfig),locale)}`:''}`||item.value}
              aria-controls={item.content!==undefined?ids(item).panel:undefined}
              onFocus={event=>{
                const tab=event.currentTarget, list=tab.closest<HTMLElement>('[role="tablist"]');
                if (!list || !effectiveScrollable) return;
                const itemRect=tab.getBoundingClientRect(), listRect=list.getBoundingClientRect();
                const left=itemRect.left<listRect.left ? itemRect.left-listRect.left : itemRect.right>listRect.right ? itemRect.right-listRect.right : 0;
                const top=itemRect.top<listRect.top ? itemRect.top-listRect.top : itemRect.bottom>listRect.bottom ? itemRect.bottom-listRect.bottom : 0;
                if(left || top) list.scrollBy({left,top,behavior:"instant"});
              }}
              onMouseDown={event=>{if(event.button===0&&!event.ctrlKey)event.preventDefault();}}
              onClick={event=>{if(!event.defaultPrevented)set(item.value);}}
            >
              {indicatorTarget===item.tab&&!controller.indicator.destroyed && (
                <NavigationSelection id={selectionId ?? id} pressScale={pressScale} tabIndicator={{...controller.indicator,line:cardTabs?false:controller.indicator.line}} />
              )}
              <span>
                {item.icon&&<span className="mf-tab-icon" aria-hidden="true">{typeof item.icon==='string'?<AnimatedIcon name={item.icon as IconName} size={24}/>:item.icon}</span>}
                {item.label!==undefined&&<span className="mf-tab-text">{item.label}</span>}
                {item.tab.hasBadge()&&<Badge className="mf-tab-badge" data-badge-position={item.badgeConfig?.position??"top-right"} tone={(["primary","success","warning","info","error","neutral"].includes(item.badgeConfig?.color??"")?item.badgeConfig?.color:"error") as BadgeProps["tone"]} style={item.badgeConfig?.color==="secondary"?{background:"var(--mf-secondary-fill)",color:"var(--mf-on-secondary-fill)"}:undefined} color={item.badgeConfig?.color&&miscColors.includes(item.badgeConfig.color as MiscColor)?item.badgeConfig.color as MiscColor:undefined} presentation={tabBadgeIsDot(item.badgeConfig)?'dot':'label'} hidden={!item.tab.isBadgeVisible()} aria-hidden="true">{tabBadgeIsDot(item.badgeConfig)?'':localizeDigits(tabBadgeText(item.tab.getBadge(),item.badgeConfig),locale)}</Badge>}
              </span>
            </TabsPrimitive.Trigger>
          ))}
        </TabsPrimitive.List>
        {items.filter(item=>item.content!==undefined).map((item) => (
          <TabsPrimitive.Content
            key={item.tab.key}
            id={ids(item).panel}
            aria-labelledby={ids(item).tab}
            value={item.value}
            className="mf-tab-content"
          >
            {item.content}
          </TabsPrimitive.Content>
        ))}
      </TabsPrimitive.Root>
    );
  },
);
export interface BreadcrumbsProps
  extends HTMLAttributes<HTMLElement>, AppearanceProps {
  items: { label: ReactNode; href?: string }[];
  label?: string;
  /** Give ancestors a pill surface; the current page stays plain. */
  pill?: boolean;
  /** Collapse ancestor links into a menu. */
  collapseParents?: boolean;
}
export const Breadcrumbs = forwardRef<HTMLElement, BreadcrumbsProps>(
  function Breadcrumbs(rawProps, ref) {
    const {
      items,
      label = "Breadcrumb",
      pill = false,
      collapseParents = false,
      className,
      ...props
    } = useAppearanceProps(useSizePolicy("breadcrumbs", { ...rawProps, variant: "ghost" }));

    const pillVariant = rawProps.variant ?? "tonal";
    const { locale } = useMaterialFluid();
    const collapsed = collapseParents && items.length > 2;
    const visibleItems = collapsed ? items.slice(2) : items;

    return (
      <nav
        {...props}
        ref={ref}
        aria-label={label}
        className={cx("mf-breadcrumbs", className)}
      >
        <ol>
          {collapsed && <li><Menu label={locale === "fa" ? "صفحات والد" : "Parent pages"} trigger={<IconButton variant="ghost" size="sm" label={locale === "fa" ? "نمایش صفحات والد" : "Show parent pages"} icon="more_horiz"/>} content={<div className="mf-options-list">{items.slice(0,2).map((item,index) => item.href ? <GhostLink key={index} className="mf-menu-item" variant="ghost" href={item.href}>{item.label}</GhostLink> : <span key={index} className="mf-menu-item">{item.label}</span>)}</div>}/></li>}
          {visibleItems.map((item, i) => (
            <li key={i}>
              {(i > 0 || collapsed) && <AnimatedIcon name="chevron-right" size={12} />}{" "}
              {item.href ? (
                <GhostLink className={pill && i < visibleItems.length - 1 ? "mf-breadcrumb-pill" : undefined} variant={pill && i < visibleItems.length - 1 ? pillVariant : "ghost"} href={item.href} aria-current={i === visibleItems.length - 1 ? "page" : undefined}>{item.label}</GhostLink>
              ) : (
                <span className={cx("mf-breadcrumb-current", pill && i < visibleItems.length - 1 && `mf-breadcrumb-pill mf-variant--${pillVariant}`)} aria-current={i === visibleItems.length - 1 ? "page" : undefined}>{item.label}</span>
              )}
            </li>
          ))}
        </ol>
      </nav>
    );
  },
);
export { Pagination } from "./pagination";
export type { PaginationProps, PaginationHandle, PaginationChangeEvent, PaginationEvents } from "./pagination";
export {TopAppBar} from './top-app-bar';
export type {TopAppBarProps,TopAppBarHandle,TopAppBarType} from './top-app-bar';
function NavBase(rawProps: NavigationProps & { kind: string }) {
  const appearance = useComponentAppearance();
  const {
    items,
    value,
    defaultValue,
    onValueChange,
    label,
    kind,
    selectionId,
    className,
    ...props
  } = useAppearanceProps({ ...rawProps, variant: rawProps.variant ?? appearance.variant ?? "primary" });

  const [selected, set] = useControllable(
    value,
    defaultValue ?? items[0]?.value ?? "",
    onValueChange,
  );
  const id = useId();
  return (
    <nav
      {...props}
      aria-label={label}
      className={cx("mf-navigation", `mf-navigation--${kind}`, className)}
    >
      {items.map(item => {
        const selectedItem = item.value === selected;
        const content = <>{selectedItem && <NavigationSelection id={selectionId ?? id} keepPill />}<span className="mf-nav-item-label">{item.icon}{item.label}</span></>;
        const shared = {
          className: cx("mf-nav-item", item.className),
          "aria-current": selectedItem ? "page" as const : undefined,
          onClick: () => { if (!item.disabled) set(item.value); },
        };
        return item.href && !item.disabled
          ? <motion.a key={item.value} href={item.href} {...shared}>{content}</motion.a>
          : <motion.button key={item.value} type="button" disabled={item.disabled} {...shared}>{content}</motion.button>;
      })}
    </nav>
  );
}
export { NavigationRail, NavigationRailItem } from "./navigation-rail";
export type { NavigationRailProps, NavigationRailHandle, NavigationRailMethods, NavigationRailItemProps, NavigationRailItemConfig, NavigationRailLayout, NavigationRailBadge, NavigationRailSelectEvent, NavigationRailEvents, NavigationRailListeners } from "./navigation-rail";
export const SideNavigation = forwardRef<HTMLElement, NavigationProps>(
  function SideNavigation(props, ref) {
    return (
      <div ref={ref as React.Ref<HTMLDivElement>}>
        <NavBase {...props} kind="side" />
      </div>
    );
  },
);
/** In-page navigation. Item values are the IDs of their destination sections. */
export interface TableOfContentsProps extends Omit<NavigationProps, "items"> { items: TreeItem[]; iconMode?: "all" | "none" | "parents" }
export const TableOfContents = forwardRef<HTMLElement, TableOfContentsProps>(
  function TableOfContents(rawProps, ref) {
    const { items, value, defaultValue, onValueChange, label, iconMode = "none", className, ...props } = useAppearanceProps(rawProps);
    const [selected, set] = useControllable(value, defaultValue ?? items[0]?.value ?? "", onValueChange);
    const { motion: mode, reducedMotion } = useMaterialFluid();
    const flatten = (nodes: TreeItem[]): TreeItem[] => nodes.flatMap(item => [item, ...flatten(item.children ?? [])]);
    const headings = flatten(items);
    useEffect(() => {
      const sections = headings.map(item => document.getElementById(item.value)).filter((element): element is HTMLElement => !!element);
      if (!sections.length) return;
      const update = () => {
        const current = sections.filter(section => section.getBoundingClientRect().top <= window.innerHeight * .3).at(-1) ?? sections[0];
        set(current.id);
      };
      window.addEventListener("scroll", update, { passive: true });
      return () => window.removeEventListener("scroll", update);
    }, [items, set]);
    return <nav {...props} ref={ref} aria-label={label} className={cx("mf-toc", className)}>
      <Tree key={headings.filter(item=>item.children?.length).map(item=>item.value).join("/")} iconMode={iconMode} className={appearanceClasses(className)} label={label} items={items} value={selected} defaultExpanded={headings.filter(item => item.children?.length).map(item => item.value)}
        showExpandControls={false} selectBranches onValueChange={next => {
          set(next);
          document.getElementById(next)?.scrollIntoView({ behavior: mode === "expressive" && !reducedMotion ? "smooth" : "instant", block: "start" });
        }} />
    </nav>;
  },
);
export interface StepperProps extends NavigationProps {
  allowNavigation?: boolean;
}
export const Stepper = forwardRef<HTMLOListElement, StepperProps>(
  function Stepper(rawProps, ref) {
    const appearance = useComponentAppearance();
    const {
      items,
      value,
      defaultValue,
      onValueChange,
      label,
      allowNavigation = true,
      selectionId,
      className,
      ...props
    } = useAppearanceProps({ ...rawProps, variant: rawProps.variant ?? appearance.variant ?? "primary" });

    const [selected, set] = useControllable(
      value,
      defaultValue ?? items[0]?.value ?? "",
      onValueChange,
    );
    const index = items.findIndex((item) => item.value === selected);
    const { motion: mode, reducedMotion, locale } = useMaterialFluid();
    const expressive = mode === "expressive" && !reducedMotion;
    const id = useId();
    return (
      <ol
        {...props}
        ref={ref}
        aria-label={label}
        className={cx("mf-stepper", className)}
      >
        {items.map((item, i) => (
          <li key={item.value}>
            {i < items.length - 1 && <span className="mf-step-connector" aria-hidden="true"><Progress variant="linear" shape="wavy" thickness={5} max={1} value={i < index ? 1 : i === index ? 0.5 : 0} showStopIndicator={false} /></span>}
            <motion.button
              type="button"
              disabled={!allowNavigation || item.disabled}
              aria-current={i === index ? "step" : undefined}
              onClick={() => set(item.value)}
            >
              <span
                className="mf-step-dot"
                data-complete={i < index || undefined}
                aria-hidden="true"
              >
                {i === index && <motion.span aria-hidden="true" className="mf-selection mf-step-selection" layoutId={expressive ? `step-${selectionId ?? id}` : undefined} transition={{type:"tween", duration:expressive ? .28 : 0, ease:[.2,0,0,1]}} />}
                <AnimatePresence initial={false} mode="wait">
                  {i < index ? <motion.span className="mf-step-symbol" key="complete" initial={expressive ? { opacity: 0, scale: .7 } : false} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: expressive ? .7 : 1 }} transition={{ duration: expressive ? .14 : 0 }}><AnimatedIcon name="check" size={16} animated animateOnMount /></motion.span> : <motion.span className="mf-step-symbol" key="number" initial={expressive ? { opacity: 0, scale: .8 } : false} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: expressive ? .8 : 1 }} transition={{ duration: expressive ? .1 : 0 }}>{(i + 1).toLocaleString(locale)}</motion.span>}
                </AnimatePresence>
              </span>
              <span className="mf-step-label">{item.label}</span>
            </motion.button>
          </li>
        ))}
      </ol>
    );
  },
);
export interface LinkProps extends AnchorHTMLAttributes<HTMLAnchorElement>, AppearanceProps {
  underline?: boolean;
}
export const Link = forwardRef<HTMLAnchorElement, LinkProps>(function Link({ underline = true, className, ...props }, ref) {
  return <GhostLink {...props} className={cx(underline && "mf-text-link", className)} ref={ref} />;
});

export {NavigationBar,NavigationBarItem} from "./navigation-bar";
export type {NavigationBarProps,NavigationBarHandle,NavigationBarItemProps,NavigationBarItemConfig,NavigationBarItemLayout,NavigationBarEvents} from "./navigation-bar";
export { Breadcrumbs as Breadcrumb };
export {NavigationDrawer,NavigationDrawerItem} from './navigation-drawer';
export type {NavigationDrawerProps,NavigationDrawerHandle,NavigationDrawerItemProps,NavigationDrawerItemConfig,NavigationDrawerEvents,NavigationDrawerSelectEvent,NavigationDrawerVariant,NavigationDrawerPosition} from './navigation-drawer';
