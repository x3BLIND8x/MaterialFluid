import {motionTransition} from './bounded-motion';import {MotionPreviewContext} from './internal-motion';import {motionEngine} from './motion-engine';import {motion} from 'motion/react';import {useAppearanceProps,type AppearanceProps} from './appearance';import {forwardRef,useRef,useContext,useInsertionEffect,type ReactNode,type HTMLAttributes} from 'react';import * as DialogPrimitive from '@radix-ui/react-dialog';import {useMaterialFluid} from './provider';import {cx,setRef} from './utils';import {IconButton} from './controls';import {AnimatedIcon} from './icons';import {Portal} from './portal';
export interface LegacyDialogProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "title">, AppearanceProps {
  trigger?: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  footer?: ReactNode;
  dragHandle?: ReactNode;
  motionScale?: boolean;
  /** Slide edge surfaces upward from below the viewport. */
  motionFromBottom?: boolean;
  onCloseAutoFocus?: DialogPrimitive.DialogContentProps["onCloseAutoFocus"];
}
export const LegacyDialog = forwardRef<HTMLDivElement, LegacyDialogProps>(
  function Dialog(rawProps, ref) {
    const { dialog: motionSettings } = useContext(MotionPreviewContext);
    const {
      trigger,
      open,
      defaultOpen,
      onOpenChange,
      title,
      description,
      footer,
      dragHandle,
      motionScale = true,
      motionFromBottom = false,
      onCloseAutoFocus,
      children,
      className,
      ...props
    } = useAppearanceProps({ ...rawProps, variant: "outline" });

    const { locale, motion: mode, reducedMotion } = useMaterialFluid();
    const content = useRef<HTMLDivElement | null>(null);
    const opener = useRef<HTMLElement | null>(null);
    useInsertionEffect(() => {
      if (open && !trigger) {
        const active = document.activeElement;
        opener.current = active instanceof HTMLElement && active !== document.body ? active : null;
      }
    }, [open, trigger]);
    return (
      <DialogPrimitive.Root
        open={open}
        defaultOpen={defaultOpen}
        onOpenChange={onOpenChange}
      >
        {trigger && (
          <DialogPrimitive.Trigger asChild>{trigger}</DialogPrimitive.Trigger>
        )}
        <Portal className={className}>
          <DialogPrimitive.Overlay className="mf-overlay" />
          <DialogPrimitive.Content
            {...props}
            ref={node => { content.current = node; setRef(ref, node); }}
            tabIndex={-1}
            onOpenAutoFocus={event => {
              const first = content.current?.querySelector<HTMLElement>('.mf-dialog-body :is(input:not([type="hidden"]),textarea,select,button,a[href],[tabindex="0"]):not(:disabled):not([tabindex="-1"]), .mf-dialog-footer button:not(:disabled)');
              if (first) { event.preventDefault(); first.focus({ preventScroll: true }); }
            }}
            onCloseAutoFocus={event => {
              onCloseAutoFocus?.(event);
              if (!event.defaultPrevented && !trigger && opener.current?.isConnected) {
                event.preventDefault();
                opener.current.focus({ preventScroll: true });
              }
            }}
            onKeyDown={event => {
              props.onKeyDown?.(event);
              if (event.defaultPrevented || event.key !== "Tab" || event.altKey || event.ctrlKey || event.metaKey || !event.currentTarget.contains(event.target as Node)) return;
              const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('button,input:not([type="hidden"]),textarea,select,a[href],[tabindex],[contenteditable="true"]')).filter(item => {
                if (item.tabIndex < 0 || item.matches(':disabled,[aria-disabled="true"]') || item.closest('[hidden],[inert],[aria-hidden="true"]')) return false;
                for (let parent: HTMLElement | null = item; parent && parent !== event.currentTarget; parent = parent.parentElement) {
                  const css = getComputedStyle(parent);
                  if (css.display === "none" || css.visibility === "hidden") return false;
                }
                return true;
              });
              if (!items.length) return;
              event.preventDefault();
              const index = items.indexOf(document.activeElement as HTMLElement);
              const next = items[(index + (event.shiftKey ? -1 : 1) + items.length) % items.length];
              queueMicrotask(() => { if (next.isConnected) next.focus({ preventScroll: true }); });
            }}
            {...(!description ? { "aria-describedby": undefined } : {})}
            className={cx("mf-dialog mf-motion-surface", !motionScale && "mf-motion-no-scale", className)}
            asChild
          >
            <motion.div {...motionEngine.dialog(mode === "expressive" && !reducedMotion, motionSettings, motionScale, motionFromBottom && typeof window !== "undefined" ? window.innerHeight : 0)} transition={mode === "expressive" && !reducedMotion ? motionTransition("state") : {duration:0}}>
            {dragHandle}
            <div className="mf-dialog-heading">
              <DialogPrimitive.Title>{title}</DialogPrimitive.Title>
              <DialogPrimitive.Close asChild>
                <IconButton variant="ghost" size="md" label={locale === "fa" ? "بستن" : "Close"}>
                  <AnimatedIcon name="close" />
                </IconButton>
              </DialogPrimitive.Close>
            </div>
            {description && (
              <DialogPrimitive.Description className="mf-muted">
                {description}
              </DialogPrimitive.Description>
            )}
            <div className="mf-dialog-body">{children}</div>
            {footer && <div className="mf-dialog-footer">{footer}</div>}
            </motion.div>
          </DialogPrimitive.Content>
        </Portal>
      </DialogPrimitive.Root>
    );
  },
);
