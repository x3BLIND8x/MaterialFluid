import { forwardRef, useCallback, useEffect, useRef, useState, type HTMLAttributes, type PointerEvent } from "react";
import { cx, setRef } from "./utils";
import "./scroll-area.css";

type ScrollAreaProps = HTMLAttributes<HTMLDivElement> & { orientation?: "vertical" | "horizontal" | "both"; overlayScrollbar?: boolean };
export const ScrollArea = forwardRef<HTMLDivElement, ScrollAreaProps>(function ScrollArea({ className, orientation="vertical", overlayScrollbar=false, tabIndex=0, onScroll, children, ...props }, ref) {
  const viewport=useRef<HTMLDivElement | null>(null), rail=useRef<HTMLDivElement | null>(null);
  const drag=useRef<{start:number; offset:number} | null>(null);
  const [metrics,setMetrics]=useState({fraction:1,position:0});
  const update=useCallback(()=>{
    const element=viewport.current;
    if(!element || !overlayScrollbar || orientation !== "horizontal") return;
    const max=Math.max(0,element.scrollWidth-element.clientWidth);
    element.dataset.scrollStart = String(Math.abs(element.scrollLeft) > 1);
    element.dataset.scrollEnd = String(Math.abs(element.scrollLeft) < max - 1);
    const next={fraction:element.scrollWidth ? Math.min(1,element.clientWidth/element.scrollWidth) : 1,position:max ? Math.min(1,Math.abs(element.scrollLeft)/max) : 0};
    setMetrics(previous=>Math.abs(previous.fraction-next.fraction)<.001 && Math.abs(previous.position-next.position)<.001 ? previous : next);
  },[overlayScrollbar,orientation]);
  useEffect(()=>{
    const element=viewport.current;
    if(!element || !overlayScrollbar) return;
    update();
    const observer=typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    observer?.observe(element);
    for(const child of element.children) observer?.observe(child);
    const mutation=new MutationObserver(()=>{ for(const child of element.children) observer?.observe(child); update(); });
    mutation.observe(element,{childList:true,subtree:true});
    return ()=>{observer?.disconnect();mutation.disconnect();};
  },[overlayScrollbar,update,children]);
  const surface=<div {...props} ref={node=>{viewport.current=node;setRef(ref,node);}} tabIndex={tabIndex} data-orientation={orientation} data-overlay-scrollbar={overlayScrollbar || undefined} className={cx("mf-pattern-scroll",className)} onScroll={event=>{update();onScroll?.(event);}}>{children}</div>;
  if(!overlayScrollbar || orientation !== "horizontal") return surface;
  const pointerMove=(event:PointerEvent<HTMLDivElement>)=>{
    if(!drag.current || !viewport.current || !rail.current) return;
    const element=viewport.current, distance=rail.current.clientWidth*(1-metrics.fraction);
    if(distance<=0) return;
    const rtl=getComputedStyle(element).direction === "rtl", direction=rtl ? -1 : 1;
    element.scrollLeft=drag.current.offset+(event.clientX-drag.current.start)*((element.scrollWidth-element.clientWidth)/distance)*direction;
  };
  return <div className="mf-pattern-scroll-overlay-shell">{surface}{metrics.fraction < 1 && <div ref={rail} className="mf-pattern-scroll-overlay-rail" aria-hidden="true" onClick={event=>event.stopPropagation()} onPointerDown={event=>{event.stopPropagation(); if(!viewport.current) return;drag.current={start:event.clientX,offset:viewport.current.scrollLeft};event.currentTarget.setPointerCapture(event.pointerId);}} onPointerMove={pointerMove} onPointerUp={event=>{drag.current=null;if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);}} onPointerCancel={()=>{drag.current=null;}}>
    <span className="mf-pattern-scroll-overlay-thumb" style={{inlineSize:`${metrics.fraction*100}%`,insetInlineStart:`${metrics.position*(1-metrics.fraction)*100}%`}}/>
  </div>}</div>;
});
