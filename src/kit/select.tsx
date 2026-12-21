import {useVirtualWindow} from './virtual-window';
import { Children, Fragment, isValidElement, forwardRef, useEffect, useLayoutEffect, useMemo, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import type * as SelectPrimitive from "@radix-ui/react-select";
import { FormField, type FieldAppearanceProps } from "./forms";
import { useAppearanceProps } from "./appearance";
import { AnimatedIcon, type IconName } from "./icons";
import { useMaterialFluid } from "./provider";
import { FieldTriggerIcon } from "./field-trigger-icon";
import { cx } from "./utils";
import { Button } from "./controls";
import { Menu, type MenuItem, type MenuPlacementProps } from "./menu";
import { useSelectApi, type SelectEvents } from "./select-api";
import { findSelectOption, matchSelectTypeahead, moveSelectActive, selectLeaves, selectOptionText, type SelectOption as SelectOptionData, type SelectOptionInput } from "./select-options";
export type { SelectOptionInput } from "./select-options";
export type SelectOption = SelectOptionData;
export type { SelectHandle, SelectFieldHandle, SelectEvents, SelectEvent, SelectChangeEvent } from "./select-api";

export interface SelectProps extends Omit<SelectPrimitive.SelectProps, "children">, FieldAppearanceProps,MenuPlacementProps {
  floatingLabel?: boolean;
  virtualized?: boolean;
  label?: string;
  options?: SelectOptionInput[];
  children?: ReactNode;
  placeholder?: string;
  /** Custom selected presentation; options retain their full accessible labels. */
  renderValue?: (option: SelectOptionData | null) => ReactNode;
  id?: string;
  className?: string;
  error?: string | boolean;
  supportingText?: ReactNode;
  density?: "default" | "compact" | string;
  ariaLabel?: string;
  form?: string;
  leadingIcon?: ReactNode;
  placement?: string;
  menu?: { container?: HTMLElement | null; maxHeight?: string; width?: string; autoFlip?: boolean };
  on?: Partial<SelectEvents>;
}

export interface SelectOptionProps extends Omit<SelectOptionData, "id" | "text" | "submenu"> {
  value?: string;
  text?: string;
  label?: string;
  children?: ReactNode;
}
/** Declarative option metadata; Select owns its accessible popup rendering. */
export function SelectOption(_props: SelectOptionProps) { return null; }
export function selectOptionsFromChildren(children: ReactNode): SelectOptionData[] {
  return Children.toArray(children).flatMap(child => {
    if (!isValidElement<SelectOptionProps>(child)) return [];
    if (child.type === Fragment) return selectOptionsFromChildren(child.props.children);
    if (child.type !== SelectOption) return [];
    const { value, text, label: explicitLabel, children: content, ...rest } = child.props;
    const submenu = selectOptionsFromChildren(content);
    const label = explicitLabel ?? text ?? selectOptionText(Children.toArray(content).filter(value => !isValidElement(value) || value.type !== SelectOption)).trim();
    return [{ ...rest, id: value ?? label, text: label, hasSubmenu: rest.hasSubmenu || submenu.length > 0, submenu: submenu.length ? submenu : undefined }];
  });
}

export const Select = forwardRef<HTMLButtonElement, SelectProps>(function Select(rawProps, ref) {
  const controller = useSelectApi({ ...rawProps, options: rawProps.options ?? selectOptionsFromChildren(rawProps.children) }, ref);
  const props = useAppearanceProps({ ...controller.props, variant: "outline", size: controller.props.size ?? (controller.props.density === "compact" ? "sm" : undefined) });
  const { label: givenLabel, placeholder, className, error, supportingText, disabled, required, name, form, leadingIcon, menu, placement } = props;
  const generated = useId(), id = props.id ?? generated, listId = `${id}-list`;
  const { dir: providerDir, locale } = useMaterialFluid(), dir = props.dir ?? providerDir;
  const label = givenLabel ?? (locale === "fa" ? "انتخاب" : "Select");
  const [active, setActive] = useState<string | null>(null);
  const [keyboardActive, setKeyboardActive] = useState(false);
  const windowRoot=useRef<HTMLDivElement>(null);
  const windowKeys=useMemo(()=>controller.entries.map(entry=>entry.option.id),[controller.entries]);
  const windowing=useVirtualWindow(windowRoot,windowKeys,!!props.virtualized&&controller.open,48,0,active===null?null:windowKeys.indexOf(active));
  useLayoutEffect(()=>{if(props.virtualized&&controller.open&&active)windowing.scrollToIndex(windowKeys.indexOf(active));},[props.virtualized,controller.open,active,windowKeys,windowing.scrollToIndex]);
  const native = useRef<HTMLSelectElement>(null);
  const lastInteraction = useRef<Event | undefined>(undefined);
  const query = useRef({ value: "", at: 0 });
  const leaves = selectLeaves(controller.entries);
  const activeEntry = findSelectOption(controller.entries, active);
  const rendered = (value: string) => {
    const node = typeof document === "undefined" ? null : document.getElementById(`${id}-option-${encodeURIComponent(value)}`);
    return !node || (typeof node.checkVisibility === "function" ? node.checkVisibility() : getComputedStyle(node).display !== "none");
  };
  const activeVisible = activeEntry && rendered(activeEntry.option.id);
  useEffect(() => {
    if (!controller.open) { setActive(null); setKeyboardActive(false); return; }
    if (controller.interaction === "keyboard") setKeyboardActive(true);
    setActive(current => current ?? (controller.selected ? (!controller.selected.option.disabled && rendered(controller.value) ? controller.value : null) : leaves[0]?.option.id ?? null));
  // Only opening resets navigation, not each parent render.
  }, [controller.open]);
  useEffect(() => {
    if (!props.virtualized && controller.open && active) document.getElementById(`${id}-option-${encodeURIComponent(active)}`)?.scrollIntoView?.({ block: "nearest" });
  }, [active, controller.open, id]);
  useEffect(() => {
    const owner = native.current?.form;
    const reset = (event: Event) => queueMicrotask(() => {
      if (!event.defaultPrevented) controller.patch({ value: rawProps.value ?? rawProps.defaultValue ?? "" });
    });
    owner?.addEventListener("reset", reset);
    return () => owner?.removeEventListener("reset", reset);
  });
  useEffect(() => {
    const restore = () => { if (native.current) controller.patch({ value: native.current.value }); };
    window.addEventListener("pageshow", restore);
    return () => window.removeEventListener("pageshow", restore);
  }, [controller.patch]);
  const open = (event?: Event) => controller.changeOpen(true, event);
  const choose = (value: string, event?: Event) => controller.choose(value, event);
  const key = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (disabled || event.currentTarget.matches(":disabled")) return;
    const original = event.nativeEvent;
    const navigable = controller.entries.filter(entry => {
      const node = document.getElementById(`${id}-option-${encodeURIComponent(entry.option.id)}`);
      return !node || (typeof node.checkVisibility === "function" ? node.checkVisibility() : getComputedStyle(node).display !== "none");
    });
    const enabled = selectLeaves(navigable);
    if (event.key === "Tab") {
      if (controller.open && activeVisible) choose(activeEntry!.option.id, original);
      else controller.changeOpen(false, original);
      return;
    }
    if (event.key === "Escape") { if (controller.open) { event.preventDefault(); controller.changeOpen(false, original); } return; }
    if ((event.altKey && event.key === "ArrowUp") || event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setKeyboardActive(true);
      if (controller.open && activeVisible) choose(activeEntry!.option.id, original); else open(original);
      return;
    }
    if (["ArrowDown", "ArrowUp", "Home", "End", "PageDown", "PageUp"].includes(event.key)) {
      event.preventDefault();
      setKeyboardActive(true);
      if (!controller.open) open(original);
      if (event.key === "Home") setActive(enabled[0]?.option.id ?? null);
      else if (event.key === "End") setActive(enabled.at(-1)?.option.id ?? null);
      else if (controller.open) setActive(moveSelectActive(navigable, active, (event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : event.key === "PageDown" ? 5 : -5)));
      return;
    }
    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      setKeyboardActive(true);
      const now = performance.now();
      const prior = now - query.current.at > 700 ? "" : query.current.value;
      const next = prior.length && [...prior].every(char => char === event.key) ? event.key : prior + event.key;
      query.current = { value: next, at: now };
      if (!controller.open) open(original);
      setActive(matchSelectTypeahead(navigable, active ?? controller.value, next, locale));
    }
  };
  if (controller.destroyed) return null;
  const helper = typeof error === "string" ? error : supportingText;
  const nested = controller.entries.some(entry => entry.option.hasSubmenu);
  const renderIcon = (icon: ReactNode) => icon && <span className="mf-action-icon" aria-hidden="true">{typeof icon === "string" ? <AnimatedIcon name={icon as IconName} /> : icon}</span>;
  const menuItems = controller.entries.map(function build(entry): MenuItem {
    return { id: entry.option.id, label: entry.label, icon: renderIcon(entry.option.icon), disabled: entry.option.disabled,
      items: entry.option.hasSubmenu ? entry.children.map(build) : undefined,
      onSelect: event => choose(entry.option.id, lastInteraction.current ?? event) };
  });
  const trigger = <button ref={controller.attach} id={id} type="button" disabled={disabled}
    role="combobox" aria-haspopup="listbox" aria-expanded={controller.open} aria-controls={controller.open?listId:undefined} aria-activedescendant={!nested&&controller.open&&activeVisible?`${id}-option-${encodeURIComponent(activeEntry!.option.id)}`:undefined}
    onKeyDown={nested?undefined:key} onClick={nested?undefined:event=>controller.changeOpen(!controller.open,event.nativeEvent)}
    aria-label={props.ariaLabel || label} aria-invalid={!!error || undefined} aria-describedby={helper ? `${id}-help` : undefined}
    className="mf-select-trigger mf-single-select-trigger">
    {renderIcon(leadingIcon)}<span className="mf-select-value" data-placeholder={!controller.selected || undefined}>{props.renderValue ? props.renderValue(controller.selected?.option ?? null) : controller.selected?.label ?? placeholder}</span><FieldTriggerIcon />
  </button>;
  return <FormField label={label} htmlFor={id} fieldAppearance={props.fieldAppearance === "tonal" ? "surface" : props.fieldAppearance === "filled" ? "neutral" : props.fieldAppearance ?? "neutral"} required={required} error={error ? helper : undefined} invalid={!!error} hint={!error ? supportingText : undefined} descriptionId={`${id}-help`} className={cx("mf-choice-field", props.floatingLabel !== false && "mf-input-floating-choice", className)} data-field-has-value={!!controller.value || controller.open || undefined} dir={dir}
    onClickCapture={event => { lastInteraction.current = event.nativeEvent; }} onKeyDownCapture={event => { lastInteraction.current = event.nativeEvent; }}>
    <select ref={native} tabIndex={-1} aria-hidden="true" className="mf-select-native" name={name} form={form} autoComplete={props.autoComplete} required={required} disabled={disabled} value={controller.value}
      onChange={event => choose(event.target.value, event.nativeEvent)} onInvalid={() => controller.root.current?.focus()}>
      <option value="" />
      {controller.entries.flatMap(function flatten(entry): ReactNode[] { return entry.option.hasSubmenu ? entry.children.flatMap(flatten) : [<option key={entry.option.id} value={entry.option.id} disabled={entry.option.disabled}>{entry.option.text}</option>]; })}
    </select>
    <Menu dir={dir} menuAppearance={props.menuAppearance} trigger={trigger} items={nested?menuItems:undefined} content={nested?undefined:(
<div ref={windowRoot} role="listbox" id={listId} aria-label={label} dir={dir} className="mf-select-viewport mf-options-list" style={{ position:props.virtualized?"relative":undefined,height:props.virtualized?320:undefined,maxHeight: `calc(min(${menu?.maxHeight??'280px'}, var(--radix-popper-available-height, 100dvh)) - 10px)`, overflowY: "auto" }}>
            {!controller.entries.length && <p className="mf-options-empty" role="status">{locale === "fa" ? "گزینه‌ای در دسترس نیست" : "No options available"}</p>}
            {props.virtualized&&<div aria-hidden="true" style={{height:windowing.total,pointerEvents:"none"}}/>}
            {windowing.indices.map(index => {const entry=controller.entries[index];return <Button type="button" variant="ghost" disabled={entry.option.disabled} data-mf-window-index={props.virtualized?index:undefined} style={windowing.rowStyle(index)} aria-posinset={props.virtualized?index+1:undefined} aria-setsize={props.virtualized?controller.entries.length:undefined} key={entry.option.id} id={`${id}-option-${encodeURIComponent(entry.option.id)}`} role="option" aria-label={entry.option.text} aria-selected={controller.value === entry.option.id} aria-disabled={entry.option.disabled || undefined} data-disabled={entry.option.disabled || undefined} data-highlighted={active === entry.option.id || undefined} data-keyboard-active={keyboardActive && active === entry.option.id || undefined} className="mf-menu-item mf-select-item"
              onPointerMove={() => { if (!entry.option.disabled) { setKeyboardActive(false); setActive(entry.option.id); } }} onPointerDown={event => event.preventDefault()} onClick={event => choose(entry.option.id, event.nativeEvent)}>
              {entry.option.icon && <span aria-hidden="true" className="mf-action-icon">{typeof entry.option.icon === "string" ? <AnimatedIcon name={entry.option.icon as IconName} /> : entry.option.icon}</span>}
              <span className="mf-select-item-label">{entry.label}</span>{controller.value === entry.option.id && <span className="mf-select-check"><AnimatedIcon name="check" size={16} /></span>}
            </Button>;})}
          </div>
    )} manualOpen={!nested} listbox={!nested} selected={controller.value} label={props.ariaLabel || label} open={controller.open}
      focusFirst={nested&&controller.interaction === "keyboard"}
      onOpenChange={next => controller.changeOpen(next)} layer={props.layer} container={menu?.container} maxHeight={menu?.maxHeight} autoFlip={props.autoFlip??menu?.autoFlip}
      width={menu?.width??(nested?undefined:"var(--radix-popper-anchor-width)")}
      side={placement?.startsWith("top") ? "top" : "bottom"} align={placement?.endsWith("end") ? "end" : "start"} className={className} />
  </FormField>;
});
