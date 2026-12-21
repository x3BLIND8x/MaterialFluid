import {compactDateList,shortcutDates,datePickerShortcutOptions,type DatePickerShortcut} from "./datepicker-shortcuts";
import {dateEntryPattern,dateEntryProps} from "./date-entry-mask";

import "./datepicker.css";
import { lockPickerModal } from "./picker-modal";
import { forwardRef, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import {createCalendarMath,calendarBounds} from "./calendar-engine";

import { Calendar, CalendarYearList, type CalendarHandle, type CalendarSystem, type DateRangeValue } from "./dates";
import { useComponentAppearance } from "./appearance";
import { FormField, TextField, type FieldAppearanceProps } from "./forms";
import { Button, IconButton } from "./controls";
import { ButtonCompositionContext } from "./internal-motion";
import { AnimatedIcon, type IconName } from "./icons";
import { useMaterialFluid } from "./provider";
import { cx, setRef } from "./utils";
import { DatePickerModel, type DatePickerStateConfig, type DatePickerStateEvents } from "./datepicker-state";
import { formatPickerDate, parsePickerDate, normalizePickerValue, pickerIso, type DatePickerInput, type DatePickerView } from "./datepicker-values";
import { boundedMotionCurve } from "./bounded-motion";

export interface DatePickerEvents extends DatePickerStateEvents {
  click: (event: { event: MouseEvent; originalEvent: MouseEvent; element: HTMLElement }) => void;
  keydown: (event: { event: KeyboardEvent; originalEvent: KeyboardEvent; element: HTMLElement }) => void;
  tap: (event: { type: string; target: EventTarget | null; clientX: number; clientY: number; preventDefault(): void }) => void;
  swipe: (event: { direction: "left" | "right"; deltaX: number; deltaY: number }) => void;
}
export interface DatePickerProps extends FieldAppearanceProps, DatePickerStateConfig {
  className?: string; style?: CSSProperties; floatingLabel?: boolean;
  shortcuts?: readonly DatePickerShortcut[];
  presentation?: "field" | "button"; openOnFieldClick?: boolean;
  menuAppearance?: "neutral" | "surface" | "filled" | "tonal";
  initialMode?: "calendar" | "input";
  dateView?: "calendar" | "wheel";
  label?: string; ariaLabel?: string; placeholder?: string; supportingText?: string;
  defaultValue?: DatePickerInput | null; onValueChange?: (value: string | undefined) => void;
  onChange?: DatePickerEvents["change"]; onOpen?: DatePickerEvents["open"]; onClose?: DatePickerEvents["close"]; on?: Partial<DatePickerEvents>;
  min?: string; max?: string; name?: string; form?: string; hint?: ReactNode; error?: ReactNode;
  leadingIcon?: ReactNode; trailingIcon?: ReactNode;
}
export type DatePickerHandle = HTMLButtonElement & {
  readonly element: HTMLElement; readonly input: HTMLInputElement; readonly calendar: Pick<CalendarHandle, "goToDate" | "nextMonth" | "prevMonth" | "nextYear" | "prevYear" | "showDayView" | "showMonthView" | "showYearView" | "getCurrentView">;
  open(): DatePickerHandle; close(): DatePickerHandle; isOpen(): boolean;
  getValue(): ReturnType<DatePickerModel["getValue"]>; setValue(value: DatePickerInput | null): DatePickerHandle; clear(): DatePickerHandle; getFormattedValue(): string;
  enable(): DatePickerHandle; disable(): DatePickerHandle; isDisabled(): boolean; getClass(name: string): string; readonly lifecycle: { destroy(): void }; isReadOnly(): boolean; setReadOnly(value: boolean): DatePickerHandle;
  setRequired(value: boolean): DatePickerHandle; setMinDate(date?: Date | string): DatePickerHandle; setMaxDate(date?: Date | string): DatePickerHandle;
  checkValidity(): boolean; reportValidity(): boolean; setSupportingText(text: string | null): DatePickerHandle; setAriaLabel(label: string): DatePickerHandle;
  on<K extends keyof DatePickerEvents>(name: K, callback: DatePickerEvents[K]): DatePickerHandle;
  off<K extends keyof DatePickerEvents>(name: K, callback: DatePickerEvents[K]): DatePickerHandle; destroy(): void;
};
const curve = boundedMotionCurve("spatial");
const toIso = (date: Date | null | undefined) => date ? pickerIso(date) : undefined;
const sameInput = (a: DatePickerInput | null | undefined, b: DatePickerInput | null | undefined) => a === b || JSON.stringify(a) === JSON.stringify(b);

export const DatePicker = forwardRef<HTMLButtonElement, DatePickerProps>(function DatePicker(props, forwardedRef) {
  const appearance = useComponentAppearance(), size = props.size ?? appearance.size ?? "md";
  const context = useMaterialFluid(), fa = /^fa(?:-|$)/i.test(props.locale ?? context.locale), t = (en: string, per: string) => fa ? per : en;
  const calendar: CalendarSystem = props.calendar ?? (fa ? "persian" : "gregorian");
  const locale = props.locale ?? (fa ? "fa-IR" : "en-US");
  const resolved = { ...props, calendar, locale, minDate: props.minDate ?? props.min, maxDate: props.maxDate ?? props.max };
  const [model] = useState(() => new DatePickerModel({ ...resolved, value: props.value !== undefined ? props.value : props.defaultValue }));
  useSyncExternalStore(model.subscribe, model.getVersion, model.getVersion);
  const root = useRef<HTMLDivElement>(null), field = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null), trigger = useRef<HTMLButtonElement>(null), surface = useRef<HTMLDialogElement>(null), calendarRef = useRef<HTMLDivElement>(null), proxy = useRef<HTMLInputElement>(null);
  const resetDefault = useRef(props.defaultValue ?? props.value ?? null);
  const syncSurface = useRef<(() => void) | null>(null);
  const previous = useRef(resolved), latest = useRef(props); latest.current = props;
  const publicRef = useRef(forwardedRef), restoreFocus = useRef<HTMLElement | null>(null), noRestore = useRef(false), navigation = useRef<Date | null>(null);
  const configured = useRef(new Map<keyof DatePickerEvents, Set<DatePickerEvents[keyof DatePickerEvents]>>());
  const handlers = useRef(new Map<keyof DatePickerEvents, Set<DatePickerEvents[keyof DatePickerEvents]>>());
  const [, setNavigationVersion] = useState(0);
  const [destroyed, setDestroyed] = useState(false), [typed, setTyped] = useState(() => model.getFormattedValue()), [error, setError] = useState("");
  const [support, setSupport] = useState<string | null | undefined>(props.supportingText), [explicitName, setExplicitName] = useState(props.ariaLabel);
  const [entries, setEntries] = useState<[string, string]>(["", ""]), [inputMode, setInputMode] = useState(false);
  const [rangeWheelStep, setRangeWheelStep] = useState<"start" | "end">("start");
  const math = useMemo(() => createCalendarMath(calendar,{numerals:"latn"}), [calendar]);
  const mathCurrent = useRef(math); mathCurrent.current = math;
  const generated = useId(), id = `mf-date-${generated}`, title = props.label || t("Select date", "انتخاب تاریخ");
  const presentation=props.presentation??"field";
  const opened = model.isOpen(), variant = props.variant ?? "docked", modal = variant !== "docked";
  const value = model.getValue(), draft = model.getDraft();
  const bounds=calendarBounds(calendar),requestedMin=parsePickerDate(model.config.minDate),requestedMax=parsePickerDate(model.config.maxDate);
  const iso = pickerIso(value,model.mode), minimum=toIso(requestedMin&&requestedMin>bounds.min?requestedMin:bounds.min),maximum=toIso(requestedMax&&requestedMax<bounds.max?requestedMax:bounds.max);
  const buttonLabel=useMemo(()=>model.mode==="multiple"&&Array.isArray(value)?compactDateList(value,calendar,locale):model.getFormattedValue(),[iso,model.mode,model.format,calendar,locale]);
  const quickDates=useMemo(()=>opened?(props.shortcuts??[]).flatMap(id=>{
    const option=datePickerShortcutOptions.find(item=>item.id===id);if(!option)return [];
    const dates=shortcutDates(id,calendar,locale,model.mode);return [{...option,dates,unavailable:!dates.every(date=>model.isAllowed(date))}];
  }):[],[opened,props.shortcuts,calendar,locale,model.mode,minimum,maximum,props.specialDates,props.disabledRanges]);
  const disabled = !!model.config.disabled, readOnly = !!model.config.readOnly;
  const fieldReadOnly=readOnly||props.allowInput===false||/MMM/.test(model.format);
  const fieldFormat=model.mode==="range"?`${model.format} - ${model.format}`:model.format;
  const fieldEntry=dateEntryProps(typed,model.mode==="multiple"?"":fieldFormat,setTyped,locale);
  const commitField=()=>{if(fieldReadOnly)return;const text=/[0-9۰-۹٠-٩]/.test(typed)?typed:"";if(model.commitEntry(text))setError("");else setError(t("Enter a valid date within the limits.","تاریخی معتبر در بازه مجاز وارد کنید."));};
  const openPicker = () => {
    if (trigger.current?.matches(":disabled")) return;
    if (!model.isOpen()) { const active = root.current?.ownerDocument.activeElement; restoreFocus.current = active instanceof HTMLElement && active !== document.body ? active : trigger.current; }
    model.open();
  };
  const emit = <K extends keyof DatePickerEvents>(name: K, payload: Parameters<DatePickerEvents[K]>[0]) => {
    for (const handler of [...(handlers.current.get(name) ?? [])]) (handler as (event: typeof payload) => void)(payload);
  };
  // Reconcile only changed callback identities, so off() can remove a configured listener.
  useLayoutEffect(() => {
    const direct = { change: props.onChange, open: props.onOpen, close: props.onClose };
    for (const name of ["change", "open", "close", "click", "keydown", "tap", "swipe"] as const) {
      const next = new Set<DatePickerEvents[keyof DatePickerEvents]>();
      const callback = props.on?.[name]; if (callback) next.add(callback);
      if (name in direct) { const callback = direct[name as keyof typeof direct]; if (callback) next.add(callback); }
      const prior = configured.current.get(name) ?? new Set(), set = handlers.current.get(name) ?? new Set();
      prior.forEach(fn => { if (!next.has(fn)) set.delete(fn); }); next.forEach(fn => { if (!prior.has(fn)) set.add(fn); });
      configured.current.set(name, next); handlers.current.set(name, set);
    }
  });
  useLayoutEffect(() => {
    const old = previous.current;
    for (const key of ["variant", "selectionMode", "calendar", "locale", "dateFormat", "allowInput", "specialDates", "disabledRanges", "closeOnSelect", "initialView"] as const) if (old[key] !== resolved[key]) Object.assign(model.config, { [key]: resolved[key] });
    if (old.initialView !== props.initialView) model.view = variant === "fullscreen" ? "day" : props.initialView ?? "day";
    if (old.disabled !== props.disabled) model.setDisabled(!!props.disabled);
    if (old.readOnly !== props.readOnly) model.setReadOnly(!!props.readOnly);
    if (old.required !== props.required) model.setRequired(!!props.required);
    if (old.minDate !== resolved.minDate) model.setMinDate(resolved.minDate);
    if (old.maxDate !== resolved.maxDate) model.setMaxDate(resolved.maxDate);
    if (old.selectionMode !== props.selectionMode) { const current = model.getValue(); model.clear(); model.setValue(Array.isArray(current) && model.mode === "single" ? current[0] : current); }
    if (!sameInput(old.value, props.value)) {
      const incoming=pickerIso(normalizePickerValue(props.value??null,model.mode),model.mode);
      if(incoming!==pickerIso(model.getValue(),model.mode))model.setValue(props.value ?? null);
      setTyped(model.getFormattedValue());
    }
    if (old.supportingText !== props.supportingText) setSupport(props.supportingText);
    if (old.ariaLabel !== props.ariaLabel) setExplicitName(props.ariaLabel);
    if((props.allowInput === false || variant === "modal") && inputMode)setInputMode(false);
    if (old.calendar !== calendar || old.locale !== locale || old.dateFormat !== props.dateFormat) {
      const current=model.getValue();if(current && !(Array.isArray(current)?current:[current]).every(date=>model.isAllowed(date)))model.clear();
      setTyped(model.getFormattedValue());
      const draft = model.getDraft(); setEntries([formatPickerDate(draft.start, model.format, locale, calendar), formatPickerDate(draft.end, model.format, locale, calendar)]);
    }
    previous.current = resolved;
  });
  useLayoutEffect(() => {
    const changed: DatePickerEvents["change"] = event => { setTyped(event.formattedValue); setError(""); latest.current.onValueChange?.(event.iso || undefined); emit("change", event); };
    const onOpen: DatePickerEvents["open"] = event => {
      setRangeWheelStep("start");
      const draft = model.getDraft(), format = (date: Date | null) => formatPickerDate(date, model.format, model.config.locale, model.config.calendar);
      setEntries([model.mode==="multiple"?draft.dates.map(format).join(", "):format(draft.start), format(draft.end)]); setInputMode(latest.current.initialMode === "input" && latest.current.allowInput !== false && latest.current.variant !== "modal"); emit("open", event);
    };
    const onClose: DatePickerEvents["close"] = event => { setTyped(model.getFormattedValue()); emit("close", event); };
    model.on("change", changed).on("open", onOpen).on("close", onClose);
    return () => { model.off("change", changed).off("open", onOpen).off("close", onClose); };
  }, [model]);
  useLayoutEffect(() => {
    const button = trigger.current;
    if (!button || !input.current || !root.current) return;
    const api = button as DatePickerHandle;
    const chain = (work: () => void) => { work(); return api; };
    const setView = (view: DatePickerView) => {
      model.view = view;
      setInputMode(false);
      const handle = calendarRef.current as CalendarHandle | null;
      if (model.view === "day") handle?.showDayView(); else if (model.view === "month") handle?.showMonthView(); else handle?.showYearView();
    };
    const goToDate = (given: Date | string) => { const date = parsePickerDate(given); if (date) { navigation.current = date; (calendarRef.current as CalendarHandle | null)?.goToDate(date); setNavigationVersion(version => version + 1); } };
    const step = (amount: number) => {
      const handle = calendarRef.current as CalendarHandle | null;
      if (handle) { if (amount === 12) handle.nextYear(); else if (amount === -12) handle.prevYear(); else if (amount > 0) handle.nextMonth(); else handle.prevMonth(); }
      else { const value = model.getValue(); goToDate(mathCurrent.current.addMonths(navigation.current ?? (Array.isArray(value) ? value[0] : value) ?? new Date(), amount)); }
    };
    const element = root.current, nativeInput = input.current;
    Object.defineProperties(api, { element: { configurable: true, get: () => element }, input: { configurable: true, get: () => nativeInput }, calendar: { configurable: true, value: {
      goToDate, nextMonth: () => step(1), prevMonth: () => step(-1), nextYear: () => step(12), prevYear: () => step(-12),
      showDayView: () => setView("day"), showMonthView: () => setView("month"), showYearView: () => setView("year"), getCurrentView: () => (calendarRef.current as CalendarHandle | null)?.getCurrentView() ?? model.view,
    } } });
    Object.assign(api, {
      open: () => chain(openPicker), close: () => chain(() => { model.close(); }), isOpen: () => model.isOpen(), getValue: () => model.getValue(),
      setValue: (value: DatePickerInput | null) => chain(() => { model.setValue(value); if (input.current) input.current.value = model.getFormattedValue(); if (proxy.current) proxy.current.value = pickerIso(model.getValue(),model.mode); setTyped(model.getFormattedValue()); setError(""); }), clear: () => chain(() => { model.clear(); if (input.current) input.current.value = ""; if (proxy.current) proxy.current.value = ""; setTyped(""); setError(""); }), getFormattedValue: () => model.getFormattedValue(),
      getClass: (name: string) => `mf-datepicker-${name}`, lifecycle: { destroy: () => api.destroy() }, isDisabled: () => !!model.config.disabled,
      enable: () => chain(() => { model.setDisabled(false); }), disable: () => chain(() => { model.setDisabled(true); }), setReadOnly: (value: boolean) => chain(() => { model.setReadOnly(value); }), isReadOnly: () => !!model.config.readOnly,
      setRequired: (value: boolean) => chain(() => { model.setRequired(value); }), setMinDate: (value?: Date | string) => chain(() => { model.setMinDate(value); }), setMaxDate: (value?: Date | string) => chain(() => { model.setMaxDate(value); }),
      checkValidity: () => model.checkValidity(), reportValidity: () => { const valid = model.checkValidity(); if (!valid) setError(t("Select a date.", "تاریخی انتخاب کنید.")); return valid; },
      setSupportingText: (value: string | null) => chain(() => setSupport(value)), setAriaLabel: (value: string) => chain(() => setExplicitName(value || undefined)),
      on: (name: keyof DatePickerEvents, callback: DatePickerEvents[keyof DatePickerEvents]) => chain(() => { const set = handlers.current.get(name) ?? new Set(); set.add(callback); handlers.current.set(name, set); }),
      off: (name: keyof DatePickerEvents, callback: DatePickerEvents[keyof DatePickerEvents]) => chain(() => { handlers.current.get(name)?.delete(callback); }),
      destroy: () => { model.destroy(); handlers.current.clear(); setDestroyed(true); },
    });
    setRef(publicRef.current, button);
  });
  useLayoutEffect(() => { if (publicRef.current !== forwardedRef) { setRef(publicRef.current, null); publicRef.current = forwardedRef; setRef(forwardedRef, trigger.current); } }, [forwardedRef]);
  useEffect(() => {
    const form = proxy.current?.form;
    const reset = (event: Event) => queueMicrotask(() => { if (!event.defaultPrevented) { model.close(); model.setValue(latest.current.defaultValue !== undefined ? latest.current.defaultValue : resetDefault.current); setTyped(model.getFormattedValue()); setError(""); latest.current.onValueChange?.(pickerIso(model.getValue(),model.mode) || undefined); } });
    const restore = () => {
      if (!proxy.current) return;
      model.setValue(proxy.current.value || null); setTyped(model.getFormattedValue()); setError("");
      latest.current.onValueChange?.(pickerIso(model.getValue(),model.mode) || undefined);
    };
    form?.addEventListener("reset", reset); window.addEventListener("pageshow", restore);
    return () => { form?.removeEventListener("reset", reset); window.removeEventListener("pageshow", restore); };
  }, [model, props.form, props.name]);
  useLayoutEffect(() => {
    const dialog = surface.current;
    if (!dialog || destroyed) return;
    let frame = 0, wasOpen = false, unlock: (() => void) | undefined, lastIso = pickerIso(model.getValue(),model.mode);
    let placementFrame=0;
    const measurePlacement = () => {
      placementFrame=0;
      if(!model.isOpen()||(model.config.variant??"docked")!=="docked")return;
      const anchor=latest.current.presentation==="button"?trigger.current:field.current;if(!anchor)return;
      const measured=anchor.getBoundingClientRect(),scale=anchor.classList.contains("mf-button")?parseFloat(getComputedStyle(anchor).scale)||1:1;
      const box={left:measured.left+(measured.width-measured.width/scale)/2,right:measured.right-(measured.width-measured.width/scale)/2,top:measured.top+(measured.height-measured.height/scale)/2,bottom:measured.bottom-(measured.height-measured.height/scale)/2},width=Math.min(dialog.offsetWidth||320,innerWidth-16),height=Math.min(dialog.scrollHeight||390,innerHeight-16);
      const below=innerHeight-box.bottom-8,above=box.top-8,opensAbove=below<height&&above>below;
      const available=Math.max(120,(opensAbove?above:below)-8);
      const top=opensAbove?Math.max(8,box.top-Math.min(height,available)-8):Math.max(8,Math.min(box.bottom+8,innerHeight-Math.min(height,available)-8));
      const write=(name:string,value:string)=>{if(dialog.style.getPropertyValue(name)!==value)dialog.style.setProperty(name,value);};
      write('--mf-picker-left',`${Math.max(8,Math.min(getComputedStyle(anchor).direction==='rtl'?box.right-width:box.left,innerWidth-width-8))}px`);
      write('--mf-picker-top',`${top}px`);write('--mf-picker-available-height',`${available}px`);dialog.dataset.side=opensAbove?'top':'bottom';
    };
    const place=()=>{if(!placementFrame&&model.isOpen()&&(model.config.variant??"docked")==="docked")placementFrame=requestAnimationFrame(measurePlacement);};
    const popoverOpen = () => typeof dialog.showPopover === "function" && dialog.matches(":popover-open");
    const closeNative = () => { cancelAnimationFrame(placementFrame);placementFrame=0;cancelAnimationFrame(frame); if (popoverOpen()) dialog.hidePopover(); if (dialog.open) { if (typeof dialog.close === "function") dialog.close(); else dialog.removeAttribute("open"); } unlock?.(); unlock = undefined; dialog.removeAttribute("popover"); };
    const sync = () => {
      const iso = pickerIso(model.getValue(),model.mode);
      if (iso !== lastIso) { lastIso = iso; if (input.current) input.current.value = model.getFormattedValue(); if (proxy.current) proxy.current.value = iso; }
      if (proxy.current) { proxy.current.required = !!model.config.required && !model.config.readOnly; proxy.current.disabled = !!model.config.disabled; proxy.current.readOnly = !model.config.required || !!model.config.readOnly; }
      if (input.current) input.current.required = !!model.config.required && latest.current.presentation!=="button";
      if (input.current) { input.current.disabled = !!model.config.disabled; input.current.readOnly = !!model.config.readOnly || model.config.allowInput===false || /MMM/.test(model.format); }
      if (trigger.current) { trigger.current.disabled = !!model.config.disabled || !!model.config.readOnly; trigger.current.setAttribute("aria-expanded", String(model.isOpen())); }
      if (!model.isOpen()) { if (wasOpen) { closeNative(); if (!noRestore.current) restoreFocus.current?.focus(); noRestore.current = false; } wasOpen = false; return; }
      const modal = (model.config.variant ?? "docked") !== "docked";
      dialog.dataset.presentation = model.config.variant ?? "docked";
      const already = modal ? typeof dialog.showModal === "function" ? dialog.matches(":modal") : dialog.open : typeof dialog.showPopover === "function" ? popoverOpen() : dialog.open;
      if (!already) {
        closeNative(); dialog.dataset.presentation = model.config.variant ?? "docked";
        if (modal) { if (typeof dialog.showModal === "function") dialog.showModal(); else dialog.setAttribute("open", ""); unlock = lockPickerModal(dialog.ownerDocument); } else { dialog.setAttribute("popover", "manual"); if (typeof dialog.showPopover === "function") dialog.showPopover(); else dialog.setAttribute("open", ""); }
        wasOpen = true; place();
        frame = requestAnimationFrame(() => {
          if (!model.isOpen()) return;
          const draft = model.getDraft(), target = navigation.current ?? draft.start ?? draft.dates[0] ?? parsePickerDate(new Date());
          (dialog.querySelector<HTMLInputElement>("[data-entry]") ?? dialog.querySelector<HTMLElement>('[role="listbox"]') ?? (target ? dialog.querySelector<HTMLElement>(`[data-date="${pickerIso(target)}"]:not(:disabled)`) : null) ?? dialog.querySelector<HTMLElement>('.rdp-day_button[tabindex="0"], button:not(:disabled)'))?.focus();
        });
      } else place();
    };
    syncSurface.current = sync;
    const unsubscribe = model.subscribe(sync); sync();
    const resizeObserver=new ResizeObserver(()=>{if(model.isOpen()&&(model.config.variant??"docked")==="docked")place();});resizeObserver.observe(dialog);if(field.current)resizeObserver.observe(field.current);if(trigger.current)resizeObserver.observe(trigger.current);
    const escape = (event: KeyboardEvent) => { if(event.key==="Escape"&&!event.defaultPrevented&&model.isOpen()){event.preventDefault();model.close();} };
    const cancel = (event: Event) => { event.preventDefault(); model.close(); };
    const outside = (event: PointerEvent) => {
      if (!model.isOpen()) return;
      if ((model.config.variant ?? "docked") === "docked") { if (!event.composedPath().includes(root.current!)) { noRestore.current = true; model.close(); } }
      else if (event.target === dialog) { const box = dialog.getBoundingClientRect(); if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) model.close(); }
    };
    document.addEventListener("keydown", escape); dialog.addEventListener("cancel", cancel); document.addEventListener("pointerdown", outside, true); window.addEventListener("resize", place); window.addEventListener("scroll", place, true);
    return () => { if (syncSurface.current === sync) syncSurface.current = null; unsubscribe(); resizeObserver.disconnect();closeNative(); document.removeEventListener("keydown", escape); dialog.removeEventListener("cancel", cancel); document.removeEventListener("pointerdown", outside, true); window.removeEventListener("resize", place); window.removeEventListener("scroll", place, true); };
  }, [model, destroyed]);
  useLayoutEffect(() => { syncSurface.current?.(); });
  useEffect(() => () => { setRef(publicRef.current, null); queueMicrotask(() => { if (!root.current?.isConnected) model.destroy(); }); }, [model]);
  const touch = useRef<{ x: number; y: number; dx: number; dy: number } | null>(null);
  const lastCalendarAnchor=useRef(parsePickerDate(new Date())!);
  if (destroyed) return null;
  const renderIcon = (icon: ReactNode) => icon === "" ? null : typeof icon === "string" ? <AnimatedIcon name={icon as IconName} /> : icon;
  const select = (iso: string, event: import("react").MouseEvent | import("react").KeyboardEvent) => model.select(parsePickerDate(iso)!, "key" in event && event.key === "Enter" && model.mode === "single" || !!model.config.closeOnSelect);
  const specialDates = props.specialDates?.flatMap(item => { const date = parsePickerDate(item.date); return date ? [{ ...item, date: pickerIso(date) }] : []; });
  const disabledRanges = props.disabledRanges?.flatMap(item => { const from=parsePickerDate(item.from),to=parsePickerDate(item.to); return from && to && from <= to ? [{from:pickerIso(from),to:pickerIso(to)}] : []; });
  const calendarProps = { calendar, locale, size, min: minimum, max: maximum, disabled, specialDates, disabledRanges, showOutsideDays: true, dates:draft.dates.map(date=>pickerIso(date)), value: toIso(draft.start), selection: model.mode, range: { from: toIso(draft.start), to: toIso(draft.end) }, onDaySelect: select };
  const selectedAnchor=navigation.current ?? draft.start ?? draft.dates[0];
  if(selectedAnchor)lastCalendarAnchor.current=selectedAnchor;
  let initial = selectedAnchor ?? lastCalendarAnchor.current;
  if (minimum && initial < parsePickerDate(minimum)!) initial = parsePickerDate(minimum)!;
  if (maximum && initial > parsePickerDate(maximum)!) initial = parsePickerDate(maximum)!;
  const headlineFormat=model.mode==="range"&&draft.start&&draft.end&&math.getYear(draft.start)===math.getYear(draft.end)?"D MMM":"D MMM YYYY";
  const changeEntries = (values: [string, string]) => { setEntries(values); model.setEntries(values[0], values[1]); };
  const toggleInput = () => {
    if (variant==="modal" || props.allowInput===false) return;
    if (inputMode) model.clearEntryErrors();
    const current = model.getDraft(); setEntries([model.mode==="multiple"?current.dates.map(date=>formatPickerDate(date,model.format,locale,calendar)).join(", "):formatPickerDate(current.start, model.format, locale, calendar), formatPickerDate(current.end, model.format, locale, calendar)]); setInputMode(!inputMode);
  };
  return <FormField ref={root} label={presentation==="field"?title:undefined} htmlFor={id} size={size} fieldAppearance={props.fieldAppearance ?? "filled"} labelPosition={props.labelPosition} className={cx("mf-date-field mf-datepicker", presentation === "field" && props.floatingLabel !== false && "mf-input-floating-choice", props.className)} data-field-has-value={presentation === "field" && (/[0-9۰-۹٠-٩]/.test(typed) || opened) || undefined} style={props.style}
    hint={presentation==="field"?props.hint ?? (support || model.format):undefined} error={props.error ?? error} required={model.config.required} descriptionId={`${id}-help`}
      onTouchStart={event => { const point = event.touches[0]; if (point) touch.current = { x: point.clientX, y: point.clientY, dx: 0, dy: 0 }; }}
      onTouchMove={event => { if (touch.current && event.touches[0]) { touch.current.dx = event.touches[0].clientX - touch.current.x; touch.current.dy = event.touches[0].clientY - touch.current.y; } }}
      onTouchEnd={event => { const active = touch.current; touch.current = null; emit("tap", { type: event.type, target: event.target, clientX: 0, clientY: 0, preventDefault: () => event.preventDefault() }); if (active && Math.abs(active.dx) > 40 && Math.abs(active.dx) > Math.abs(active.dy)) { const direction = active.dx > 0 ? "right" : "left"; emit("swipe", { direction, deltaX: active.dx, deltaY: active.dy }); if (model.isOpen() && surface.current?.contains(event.target as Node) && variant !== "fullscreen" && !inputMode) { const next = (direction === "left") !== (context.dir === "rtl"); if (next) (calendarRef.current as CalendarHandle | null)?.nextMonth(); else (calendarRef.current as CalendarHandle | null)?.prevMonth(); } } }}
    onBlurCapture={event => { if (model.isOpen() && !modal && event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget)) { noRestore.current = true; model.close(); } }}
    onClick={event => { if (!surface.current?.contains(event.target as Node)) emit("click", { event: event.nativeEvent, originalEvent: event.nativeEvent, element: root.current! }); }}
    onKeyDown={event => { if (!surface.current?.contains(event.target as Node)) emit("keydown", { event: event.nativeEvent, originalEvent: event.nativeEvent, element: root.current! }); }}>
    <div ref={presentation==="field"?field:undefined} hidden={presentation!=="field"} className="mf-input-wrap mf-datepicker-field">
      {props.leadingIcon && <span className="mf-field-icon-slot" aria-hidden="true">{renderIcon(props.leadingIcon)}</span>}
      <input {...fieldEntry} onClick={event=>{fieldEntry.onClick?.(event);if(props.openOnFieldClick&&!disabled&&!readOnly&&!event.defaultPrevented)openPicker();}} ref={input} id={id} className="mf-input" value={typed} placeholder={props.placeholder ?? dateEntryPattern(fieldFormat)?.mask ?? fieldFormat} aria-label={props.ariaLabel} aria-haspopup={props.openOnFieldClick?"dialog":undefined} aria-expanded={props.openOnFieldClick?opened:undefined} aria-controls={props.openOnFieldClick?`${id}-dialog`:undefined} aria-describedby={`${id}-help`} aria-invalid={!!(error || props.error) || undefined} disabled={disabled} readOnly={fieldReadOnly} onBlur={() => { commitField(); if (!/[0-9۰-۹٠-٩]/.test(typed)) setTyped(""); }} onKeyDown={event=>{if(props.openOnFieldClick&&!disabled&&!readOnly&&event.altKey&&event.key==="ArrowDown"){event.preventDefault();openPicker();return;}fieldEntry.onKeyDown?.(event);if(event.defaultPrevented||fieldReadOnly)return;if(event.key==="Enter"){event.preventDefault();commitField();}else if(event.key==="Escape"&&!opened){setTyped(model.getFormattedValue());setError("");}}} required={model.config.required&&presentation==="field"} onInvalid={event=>{event.preventDefault();setError(t("Select a date.","تاریخی انتخاب کنید."));}} autoComplete="off" />
      <ButtonCompositionContext.Provider value={{size:false,color:true,press:true,ripple:true}}><IconButton ref={presentation==="field"?trigger:undefined} hidden={readOnly} type="button" size={size} variant="ghost" label={t("Choose date", "انتخاب تاریخ")} disabled={disabled || readOnly} aria-haspopup="dialog" aria-controls={`${id}-dialog`} aria-expanded={opened} onClick={() => model.isOpen() ? model.close() : openPicker()}>{renderIcon(props.trailingIcon ?? "calendar_month")}</IconButton></ButtonCompositionContext.Provider>
    </div>
    {presentation==="button"&&<div ref={field} className="mf-datepicker-button-trigger"><ButtonCompositionContext.Provider value={{size:false,color:true,press:true,ripple:true}}><Button ref={trigger} type="button" size={size} aria-label={props.ariaLabel||`${t("Choose date","انتخاب تاریخ")}: ${title}`} disabled={disabled||readOnly} aria-haspopup="dialog" aria-expanded={opened} aria-controls={`${id}-dialog`} onClick={()=>model.isOpen()?model.close():openPicker()}>{renderIcon(props.leadingIcon??props.trailingIcon??"calendar_month")}{buttonLabel||title}</Button></ButtonCompositionContext.Provider></div>}
    <input ref={proxy} className="mf-sr" tabIndex={-1} aria-hidden="true" data-date-picker-value="" name={props.name} form={props.form} value={iso} readOnly={!model.config.required || readOnly} required={model.config.required && !readOnly} disabled={disabled} onChange={() => {}} onInvalid={event => { event.preventDefault(); setError(t("Select a date.", "تاریخی انتخاب کنید.")); if(presentation==="button"){trigger.current?.focus();openPicker();}else input.current?.focus(); }} />
    <dialog ref={surface} id={`${id}-dialog`} className={`mf-datepicker-surface mf-date-popover mf-scale--${size}`} data-menu-appearance={props.menuAppearance === "tonal" ? "surface" : props.menuAppearance === "filled" ? "neutral" : props.menuAppearance ?? "neutral"} aria-label={explicitName || title} data-animate={context.motion === "expressive" && !context.reducedMotion || undefined} style={{ "--mf-datepicker-ease": curve.easing, "--mf-datepicker-duration": `${curve.duration}ms` } as CSSProperties}
      onKeyDownCapture={event => {
        const day = (event.target as Element).closest<HTMLElement>("[data-date]"); if (!day?.dataset.date) return;
        const date = parsePickerDate(day.dataset.date)!;
        if (event.key === "Enter" && model.mode === "single") { event.preventDefault(); event.stopPropagation(); model.select(date, true); return; }

      }}
      onKeyDown={event => { if (event.key === "Escape") { event.preventDefault(); model.close(); } }}
