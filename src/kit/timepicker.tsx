import { forwardRef, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type ChangeEventHandler, type CSSProperties, type ReactNode } from "react";
import { TextField, NumberField, type TextFieldProps } from "./forms";
import { Button, IconButton, ToggleGroup } from "./controls";
import { AnimatedIcon, type IconName } from "./icons";
import { useMaterialFluid } from "./provider";
import { useComponentAppearance } from "./appearance";
import { boundedMotionCurve } from "./bounded-motion";
import { lockPickerModal } from "./picker-modal";
import { TimePickerDial } from "./timepicker-dial";
import { TimePickerModel, type TimePickerStateConfig, type TimePickerStateEvents, type TimePickerType, type TimePickerFormat, type TimePickerOrientation, type TimePickerUnit } from "./timepicker-state";
import { localizeDigits, latinDigits } from "./numerals";
import { dateEntryProps, editDateEntry } from "./date-entry-mask";
import { timeEntryDisplay, parseTimeEntry } from "./time-entry";
import { CalendarYearList } from "./dates";
import { cx, setRef } from "./utils";
import "./timepicker.css";

export interface TimePickerEvents extends TimePickerStateEvents {
  click: (payload: { event:MouseEvent; originalEvent:MouseEvent; element:HTMLElement }) => void;
  keydown: (payload: { event:KeyboardEvent; originalEvent:KeyboardEvent; element:HTMLElement }) => void;
  tap: (payload: { type:string; target:EventTarget | null; clientX:number; clientY:number; preventDefault():void }) => void;
  swipe: (payload: { direction:"left" | "right"; deltaX:number; deltaY:number }) => void;
}
export interface TimePickerProps extends Omit<TextFieldProps, "type" | "onChange" | "onCancel" | "onClose"> {
  hourFormat?: 12 | 24; type?: TimePickerType | "time"; format?: TimePickerFormat; orientation?: TimePickerOrientation;
  presentation?: "field" | "dialog"; showSeconds?: boolean; infiniteWheels?: boolean; menuAppearance?: "neutral" | "surface" | "filled" | "tonal"; minTime?:string; maxTime?:string; minuteStep?:number; secondStep?:number;
  title?:string; open?:boolean; defaultOpen?:boolean; onOpenChange?: (open:boolean) => void;
  cancelText?:string; confirmText?:string; clockIcon?:ReactNode; keyboardIcon?:ReactNode;
  onChange?:ChangeEventHandler<HTMLInputElement>; onValueChange?: (value:string) => void;
  onConfirm?:TimePickerEvents["confirm"]; onCancel?:() => void; onOpen?:() => void; onClose?:() => void;
  on?:Partial<TimePickerEvents>;
}
export type TimePickerHandle = HTMLInputElement & {
  readonly element:HTMLDivElement; readonly dialogElement:HTMLDialogElement; readonly modalElement:HTMLDialogElement;
  open():TimePickerHandle; close():TimePickerHandle; toggle():TimePickerHandle; isOpen():boolean;
  getValue():string; setValue(value:string):TimePickerHandle; getTimeObject():ReturnType<TimePickerModel["getTimeObject"]>;
  enable():TimePickerHandle; disable():TimePickerHandle; isDisabled():boolean;
  setType(type:TimePickerType):TimePickerHandle; getType():TimePickerType; setFormat(format:TimePickerFormat):TimePickerHandle; getFormat():TimePickerFormat;
  setOrientation(orientation:TimePickerOrientation):TimePickerHandle; getOrientation():TimePickerOrientation;
  setTitle(title:string):TimePickerHandle; getTitle():string; setAriaLabel(label:string):TimePickerHandle;
  on<K extends keyof TimePickerEvents>(name:K, callback:TimePickerEvents[K]):TimePickerHandle; off<K extends keyof TimePickerEvents>(name:K, callback:TimePickerEvents[K]):TimePickerHandle;
  destroy():void; readonly lifecycle:{destroy():void};
};
const popup = boundedMotionCurve("spatial"), resize = boundedMotionCurve("spatial");
export const TimePicker = forwardRef<HTMLInputElement,TimePickerProps>(function TimePicker(props,ref) {
  const context=useMaterialFluid(), appearance=useComponentAppearance(), fa=context.locale === "fa", t=(en:string,per:string) => fa ? per : en;
  const size=props.size ?? appearance.size ?? "md", field=props.presentation !== "dialog";
  const current = String(props.value ?? props.defaultValue ?? ""), step=Number(props.step), readOnly=props.readOnly ?? props.readonly;
  const resolved:TimePickerStateConfig = { value:current, type:props.type === "dial" ? "dial" : props.type === "input" ? "input" : props.type === "wheel" ? "wheel" : field ? "input" : "dial", format:props.format ?? (props.hourFormat === 12 ? "12h" : props.hourFormat === 24 || field ? "24h" : "12h"), orientation:props.orientation,
    title:props.title ?? t("Set time","تنظیم زمان"), ariaLabel:props.ariaLabel, disabled:props.disabled, readOnly,
    showSeconds:props.showSeconds ?? (field && (current.split(":").length === 3 || props.step === "any") || Number.isFinite(step) && step>0 && step<60), minTime:props.minTime ?? String(props.min ?? ""), maxTime:props.maxTime ?? String(props.max ?? ""), minuteStep:props.minuteStep ?? (step>=60 ? Math.max(1,Math.round(step/60)) : 1), secondStep:props.secondStep ?? (step>0 && step<60 ? Math.max(1,Math.round(step)) : 1) };
  const [model]=useState(() => new TimePickerModel(resolved)); useSyncExternalStore(model.subscribe,model.getVersion,model.getVersion);
  const root=useRef<HTMLDivElement>(null), input=useRef<HTMLInputElement>(null), proxy=useRef<HTMLInputElement>(null), dialog=useRef<HTMLDialogElement>(null), latest=useRef(props), previous=useRef(resolved), returnFocus=useRef<HTMLElement | null>(null), publicRef=useRef(ref), syncModal=useRef<(() => void) | null>(null);
  latest.current=props;
  const [destroyed,setDestroyed]=useState(false), [unit,setUnit]=useState<TimePickerUnit>("hour"), [instant,setInstant]=useState(false), [entry,setEntry]=useState<Partial<Record<TimePickerUnit,string>>>({}), [error,setError]=useState(false);
  const configured=useRef(new Map<keyof TimePickerEvents,Set<TimePickerEvents[keyof TimePickerEvents]>>()), handlers=useRef(new Map<keyof TimePickerEvents,Set<TimePickerEvents[keyof TimePickerEvents]>>());
  const [fieldText,setFieldText]=useState<string|null>(null),[fieldError,setFieldError]=useState("");
  const [fieldPeriod,setFieldPeriod]=useState<"AM"|"PM"|"--"|null>(null);
  function editPeriodField(node:HTMLInputElement, text:string, action="insert") {
    const pattern=model.config.showSeconds?"HH:mm:ss":"HH:mm";
    const length=pattern.length, start=node.selectionStart??0, end=node.selectionEnd??start;
    const periodText=/(?:^|[^a-z])([ap])m?\s*$/i.exec(text)?.[1]?.toLowerCase();
    if (action==="insert" && !periodText && (!/\d/.test(latinDigits(text)) || start>length)) return;
    if (action!=="insert" && start>length) {
      node.value=node.value.slice(0,length)+" --";
      setFieldPeriod("--");setFieldText(node.value.slice(0,length));setFieldError("");
      node.setSelectionRange(length+1,length+3);
      return;
    }
    const next=periodText && !/\d/.test(latinDigits(text))
      ? {value:node.value.slice(0,length)||pattern.replace(/HH|mm|ss/g,"--"),caret:Math.min(start,length)}
      : editDateEntry(node.value.slice(0,length),pattern,Math.min(start,length),Math.min(end,length),text,action);
    const numeric=localizeDigits(next.value,fieldLocale.current);
    const part=periodText ? periodText==="p"?"PM":"AM" : end>length && start<length ? "--" : node.value.slice(length+1)==="AM" ? "AM" : node.value.slice(length+1)==="PM" ? "PM" : "--";
    node.value=numeric+" "+part;
    setFieldText(numeric);setFieldPeriod(part);setFieldError("");
    if (next.caret===length) node.setSelectionRange(length+1,length+3);
    else node.setSelectionRange(next.caret,next.caret);
  }
  const notifying=useRef(false),fieldLocale=useRef(context.locale);fieldLocale.current=context.locale;
  const id=useId(), opened=model.isOpen(), draft=model.getDraft(), value=model.getValue(), type=model.getType(), format=model.getFormat();
  const emit=<K extends keyof TimePickerEvents>(name:K,...args:Parameters<TimePickerEvents[K]>) => { for (const callback of [...(handlers.current.get(name) ?? [])]) (callback as (...values:Parameters<TimePickerEvents[K]>)=>void)(...args); };
  const writeFields=() => { const value=model.getValue(); if (input.current) Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value")?.set?.call(input.current,timeEntryDisplay(value,model.getFormat(),!!model.config.showSeconds,fieldLocale.current)+(field && value && model.getFormat()==="12h" ? ` ${model.getTimeObject().period}` : "")); if (proxy.current) proxy.current.value=value; };
  useLayoutEffect(() => {
    const direct={confirm:props.onConfirm,cancel:props.onCancel,open:props.onOpen,close:props.onClose};
    for (const name of ["input","change","confirm","cancel","open","close","click","keydown","tap","swipe"] as const) {
      const next=new Set<TimePickerEvents[keyof TimePickerEvents]>(); if (props.on?.[name]) next.add(props.on[name]!);
      if (name in direct) { const callback=direct[name as keyof typeof direct]; if (callback) next.add(callback); }
      const prior=configured.current.get(name) ?? new Set(), set=handlers.current.get(name) ?? new Set(); prior.forEach(callback => { if (!next.has(callback)) set.delete(callback); }); next.forEach(callback => { if (!prior.has(callback)) set.add(callback); }); configured.current.set(name,next); handlers.current.set(name,set);
    }
  });
  useLayoutEffect(() => {
    const callbacks={
      input:(event:Parameters<TimePickerEvents["input"]>[0]) => { emit("input",event); },
      change:(event:Parameters<TimePickerEvents["change"]>[0]) => { setFieldText(null);setFieldPeriod(null);setFieldError("");writeFields(); notifying.current=true;try { input.current?.dispatchEvent(new Event("input",{bubbles:true})); } finally { notifying.current=false; } latest.current.onValueChange?.(event.value); emit("change",event); },
      confirm:(event:Parameters<TimePickerEvents["confirm"]>[0]) => emit("confirm",event), cancel:() => emit("cancel"),
      open:() => { setUnit("hour"); setEntry({}); setInstant(false); latest.current.onOpenChange?.(true); emit("open"); },
      close:() => { setEntry({}); latest.current.onOpenChange?.(false); emit("close"); },
    };
    for (const name of ["input","change","confirm","cancel","open","close"] as const) model.on(name,callbacks[name]);
    return () => { for (const name of ["input","change","confirm","cancel","open","close"] as const) model.off(name,callbacks[name]); };
  },[model]);
  useLayoutEffect(() => {
    const old=previous.current;
    if (old.type !== resolved.type) model.setType(resolved.type!); if (old.format !== resolved.format) model.setFormat(resolved.format!); if (old.orientation !== resolved.orientation) model.setOrientation(resolved.orientation ?? "vertical");
    if (old.title !== resolved.title) model.setTitle(resolved.title ?? ""); if (old.ariaLabel !== resolved.ariaLabel) model.setAriaLabel(resolved.ariaLabel ?? "");
    if (old.disabled !== resolved.disabled) { if (resolved.disabled) model.disable(); else model.enable(); }
    if (old.readOnly !== resolved.readOnly) { model.configure({readOnly:resolved.readOnly}); if (resolved.readOnly) model.cancel(); }
    model.configure({showSeconds:resolved.showSeconds,minTime:resolved.minTime,maxTime:resolved.maxTime,minuteStep:resolved.minuteStep,secondStep:resolved.secondStep});
    if (props.value !== undefined && old.value !== current) { model.setValue(current); setEntry({}); }
    previous.current=resolved;
  });
  useLayoutEffect(() => {
    const element=input.current, host=root.current, surface=dialog.current; if (!element || !host || !surface) return;
    const api=element as TimePickerHandle, chain=(work:()=>unknown) => { work(); setFieldText(null);setFieldPeriod(null);setFieldError("");writeFields(); return api; };
    Object.defineProperties(api,{element:{configurable:true,get:()=>host},dialogElement:{configurable:true,get:()=>surface},modalElement:{configurable:true,get:()=>surface},lifecycle:{configurable:true,value:{destroy:()=>api.destroy()}}});
    Object.assign(api,{open:()=>chain(()=>model.open()),close:()=>chain(()=>model.close()),toggle:()=>chain(()=>model.toggle()),isOpen:()=>model.isOpen(),getValue:()=>model.getValue(),setValue:(value:string)=>chain(()=>model.setValue(value)),getTimeObject:()=>model.getTimeObject(),enable:()=>chain(()=>model.enable()),disable:()=>chain(()=>model.disable()),isDisabled:()=>model.isDisabled(),checkValidity:()=>(proxy.current?.validity.valid ?? true)&&(input.current?.validity.valid ?? true),reportValidity:()=>{const valid=(proxy.current?.validity.valid ?? true)&&(input.current?.validity.valid ?? true);if(!valid){setError(true);if(field)input.current?.focus();else model.open();}return valid;},
      setType:(type:TimePickerType)=>chain(()=>model.setType(type)),getType:()=>model.getType(),setFormat:(format:TimePickerFormat)=>chain(()=>model.setFormat(format)),getFormat:()=>model.getFormat(),setOrientation:(orientation:TimePickerOrientation)=>chain(()=>model.setOrientation(orientation)),getOrientation:()=>model.getOrientation(),setTitle:(title:string)=>chain(()=>model.setTitle(title)),getTitle:()=>model.getTitle(),setAriaLabel:(label:string)=>chain(()=>model.setAriaLabel(label)),
      on:<K extends keyof TimePickerEvents>(name:K,callback:TimePickerEvents[K])=>{const set=handlers.current.get(name) ?? new Set();set.add(callback);handlers.current.set(name,set);return api;},off:<K extends keyof TimePickerEvents>(name:K,callback:TimePickerEvents[K])=>{handlers.current.get(name)?.delete(callback);return api;},destroy:()=>{model.destroy();handlers.current.clear();setDestroyed(true);}});
    if (publicRef.current !== ref) setRef(publicRef.current,null); publicRef.current=ref; setRef(ref,element);
  });
  useLayoutEffect(() => {
    if (props.open === undefined) return; if (props.open) model.open(); else model.close();
  },[props.open,model]);
  useEffect(() => { if (props.defaultOpen && props.open === undefined) model.open(); },[]);
  useLayoutEffect(() => {
    const surface=dialog.current; if (!surface || destroyed) return;
    let release:undefined | (()=>void), frame=0, wasOpen=false;
    const closeNative=()=>{cancelAnimationFrame(frame);if(surface.open){if(typeof surface.close === "function")surface.close();else surface.removeAttribute("open");}release?.();release=undefined;};
    const sync=()=>{
      if(!model.isOpen()){if(wasOpen){closeNative();if(returnFocus.current?.isConnected)returnFocus.current.focus();}wasOpen=false;return;}
      if(typeof surface.showModal === "function" ? !surface.matches(":modal") : !surface.open){
        if(typeof surface.showModal === "function" && surface.open) surface.close();
        if(!wasOpen){const active=surface.ownerDocument.activeElement;returnFocus.current=active instanceof HTMLElement&&active!==document.body?active:input.current;}
        if(typeof surface.showModal === "function")surface.showModal();else surface.setAttribute("open","");
        release??=lockPickerModal(surface.ownerDocument);
        cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{if(model.isOpen())(surface.querySelector<HTMLElement>('[data-unit="hour"] input')??surface.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]')??surface.querySelector<HTMLElement>("input,button"))?.focus();});
      }
      wasOpen=true;
    };
    const cancel=(event:Event)=>{event.preventDefault();model.cancel();};surface.addEventListener("cancel",cancel);const unsubscribe=model.subscribe(sync);syncModal.current=sync;sync();
    return()=>{if(syncModal.current===sync)syncModal.current=null;unsubscribe();surface.removeEventListener("cancel",cancel);closeNative();if(wasOpen&&returnFocus.current?.isConnected)returnFocus.current.focus();};
  },[model,destroyed]);
  useLayoutEffect(()=>{syncModal.current?.();});
  useLayoutEffect(()=>{
    if (!opened || destroyed) return;
    const selectors=dialog.current?.querySelector<HTMLElement>(".mf-timepicker-selectors");
    const control=selectors?.querySelector<HTMLElement>(".mf-timepicker-unit .mf-input-wrap, .mf-timepicker-unit-button");
    if (!selectors || !control) return;
    const sync=(height:number)=>selectors.style.setProperty("--mf-time-control-height",`${height}px`);
    sync(control.offsetHeight);
    if(typeof ResizeObserver==="undefined")return;
    const observer=new ResizeObserver(([entry])=>sync(entry.borderBoxSize[0]?.blockSize ?? control.offsetHeight));
    observer.observe(control);
    return ()=>observer.disconnect();
  },[opened,type,size,destroyed]);
  useEffect(() => {
    const owner=proxy.current?.form;
    const reset=(event:Event)=>queueMicrotask(()=>{if(!event.defaultPrevented){model.close();model.setValue(String(latest.current.defaultValue ?? ""));setFieldText(null);setFieldPeriod(null);setFieldError("");writeFields();latest.current.onValueChange?.(model.getValue());setError(false);}});
    const restore=()=>{if(proxy.current){model.setValue(proxy.current.value);writeFields();latest.current.onValueChange?.(model.getValue());}};
    owner?.addEventListener("reset",reset);window.addEventListener("pageshow",restore);return ()=>{owner?.removeEventListener("reset",reset);window.removeEventListener("pageshow",restore);};
  },[model,props.name,props.form]);
  useEffect(()=>()=>{setRef(publicRef.current,null);queueMicrotask(()=>{if(!root.current?.isConnected)model.destroy();});},[model]);
  useLayoutEffect(()=>{setFieldText(null);setFieldPeriod(null);setFieldError("");},[value,format,model.config.showSeconds]);
  useLayoutEffect(()=>{
    const node=input.current;if(!field||!node||destroyed)return;
    // React synthesizes beforeInput from textInput; native interception keeps
    // mobile/Persian insertion from restoring the caret onto a literal colon.
    const before=(event:InputEvent)=>{
      if(node.readOnly||!event.cancelable||!event.data||!event.inputType.startsWith("insert"))return;
      event.preventDefault();
      if (model.getFormat()==="12h") { editPeriodField(node,event.data);return; }
      if(!/\d/.test(latinDigits(event.data)))return;
      const pattern=model.config.showSeconds?"HH:mm:ss":"HH:mm";
      const next=editDateEntry(node.value,pattern,node.selectionStart??0,node.selectionEnd??0,event.data);
      const display=localizeDigits(next.value,fieldLocale.current);
      node.value=display;setFieldText(display);setFieldError("");node.setSelectionRange(next.caret,next.caret);
    };
    node.addEventListener("beforeinput",before);
    return()=>node.removeEventListener("beforeinput",before);
  },[field,model,destroyed]);
  useLayoutEffect(()=>{
    if (!field || !input.current) return;
    const digitsPresent=fieldText!==null && /\d/.test(latinDigits(fieldText));
    const missingPeriod=format==="12h" && (fieldPeriod==="--" || !fieldPeriod && !value);
    const invalid=fieldText!==null && (parseTimeEntry(fieldText,format,!!model.config.showSeconds,fieldPeriod==="AM"||fieldPeriod==="PM"?fieldPeriod:model.getTimeObject().period)===null || digitsPresent && missingPeriod || !!props.required && !digitsPresent);
    input.current.setCustomValidity(model.config.readOnly ? "" : fieldError || (invalid ? t("Enter a complete, valid time.","زمان کامل و معتبر وارد کنید.") : ""));
  });
  const touch=useRef<{x:number;y:number;dx:number;dy:number} | null>(null);
  if(destroyed)return null;
  const art=(icon:ReactNode)=>typeof icon === "string" ? icon ? <AnimatedIcon name={icon as IconName}/> : null : icon;
  const disabled=model.isDisabled(), locked=disabled || !!model.config.readOnly, units:TimePickerUnit[]=model.config.showSeconds ? ["hour","minute","second"] : ["hour","minute"];
  const unitLabel=(value:TimePickerUnit)=>value === "hour" ? t("Hours","ساعت") : value === "minute" ? t("Minutes","دقیقه") : t("Seconds","ثانیه");
  const unitValue=(value:TimePickerUnit)=>value === "hour" ? format === "24h" ? draft.hours : draft.hours%12 || 12 : value === "minute" ? draft.minutes : draft.seconds;
  const inputEntry=(unit:TimePickerUnit,text:string,commit=false)=>{setInstant(true);setUnit(unit);setEntry(commit ? {} : old=>({...old,[unit]:text}));model.edit(unit,text,commit);};
  const selectUnit=(value:TimePickerUnit)=>{setInstant(false);setEntry({});setUnit(value);};
  const { hourFormat:_hourFormat,type:_type,format:_format,orientation:_orientation,presentation:_presentation,showSeconds:_seconds,infiniteWheels:_infiniteWheels,menuAppearance:_menuAppearance,minTime:_min,maxTime:_max,minuteStep:_minuteStep,secondStep:_secondStep,title:_title,open:_open,defaultOpen:_defaultOpen,onOpenChange:_openChange,cancelText:_cancelText,confirmText:_confirmText,clockIcon:_clockIcon,keyboardIcon:_keyboardIcon,onValueChange:_valueChange,onConfirm:_confirm,onCancel:_cancel,onOpen:_onOpen,onClose:_close,on:_on,trailingIcon:_trailingIcon,...fieldProps }=props;
  const seconds=!!model.config.showSeconds,pattern=seconds?"HH:mm:ss":"HH:mm";
  const period=fieldPeriod==="AM"||fieldPeriod==="PM"?fieldPeriod:model.getTimeObject().period;
  const displayed=timeEntryDisplay(value,format,seconds,context.locale);
  const typed=fieldText??displayed;
  const hasPeriod=field && format==="12h";
  const periodPart=fieldPeriod ?? (value ? period : "--");
  const shown=hasPeriod && typed ? `${typed} ${periodPart}` : typed;
  const fieldEntry=dateEntryProps(typed,pattern,next=>{setFieldText(next);setFieldError("");},context.locale);
  const commitField=()=>{
    if (locked || !field || fieldText===null && fieldPeriod===null) return;
    const next=parseTimeEntry(typed,format,seconds,period);
    if (next===null || hasPeriod && next && periodPart==="--") {setFieldError(t("Enter a complete, valid time.","زمان کامل و معتبر وارد کنید."));return;}
    model.commitEntry(next);setFieldText(null);setFieldPeriod(null);setFieldError("");setError(false);
  };
  const fieldKey=(event:import("react").KeyboardEvent<HTMLInputElement>)=>{
    props.onKeyDown?.(event);if(event.defaultPrevented||locked)return;
    if(event.altKey&&event.key==="ArrowDown"){event.preventDefault();commitField();model.open();return;}
    const input=event.currentTarget;
    if (hasPeriod && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const action=event.key==="Backspace"?"backspace":event.key==="Delete"?"delete":"insert";
      if (action!=="insert" || event.key.length===1) {
        event.preventDefault();editPeriodField(input,action==="insert"?event.key:"",action);return;
      }
    }
    fieldEntry.onKeyDown?.(event);if(event.defaultPrevented)return;
    const starts=seconds?[0,3,6]:[0,3];
    if (hasPeriod) starts.push(pattern.length+1);
    const selected=Math.min(starts.length-1,Math.floor((input.selectionStart??0)/3));
    if(["ArrowLeft","ArrowRight","Home","End"].includes(event.key)){
      event.preventDefault();const index=event.key==="Home"?0:event.key==="End"?starts.length-1:Math.max(0,Math.min(starts.length-1,selected+(event.key==="ArrowRight"?1:-1)));
      input.setSelectionRange(starts[index],starts[index]+2);
    }else if(event.key==="ArrowUp"||event.key==="ArrowDown"){
      event.preventDefault();
      if (hasPeriod && selected===starts.length-1) {editPeriodField(input,periodPart==="AM"?"P":"A");return;}
      const parts=(typed||pattern.replace(/HH|mm|ss/g,"--")).split(":");
      const minimum=selected===0&&format==="12h"?1:0,maximum=selected===0?(format==="12h"?12:23):59;
      const amount=selected===0?1:selected===1?model.minuteStep:model.secondStep;
      parts[selected]=String(Math.max(minimum,Math.min(maximum,(Number(latinDigits(parts[selected]))||minimum)+(event.key==="ArrowUp"?amount:-amount)))).padStart(2,"0");
      setFieldText(localizeDigits(parts.join(":"),context.locale));setFieldError("");
      requestAnimationFrame(()=>input.setSelectionRange(starts[selected],starts[selected]+2));
    }else if(event.key==="Enter"){event.preventDefault();commitField();}
    else if(event.key==="Escape"){setFieldText(null);setFieldPeriod(null);setFieldError("");}
  };
  return <div ref={root} className={cx("mf-timepicker",`mf-scale--${size}`)} aria-disabled={disabled || undefined}
    onClick={event=>{if(!dialog.current?.contains(event.target as Node))emit("click",{event:event.nativeEvent,originalEvent:event.nativeEvent,element:root.current!});}}
    onKeyDown={event=>{if(!dialog.current?.contains(event.target as Node))emit("keydown",{event:event.nativeEvent,originalEvent:event.nativeEvent,element:root.current!});}}
    onTouchStart={event=>{const point=event.touches[0];if(point)touch.current={x:point.clientX,y:point.clientY,dx:0,dy:0};}} onTouchMove={event=>{const point=event.touches[0];if(touch.current&&point){touch.current.dx=point.clientX-touch.current.x;touch.current.dy=point.clientY-touch.current.y;}}}
    onTouchEnd={event=>{const point=touch.current;touch.current=null;emit("tap",{type:event.type,target:event.target,clientX:0,clientY:0,preventDefault:()=>event.preventDefault()});if(point&&Math.abs(point.dx)>40&&Math.abs(point.dx)>Math.abs(point.dy))emit("swipe",{direction:point.dx>0?"right":"left",deltaX:point.dx,deltaY:point.dy});}}>
    <TextField {...fieldProps} {...fieldEntry} ref={input} className={cx(props.className,"mf-time-field mf-choice-field")} type={field?"text":"hidden"} name={undefined} form={props.form} value={shown} defaultValue={undefined} size={size} disabled={disabled} readOnly={!!model.config.readOnly} required={props.required && !model.config.readOnly}
      placeholder={props.placeholder ?? (seconds ? "--:--:--" : "--:--") + (hasPeriod ? " --" : "")}
      suffixText={props.suffixText}
      error={props.error ?? (fieldError || (error ? t("Select a time.","زمانی انتخاب کنید.") : undefined))}
      validate={false}
      valueOverlay={undefined} valueOverlayActive={false}
      onChange={event=>{if(!notifying.current)fieldEntry.onChange?.(event);}}
      onInputCapture={event=>{
        props.onInputCapture?.(event);
        if(notifying.current){
          const node=event.currentTarget,display=node.value,set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value")?.set;
          set?.call(node,model.getValue());
          try {props.onChange?.({...event,type:"change",target:node,currentTarget:node} as import("react").ChangeEvent<HTMLInputElement>);}
          finally {set?.call(node,display);}
        }
      }}
      onFocus={event=>{
        props.onFocus?.(event);
        if (!hasPeriod || locked || typed) {fieldEntry.onFocus?.(event);return;}
        const mask=pattern.replace(/HH|mm|ss/g,"--");
        event.currentTarget.value=mask+" --";setFieldText(mask);event.currentTarget.setSelectionRange(0,0);
      }}
      onPaste={event=>{if(hasPeriod && !locked){event.preventDefault();editPeriodField(event.currentTarget,event.clipboardData.getData("text"));}else fieldEntry.onPaste?.(event);}}
      onBlur={event=>{commitField();props.onBlur?.(event);}}
      onClick={event=>{props.onClick?.(event);if(!event.defaultPrevented){const node=event.currentTarget;if(hasPeriod&&!locked&&/[0-9۰-۹٠-٩]/.test(node.value)&&(node.selectionStart??0)>pattern.length&&node.selectionStart===node.selectionEnd)node.setSelectionRange(pattern.length+1,pattern.length+3);else fieldEntry.onClick?.(event);}}}
      inputMode={hasPeriod ? "text" : fieldEntry.inputMode}
      onKeyDown={fieldKey}
      trailing={model.config.readOnly ? undefined : <IconButton variant="ghost" size={size} label={t("Choose time","انتخاب زمان")} disabled={locked} aria-haspopup="dialog" aria-controls={`${id}-dialog`} aria-expanded={opened} onClick={()=>{commitField();model.toggle();}}>{art(props.trailingIcon ?? "chevron-down")}</IconButton>}/>
    <input ref={proxy} data-time-picker-value="" className="mf-sr" aria-hidden="true" tabIndex={-1} name={props.name} form={props.form} value={value} readOnly={!props.required || !!model.config.readOnly} required={props.required && !model.config.readOnly} disabled={disabled} onChange={()=>{}} onInvalid={event=>{event.preventDefault();setError(true);if(field)input.current?.focus();else model.open();}}/>
    <dialog ref={dialog} id={`${id}-dialog`} className={`mf-timepicker-dialog mf-scale--${size}`} data-menu-appearance={props.menuAppearance === "tonal" ? "surface" : props.menuAppearance === "filled" ? "neutral" : props.menuAppearance ?? "neutral"} aria-label={model.config.ariaLabel || model.getTitle() || t("Select time","انتخاب زمان")} data-type={type} data-orientation={model.getOrientation()} data-motion={context.motion === "expressive" && !context.reducedMotion || undefined}
      style={{"--mf-time-dialog-ease":popup.easing,"--mf-time-dialog-duration":`${popup.duration}ms`,"--mf-time-motion-ease":resize.easing,"--mf-time-motion-duration":`${resize.duration}ms`} as CSSProperties}
      onClick={event=>{if(event.target===event.currentTarget){const box=event.currentTarget.getBoundingClientRect();if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)model.cancel();}}}>
      {opened&&<>{error&&<p role="alert">{t("Select a time.","زمانی انتخاب کنید.")}</p>}<p className="mf-timepicker-title">{model.getTitle()||t("Select time","انتخاب زمان")}</p><div className="mf-timepicker-body">{type === "wheel" ? <div className="mf-timepicker-wheels" dir="ltr">{units.map(part=>{const step=part === "minute" ? model.minuteStep : part === "second" ? model.secondStep : 1, min=part === "hour" && format === "12h" ? 1 : 0, max=part === "hour" ? format === "12h" ? 12 : 23 : Math.floor(59/step), selected=part === "hour" ? unitValue(part) : Math.round(unitValue(part)/step);const count=max-min+1, infinite=!!props.infiniteWheels, unwrap=(value:number)=>infinite ? min+(value%count) : value;const choose=(value:number)=>{const actual=unwrap(value);model.pick(part,part === "hour" ? actual : actual*step);};return <CalendarYearList key={part} year={infinite ? count*50+selected-min : selected} min={infinite ? 0 : min} max={infinite ? count*101-1 : max} label={unitLabel(part)} formatValue={value=>String(part === "hour" ? unwrap(value) : unwrap(value)*step).padStart(2,"0")} locale={fa ? "fa" : "en"} disabled={disabled || !!readOnly} onSelect={choose} onScrollSelect={choose}/>;})}{format === "12h" && <CalendarYearList key="period" year={(props.infiniteWheels ? 100 : 0)+(draft.period === "PM" ? 1 : 0)} min={0} max={props.infiniteWheels ? 201 : 1} label={t("Period","بازه زمانی")} formatValue={value=>value%2 === 0 ? "AM" : "PM"} locale={fa ? "fa" : "en"} disabled={disabled || !!readOnly || !model.periodAllowed(draft.period === "AM" ? "PM" : "AM")} onSelect={value=>model.setPeriod(value%2 === 0 ? "AM" : "PM")} onScrollSelect={value=>model.setPeriod(value%2 === 0 ? "AM" : "PM")}/>}</div> : <><div className="mf-timepicker-selectors"><div className="mf-timepicker-fields" dir="ltr" role={type === "dial" ? "radiogroup" : undefined} aria-label={type === "dial" ? t("Time unit","بخش زمان") : undefined}>
        {units.map((part,index)=><div key={part} data-unit={part} className="mf-timepicker-unit">{index>0&&<span className="mf-timepicker-separator" aria-hidden="true">:</span>}{type === "input" ? <NumberField presentation="goal" size={size} label={unitLabel(part)} value={entry[part] ?? String(unitValue(part)).padStart(2,"0")} min={part === "hour" && format === "12h" ? 1 : 0} max={part === "hour" ? format === "12h" ? 12 : 23 : 59} step={part === "hour" ? 1 : part === "minute" ? model.minuteStep : model.secondStep} onChange={event=>{
          const text=event.currentTarget.value, legacy=field && props.type === undefined && props.format === undefined;
          const max=part === "hour" ? format === "12h" ? 12 : 23 : 59, min=part === "hour" && format === "12h" ? 1 : 0;
          if(legacy && text!=="" && (!/^\d{1,2}$/.test(text) || Number(text)<min || Number(text)>max)){event.currentTarget.value=entry[part] ?? String(unitValue(part)).padStart(2,"0");return;}
          inputEntry(part,text);
        }} onBlur={event=>inputEntry(part,event.currentTarget.value,true)} onKeyDown={event=>{if(event.key==="Enter"){event.preventDefault();inputEntry(part,event.currentTarget.value,true);}}}/> : <button type="button" className="mf-timepicker-unit-button" role="radio" aria-label={unitLabel(part)} aria-checked={unit===part} tabIndex={unit===part?0:-1} onClick={()=>selectUnit(part)} onKeyDown={event=>{const delta=["ArrowRight","ArrowDown"].includes(event.key)?1:["ArrowLeft","ArrowUp"].includes(event.key)?-1:0;if(delta||event.key==="Home"||event.key==="End"){event.preventDefault();const next=units[event.key==="Home"?0:event.key==="End"?units.length-1:(index+delta+units.length)%units.length];selectUnit(next);dialog.current?.querySelector<HTMLElement>(`[data-unit="${next}"] button`)?.focus();}}}><strong>{localizeDigits(String(unitValue(part)).padStart(2,"0"),context.locale)}</strong><span>{unitLabel(part)}</span></button>}</div>)}
      </div>{format === "12h" && <ToggleGroup size={size} orientation="vertical" align="center" label={t("Period","بازه زمانی")} className="mf-time-period" value={draft.period} onValueChange={value=>{setInstant(false);setEntry({});model.setPeriod(value as "AM"|"PM");}} options={[{value:"AM",label:"AM",disabled:!model.periodAllowed("AM")},{value:"PM",label:"PM",disabled:!model.periodAllowed("PM")}]} />}</div>
      {type === "dial"&&<TimePickerDial model={model} unit={unit} instant={instant} onAdvance={()=>selectUnit(unit === "hour" ? "minute" : "second")}/>}</>}</div>
      <div className="mf-timepicker-actions">{type !== "wheel" && <IconButton variant="ghost" size={size} label={type === "dial" ? t("Toggle input picker","نمای تایپ") : t("Toggle dial picker","نمای ساعت")} onClick={()=>{setEntry({});setInstant(false);model.setType(type === "dial" ? "input" : "dial");}}>{art(type === "dial" ? props.keyboardIcon ?? "keyboard" : props.clockIcon ?? "schedule")}</IconButton>}<span className="mf-timepicker-actions-spacer"/><Button variant="ghost" size={size} onClick={()=>model.cancel()}>{props.cancelText ?? t("Cancel","انصراف")}</Button><Button variant="filled" size={size} onClick={()=>{setEntry({});setError(false);model.confirm();}}>{props.confirmText ?? (field ? t("Apply time","تأیید زمان") : t("OK","تأیید"))}</Button></div></>}
    </dialog>
  </div>;
});
