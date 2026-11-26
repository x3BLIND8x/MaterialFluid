import {
  createContext, forwardRef, useCallback, useContext, useEffect, useId, useLayoutEffect, useRef, useState,
  useSyncExternalStore, type ReactElement, type Ref, type RefAttributes,
} from "react";
import { SliderSurface, type SliderSurfaceProps } from "./slider-surface";
import { SliderModel, type SliderModelConfig } from "./slider-state";
import {normalizeSliderSize} from './slider-types';
import type { SliderApi, SliderEvent, SliderEventHandlers, SliderHandle } from "./slider-types";
import { AnimatedIcon, type IconName } from "./icons";
import { useComponentAppearance } from "./appearance";
import { useMaterialFluid } from "./provider";
import { setRef } from "./utils";

export type * from "./slider-types";
/** Private adapter boundary: the Web host owns its native form reset/default protocol. */
export const SliderFormResetContext = createContext(true);
export type SliderValue = number | number[];
export interface SliderProps<V extends SliderValue = number[]> extends Omit<SliderSurfaceProps,
  "value" | "defaultValue" | "onValueChange" | "onValueCommit" | "onInput" | "onChange" | "label" | "interaction"> {
  label?: string;
  ariaLabel?: string;
  value?: V;
  defaultValue?: V;
  range?: boolean;
  secondValue?: number;
  defaultSecondValue?: number;
  onValueChange?: (value: V) => void;
  onValueCommit?: (value: V) => void;
  onSecondValueChange?: (value: number) => void;
  onInput?: (event: SliderEvent) => void;
  onChange?: (event: SliderEvent) => void;
  onStart?: (event: SliderEvent) => void;
  onEnd?: (event: SliderEvent) => void;
  on?: SliderEventHandlers;
}
const equal = (a: number[], b: number[]) => a.length === b.length && a.every((value, i) => value === b[i]);
const art = (value: SliderSurfaceProps["icon"]) => typeof value === "string" ? value ? <AnimatedIcon name={value as IconName} /> : null : value;

/** Attach additive source methods to the existing native span, preserving native refs. */
function bindApi(node: HTMLSpanElement, model: SliderModel): SliderHandle {
  const handle = node as SliderHandle;
  const chain = (work: () => unknown) => { work(); return handle; };
  Object.assign(handle, {
    getValue: () => model.getValue(), getSecondValue: () => model.getSecondValue(),
    getMin: () => model.getMin(), getMax: () => model.getMax(), getStep: () => model.getStep(),
    getColor: () => model.getColor(), getSize: () => model.getSize(), getLabel: () => model.getLabel(),
    getIcon: () => model.getIcon(), isDisabled: () => model.isDisabled(),
    setValue: (value: number, trigger = false) => chain(() => model.setValue(value, trigger)),
    setSecondValue: (value: number, trigger = false) => chain(() => model.setSecondValue(value, trigger)),
    setMin: (value: number) => chain(() => model.setMin(value)), setMax: (value: number) => chain(() => model.setMax(value)),
    setStep: (value: number) => chain(() => model.setStep(value)), enable: () => chain(() => model.enable()), disable: () => chain(() => model.disable()),
    setColor: (value: Parameters<SliderApi["setColor"]>[0]) => chain(() => model.setColor(value)),
    setSize: (value: Parameters<SliderApi["setSize"]>[0]) => chain(() => model.setSize(value)),
    showTicks: (value: boolean) => chain(() => model.showTicks(value)), showCurrentValue: (value: boolean) => chain(() => model.showCurrentValue(value)),
    setLabel: (value: string) => chain(() => model.setLabel(value)),
    setIcon: (value: Parameters<SliderApi["setIcon"]>[0]) => chain(() => model.setIcon(value)),
    setInsetIcon: (...args: Parameters<SliderApi["setInsetIcon"]>) => chain(() => model.setInsetIcon(...args)),
    on: (...args: Parameters<SliderApi["on"]>) => chain(() => model.on(...args)),
    off: (...args: Parameters<SliderApi["off"]>) => chain(() => model.off(...args)),
    destroy: () => model.destroy(),
  });
  Object.defineProperty(handle, "element", { configurable: true, get: () => model.element });
  model.binding = handle;
  return handle;
}