>

      {<div className="mf-datepicker-heading"><div><p>{title}</p><strong>{model.mode==="multiple"?t(`${draft.dates.length} dates selected`,`${new Intl.NumberFormat("fa-IR").format(draft.dates.length)} تاریخ انتخاب شده`):<>{formatPickerDate(draft.start,headlineFormat,locale,calendar)||t("Select date","انتخاب تاریخ")}{model.mode==="range"&&draft.end&&draft.end.getTime()!==draft.start?.getTime()?` – ${formatPickerDate(draft.end,headlineFormat,locale,calendar)}`:""}</>}</strong></div>{props.allowInput !== false && variant !== "modal" && <span className="mf-datepicker-entry-toolbar"><IconButton variant="ghost" size={size} label={inputMode ? t("Calendar mode", "حالت تقویم") : t("Input mode", "حالت تایپ")} onClick={toggleInput}><AnimatedIcon name={inputMode ? "calendar_month" : "edit_note"} /></IconButton></span>}<IconButton variant="ghost" size={size} className="mf-datepicker-close" label={t("Close", "بستن")} onClick={() => model.close()}><AnimatedIcon name="close" /></IconButton></div>}
      {opened&&quickDates.length>0&&<div className="mf-datepicker-shortcuts" role="group" aria-label={t("Quick dates","انتخاب سریع تاریخ")}>
        {quickDates.map(option=><Button key={option.id} type="button" variant="tonal" size="md" disabled={disabled||readOnly||option.unavailable} onClick={()=>{navigation.current=null;model.applyDates(option.dates);}}>{fa?option.fa:option.label}</Button>)}
      </div>}
      {opened && (inputMode ? <div className="mf-datepicker-entries">{(model.mode === "range" ? [0, 1] : [0]).map(index => <TextField key={index} data-entry={index} {...dateEntryProps(entries[index],model.mode==="multiple"?"":model.format,next=>changeEntries(index ? [entries[0],next] : [next,entries[1]]),locale)} label={index ? t("End date", "تاریخ پایان") : t("Date", "تاریخ")} value={entries[index]} placeholder={dateEntryPattern(model.format)?.mask ?? model.format} error={!!model.entryErrors[index]} supportingText={model.entryErrors[index] ? t("Enter a valid date within the limits.", "تاریخی معتبر در بازه مجاز وارد کنید.") : model.format} onKeyDown={(event: import("react").KeyboardEvent<HTMLInputElement>) => { dateEntryProps(entries[index],model.format,next=>changeEntries(index ? [entries[0],next] : [next,entries[1]]),locale).onKeyDown?.(event);if(event.defaultPrevented)return;if (event.key === "Enter") { event.preventDefault(); model.confirm(); } }} />)}</div>
        : props.dateView === "wheel" && (model.mode === "single" || model.mode === "range") ? <div className="mf-datepicker-wheel-area"><div className="mf-datepicker-wheels" dir="ltr">{(() => { const date=(model.mode === "range" && rangeWheelStep === "end" ? draft.end ?? draft.start : draft.start) ?? initial, year=math.getYear(date), month=math.getMonth(date), day=math.differenceInCalendarDays(date,math.startOfMonth(date))+1, days=math.differenceInCalendarDays(math.endOfMonth(date),math.startOfMonth(date))+1, months=math.differenceInCalendarMonths(math.endOfYear(date),math.startOfYear(date))+1; const choose=(part:"year"|"month"|"day",next:number)=>{const target=part==="year"?math.setYear(date,next):part==="month"?math.setMonth(date,next-1):math.addDays(math.startOfMonth(date),next-1);if(model.mode === "range") { const start = rangeWheelStep === "start" ? target : draft.start ?? target; const end = rangeWheelStep === "end" ? target : draft.end && draft.end >= target ? draft.end : target; model.setWheelRange(start,end); } else model.select(target,false);}; return ([{part:"day" as const,value:day,min:1,max:days,label:t("Day","روز")},{part:"month" as const,value:month+1,min:1,max:months,label:t("Month","ماه")},{part:"year" as const,value:year,min:math.getYear(parsePickerDate(minimum) ?? bounds.min),max:math.getYear(parsePickerDate(maximum) ?? bounds.max),label:t("Year","سال")}]).map(item=><CalendarYearList key={item.part} year={item.value} min={item.min} max={item.max} locale={fa?"fa":"en"} label={item.label} disabled={disabled||readOnly} onSelect={next=>choose(item.part,next)} onScrollSelect={next=>choose(item.part,next)}/>); })()}</div></div>
        : variant === "fullscreen" ? <div className="mf-datepicker-full-calendar"><Calendar {...calendarProps} ref={calendarRef} initialMonth={toIso(initial)} initialView="day" /></div> : <Calendar {...calendarProps} ref={calendarRef} initialMonth={toIso(initial)} initialView={model.view} />)}
      {opened && props.dateView === "wheel" && model.mode === "range" && !inputMode && <div className="mf-datepicker-range-wheel-controls">
        <span aria-live="polite">{rangeWheelStep === "start" ? t("Start date", "تاریخ شروع") : t("End date", "تاریخ پایان")}</span>
        {rangeWheelStep === "end" && <Button variant="ghost" size="sm" onClick={() => setRangeWheelStep("start")}>{t("Back", "بازگشت")}</Button>}
        {rangeWheelStep === "start" ? <Button variant="filled" size="sm" disabled={!model.isAllowed(draft.start ?? initial)} onClick={() => { if (!draft.start) model.setWheelRange(initial,initial); setRangeWheelStep("end"); }}>{t("Next", "بعدی")}</Button> : <Button variant="filled" size="sm" disabled={!model.canConfirm()} onClick={() => model.confirm()}>{t("Done", "انجام شد")}</Button>}
      </div>}
      {(modal || inputMode) && !(props.dateView === "wheel" && model.mode === "range" && !inputMode) && <div className="mf-datepicker-footer"><Button variant="ghost" size={size} onClick={() => model.close()}>{t("Cancel", "انصراف")}</Button><Button variant="filled" size={size} disabled={!model.canConfirm()} onClick={() => model.confirm()}>{variant === "fullscreen" ? t("Save", "ذخیره") : t("OK", "تأیید")}</Button></div>}
    </dialog>
  </FormField>;
});

export interface DateRangePickerProps extends Omit<DatePickerProps, "value" | "defaultValue" | "onValueChange" | "selectionMode"> {
  value?: DateRangeValue; defaultValue?: DateRangeValue; onValueChange?: (value: DateRangeValue) => void;
}
export const DateRangePicker = forwardRef<HTMLButtonElement, DateRangePickerProps>(function DateRangePicker({ value, defaultValue, onValueChange, ...props }, ref) {
  const pair = (range?: DateRangeValue): DatePickerInput | null | undefined => range === undefined ? undefined : range.from ? [range.from, range.to ?? range.from] : null;
  return <DatePicker {...props} ref={ref} selectionMode="range" value={pair(value)} defaultValue={pair(defaultValue)} onValueChange={iso => { const [from, to] = iso?.split("/") ?? []; onValueChange?.({ from, to }); }} />;
});
