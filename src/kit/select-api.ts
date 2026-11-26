import { useCallback, useLayoutEffect, useRef, useState, type Ref } from "react";
import type { SelectProps } from "./select";
import { findSelectOption, selectLeaves, selectOptionEntries, type SelectOption, type SelectOptionInput } from "./select-options";
import { setRef, useControllable } from "./utils";

export interface SelectEvent { select: SelectHandle; originalEvent?: Event; }
export interface SelectChangeEvent extends SelectEvent { value: string | null; text: string; option: SelectOption; }
export interface SelectEvents {
  change: (event: SelectChangeEvent) => void;
  open: (event: SelectEvent) => void;
  close: (event: SelectEvent) => void;
}
/** Select retains a native button trigger, so its field bridge names that real element. */
export interface SelectFieldHandle {
  readonly element: HTMLElement;
  readonly field: HTMLElement;
  readonly input: HTMLButtonElement;
  getValue(): string;
  setLabel(label: string): SelectFieldHandle;
  setSupportingText(text: string): SelectFieldHandle;
  removeSupportingText(): SelectFieldHandle;
  setError(error: boolean, message?: string): SelectFieldHandle;
  setDensity(density: string): SelectFieldHandle;
  getDensity(): string;
  enable(): SelectFieldHandle;
  disable(): SelectFieldHandle;
  focus(): SelectFieldHandle;
}
export type SelectHandle = HTMLButtonElement & {
  readonly element: HTMLElement;
  readonly textField: SelectFieldHandle;
  getValue(): string | null;
  setValue(value: string | null | undefined): SelectHandle;
  clear(): SelectHandle;
  getText(): string;
  getSelectedOption(): SelectOption | null;
  getOptions(): SelectOption[];
  setOptions(options: SelectOptionInput[]): SelectHandle;
  open(interactionType?: "mouse" | "keyboard"): SelectHandle;
  close(): SelectHandle;
  isOpen(): boolean;
  setDensity(density: string): SelectHandle;
  getDensity(): string;
  enable(): SelectHandle;
  disable(): SelectHandle;
  isDisabled(): boolean;
  setError(error: boolean, message?: string): SelectHandle;
  clearError(): SelectHandle;
  on<K extends keyof SelectEvents>(event: K, handler: SelectEvents[K]): SelectHandle;
  off<K extends keyof SelectEvents>(event: K, handler: SelectEvents[K]): SelectHandle;
  destroy(): void;
};

