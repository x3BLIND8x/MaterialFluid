import { forwardRef, useId, useRef, useEffect, type HTMLAttributes, type ReactNode } from "react";
import { CheckboxResetContext } from "./checkbox-reset-context";
import { motion } from "motion/react";
import { Checkbox, IconButton, type CheckboxProps } from "./controls";
import { AnimatedIcon } from "./icons";
import { useMaterialFluid } from "./provider";
import { useControllable, cx } from "./utils";
import { boundedMotionCurve, motionTransition } from "./bounded-motion";
import "./tree.css";

const collapseCurve = boundedMotionCurve("spatial");
const firstLanding = collapseCurve.points.find(([ , value]) => value >= 1)![0];
// A zero-height panel cannot overshoot: keep it closed after its first landing.
const collapseTransition = { ...motionTransition("spatial"), ease: (progress: number) => progress >= firstLanding ? 1 : Math.min(1, collapseCurve.ease(progress)) };

export interface CheckboxGroupItem {
  id: string;
  label: ReactNode;
  checked?: boolean;
  disabled?: boolean;
  required?: boolean;
}
export interface CheckboxGroupProps extends Omit<HTMLAttributes<HTMLDivElement>, "onChange" | "defaultValue">,
  Pick<CheckboxProps, "size" | "labelPosition" | "ariaLabel" | "disabled" | "required" | "error" | "name" | "form"> {
  label: ReactNode;
  items: CheckboxGroupItem[];
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  collapsible?: boolean;
  expanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
}

/** Selection and disclosure are independent; collapsed inputs remain in the form. */
export const CheckboxGroup = forwardRef<HTMLDivElement, CheckboxGroupProps>(function CheckboxGroup({
  label, items, value, defaultValue, onValueChange, collapsible = false,
  expanded, defaultExpanded = true, onExpandedChange, size, labelPosition, ariaLabel,
  disabled, required, error, name, form, className, ...props
}, ref) {
  const id = useId(), children = useRef<HTMLDivElement>(null), disclosure = useRef<HTMLButtonElement>(null);
  const { locale, motion: mode, reducedMotion } = useMaterialFluid();
  const [selected, setSelected] = useControllable(value, defaultValue ?? items.filter(item => item.checked).map(item => item.id), onValueChange);
  const initialSelection = useRef([...defaultValue ?? value ?? items.filter(item => item.checked).map(item => item.id)]);
  const resetSelection = useRef(setSelected); resetSelection.current = setSelected;
  useEffect(() => {
    const owner = children.current?.querySelector('input')?.form;
    if (!owner) return;
    let alive = true;
    const reset = (event: Event) => queueMicrotask(() => { if (alive && !event.defaultPrevented) resetSelection.current([...initialSelection.current]); });
    owner.addEventListener('reset', reset);
    return () => { alive = false; owner.removeEventListener('reset', reset); };
  }, [form]);
  const [isExpanded, setExpanded] = useControllable(expanded, defaultExpanded, onExpandedChange);
  const open = !collapsible || isExpanded;
  const enabled = items.filter(item => !item.disabled);
  const all = enabled.length > 0 && enabled.every(item => selected.includes(item.id));
  const some = enabled.some(item => selected.includes(item.id));
  const title = ariaLabel ?? (typeof label === "string" ? label : locale === "fa" ? "گروه انتخاب" : "Checkbox group");
  const changeExpanded = () => {
    if (open && children.current?.contains(document.activeElement)) disclosure.current?.focus();
    setExpanded(!open);
  };
  return <CheckboxResetContext.Provider value={true}><div {...props} ref={ref} role="group" aria-label={props["aria-label"] ?? title} className={cx("mf-checkbox-group", className)} data-collapsible={collapsible || undefined}>
    <div className="mf-checkbox-group-parent">
      {collapsible && <IconButton ref={disclosure} type="button" variant="ghost" size="sm"
        label={`${locale === "fa" ? open ? "بستن" : "باز کردن" : open ? "Collapse" : "Expand"} ${title}`}
        aria-expanded={open} aria-controls={id} onClick={changeExpanded}>
        <motion.span aria-hidden="true" animate={{ rotate: open ? 90 : locale === "fa" ? 180 : 0 }} transition={mode === "expressive" && !reducedMotion ? motionTransition("spatial") : { duration: 0 }}>
          <AnimatedIcon name="chevron-right" animated={false} />
        </motion.span>
      </IconButton>}
      <Checkbox label={label} ariaLabel={ariaLabel} size={size} labelPosition={labelPosition} disabled={disabled || !enabled.length}
        required={required} error={error} form={form} checked={all ? true : some ? "indeterminate" : false}
        onCheckedChange={checked => setSelected(items.filter(item => item.disabled ? selected.includes(item.id) : checked === true).map(item => item.id))} />
    </div>
    <motion.div id={id} ref={children} className="mf-tree-group mf-checkbox-group-children" aria-hidden={!open || undefined} inert={!open}
      initial={false} animate={{ height: open ? "auto" : 0, opacity: open ? 1 : 0 }}
      transition={mode === "expressive" && !reducedMotion ? open ? motionTransition("spatial") : collapseTransition : { duration: 0 }}>
      <div className="mf-checkbox-group-items">
        {items.map(item => <Checkbox key={item.id} label={item.label} size={size} labelPosition={labelPosition} name={name} value={item.id} form={form}
          disabled={disabled || item.disabled} required={item.required} checked={selected.includes(item.id)}
          onCheckedChange={checked => setSelected(checked === true ? [...selected.filter(id => id !== item.id), item.id] : selected.filter(id => id !== item.id))} />)}
      </div>
    </motion.div>
  </div></CheckboxResetContext.Provider>;
});
