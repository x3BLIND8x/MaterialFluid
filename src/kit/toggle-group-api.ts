import { useCallback, useLayoutEffect, useRef, useState, type Ref } from "react";
import type { ChoiceOption, ToggleGroupProps } from "./controls";
import { setRef, useControllable } from "./utils";

export interface ToggleGroupChange { value: string; previousValue: string; }
export interface ToggleGroupEvents { change: (detail: ToggleGroupChange) => void; }
export type ToggleGroupHandle = HTMLDivElement & {
  readonly element: HTMLDivElement;
  getAlign(): "left" | "center" | "right";
  setAlign(value: "left" | "center" | "right"): ToggleGroupHandle;
  getValue(): string;
  setValue(value: string): ToggleGroupHandle;
  getDefaultValue(): string;
  setDefaultValue(value: string): ToggleGroupHandle;
  getOptions(): ChoiceOption[];
  setOptions(options: ChoiceOption[]): ToggleGroupHandle;
  setOptionDisabled(value: string, disabled: boolean): ToggleGroupHandle;
  setRequired(required: boolean): ToggleGroupHandle;
  isRequired(): boolean;
  enable(): ToggleGroupHandle;
  disable(): ToggleGroupHandle;
  isDisabled(): boolean;
  on(event: "change", handler: ToggleGroupEvents["change"]): ToggleGroupHandle;
  off(event: "change", handler: ToggleGroupEvents["change"]): ToggleGroupHandle;
  destroy(): void;
};

export function useToggleGroupApi(props: ToggleGroupProps, ref: Ref<HTMLDivElement>) {
  const [overrides, setOverrides] = useState<Partial<ToggleGroupProps>>({});
  const [destroyed, setDestroyed] = useState(false);
  const effective = { ...props, ...overrides };
  const [selected, setSelected] = useControllable(effective.value, effective.defaultValue ?? "", effective.onValueChange);
  const live = useRef({ props: effective, selected }); live.current = { props: effective, selected };
  const prior = useRef(props), alive = useRef(true), root = useRef<HTMLDivElement | null>(null);
  const listeners = useRef(new Set<ToggleGroupEvents["change"]>());
  const patch = useCallback((next: Partial<ToggleGroupProps>) => {
    if (!alive.current) return;
    live.current.props = { ...live.current.props, ...next };
    if (next.value !== undefined) live.current.selected = next.value;
    setOverrides(state => ({ ...state, ...next }));
  }, []);
  useLayoutEffect(() => {
    const changed = (Object.keys(overrides) as (keyof ToggleGroupProps)[]).filter(key => props[key] !== prior.current[key]);
    if (changed.length) setOverrides(state => { const next = { ...state }; changed.forEach(key => delete next[key]); return next; });
    prior.current = props;
  });
  const attach = useCallback((element: HTMLDivElement | null) => {
    root.current = element;
    if (!element) { setRef(ref, null); return; }
    const api = element as ToggleGroupHandle;
    const chain = (work: () => void) => { if (alive.current) work(); return api; };
    Object.defineProperty(api, "element", { configurable: true, get: () => element });
    Object.assign(api, {
      getAlign: () => live.current.props.align ?? "left",
      setAlign: (align: "left" | "center" | "right") => chain(() => patch({align})),
      getValue: () => live.current.selected,
      setValue: (value: string) => chain(() => patch({ value })),
      getDefaultValue: () => live.current.props.defaultValue ?? "",
      setDefaultValue: (value: string) => chain(() => patch({ defaultValue: value })),
      getOptions: () => live.current.props.options.map(option => ({ ...option })),
      setOptions: (options: ChoiceOption[]) => chain(() => patch({ options: options.map(option => ({ ...option })) })),
      setOptionDisabled: (value: string, disabled: boolean) => chain(() => patch({ options: live.current.props.options.map(option => option.value === value ? { ...option, disabled } : option) })),
      setRequired: (required: boolean) => chain(() => patch({ required })),
      isRequired: () => live.current.props.required !== false,
      enable: () => chain(() => patch({ disabled: false })), disable: () => chain(() => patch({ disabled: true })),
      isDisabled: () => !!live.current.props.disabled,
      on: (_event: "change", handler: ToggleGroupEvents["change"]) => chain(() => listeners.current.add(handler)),
      off: (_event: "change", handler: ToggleGroupEvents["change"]) => { listeners.current.delete(handler); return api; },
      destroy: () => { if (!alive.current) return; alive.current = false; listeners.current.clear(); setDestroyed(true); },
    });
    setRef(ref, api);
  }, [patch, ref]);
  const choose = (value: string, allowClear = true) => {
    const state = live.current;
    if (!alive.current || state.props.disabled || !state.props.options.some(option => option.value === value && !option.disabled)) return;
    const fallback = state.props.defaultValue;
    const validDefault = fallback !== undefined && state.props.options.some(option => option.value === fallback && !option.disabled);
    const next = allowClear && value === state.selected
      ? validDefault ? fallback! : state.props.required === false ? "" : value
      : value;
    if (next === state.selected) return;
    const detail = { value: next, previousValue: state.selected };
    live.current.selected = next;
    if (overrides.value !== undefined) patch({ value: next });
    setSelected(next);
    state.props.onChange?.(detail);
    for (const handler of [...listeners.current]) if (listeners.current.has(handler)) handler(detail);
  };
  useLayoutEffect(() => {
    const group = root.current;
    const input = group?.querySelector<HTMLInputElement>("input[data-toggle-group-value]");
    const form = input?.form ?? group?.closest("form");
    const reset = (event: Event) => queueMicrotask(() => {
      if (!event.defaultPrevented && alive.current) {
        const initial = props.value ?? props.defaultValue ?? "";
        patch({ value: initial });
        if (props.value === undefined) setSelected(initial);
      }
    });
    form?.addEventListener("reset", reset);
    return () => form?.removeEventListener("reset", reset);
  });
  useLayoutEffect(() => {
    alive.current = true;
    return () => queueMicrotask(() => { if (!root.current) { alive.current = false; listeners.current.clear(); } });
  }, []);
  return { props: effective, selected, choose, attach, destroyed };
}
