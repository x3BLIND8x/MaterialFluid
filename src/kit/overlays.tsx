import { motionEngine } from "./motion-engine";
import { motion } from "motion/react";
import { useAppearanceProps, type AppearanceProps } from "./appearance";
import { forwardRef, useRef, useState, useEffect, useLayoutEffect, useContext, type ReactNode, type HTMLAttributes } from "react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import { useMaterialFluid } from "./provider";
import { cx, useControllable } from "./utils";
import { Portal } from "./portal";
import {Dialog,type DialogProps} from './dialog';
import {SourceTooltip,type SourceTooltipProps,type TooltipHandle} from './tooltip';
import {TooltipScopeContext} from './tooltip-scope';
export type {TooltipHandle,TooltipPosition} from './tooltip';
export {Dialog} from './dialog';
export type {DialogProps,DialogHandle,DialogButton,DialogEvent,DialogConfirmOptions} from './dialog';
export type {DialogSize,DialogAnimation,DialogFooterAlignment,DialogEventType} from './dialog-state';
export interface DrawerProps extends DialogProps {
  side?: "start" | "end";
}
export const Drawer = forwardRef<HTMLDivElement, DrawerProps>(function Drawer(
  {
    side = "end",
    className,
    onOpenChange,
    open,
    defaultOpen = false,
    ...props
  },
  ref,
) {
  const [visible, setVisible] = useControllable(
    open,
    defaultOpen,
    onOpenChange,
  );
  const pointer = useRef<{ x: number; y: number; id: number } | null>(null);
  const { dir } = useMaterialFluid();
  const sign = (side === "end" ? 1 : -1) * (dir === "rtl" ? -1 : 1);
  return (
    <Dialog
      {...props}
      ref={ref}
      open={visible}
      onOpenChange={setVisible}
      motionScale={false}
      className={cx("mf-drawer", `mf-drawer--${side}`, className)}
      onPointerDown={(e) => {
        props.onPointerDown?.(e);
        if ((e.target as HTMLElement).closest("button,input,textarea,a,select"))
          return;
        pointer.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerUp={(e) => {
        props.onPointerUp?.(e);
        const start = pointer.current;
        pointer.current = null;
        if (
          start?.id === e.pointerId &&
          (e.clientX - start.x) * sign > 80 &&
          Math.abs(e.clientY - start.y) < 50
        )
          setVisible(false);
      }}
      onPointerCancel={() => {
        pointer.current = null;
      }}
    />
  );
});
export {BottomSheet} from './bottom-sheet';
export type {BottomSheetProps,BottomSheetHandle} from './bottom-sheet';
export type {BottomSheetState,BottomSheetVariant,BottomSheetEventMap,BottomSheetStateEvent} from './bottom-sheet-state';
export interface PopoverProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "title">, AppearanceProps {
  trigger: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  label: string;
  side?: "top" | "bottom" | "left" | "right";
}
export const Popover = forwardRef<HTMLDivElement, PopoverProps>(
  function Popover(rawProps, ref) {
    const {
      trigger,
      open,
      defaultOpen,
      onOpenChange,
      label,
      side = "bottom",
      className,
      children,
      ...props
    } = useAppearanceProps({ ...rawProps, variant: "outline" });

    const { motion: mode, reducedMotion } = useMaterialFluid();
    return (
      <PopoverPrimitive.Root
        open={open}
        defaultOpen={defaultOpen}
        onOpenChange={onOpenChange}
      >
        <PopoverPrimitive.Trigger asChild>{trigger}</PopoverPrimitive.Trigger>
        <Portal className={className}>
          <PopoverPrimitive.Content
            {...props}
            ref={ref}
            side={side}
            sideOffset={8}
            aria-label={label}
            className={cx("mf-floating mf-popover mf-motion-popup", className)}
            asChild
          >
            <motion.div {...motionEngine.popup(mode === "expressive" && !reducedMotion)}>
            {children}
            </motion.div>
          </PopoverPrimitive.Content>
        </Portal>
      </PopoverPrimitive.Root>
    );
  },
);
export {Menu,MenuItem,MenuCheckboxItem,MenuRadioItem,MenuRadioGroup,menuMotionDefaults} from "./menu";
export type {MenuPlacementProps,MenuProps,MenuHandle,MenuItemProps,MenuRadioGroupProps,MenuContent,MenuItemConfig,MenuDivider,MenuGap,MenuPosition,MenuVariant,MenuColor,MenuEvent,MenuCloseEvent,MenuSelectEvent,MenuEvents,MenuMotionSettings,MenuOpener} from "./menu";
export interface LegacyTooltipProps extends AppearanceProps {
  className?: string;
  children: ReactNode;
  content: ReactNode;
  delayDuration?: number;
  side?: "top" | "bottom" | "left" | "right";
}
const TooltipSurface = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(function TooltipSurface({children,className,style,id,role,...props},ref){
  const content=useRef<HTMLSpanElement>(null),[width,setWidth]=useState(0);
  const {motion:mode,reducedMotion}=useMaterialFluid();
  useLayoutEffect(()=>{
    const element=content.current;if(!element)return;
    const measure=()=>setWidth(element.offsetWidth);
    measure();
    if(typeof ResizeObserver==="undefined")return;
    const observer=new ResizeObserver(measure);observer.observe(element);
    return ()=>observer.disconnect();
  },[children]);
  return <div {...props} ref={ref} style={{...style,width,display:"flex",justifyContent:"center"}}>
    <motion.div id={id} role={role} className={className} {...motionEngine.tooltip(mode==="expressive"&&!reducedMotion,width)} style={{width,padding:0,borderWidth:0,minWidth:0,boxSizing:"border-box",overflow:"hidden",flexShrink:0,transformOrigin:"var(--radix-tooltip-content-transform-origin)"}}>
      <span ref={content} className="mf-tooltip-content">{children}</span>
    </motion.div>
  </div>;
});
export function TooltipScope({children}:{children:ReactNode}) { return <TooltipScopeContext.Provider value={true}>{children}</TooltipScopeContext.Provider>; }
export type TooltipProps=LegacyTooltipProps|SourceTooltipProps;
export const Tooltip=forwardRef<TooltipHandle|HTMLDivElement,TooltipProps>(function Tooltip(props,ref){
 return 'content' in props?<LegacyTooltip {...props} ref={ref as import('react').Ref<HTMLDivElement>}/>:<SourceTooltip {...props} ref={ref}/>;
});
const LegacyTooltip = forwardRef<HTMLDivElement, LegacyTooltipProps>(
  function Tooltip(rawProps, ref) {
    const {
      children,
      content,
      delayDuration = 350,
      side = "top",
      className,
    } = useAppearanceProps({ ...rawProps, variant: "outline" });

    const suppressed = useContext(TooltipScopeContext);
    const triggerElement = useRef<HTMLElement | null>(null);
    const [tooltipOpen, setTooltipOpen] = useState(false);
    useEffect(() => {
      const node = triggerElement.current;
      if (!node) return;
      const closeForPopup = () => { if (node.matches('[aria-expanded="true"]') || node.querySelector('[aria-expanded="true"]')) setTooltipOpen(false); };
      const observer = new MutationObserver(closeForPopup);
      observer.observe(node, {subtree:true, attributes:true, attributeFilter:['aria-expanded']});
      return () => observer.disconnect();
    }, [children]);
    if (suppressed) return <>{children}</>;
    return (
      <TooltipPrimitive.Provider delayDuration={delayDuration}>
        <TooltipPrimitive.Root open={tooltipOpen} onOpenChange={next => {
          const node = triggerElement.current;
          setTooltipOpen(next && !node?.matches('[aria-expanded="true"]') && !node?.querySelector('[aria-expanded="true"]'));
        }}>
          <TooltipPrimitive.Trigger asChild ref={node => { triggerElement.current = node; }}
            onFocus={event => { if (!event.currentTarget.contains(event.target)) event.preventDefault(); }}
          >
            {children}
          </TooltipPrimitive.Trigger>
          <Portal className={className}>
            <TooltipPrimitive.Content
              ref={ref}
              side={side}
              sideOffset={6}
              className={cx("mf-tooltip mf-motion-popup", className)}
              asChild
            >
              <TooltipSurface>{content}</TooltipSurface>
            </TooltipPrimitive.Content>
          </Portal>
        </TooltipPrimitive.Root>
      </TooltipPrimitive.Provider>
    );
  },
);

export type {TooltipAvatar,TooltipImage} from './tooltip-controller';
