/** Private anchored surface for composed controls and showcase settings. */
import {forwardRef,useState,useMemo,type HTMLAttributes,type ReactNode} from 'react';
import {AnimatePresence} from 'motion/react';
import * as PopoverPrimitive from '@radix-ui/react-popover';
import {useAppearanceProps,type AppearanceProps} from './appearance';
import {getButtonRestingRect} from './button-geometry';
import {useControllable,cx} from './utils';
import {Portal} from './portal';
import {TooltipSurface} from './tooltip-surface';
export interface AnchoredSurfaceProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "title">, AppearanceProps {
  trigger: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  label: string;
  side?: "top" | "bottom" | "left" | "right";
}
export const AnchoredSurface = forwardRef<HTMLDivElement, AnchoredSurfaceProps>(
  function AnchoredSurface(rawProps, ref) {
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

    const [visible,setVisible]=useControllable(open,defaultOpen??false,onOpenChange);
    const [triggerElement,setTriggerElement] = useState<HTMLButtonElement|null>(null);
    const anchor = useMemo(() => ({current:{
      getBoundingClientRect: () => triggerElement ? getButtonRestingRect(triggerElement) : new DOMRect(),
      contextElement: triggerElement ?? undefined,
    }}),[triggerElement]);
    return (
      <PopoverPrimitive.Root
        open={visible}
        onOpenChange={setVisible}
      >
        {triggerElement && <PopoverPrimitive.Anchor virtualRef={anchor} />}
        <PopoverPrimitive.Trigger ref={setTriggerElement} asChild>{trigger}</PopoverPrimitive.Trigger>
        <Portal className={className}>
          <AnimatePresence>{visible && <PopoverPrimitive.Content
            forceMount
            {...props}
            ref={ref}
            side={side}
            sideOffset={8}
            aria-label={label}
            className={cx("mf-popover", className)}
            asChild
          >
            <TooltipSurface rich>{children}</TooltipSurface>
          </PopoverPrimitive.Content>}</AnimatePresence>
        </Portal>
      </PopoverPrimitive.Root>
    );
  },
);
