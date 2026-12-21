import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type PointerEvent } from "react";
import { useMaterialFluid } from "./provider";
import { boundedMotionCurve } from "./bounded-motion";
import { localizeDigits } from "./numerals";
import { TimePickerModel, roundTimeStep, type TimePickerUnit } from "./timepicker-state";
import { cx } from "./utils";
import "./timepicker.css";

const curve = boundedMotionCurve("spatial");
/** Clock behavior from floor/material (MIT), rendered with owner roles and finite curves. */
export function TimePickerDial({ model, unit, onAdvance, instant = false }: { model: TimePickerModel; unit: TimePickerUnit; onAdvance: () => void; instant?: boolean }) {
  useSyncExternalStore(model.subscribe, model.getVersion, model.getVersion);
  const { locale, motion, reducedMotion } = useMaterialFluid(), fa = locale === "fa", animated = motion === "expressive" && !reducedMotion;
  const draft = model.getDraft(), full = unit === "hour" && model.getFormat() === "24h";
  const value = unit === "hour" ? model.getFormat() === "24h" ? draft.hours : draft.hours % 12 || 12 : unit === "minute" ? draft.minutes : draft.seconds;
  const values = full ? Array.from({ length:24 }, (_, i) => i) : unit === "hour" ? [12,1,2,3,4,5,6,7,8,9,10,11] : Array.from({ length:12 }, (_, i) => i * 5);
  const [cursor, setCursor] = useState(value), [dragging, setDragging] = useState(false);
  const [leaving, setLeaving] = useState<{ unit: TimePickerUnit; full: boolean; values: number[] } | null>(null);
  const prior = useRef({ unit, full, values }), face = useRef<HTMLDivElement>(null), hand = useRef<HTMLDivElement>(null), handValue = useRef<HTMLSpanElement>(null), angle = useRef(0);
  const pointer = useRef<{ x:number; y:number } | null>(null), advance = useRef<ReturnType<typeof setTimeout> | undefined>(undefined), id = useId();
  const back = unit === "hour", radius = full && value >= 12 ? 68 : 100;
  useEffect(() => () => clearTimeout(advance.current), []);
  useLayoutEffect(() => {
    if (prior.current.unit !== unit || prior.current.full !== full) {
      clearTimeout(advance.current);
      setLeaving(animated ? prior.current : null); setCursor(value);
      prior.current = { unit, full, values };
    }
  }, [unit, full, animated, value, values]);
  useEffect(() => { if (!leaving) return; const timeout = setTimeout(() => setLeaving(null), curve.duration); return () => clearTimeout(timeout); }, [leaving]);
  useLayoutEffect(() => {
    const element = hand.current, label = handValue.current; if (!element || !label) return;
    const raw = unit === "hour" ? value % 12 * 30 : value * 6;
    const matrix = getComputedStyle(element).transform;
    let current = angle.current;
    if (matrix !== "none" && typeof DOMMatrixReadOnly !== "undefined") { const transform = new DOMMatrixReadOnly(matrix), visible = Math.atan2(transform.b, transform.a) * 180 / Math.PI; current += ((visible - current) % 360 + 540) % 360 - 180; }
    const target = current + ((raw - current) % 360 + 540) % 360 - 180;
    angle.current = target;
    element.style.transitionDuration = label.style.transitionDuration = animated && !dragging && !instant ? `${curve.duration}ms` : "0ms";
    element.style.height = `${radius}px`; element.style.transform = `rotate(${target}deg)`;
    label.style.transform = `rotate(${-target}deg)`;
  }, [unit, value, radius, dragging, instant, animated]);
  const pointerValue = (event: PointerEvent<HTMLDivElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect(), x = (event.clientX - bounds.left - bounds.width / 2) * 256 / bounds.width, y = (event.clientY - bounds.top - bounds.height / 2) * 256 / bounds.height;
    const degrees = (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360;
    if (unit === "hour") { const hour = Math.round(degrees / 30) % 12; return full ? hour + (Math.hypot(x,y) < 84 ? 12 : 0) : hour || 12; }
    return roundTimeStep(Math.round(degrees / 6) % 60, unit === "minute" ? model.minuteStep : model.secondStep);
  };
  const choose = (next:number, notify = true) => { if (!model.allowed(unit, next)) return false; setCursor(next); model.pick(unit, next, notify); return true; };
  const numbers = (items: number[], oldUnit: TimePickerUnit, inner: boolean, inert = false) => items.map((number, index) => {
    const ring = inner && index >= 12 ? 68 : 100, radians = (oldUnit === "hour" ? number % 12 * 30 : number * 6) * Math.PI / 180;
    const allowed = model.allowed(oldUnit, number), selected = !inert && number === value;
    return <button key={number} type="button" id={inert ? undefined : `${id}-${number}`} className={cx("mf-time-dial-number", inner && index >= 12 && "mf-time-dial-number--inner")} role={inert ? undefined : "option"} data-value={number}
      tabIndex={!inert && number === (items.includes(cursor) ? cursor : items.reduce((best, item) => Math.abs(item-value) < Math.abs(best-value) ? item : best, items[0])) ? 0 : -1}
      aria-label={oldUnit === "hour" ? fa ? `ساعت ${localizeDigits(String(number),locale)}` : `${number} o'clock` : fa ? `${localizeDigits(String(number),locale)} ${oldUnit === "minute" ? "دقیقه" : "ثانیه"}` : `${number} ${oldUnit === "minute" ? "minutes" : "seconds"}`}
      aria-disabled={!allowed || undefined} aria-selected={inert ? undefined : selected} style={{ left:`${50 + Math.sin(radians) * ring / 256 * 100}%`, top:`${50 - Math.cos(radians) * ring / 256 * 100}%` }}
      onClick={event => { if (!inert && event.detail === 0) choose(number); }}>
      <span style={{ visibility:selected ? "hidden" : undefined }}>{localizeDigits(String(number).padStart(oldUnit === "hour" && !inner ? 1 : 2,"0"), locale)}</span>
    </button>;
  });
  return <div ref={face} className="mf-time-dial" role="listbox" aria-label={fa ? unit === "hour" ? "ساعت" : unit === "minute" ? "دقیقه" : "ثانیه" : unit === "hour" ? "Hour" : unit === "minute" ? "Minute" : "Second"} data-dragging={dragging || undefined} data-motion={animated || undefined} data-direction={back ? "back" : "forward"}
    style={{ "--mf-time-motion-duration":`${curve.duration}ms`, "--mf-time-motion-ease":"cubic-bezier(0.2, 0, 0, 1)" } as CSSProperties}
    onPointerDown={event => { if (event.button !== 0 || model.isDisabled() || model.config.readOnly) return; clearTimeout(advance.current); pointer.current = { x:event.clientX,y:event.clientY }; event.currentTarget.setPointerCapture(event.pointerId); model.beginGesture(); choose(pointerValue(event),false); }}
    onPointerMove={event => { if (!pointer.current) return; if (Math.hypot(event.clientX-pointer.current.x,event.clientY-pointer.current.y)>4) setDragging(true); choose(pointerValue(event),false); }}
    onPointerUp={event => { if (!pointer.current) return; const picked = choose(pointerValue(event),false); pointer.current=null; setDragging(false); model.endGesture(); if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); if (picked && (unit === "hour" || unit === "minute" && model.config.showSeconds)) advance.current=setTimeout(onAdvance,animated ? curve.duration : 0); }}
    onPointerCancel={() => { pointer.current=null; setDragging(false); model.endGesture(); }}
    onKeyDown={event => {
      const option=(event.target as HTMLElement).closest<HTMLElement>("[data-value]"), index=values.indexOf(Number(option?.dataset.value)); if (index<0) return;
      if (event.key === "Enter" || event.key === " ") { event.preventDefault(); choose(values[index]); return; }
      const next=event.key === "Home" ? 0 : event.key === "End" ? values.length-1 : ["ArrowRight","ArrowDown"].includes(event.key) ? (index+1)%values.length : ["ArrowLeft","ArrowUp"].includes(event.key) ? (index-1+values.length)%values.length : -1;
      if (next>=0) { event.preventDefault(); setCursor(values[next]); face.current?.querySelector<HTMLElement>(`[data-value="${values[next]}"]`)?.focus(); }
    }}>
    <div className="mf-time-dial-hand" ref={hand} aria-hidden="true"><span className="mf-time-dial-handle"><span ref={handValue}>{localizeDigits(String(value).padStart(unit === "hour" && !full ? 1 : 2,"0"),locale)}</span></span></div>
    <span className="mf-time-dial-center" aria-hidden="true" />
    {leaving && <div className="mf-time-dial-numbers mf-time-dial-numbers--leaving" aria-hidden="true" inert>{numbers(leaving.values,leaving.unit,leaving.full,true)}</div>}
    <div key={`${unit}-${full}`} className="mf-time-dial-numbers">{numbers(values,unit,full)}</div>
  </div>;
}
