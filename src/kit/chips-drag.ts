import { useCallback, useLayoutEffect, useRef } from "react";
import { boundedMotionCurve } from "./bounded-motion";
import type { ChipState, ChipsState } from "./chips-state";
import type { ChipHandle } from "./chips-types";

const settle = boundedMotionCurve("spatial");

/** Direct manipulation: move the actual chip, then animate the vacated slots. */
export function useChipSorting(state: ChipsState, animated: boolean, onReorder?: (chips: ChipHandle[]) => void) {
  const latest = useRef({ animated, onReorder }); latest.current = { animated, onReorder };
  const gesture = useRef<{
    chip: ChipState; id: number; startX: number; startY: number; x: number; y: number;
    grabX: number; grabY: number; active: boolean; original: ChipState[];
  } | null>(null);
  const positions = useRef(new Map<HTMLElement, DOMRect>());
  const animations = useRef(new Map<HTMLElement, Animation>());
  const suppressClick = useRef(false);
  const resting = useRef(new Map<ChipState, DOMRect>());
  const refreshSlots = useCallback(() => {
    resting.current.clear();
    for(const chip of state.items)if(chip.root){const box=chip.root.getBoundingClientRect(),transform=getComputedStyle(chip.root).transform,matrix=!transform||transform==="none"?null:new DOMMatrixReadOnly(transform);resting.current.set(chip,new DOMRect(box.left-(matrix?.m41??0),box.top-(matrix?.m42??0),box.width,box.height));}
  },[state]);
  const follow = useCallback(() => {
    const drag = gesture.current, node = drag?.chip.root;
    if (!drag?.active || !node) return;
    const box = resting.current.get(drag.chip);
    if(!box)return;
    node.style.transform = `translate3d(${drag.x - drag.grabX - box.left}px,${drag.y - drag.grabY - box.top}px,0)`;
  }, []);
  useLayoutEffect(() => {
    for (const [node, before] of positions.current) {
      animations.current.get(node)?.cancel();
      const after = node.getBoundingClientRect();
      const x = before.left - after.left, y = before.top - after.top;
      if (latest.current.animated && (Math.abs(x) > .5 || Math.abs(y) > .5)) {
        animations.current.set(node, node.animate([
          { transform: `translate(${x}px,${y}px)` }, { transform: "none" },
        ], { duration: settle.duration, easing: settle.easing }));
      }
    }
    positions.current.clear();
    if(gesture.current){refreshSlots();follow();}
  });
  useLayoutEffect(() => {
    const root = state.root;
    if (!root) return;
    let frame=0;
    const finish = (cancel = false) => {
      if(frame){cancelAnimationFrame(frame);frame=0;processMove();}
      const drag = gesture.current;
      if (!drag) return;
      const node = drag.chip.root;
      const before = node?.getBoundingClientRect();
      gesture.current = null;
      if (!drag.active) return;
      suppressClick.current = true;
      if (node) { node.style.transform = ""; node.style.zIndex = ""; node.style.pointerEvents = ""; delete node.dataset.sorting; }
      if (cancel) {
        state.items = drag.original.filter(item => item.alive);
        state.changed();
      } else if (state.items.some((item, index) => item !== drag.original[index])) latest.current.onReorder?.(state.getChips());
      if (node && before && !cancel && latest.current.animated) {
        const after = node.getBoundingClientRect();
        animations.current.set(node, node.animate([
          { transform: `translate(${before.left - after.left}px,${before.top - after.top}px)` }, { transform: "none" },
        ], { duration: settle.duration, easing: settle.easing }));
      }
      state.current = drag.chip.compound ? drag.chip.button : node;
      state.syncTabStop(); state.current?.focus({ preventScroll: true });
    };
    const down = (event: PointerEvent) => {
      if (!event.isPrimary || event.button !== 0 || event.defaultPrevented) return;
      suppressClick.current = false;
      const chip = state.items.find(item => item.root?.contains(event.target as Node));
      if (!chip?.config.draggable || chip.isDisabled() || !chip.root || chip.secondary?.contains(event.target as Node)) return;
      refreshSlots();
      const box = chip.root.getBoundingClientRect();
      animations.current.get(chip.root)?.cancel();
      gesture.current = { chip, id: event.pointerId, startX: event.clientX, startY: event.clientY,
        x: event.clientX, y: event.clientY, grabX: event.clientX - box.left, grabY: event.clientY - box.top,
        active: false, original: [...state.items] };
    };
    const move = (event: PointerEvent) => {
      const drag = gesture.current, node = drag?.chip.root;
      if (!drag || event.pointerId !== drag.id || !node) return;
      if (drag.chip.isDisabled() || !drag.chip.alive) { finish(true); return; }
      drag.x = event.clientX; drag.y = event.clientY;
      if (!drag.active && Math.hypot(drag.x - drag.startX, drag.y - drag.startY) < 5) return;
      drag.active = true;
      event.preventDefault();
      if(!frame)frame=requestAnimationFrame(()=>{frame=0;processMove();});
    };
    const processMove = () => {
      const drag=gesture.current,node=drag?.chip.root;if(!drag?.active||!node)return;
      node.dataset.sorting = ""; node.style.zIndex = "2"; node.style.pointerEvents = "none";
      follow();
      // Hit-test resting slots, not the animated artwork moving out of them.
      // Otherwise a neighbor passing under the pointer can swap straight back.
      const target = state.items.find(item => {
        if (item === drag.chip || item.isDisabled() || !item.root) return false;
        const box=resting.current.get(item);if(!box)return false;
        const left=box.left,top=box.top;
        return drag.x >= left && drag.x <= left + box.width && drag.y >= top && drag.y <= top + box.height;
      });
      if (!target) return;
      const from = state.items.indexOf(drag.chip), to = state.items.indexOf(target);
      positions.current.clear();
      for (const item of state.items) if (item !== drag.chip && item.root) positions.current.set(item.root, item.root.getBoundingClientRect());
      state.items.splice(from, 1); state.items.splice(to, 0, drag.chip);
      state.changed();
    };
    const up = (event: PointerEvent) => { if (gesture.current?.id === event.pointerId) finish(event.type === "pointercancel"); };
    const click = (event: MouseEvent) => { if (suppressClick.current) { suppressClick.current = false; event.preventDefault(); event.stopImmediatePropagation(); } };
    const key = (event: KeyboardEvent) => { if (event.key === "Escape" && gesture.current?.active) { event.preventDefault(); finish(true); } };
    root.addEventListener("pointerdown", down);
    root.addEventListener("click", click, true);
    window.addEventListener("pointermove", move, { passive: false });
    window.addEventListener("scroll", refreshSlots, true);
    window.addEventListener("resize", refreshSlots);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    window.addEventListener("keydown", key);
    return () => {
      cancelAnimationFrame(frame);window.removeEventListener("scroll",refreshSlots,true);window.removeEventListener("resize",refreshSlots);
      root.removeEventListener("pointerdown", down); root.removeEventListener("click", click, true);
      window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up); window.removeEventListener("keydown", key);
      const node = gesture.current?.chip.root;
      if (node) { node.style.transform = ""; node.style.zIndex = ""; node.style.pointerEvents = ""; delete node.dataset.sorting; }
      gesture.current = null;
      animations.current.forEach(animation => animation.cancel()); animations.current.clear();
    };
  }, [state, follow,refreshSlots]);
}
