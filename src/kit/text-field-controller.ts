// Source API/event semantics adapted from Floor Material (MIT); owner field layout stays native.
import { useCallback, useLayoutEffect, useRef, useState, type Ref } from "react";
import type { TextFieldProps } from "./forms";
import type { TextFieldApi, TextFieldEvents } from "./text-field-types";
import { setRef } from "./utils";

type EventName = keyof TextFieldEvents;
type Payload<K extends EventName> = Parameters<TextFieldEvents[K]>[0];
const autofilled = (node: Element) => {
  for (const selector of [":autofill", ":-webkit-autofill"]) { try { if (node.matches(selector)) return true; } catch { /* Browser-specific selector. */ } }
  return false;
};

type NativeField = HTMLInputElement | HTMLTextAreaElement;
type ControllerFields = Pick<TextFieldProps, "value" | "defaultValue" | "size" | "density" | "label" | "leadingIcon" | "trailingIcon" | "trailingIconLabel" | "prefixText" | "suffixText" | "supportingText" | "hint" | "error" | "required" | "disabled" | "maxLength" | "onCommit" | "onTrailingClick" | "aria-describedby">;

export function useTextFieldController<P extends ControllerFields, T extends NativeField>(props: P, ref: Ref<T>) {
  const [overrides, setOverrides] = useState<Partial<ControllerFields>>({});
  const [destroyed, setDestroyed] = useState(false);
  const current = { ...props, ...overrides };
  const latest = useRef(current); latest.current = current;
  const previous = useRef(props), source = useRef(props); source.current = props;
  const node = useRef<T | null>(null), retainedRoot = useRef<HTMLElement | null>(null);
  const owned = useRef(new WeakMap<T, T & TextFieldApi>());
  const alive = useRef(true), mounted = useRef(false), cleanup = useRef<() => void>(() => {});
  const visualValue = useRef<(value: string) => void>(() => {});
  const descriptionIds = useRef<string[]>([]), externalDescription = useRef<string[]>([]);
  const rememberDescription = useCallback((value: string | null) => {
    const owned = new Set([...descriptionIds.current, ...(latest.current["aria-describedby"] ?? "").split(/\s+/)]);
    externalDescription.current = String(value ?? "").split(/\s+/).filter(id => id && !owned.has(id));
  }, []);
  const describe = (value: string | undefined, ...managed: (string | false | undefined)[]) =>
    [...new Set([value, ...externalDescription.current, ...managed].filter(Boolean).flatMap(value => String(value).split(/\s+/)).filter(Boolean))].join(" ") || undefined;
  const listeners = useRef(new Map<EventName, Set<unknown>>([
    ["trailing", new Set<unknown>(props.onTrailingClick ? [props.onTrailingClick] : [])],
    ["change", new Set<unknown>(props.onCommit ? [props.onCommit] : [])],
  ]));
  const configured = useRef({ trailing: props.onTrailingClick, change: props.onCommit });
  const displaced = useRef<{ text: TextFieldProps["supportingText"] } | null>(null);
  const patch = useCallback((value: Partial<ControllerFields>) => {
    if (!alive.current) return;
    latest.current = { ...latest.current, ...value };
    setOverrides(previous => ({ ...previous, ...value }));
  }, []);
  const emit = useCallback(<K extends EventName>(type: K, payload: Payload<K>) => {
    if (!alive.current) return;
    for (const callback of [...(listeners.current.get(type) ?? [])]) {
      if (!alive.current) break;
      if (listeners.current.get(type)?.has(callback)) (callback as (value: Payload<K>) => void)(payload);
    }
  }, []);
  useLayoutEffect(() => {
    if (!alive.current) return;
    const next = { trailing: props.onTrailingClick, change: props.onCommit };
    for (const type of ["trailing", "change"] as const) {
      if (configured.current[type] === next[type]) continue;
      if (configured.current[type]) listeners.current.get(type)?.delete(configured.current[type]);
      if (next[type]) { const set = listeners.current.get(type) ?? new Set(); set.add(next[type]); listeners.current.set(type, set); }
    }
    configured.current = next;
  }, [props.onTrailingClick, props.onCommit]);
  const syncValue = useCallback(() => {
    const input = node.current; if (!input || !alive.current) return;
    visualValue.current(input.value);
    const root = input.closest<HTMLElement>(".mf-field");
    if (root) { root.dataset.empty = String(!input.value); root.dataset.autofilled = String(autofilled(input)); }
  }, []);
  useLayoutEffect(() => {
    const prior = previous.current;
    const keys = Object.keys(overrides) as (keyof ControllerFields)[];
    const changed = keys.filter(key => props[key] !== prior[key]);
    if (changed.length) setOverrides(state => {
      const next = { ...state }; changed.forEach(key => { delete next[key]; }); return next;
    });
    previous.current = props;
  });
  const attach = useCallback((input: T | null) => {
    node.current = input;
    if (!input) { setRef(ref, null); return; }
    retainedRoot.current = input.closest<HTMLElement>(".mf-field") ?? input;
    rememberDescription(input.getAttribute("aria-describedby"));
    let handle = owned.current.get(input);
    if (!handle) {
      handle = input as T & TextFieldApi;
      const api = handle;
      const chain = (work: () => void) => { if (alive.current) work(); return api; };
      const nativeSet = input.setAttribute.bind(input), nativeRemove = input.removeAttribute.bind(input);
      const find = (selector: string) => retainedRoot.current?.querySelector<HTMLElement>(selector) ?? null;
      Object.assign(api, {
        getValue: () => input.value,
        setValue: (value: string) => chain(() => {
          input.value = String(value ?? "");
          if (latest.current.value !== undefined || input.tagName === "INPUT" && (input as HTMLInputElement).type === "hidden") patch({ value: input.value });
          syncValue();
        }),
        // React may call these during commit: native mutation only; the observer refreshes UI.
        setAttribute: (name: string, value: string) => chain(() => { nativeSet(name, value); if (name.toLowerCase() === "aria-describedby") rememberDescription(value); }),
        removeAttribute: (name: string) => chain(() => { nativeRemove(name); if (name.toLowerCase() === "aria-describedby") rememberDescription(null); }),
        getVariant: () => "outlined", setVariant: () => api,
        getDensity: () => latest.current.size !== undefined ? latest.current.size === "sm" ? "compact" : "default" : latest.current.density === "compact" || retainedRoot.current?.classList.contains("mf-scale--sm") ? "compact" : "default",
        setDensity: (density: "default" | "compact") => chain(() => patch({ density, size: density === "compact" ? "sm" : "md" })),
        getLabel: () => latest.current.label ?? "", setLabel: (label: string) => chain(() => patch({ label })),
        setLeadingIcon: (leadingIcon: TextFieldProps["leadingIcon"]) => chain(() => patch({ leadingIcon })),
        removeLeadingIcon: () => chain(() => patch({ leadingIcon: "" })),
        setTrailingIcon: (trailingIcon: TextFieldProps["trailingIcon"], trailingIconLabel?: string) => chain(() => patch({ trailingIcon, ...(trailingIconLabel !== undefined ? { trailingIconLabel } : {}) })),
        removeTrailingIcon: () => chain(() => patch({ trailingIcon: "" })),
        setPrefixText: (prefixText: string) => chain(() => patch({ prefixText })), removePrefixText: () => chain(() => patch({ prefixText: "" })),
        setSuffixText: (suffixText: string) => chain(() => patch({ suffixText })), removeSuffixText: () => chain(() => patch({ suffixText: "" })),
        setSupportingText: (supportingText: string, error?: boolean) => chain(() => patch({ supportingText, ...(error !== undefined ? { error } : {}) })),
        removeSupportingText: () => chain(() => patch({ supportingText: "", hint: undefined })),
        setError: (error: boolean, message?: string) => chain(() => {
          if (message !== undefined) {
            if (error && !displaced.current) displaced.current = { text: latest.current.supportingText ?? latest.current.hint };
            patch({ error, supportingText: message });
            if (!error) displaced.current = null;
          } else if (!error && displaced.current) { const supportingText = displaced.current.text; displaced.current = null; patch({ error, supportingText }); }
          else patch({ error });
        }),
        isError: () => !!latest.current.error,
        setRequired: (required: boolean) => chain(() => { input.required = required; patch({ required }); }), isRequired: () => input.required,
        enable: () => chain(() => { input.disabled = false; patch({ disabled: false }); }),
        disable: () => chain(() => { input.disabled = true; patch({ disabled: true }); }),
        isDisabled: () => input.disabled || input.matches(":disabled"),
        updatePositions: () => chain(syncValue),
        on: <K extends EventName>(type: K, callback: TextFieldEvents[K]) => chain(() => { const set = listeners.current.get(type) ?? new Set(); set.add(callback); listeners.current.set(type, set); }),
        off: <K extends EventName>(type: K, callback: TextFieldEvents[K]) => { listeners.current.get(type)?.delete(callback); return api; },
        destroy: () => { if (!alive.current) return; alive.current = false; cleanup.current(); listeners.current.clear(); setDestroyed(true); },
      });
      Object.defineProperties(api, {
        element: { configurable: true, get: () => retainedRoot.current ?? input },
        field: { configurable: true, get: () => input.closest<HTMLElement>(".mf-input-wrap") ?? input },
        input: { configurable: true, get: () => input },
        leadingIcon: { configurable: true, get: () => find("[data-field-leading-icon]") },
        trailingIcon: { configurable: true, get: () => find("[data-field-trailing-icon]") },
        supportingTextElement: { configurable: true, get: () => find(".mf-field-hint") },
        prefixTextElement: { configurable: true, get: () => find("[data-field-prefix]") },
        suffixTextElement: { configurable: true, get: () => find("[data-field-suffix]") },
      });
      owned.current.set(input, api);
    }
    setRef(ref, input);
  }, [patch, ref, syncValue, rememberDescription]);
  useLayoutEffect(() => {
    const input = node.current; if (!input || !alive.current) return;
    let lastAutofill: string | undefined;
    const valueEvent = (type: "input" | "change", isAutofilled = autofilled(input)) => {
      if (source.current.value === undefined && latest.current.value !== undefined) patch({ value: input.value });
      syncValue();
      lastAutofill = isAutofilled ? input.value : undefined;
      emit(type, { value: input.value, isEmpty: !input.value, isAutofilled });
    };
    const onInput = () => valueEvent("input"), onChange = () => valueEvent("change");
    const outsidePointer = (event: PointerEvent) => {
      if (!input.matches(":focus")) return;
      const path=event.composedPath(),field=input.closest(".mf-field");
      if (field && path.includes(field)) return;
      const tree=input.getRootNode();
      const owned=(input.getAttribute("aria-controls")??"").split(/\s+/).filter(Boolean).some(id=>{
        const popup=(tree instanceof ShadowRoot?tree.getElementById(id):input.ownerDocument.getElementById(id));
        return popup && path.some(node=>node instanceof Node && popup.contains(node));
      });
      if (!owned) input.blur();
    };
    const listenOutside=()=>input.ownerDocument.addEventListener("pointerdown",outsidePointer,true);
    const onFocus = () => { listenOutside(); syncValue(); emit("focus", { isEmpty: !input.value }); }, onBlur = () => { input.ownerDocument.removeEventListener("pointerdown",outsidePointer,true); syncValue(); emit("blur", { isEmpty: !input.value }); };
    const onAutofill = (event: Event) => { if ((event as AnimationEvent).animationName === "mf-field-autofill" && lastAutofill !== input.value) valueEvent("input", true); };
    const reset = (event: Event) => setTimeout(() => {
      if (event.defaultPrevented || !alive.current) return;
      if (source.current.value !== undefined) patch({ value: source.current.value });
      else if (latest.current.value !== undefined) patch({ value: String(source.current.defaultValue ?? "") });
      syncValue();
    }, 0);
    input.addEventListener("input", onInput); input.addEventListener("change", onChange);
    input.addEventListener("focus", onFocus); input.addEventListener("blur", onBlur); input.addEventListener("animationstart", onAutofill);
    if (input.matches(":focus")) listenOutside();
    let form = input.form;
    form?.addEventListener("reset", reset);
    window.addEventListener("pageshow", syncValue);
    const observer = new MutationObserver(() => {
      if (!alive.current) return;
      if (input.form !== form) { form?.removeEventListener("reset", reset); form = input.form; form?.addEventListener("reset", reset); }
      const state = latest.current, changes: Partial<ControllerFields> = {};
      const maxLength = input.hasAttribute("maxlength") ? input.maxLength : undefined;
      if (maxLength !== state.maxLength) changes.maxLength = maxLength;
      if (input.required !== !!state.required) changes.required = input.required;
      if (input.disabled !== !!state.disabled) changes.disabled = input.disabled;
      if (Object.keys(changes).length) patch(changes);
      syncValue();
    });
    observer.observe(input, { attributes: true, attributeFilter: ["maxlength", "required", "disabled", "value", "form"] });
    syncValue();
    cleanup.current = () => {
      observer.disconnect(); input.removeEventListener("input", onInput); input.removeEventListener("change", onChange);
      input.ownerDocument.removeEventListener("pointerdown",outsidePointer,true);
      input.removeEventListener("focus", onFocus); input.removeEventListener("blur", onBlur); input.removeEventListener("animationstart", onAutofill); form?.removeEventListener("reset", reset);
      window.removeEventListener("pageshow", syncValue);
    };
    return () => cleanup.current();
  });
  useLayoutEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; queueMicrotask(() => { if (!mounted.current) { alive.current = false; listeners.current.clear(); } }); };
  }, []);
  return { props: current, attach, visualValue, syncValue, destroyed, emit, descriptionIds, describe };
}
