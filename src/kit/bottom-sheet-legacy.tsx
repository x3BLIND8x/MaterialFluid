import {forwardRef,useRef,useState,useEffect} from 'react';import {animate,useMotionValue,useMotionValueEvent} from 'motion/react';import {LegacyDialog as Dialog,type LegacyDialogProps} from './dialog-legacy';import {motionTransition} from './bounded-motion';import {useControllable,cx,setRef} from './utils';import {useMaterialFluid} from './provider';
export const LegacyBottomSheet = forwardRef<HTMLDivElement, LegacyDialogProps>(function BottomSheet(
  { className, onOpenChange, open, defaultOpen = false, ...props }, ref,
) {
  const [visible, setVisible] = useControllable(open, defaultOpen, onOpenChange);
  const [expanded, setExpanded] = useState(false);
  const element = useRef<HTMLDivElement | null>(null);
  const pointer = useRef<{ y: number; id: number; } | null>(null);
  const moved = useRef(false);
  const offset = useMotionValue(0);
  const settling = useRef<ReturnType<typeof animate> | null>(null);
  const { locale, motion: mode, reducedMotion } = useMaterialFluid();
  const expressive = mode === "expressive" && !reducedMotion;
  useMotionValueEvent(offset, "change", value => { if (element.current) element.current.style.translate = `0 ${value}px`; });
  useEffect(() => {
    if (visible) { settling.current?.stop(); offset.set(0); setExpanded(false); element.current?.removeAttribute("data-drag-dismiss"); }
  }, [visible, offset]);
  useEffect(() => () => settling.current?.stop(), []);
  const settle = () => { settling.current?.stop(); settling.current = animate(offset, 0, expressive ? motionTransition('state') : {duration:0}); };
  const end = (event: React.PointerEvent<HTMLDivElement>, cancel = false) => {
    const start = pointer.current;
    if (!start || start.id !== event.pointerId) return;
    pointer.current = null;
    event.currentTarget.removeAttribute("data-dragging");
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    const distance = event.clientY - start.y;
    if (!cancel && distance > (expanded ? 180 : 80)) {
      event.currentTarget.setAttribute("data-drag-dismiss", ""); setVisible(false);
    } else {
      if (!cancel && distance < -50) setExpanded(true);
      else if (!cancel && distance > 50) setExpanded(false);
      settle();
    }
  };
  return <Dialog {...props} motionScale={false} motionFromBottom ref={node => { element.current = node; setRef(ref, node); }} open={visible} onOpenChange={setVisible}
    className={cx("mf-bottom-sheet", className)} data-expanded={expanded || undefined}
    dragHandle={<button type="button" className="mf-sheet-grip" aria-label={locale === "fa" ? "تغییر اندازه برگه" : "Resize sheet"} aria-expanded={expanded}
      onClick={event => { if (event.detail && !moved.current) setExpanded(value => !value); moved.current = false; }}
      onKeyDown={event => {
        if (event.key === "ArrowUp" || event.key === "Enter" || event.key === " ") { event.preventDefault(); setExpanded(value => event.key === "ArrowUp" || !value); }
        if (event.key === "ArrowDown") { event.preventDefault(); if (expanded) setExpanded(false); else setVisible(false); }
      }}><span /></button>}
    onPointerDown={event => {
      props.onPointerDown?.(event);
      if (event.defaultPrevented || event.button !== 0) return;
      const target = event.target as HTMLElement;
      const grip = target.closest(".mf-sheet-grip");
      if (!grip && (!target.closest(".mf-dialog-heading") || target.closest("button,a,input,textarea,select"))) return;
      settling.current?.stop();
      moved.current = false;
      pointer.current = { y: event.clientY, id: event.pointerId };
      event.currentTarget.setAttribute("data-dragging", "");
      event.currentTarget.setPointerCapture(event.pointerId);
    }}
    onPointerMove={event => {
      props.onPointerMove?.(event);
      if (pointer.current?.id !== event.pointerId) return;
      const distance = event.clientY - pointer.current.y;
      if (Math.abs(distance) > 6) moved.current = true;
      offset.set(distance < 0 ? distance * .15 : distance);
    }}
    onPointerUp={event => { props.onPointerUp?.(event); end(event); }}
    onPointerCancel={event => { props.onPointerCancel?.(event); end(event, true); }}
    onLostPointerCapture={event => { props.onLostPointerCapture?.(event); if (pointer.current?.id === event.pointerId) end(event, true); }}
  />;
});
