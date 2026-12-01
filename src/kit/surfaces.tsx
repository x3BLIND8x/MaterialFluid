export {accordionMotionDefaults,type AccordionMotionSettings} from './accordion-reveal';
import {
  useAppearanceProps,
  type AppearanceProps,
} from "./appearance";
import {
  forwardRef,
  useState,
  useRef,
  useId,
  useEffect,
  type HTMLAttributes,
  type ReactNode,
} from "react";

import { cx, setRef } from "./utils";
import { FormField } from "./forms";
import { CheckboxTick } from "./controls";
export {Card,CardExpandable,createCardHeader,createCardContent,createCardMedia,createCardActions} from './card';
export type {CardProps,CardHandle,CardVariant,CardPosition,CardActionsAlign,CardNode,CardHeaderConfig,CardContentConfig,CardMediaConfig,CardActionsConfig,CardButtonConfig,CardAriaAttributes,CardEvents,CardForwardedEvent,CardTapPayload} from './card';
function CardGroupSymbol({ symbol }: { symbol: ReactNode }) {
  const emoji = typeof symbol === "string" && /[\p{Extended_Pictographic}\p{Regional_Indicator}\u20e3]/u.test(symbol);
  return <span className="mf-card-choice-glyph">{emoji
    ? <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><text x="12" y="12" textAnchor="middle" dominantBaseline="central" fontSize="20" fontFamily="Segoe UI Emoji, Apple Color Emoji, Noto Color Emoji, sans-serif">{symbol}</text></svg>
    : symbol}</span>;
}
export interface CardGroupOption {
  value: string;
  label: ReactNode;
  description?: ReactNode;
  /** Decorative icon, symbol, or emoji. The label supplies the accessible name. */
  symbol?: ReactNode;
  disabled?: boolean;
}
interface CardGroupBaseProps extends Omit<HTMLAttributes<HTMLFieldSetElement>, "defaultValue" | "onChange">, Omit<AppearanceProps, "labelPosition"> {
  label: ReactNode;
  options: CardGroupOption[];
  name?: string;
  disabled?: boolean;
  required?: boolean;
}
export type CardGroupProps = CardGroupBaseProps & (
  { selectionMode?: "single"; value?: string; defaultValue?: string; onValueChange?: (value: string) => void }
  | { selectionMode: "multiple"; value?: string[]; defaultValue?: string[]; onValueChange?: (value: string[]) => void }
);
export const CardGroup = forwardRef<HTMLFieldSetElement, CardGroupProps>(function CardGroup(rawProps, ref) {
  const { label, options, name, disabled, required, selectionMode = "single", value, defaultValue, onValueChange: _onValueChange, className, ...props } = useAppearanceProps({ ...rawProps, variant: "outline", labelPosition: "top" });
  const id = useId();
  const element = useRef<HTMLFieldSetElement | null>(null);
  const initial = useRef(Array.isArray(defaultValue) ? defaultValue : defaultValue ? [defaultValue] : []);
  const [local, setLocal] = useState<string[]>(initial.current);
  const selected = value === undefined ? local : Array.isArray(value) ? value : [value];
  const change = (next: string[]) => {
    if (value === undefined) setLocal(next);
    if (rawProps.selectionMode === "multiple") rawProps.onValueChange?.(next);
    else rawProps.onValueChange?.(next[0] ?? "");
  };
  useEffect(() => {
    const form = element.current?.form;
    if (!form) return;
    const reset = (event: Event) => queueMicrotask(() => { if (!event.defaultPrevented && element.current) setLocal([...initial.current]); });
    form.addEventListener("reset", reset);
    return () => form.removeEventListener("reset", reset);
  }, []);
  return <FormField label={<span id={`${id}-label`}>{label}</span>} required={required} className={cx("mf-card-group", className)}>
    <fieldset {...props} ref={node => { element.current = node; setRef(ref, node); }} disabled={disabled} aria-labelledby={`${id}-label`} className="mf-card-group-options" data-selection-mode={selectionMode}>
      {options.map((option, index) => {
        const active = selected.includes(option.value);
        return <label key={option.value} className="mf-card-choice" data-has-symbol={option.symbol ? "true" : undefined} data-selected={active} data-disabled={disabled || option.disabled || undefined}>
          <input className="mf-sr" type={selectionMode === "multiple" ? "checkbox" : "radio"} name={name ?? id} value={option.value} checked={active} disabled={option.disabled} required={required && (selectionMode === "single" || selected.length === 0)}
            aria-labelledby={`${id}-${index}-title`} aria-describedby={option.description ? `${id}-${index}-description` : undefined}
            onChange={() => change(selectionMode === "single" ? [option.value] : active ? selected.filter(item => item !== option.value) : [...selected, option.value])} />
          <span className="mf-card-choice-mark" aria-hidden="true">{active ? selectionMode === "multiple" ? <CheckboxTick /> : <svg className="mf-card-choice-radio" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2"/><circle className="mf-card-choice-radio-dot" cx="12" cy="12" r="5" fill="currentColor"/></svg> : null}</span>
          {option.symbol && <span className="mf-card-choice-symbol" aria-hidden="true"><CardGroupSymbol symbol={option.symbol} /></span>}
          <span className="mf-card-choice-copy"><span className="mf-card-choice-title" id={`${id}-${index}-title`}>{option.label}</span>
          {option.description && <span className="mf-card-choice-description" id={`${id}-${index}-description`}>{option.description}</span>}</span>
        </label>;
      })}
    </fieldset>
  </FormField>;
});

export {List,ListItem} from './list';
export type {ListProps,ListHandle,ListItemProps,ListItemData,ListSlot,ListNode,ListEvents,ListSelectEvent,ListLoadEvent,ListForwardedEvent,ListVariant,ListSelectionMode} from './list';
export {Avatar,AvatarGroup,type AvatarProps,type AvatarGroupProps,type AvatarHandle,type AvatarTooltipOptions} from './avatar';
export {Badge,type BadgeProps,type BadgeHandle,type BadgeVariant,type BadgePosition,type BadgeColor,type BadgePlacement,type BadgeOffset} from './badge';
export {Accordion,type AccordionProps,type AccordionHandle} from './accordion';
export {Divider} from './divider';
export type {DividerProps,DividerHandle,DividerConfig,DividerOrientation,DividerVariant} from './divider';
export {Table,DataTable} from './table';
export type {TableProps,DataTableProps,TableHandle,TableSortOption,TableReorderEvent} from './table';
