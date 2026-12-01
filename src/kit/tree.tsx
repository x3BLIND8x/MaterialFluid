import { selectionTransition } from "./selection-motion";
import { motionTransition } from "./bounded-motion";
import { forwardRef, useId, useState, useMemo, useRef, useLayoutEffect, type HTMLAttributes, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import { useAppearanceProps, type AppearanceProps } from "./appearance";
import { Button } from "./controls";
import { AnimatedIcon } from "./icons";
import { useMaterialFluid } from "./provider";
import { cx, useControllable, setRef } from "./utils";
import {flushSync} from 'react-dom';
import {useVirtualWindow} from './virtual-window';

export interface TreeItem {
  value: string;
  label: ReactNode;
  icon?: ReactNode;
  href?: string;
  disabled?: boolean;
  children?: TreeItem[];
}

export interface TreeProps extends Omit<HTMLAttributes<HTMLDivElement>, "onChange" | "defaultValue">, AppearanceProps {
  virtualized?: boolean;
  label: string;
  items: TreeItem[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  expanded?: string[];
  defaultExpanded?: string[];
  onExpandedChange?: (expanded: string[]) => void;
  /** Also activate branch headings (for nested document navigation). */
  selectBranches?: boolean;
  /** Show supplied icons everywhere, nowhere, or on top-level parents only. */
  iconMode?: "all" | "none" | "parents";
  showExpandControls?: boolean;
  expandAllLabel?: string;
  collapseAllLabel?: string;
}

function branches(items: TreeItem[]): string[] {
  return items.flatMap(item => item.children?.length ? [item.value, ...branches(item.children)] : []);
}
function TreeBranchGroup({id, animated, children}: {id: string; animated: boolean; children: ReactNode}) {
  const present = useIsPresent();
  const {dir}=useMaterialFluid();
  const offset=dir==='rtl'?16:-16;
  const reveal=animated?motionTransition("dialog"):{duration:0};
  return <motion.div id={id} role="group" inert={!present} aria-hidden={!present || undefined} className="mf-tree-group" initial={animated ? { height: 0, opacity: 0, x:offset } : false} animate={{ height: "auto", opacity: 1, x:0 }} exit={{ height: 0, opacity: 0, x:offset }} transition={{...reveal,height:{duration:animated?.24:0,ease:[.2,0,0,1]},opacity:{duration:animated?.12:0}}}>{children}</motion.div>;
}

/** A nested selection tree with controlled or uncontrolled selection and expansion. */
export const Tree = forwardRef<HTMLDivElement, TreeProps>(function Tree(rawProps, ref) {
  const { label, items, value, defaultValue, onValueChange, expanded, defaultExpanded = [], onExpandedChange,
    iconMode = "all", selectBranches = false, showExpandControls = true, expandAllLabel, collapseAllLabel, virtualized = false, className, ...props } = useAppearanceProps(rawProps);
  const [selected, setSelected] = useControllable(value, defaultValue ?? "", onValueChange);
  const [open, setOpen] = useControllable(expanded, defaultExpanded, onExpandedChange);
  const { motion: mode, reducedMotion, dir, locale } = useMaterialFluid();
  const animated = mode === "expressive" && !reducedMotion;
  const treeId = useId();
  const [focused, setFocused] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null), focusedElement = useRef<HTMLElement | null>(null);
  const viewport = useRef<HTMLDivElement>(null), nodes = useRef(new Map<string,HTMLElement>());
  const index = useMemo(() => {
    const parents = new Map<string, string | null>(), ordered: TreeItem[] = [], depths=new Map<string,number>(), positions=new Map<string,{position:number;size:number}>();
    const walk = (nodes: TreeItem[], parent: string | null,depth=0) => { for (const [at,item] of nodes.entries()) { parents.set(item.value, parent);depths.set(item.value,depth);positions.set(item.value,{position:at+1,size:nodes.length}); ordered.push(item); if (item.children) walk(item.children, item.value,depth+1); } };
    walk(items, null); return { parents, ordered, depths,positions,branches: branches(items) };
  }, [items]);
  const {visible,enabled,windowKeys,visibleItems}=useMemo(()=>{
    const openSet = new Set(open), visible = new Set<string>();
    for (const item of index.ordered) { const parent = index.parents.get(item.value); if (!parent || visible.has(parent) && openSet.has(parent)) visible.add(item.value); }
    const visibleItems=index.ordered.filter(item=>visible.has(item.value));
    return {visible,enabled:new Set(visibleItems.filter(item=>!item.disabled).map(item=>item.value)),visibleItems,windowKeys:visibleItems.map(item=>item.value)};
  },[index,open]);
  let tabStop: string | null = focused;
  while (tabStop !== null && !enabled.has(tabStop)) tabStop = index.parents.get(tabStop) ?? null;
  tabStop ??= enabled.values().next().value ?? null;
  const windowing=useVirtualWindow(viewport,windowKeys,virtualized,48,0,tabStop===null?null:windowKeys.indexOf(tabStop));
  useLayoutEffect(() => {
    const previous = focusedElement.current;
    if (focused !== null && focused !== tabStop && previous && (previous === previous.ownerDocument.activeElement || !previous.isConnected && previous.ownerDocument.activeElement === previous.ownerDocument.body)) {
      root.current?.querySelector<HTMLElement>('[role="treeitem"][tabindex="0"]')?.focus();
    }
  }, [focused, tabStop]);
  const toggle = (id: string) => setOpen(open.includes(id) ? open.filter(key => key !== id) : [...open, id]);
  const allBranches = index.branches;
  const keyHandler = (event: KeyboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (target.getAttribute("role") !== "treeitem") return;
    if(virtualized){
      const id=target.dataset.treeValue!,ids=[...enabled],at=ids.indexOf(id),forward=dir==='rtl'?'ArrowLeft':'ArrowRight',backward=dir==='rtl'?'ArrowRight':'ArrowLeft';let next:string|null|undefined;
      if(event.key==='ArrowDown')next=ids[at+1];else if(event.key==='ArrowUp')next=ids[at-1];else if(event.key==='Home')next=ids[0];else if(event.key==='End')next=ids[ids.length-1];
      else if(event.key===forward){if(target.getAttribute('aria-expanded')==='false')target.click();else if(target.getAttribute('aria-expanded')==='true')next=ids[at+1];}
      else if(event.key===backward){if(target.getAttribute('aria-expanded')==='true')target.click();else next=index.parents.get(id);}
      else if(event.key===' '&&target.tagName==='A')target.click();else return;
      event.preventDefault();if(next){flushSync(()=>windowing.scrollToIndex(windowKeys.indexOf(next)));nodes.current.get(next)?.focus();}return;
    }
    const visible = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[role="treeitem"]')).filter(el => !el.closest('[inert]') && el.getClientRects().length > 0 && el.getAttribute("aria-disabled") !== "true");
    const targetIndex = visible.indexOf(target);
    const forward = dir === "rtl" ? "ArrowLeft" : "ArrowRight";
    const backward = dir === "rtl" ? "ArrowRight" : "ArrowLeft";
    let next: HTMLElement | undefined;
    if (event.key === "ArrowDown") next = visible[targetIndex + 1];
    else if (event.key === "ArrowUp") next = visible[targetIndex - 1];
    else if (event.key === "Home") next = visible[0];
    else if (event.key === "End") next = visible[visible.length - 1];
    else if (event.key === forward) {
      if (target.getAttribute("aria-expanded") === "false") target.click();
      else if (target.getAttribute("aria-expanded") === "true") next = visible[targetIndex + 1];
    } else if (event.key === backward) {
      if (target.getAttribute("aria-expanded") === "true") target.click();
      else next = target.parentElement?.parentElement?.previousElementSibling as HTMLElement | undefined;
    } else if (event.key === " " && target.tagName === "A") {
      target.click();
    } else return;
    event.preventDefault();
    next?.focus();
  };
  const renderItems = (itemsToRender: TreeItem[], depth = 0,windowIndex?:number): ReactNode[] => itemsToRender.map(item => {
    const showIcon = iconMode === "all" || (iconMode === "parents" && depth === 0);
    const branch = !!item.children?.length;
    const isOpen = branch && open.includes(item.value);
    const isSelected = (!branch || selectBranches) && selected === item.value;
    const common = {
      role: "treeitem" as const,
      ref:(node:HTMLButtonElement|HTMLAnchorElement|null)=>{if(node)nodes.current.set(item.value,node);else nodes.current.delete(item.value);},
      'data-tree-value':item.value,
      'aria-level':virtualized?depth+1:undefined,
      'aria-posinset':virtualized?index.positions.get(item.value)?.position:undefined,
      'aria-setsize':virtualized?index.positions.get(item.value)?.size:undefined,
      "aria-expanded": branch ? isOpen : undefined,
      "aria-owns": isOpen && !virtualized ? `${treeId}-${encodeURIComponent(item.value)}` : undefined,
      "aria-selected": branch && !selectBranches ? undefined : isSelected,
      "aria-disabled": item.disabled || undefined,
      tabIndex: item.value === tabStop && visible.has(item.value) && !item.disabled ? 0 : -1,
      className: cx("mf-tree-item", branch && "mf-tree-branch", isSelected && "mf-tree-item--selected"),
      onFocus: (event: React.FocusEvent<HTMLElement>) => { focusedElement.current = event.currentTarget; setFocused(item.value); },
      onClick: (event: MouseEvent<HTMLElement>) => {
        if (item.disabled) { event.preventDefault(); return; }
        if (branch) toggle(item.value);
        if (!branch || selectBranches) setSelected(item.value);
      },
    };
    const content = <>{isSelected && <motion.span className="mf-tree-selection" aria-hidden="true" layoutId={animated ? `${treeId}-selection` : undefined} transition={animated ? selectionTransition : { duration: 0 }} />}{branch && <span className="mf-tree-chevron" aria-hidden="true"><motion.span animate={{ rotate: isOpen ? 90 : (dir === "rtl" ? 180 : 0) }} transition={animated ? motionTransition("resize") : { duration: 0 }}><AnimatedIcon name="chevron-right" size={18} /></motion.span></span>}{showIcon && item.icon && <span className="mf-tree-icon" aria-hidden="true">{item.icon}</span>}<span className="mf-tree-label">{item.label}</span>{branch && <span className="mf-tree-count" aria-hidden="true">{item.children!.length.toLocaleString(locale)}</span>}</>;
    return <div className="mf-tree-node" key={item.value} data-mf-window-index={virtualized?windowIndex:undefined} style={virtualized?{...windowing.rowStyle(windowIndex!),paddingInlineStart:depth*20}:undefined}>
      {item.href && !branch ? <a {...common} href={item.disabled ? undefined : item.href}>{content}</a> : <button {...common} type="button" disabled={item.disabled}>{content}</button>}
      {branch && !virtualized && <AnimatePresence initial={false}>{isOpen && <TreeBranchGroup id={`${treeId}-${encodeURIComponent(item.value)}`} animated={animated}>{renderItems(item.children!, depth + 1)}</TreeBranchGroup>}</AnimatePresence>}
    </div>;
  });
  return <div {...props} ref={node => { root.current = node; setRef(ref, node); }} className={cx("mf-tree", className)}>
    {showExpandControls && <div className="mf-tree-actions"><Button size={rawProps.size==="sm"?"sm":"md"} variant="ghost" onClick={() => setOpen(allBranches)}>{expandAllLabel ?? (locale === "fa" ? "باز کردن همه" : "Expand all")}</Button><Button size={rawProps.size==="sm"?"sm":"md"} variant="ghost" onClick={() => { setFocused(null); setOpen([]); }}>{collapseAllLabel ?? (locale === "fa" ? "بستن همه" : "Collapse all")}</Button></div>}
    <div ref={viewport} id={treeId} role="tree" aria-label={label} className="mf-tree-list" style={virtualized?{position:'relative',height:480,maxHeight:'60vh',overflow:'auto'}:undefined} onKeyDown={keyHandler}>{virtualized?<><div aria-hidden="true" style={{height:windowing.total,pointerEvents:'none'}}/>{windowing.indices.map(at=>renderItems([visibleItems[at]],index.depths.get(visibleItems[at].value)??0,at)[0])}</>:renderItems(items)}</div>
  </div>;
});