function SliderImpl<V extends SliderValue>(props: SliderProps<V>, ref: Ref<HTMLSpanElement>) {
  const defaults = useComponentAppearance(), { dir } = useMaterialFluid();
  const manageFormReset = useContext(SliderFormResetContext), externalResetId = useId();
  const latest = useRef(props); latest.current = props;
  const scalar = typeof (props.value ?? props.defaultValue) === "number";
  const scalarRef = useRef(scalar); scalarRef.current = scalar;
  const legacy = Array.isArray(props.value ?? props.defaultValue) || !scalar && !props.range;
  const config: SliderModelConfig = {
    ...props, label: props.label ?? props.ariaLabel ?? props["aria-label"] ?? "",
    value: props.value ?? props.defaultValue,
    secondValue: props.secondValue ?? props.defaultSecondValue,
    size: normalizeSliderSize(props.size ?? defaults.size),
    topToBottom: props.orientation === "vertical" ? props.topToBottom ?? props.inverted : false,
  };
  const [model] = useState(() => new SliderModel(config));
  const [fieldsetDisabled, setFieldsetDisabled] = useState(false);
  model.inheritedDisabled = fieldsetDisabled;
  useSyncExternalStore(model.subscribe, model.snapshot, model.snapshot);
  const previous = useRef(config), initial = useRef([...model.values]), lastValues = useRef([...model.values]);
  const root = useRef<HTMLSpanElement | null>(null), nativeEvent = useRef<Event | null>(null), resetting = useRef(false), mounted = useRef(false);
  const asValue = (values: number[]) => (scalarRef.current ? values[0] : [...values]) as V;
  model.config = {
    ...config,
    onModelChange: values => {
      latest.current.onValueChange?.(asValue(values));
      if (values[1] !== undefined && values[1] !== lastValues.current[1]) latest.current.onSecondValueChange?.(values[1]);
      lastValues.current = [...values];
    },
    onEvent: (type, event) => {
      if (type === "input") latest.current.onInput?.(event);
      if (type === "change") latest.current.onChange?.(event);
      if (type === "start") latest.current.onStart?.(event);
      if (type === "end") latest.current.onEnd?.(event);
    },
  };
  useLayoutEffect(() => {
    if (!model.alive) return;
    const prior = previous.current;
    let changed = false;
    model.synchronize(() => {
      if (config.min !== prior.min) model.setMin(config.min ?? 0);
      if (config.max !== prior.max) model.setMax(config.max ?? 100);
      if (config.step !== prior.step) { model.setStep(config.step ?? 1); model.stepExplicit = config.step !== undefined; }
      for (const field of ["disabled", "color", "size", "label", "icon", "insetIcon", "insetIconAtMin", "ticks", "showValue"] as const) {
        if (config[field] === prior[field]) continue;
        changed = true;
        switch (field) {
          case "disabled": model.disabled = !!config.disabled; break;
          case "color": model.color = config.color ?? "primary"; break;
          case "size": model.size = config.size ?? "md"; break;
          case "label": model.label = config.label ?? ""; break;
          case "icon": model.icon = config.icon; break;
          case "insetIcon": model.insetIcon = config.insetIcon; break;
          case "insetIconAtMin": model.insetIconAtMin = config.insetIconAtMin; break;
          case "ticks": model.ticks = !!config.ticks; break;
          case "showValue": model.showValue = config.showValue !== false; break;
        }
      }
      let values = [...model.values];
      if (Array.isArray(props.value)) values = [...props.value];
      else if (config.value !== prior.value && typeof config.value === "number") values[0] = config.value;
      if (!Array.isArray(config.value)) {
        if (config.range && values.length < 2) values.push(config.secondValue ?? model.max);
        if (!config.range) values = values.slice(0, 1);
        if (config.range && config.secondValue !== prior.secondValue && config.secondValue !== undefined) values[1] = config.secondValue;
      }
      values = values.length ? values.map((value, i) => Math.min(model.max, Math.max(model.min, Number.isFinite(value) ? value : model.values[i] ?? model.min))).sort((a, b) => a - b) : [model.min];
      if (!equal(values, model.values)) model.receive(values, null, false);
      if (changed) model.changed();
    });
    previous.current = config;
    lastValues.current = [...model.values];
  });
  useLayoutEffect(() => {
    const element = root.current;
    if (!element) return;
    const ancestors: HTMLFieldSetElement[] = [];
    let parent = element.parentElement;
    while (parent) { if (parent instanceof HTMLFieldSetElement) ancestors.push(parent); parent = parent.parentElement; }
    const update = () => setFieldsetDisabled(ancestors.some(fieldset => {
      if (!fieldset.disabled) return false;
      const legend = Array.from(fieldset.children).find(child => child.tagName === "LEGEND");
      return !legend?.contains(element);
    }));
    update();
    const observer = new MutationObserver(update); ancestors.forEach(fieldset => observer.observe(fieldset, { attributes: true, attributeFilter: ["disabled"] }));
    return () => observer.disconnect();
  }, [model]);
  useLayoutEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; queueMicrotask(() => { if (!mounted.current) model.destroy(); }); };
  }, [model]);
  useEffect(() => {
    if (!manageFormReset) return;
    const element = root.current;
    const form = props.form ? element?.ownerDocument.getElementById(props.form) : element?.closest("form");
    if (!(form instanceof HTMLFormElement)) return;
    const reset = (event: Event) => {
      resetting.current = true;
      queueMicrotask(() => {
        if (!event.defaultPrevented && model.alive) model.synchronize(() => model.receive(initial.current, null, false));
        resetting.current = false;
      });
    };
    form.addEventListener("reset", reset, true);
    return () => form.removeEventListener("reset", reset, true);
  }, [model, props.form, manageFormReset]);
  const attach = useCallback((node: HTMLSpanElement | null) => {
    root.current = node;
    if (node) { model.root = node.closest<HTMLElement>(".mf-slider-field") ?? node; bindApi(node, model); }
    setRef(ref, node);
  }, [model, ref]);
  const { value: _value, defaultValue: _default, range: _range, secondValue: _second, defaultSecondValue: _secondDefault,
    onValueChange: _valueChange, onValueCommit, onSecondValueChange: _secondChange, onInput: _input, onChange: _change,
    onStart: _start, onEnd: _end, on: _on, ariaLabel, ...surface } = props;
  if (!model.alive) return null;
  const step = legacy && props.step === undefined && !model.stepExplicit ? undefined : model.step;
  return <>
    <SliderSurface {...surface} ref={attach} value={model.values} label={model.label} aria-label={ariaLabel ?? props["aria-label"]}
      min={model.min} max={model.max} step={step} disabled={model.isDisabled()} size={model.size} color={model.color}
      ticks={model.ticks} showValue={model.showValue} icon={art(model.icon)} insetIcon={art(model.insetIcon)} insetIconAtMin={art(model.insetIconAtMin)}
      name={legacy ? props.name : undefined} form={manageFormReset ? props.form : externalResetId}
      onFocus={event => { props.onFocus?.(event); model.emit("focus", event.nativeEvent); }}
      onBlur={event => { props.onBlur?.(event); model.emit("blur", event.nativeEvent); }}
      onValueChange={values => { if (!resetting.current) model.receive(values, nativeEvent.current); }}
      onValueCommit={values => {
        if (resetting.current) return;
        onValueCommit?.(asValue(values));
        if (nativeEvent.current?.type === "wheel" || nativeEvent.current?.type === "keydown") model.emit("change", nativeEvent.current);
      }}
      interaction={{
        event: event => { nativeEvent.current = event; },
        start: event => model.emit("start", event),
        end: (event, canceled) => { if (!canceled) model.emit("change", event); model.emit("end", event); },
        key: (event, index) => {
          if (legacy) return false;
          const handled = model.key(event.key, index, (props.dir ?? dir) === "rtl", event.shiftKey, event);
          if (handled) onValueCommit?.(asValue(model.values));
          return handled;
        },
      }} />
    {!legacy && props.name && model.values.map((value, i) => <input key={i} type="hidden" name={i ? `${props.name}-end` : props.name} value={value} disabled={model.isDisabled()} form={props.form} />)}
  </>;
}
export const Slider = forwardRef(SliderImpl) as <V extends SliderValue = number[]>(props: SliderProps<V> & RefAttributes<HTMLSpanElement>) => ReactElement | null;
