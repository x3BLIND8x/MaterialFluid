import { Children, isValidElement, type ReactNode } from "react";
import type { ChoiceOption } from "./controls";

/** Source-compatible option data; icons use MaterialFluid artwork, never raw HTML. */
export interface SelectOption {
  id: string;
  text: string;
  disabled?: boolean;
  icon?: ReactNode;
  hasSubmenu?: boolean;
  submenu?: SelectOption[];
  data?: unknown;
}

export type SelectOptionInput = SelectOption | ChoiceOption;
export interface SelectOptionEntry {
  option: SelectOption;
  label: ReactNode;
  children: SelectOptionEntry[];
}

export function selectOptionText(node: ReactNode): string {
  return Children.toArray(node).map(child => {
    if (typeof child === "string" || typeof child === "number") return String(child);
    if (isValidElement<{ children?: ReactNode }>(child)) return selectOptionText(child.props.children);
    return "";
  }).join("");
}

/** Retain the original source object and its data identity in event payloads. */
export function selectOptionEntries(options: readonly SelectOptionInput[]): SelectOptionEntry[] {
  return options.map(input => {
    const option = "id" in input ? input : {
      id: input.value,
      text: input.ariaLabel ?? selectOptionText(input.label),
      disabled: input.disabled,
      icon: input.icon,
    };
    return {
      option,
      label: "id" in input ? input.text : input.label,
      children: option.hasSubmenu ? selectOptionEntries(option.submenu ?? []) : [],
    };
  });
}

export function selectLeaves(entries: readonly SelectOptionEntry[], disabled = false): SelectOptionEntry[] {
  return entries.flatMap(entry => {
    if (disabled || entry.option.disabled) return [];
    if (entry.option.hasSubmenu) return selectLeaves(entry.children);
    return [entry];
  });
}

export function findSelectOption(entries: readonly SelectOptionEntry[], value: string | null | undefined): SelectOptionEntry | undefined {
  if (!value) return undefined;
  for (const entry of entries) {
    if (!entry.option.hasSubmenu && entry.option.id === value) return entry;
    const child = findSelectOption(entry.children, value);
    if (child) return child;
  }
  return undefined;
}

/** APG navigation clamps at the ends rather than wrapping. */
export function moveSelectActive(entries: readonly SelectOptionEntry[], current: string | null, direction: number): string | null {
  const enabled = selectLeaves(entries);
  if (!enabled.length) return null;
  const index = enabled.findIndex(entry => entry.option.id === current);
  const next = index < 0 ? (direction < 0 ? enabled.length - 1 : 0)
    : Math.min(enabled.length - 1, Math.max(0, index + direction));
  return enabled[next].option.id;
}

export function matchSelectTypeahead(entries: readonly SelectOptionEntry[], current: string | null, query: string, locale?: string): string | null {
  const enabled = selectLeaves(entries);
  const start = enabled.findIndex(entry => entry.option.id === current);
  const needle = query.toLocaleLowerCase(locale);
  for (let offset = 1; offset <= enabled.length; offset++) {
    const entry = enabled[(start + offset + enabled.length) % enabled.length];
    if (entry.option.text.toLocaleLowerCase(locale).startsWith(needle)) return entry.option.id;
  }
  return current;
}