export function useSelectApi(props: SelectProps, forwardedRef: Ref<HTMLButtonElement>) {
  const [overrides, setOverrides] = useState<Partial<SelectProps>>({});
  const [destroyed, setDestroyed] = useState(false);
  const effective = { ...props, ...overrides };
  const [value, setValue] = useControllable(effective.value, effective.defaultValue ?? "", effective.onValueChange);
  const [open, setOpen] = useControllable(effective.open, effective.defaultOpen ?? false, effective.onOpenChange);
  const entries = selectOptionEntries(effective.options ?? []);
  const selected = findSelectOption(entries, value);
  const live = useRef({ props: effective, value: selected?.option.id ?? "", open, entries });
  live.current = { props: effective, value: selected?.option.id ?? "", open, entries };
  const root = useRef<SelectHandle | null>(null), alive = useRef(true), prior = useRef(props);
  const interaction = useRef<"mouse" | "keyboard">("mouse");
  const listeners = useRef({ change: new Set<SelectEvents["change"]>(), open: new Set<SelectEvents["open"]>(), close: new Set<SelectEvents["close"]>() });
  const configured = useRef<Partial<SelectEvents>>({});
  for (const event of ["change", "open", "close"] as const) {
    const previous = configured.current[event], next = effective.on?.[event];
    const bucket = listeners.current[event] as Set<SelectEvents[typeof event]>;
    if (previous !== next) {
      if (previous) bucket.delete(previous);
      if (next) bucket.add(next);
    }
  }
  configured.current = { ...effective.on };
  const emit = <K extends keyof SelectEvents>(event: K, detail: Parameters<SelectEvents[K]>[0]) => {
    const handlers = new Set< SelectEvents[K]>(listeners.current[event] as Set<SelectEvents[K]>);
    for (const handler of handlers) (handler as (payload: Parameters<SelectEvents[K]>[0]) => void)(detail);
  };
  const patch = useCallback((next: Partial<SelectProps>) => {
    if (!alive.current) return;
    live.current.props = { ...live.current.props, ...next };
    if (next.options) live.current.entries = selectOptionEntries(next.options);
    if (next.value !== undefined) live.current.value = findSelectOption(live.current.entries, next.value)?.option.id ?? "";
    if (next.open !== undefined) live.current.open = next.open;
    setOverrides(previous => ({ ...previous, ...next }));
  }, []);
  const callbacks = useRef({ setOpen, setValue, emit, patch }); callbacks.current = { setOpen, setValue, emit, patch };
  const changeOpen = useCallback((next: boolean, originalEvent?: Event, imperative = false) => {
    const state = live.current, api = root.current;
    if (!alive.current || !api || (next && (state.props.disabled || api.matches(":disabled"))) || state.open === next) return;
    state.open = next;
    api.setAttribute("aria-expanded", String(next));
    if (imperative || overrides.open !== undefined) callbacks.current.patch({ open: next });
    if (!imperative) callbacks.current.setOpen(next);
    callbacks.current.emit(next ? "open" : "close", { select: api, originalEvent });
  }, [overrides.open]);
  const operation = useRef(changeOpen); operation.current = changeOpen;
  const attach = useCallback((node: HTMLButtonElement | null) => {
    root.current = node as SelectHandle | null;
    if (!node) { setRef(forwardedRef, null); return; }
    const api = node as SelectHandle;
    const chain = (work: () => void) => { if (alive.current) work(); return api; };
    const quietValue = (next: string | null | undefined) => callbacks.current.patch({ value: findSelectOption(live.current.entries, next)?.option.id ?? "" });
    Object.defineProperty(api, "element", { configurable: true, get: () => node.closest<HTMLElement>(".mf-field") ?? node });
    const field: SelectFieldHandle = {
      get element() { return api.element; }, get field() { return api.element; }, input: node,
      getValue: () => api.getText(),
      setLabel: label => { callbacks.current.patch({ label }); return field; },
      setSupportingText: supportingText => { callbacks.current.patch({ supportingText }); return field; },
      removeSupportingText: () => { callbacks.current.patch({ supportingText: "" }); return field; },
      setError: (error, message) => { api.setError(error, message); return field; },
      setDensity: density => { api.setDensity(density); return field; }, getDensity: () => api.getDensity(),
      enable: () => { api.enable(); return field; }, disable: () => { api.disable(); return field; },
      focus: () => { node.focus(); return field; },
    };
    Object.defineProperty(api, "textField", { configurable: true, get: () => field });
    Object.assign(api, {
      getValue: () => live.current.value || null,
      getText: () => findSelectOption(live.current.entries, live.current.value)?.option.text ?? "",
      getSelectedOption: () => findSelectOption(live.current.entries, live.current.value)?.option ?? null,
      getOptions: () => live.current.entries.map(entry => entry.option),
      setValue: (next: string | null | undefined) => chain(() => quietValue(next)),
      clear: () => chain(() => quietValue(null)),
      setOptions: (options: SelectOptionInput[]) => chain(() => {
        const next = selectOptionEntries(options);
        callbacks.current.patch({ options: [...options], value: findSelectOption(next, live.current.value)?.option.id ?? "" });
      }),
      open: (type: "mouse" | "keyboard" = "mouse") => chain(() => { interaction.current = type; operation.current(true, undefined, true); if (type === "keyboard" && live.current.open) node.focus(); }),
      close: () => chain(() => operation.current(false, undefined, true)),
      isOpen: () => live.current.open,
      setDensity: (density: string) => chain(() => callbacks.current.patch({ density, size: density === "compact" ? "sm" : "md" })),
      getDensity: () => live.current.props.density ?? (live.current.props.size === "sm" ? "compact" : "default"),
      enable: () => chain(() => { node.disabled = false; callbacks.current.patch({ disabled: false }); }),
      disable: () => chain(() => { operation.current(false, undefined, true); node.disabled = true; callbacks.current.patch({ disabled: true }); }),
      isDisabled: () => node.matches(":disabled") || !!live.current.props.disabled,
      setError: (error: boolean, message?: string) => chain(() => callbacks.current.patch({ error: error ? message ?? true : false })),
      clearError: () => chain(() => callbacks.current.patch({ error: false })),
      on: <K extends keyof SelectEvents>(event: K, handler: SelectEvents[K]) => chain(() => (listeners.current[event] as Set<SelectEvents[K]>).add(handler)),
      off: <K extends keyof SelectEvents>(event: K, handler: SelectEvents[K]) => { (listeners.current[event] as Set<SelectEvents[K]>).delete(handler); return api; },
      destroy: () => { if (!alive.current) return; alive.current = false; Object.values(listeners.current).forEach(set => set.clear()); setDestroyed(true); },
    });
    setRef(forwardedRef, api);
  }, [forwardedRef]);
  useLayoutEffect(() => {
    const changed = (Object.keys(overrides) as (keyof SelectProps)[]).filter(key => props[key] !== prior.current[key]);
    if (changed.length) setOverrides(previous => { const next = { ...previous }; changed.forEach(key => delete next[key]); return next; });
    prior.current = props;
  });
  useLayoutEffect(() => {
    alive.current = true;
    return () => queueMicrotask(() => {
      if (!root.current) { alive.current = false; Object.values(listeners.current).forEach(set => set.clear()); }
    });
  }, []);
  const choose = (next: string, originalEvent?: Event) => {
    const state = live.current, api = root.current;
    const entry = findSelectOption(state.entries, next);
    if (!alive.current || !api || api.matches(":disabled") || !entry || !selectLeaves(state.entries).includes(entry)) return;
    state.value = next;
    if (overrides.value !== undefined) patch({ value: next });
    setValue(next);
    emit("change", { select: api, value: next, text: entry.option.text, option: entry.option, originalEvent });
    changeOpen(false, originalEvent);
  };
  return { props: effective, entries, selected, value: selected?.option.id ?? "", open, attach, root, choose, changeOpen, patch, destroyed, interaction: interaction.current };
}
