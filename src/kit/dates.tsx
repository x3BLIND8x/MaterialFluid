import {createCalendarMath,calendarIntlId,calendarBounds,type CalendarSystem} from "./calendar-engine";
import { resolvePickerLocale } from "./datepicker-values";
import { ButtonCompositionContext } from "./internal-motion";
import { useAppearanceProps, type AppearanceProps, type ComponentSize } from "./appearance";
import {
  forwardRef,
  Children,
  cloneElement,
  isValidElement,
  memo,
  type MouseEvent,
  type KeyboardEvent,
  type FocusEvent,
  createContext,
  useContext,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  type RefObject,
  useId,
  useState,
  type HTMLAttributes,
  type ButtonHTMLAttributes,
} from "react";
import { DateLib, DayPicker, Day as DayPickerDay, type DayProps, type MonthCaptionProps, type DayButtonProps, type WeeksProps, type WeekProps } from "react-day-picker";

import { enUS, faIR } from "react-day-picker/locale";
import { useMaterialFluid } from "./provider";
import { useControllable, cx, setRef } from "./utils";
import { AnimatedIcon } from "./icons";
import { AutoHeight } from "./auto-height";
import { Button, IconButton } from "./controls";
import { localizeDigits } from "./numerals";
function CalendarNavButton(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  const navigation = useContext(CalendarNavigation);
  const { dir } = useMaterialFluid();
  const previous = props.className?.includes("rdp-button_previous");
  const direction = previous === (dir !== "rtl") ? "left" : "right";
  return <IconButton {...props} label={props["aria-label"] ?? "Change month"} variant="ghost" size={navigation?.size ?? "md"}><AnimatedIcon name={`chevron-${direction}`} animated={false} /></IconButton>;
}
type CalendarView = "days" | "months" | "year";
const CalendarNavigation = createContext<{
  library: DateLib; view: CalendarView; openView: (view: CalendarView) => void;
  monthButton: RefObject<HTMLButtonElement | null>; yearButton: RefObject<HTMLButtonElement | null>; disabled?: boolean;
  size: ComponentSize; showOutsideDays: boolean; specialDates?: CalendarProps["specialDates"];
} | null>(null);
function CalendarCaption({ date }: { date: Date }) {
  const navigation = useContext(CalendarNavigation);
  if (!navigation) return null;
  return <ButtonCompositionContext.Provider value={{ size: false, color: false, press: true, ripple: true }}><div className="mf-calendar-caption">
    <Button ref={navigation.monthButton} aria-label={navigation.library.format(date, "LLLL")} variant="ghost" size={navigation.size} disabled={navigation.disabled} aria-expanded={navigation.view === "months"} onClick={() => navigation.openView("months")}>{navigation.library.format(date, "LLLL")}</Button>
    <Button ref={navigation.yearButton} aria-label={navigation.library.format(date, "yyyy")} variant="ghost" size={navigation.size} disabled={navigation.disabled} aria-expanded={navigation.view === "year"} onClick={() => navigation.openView("year")}>{navigation.library.format(date, "yyyy")}</Button>
  </div></ButtonCompositionContext.Provider>;
}
// Keep DayPicker's animation lifecycle marker, without cloning interactive captions.
function CalendarCaptionMarker({calendarMonth:_month,displayIndex:_index,children:_children,...props}:MonthCaptionProps){return <div {...props}/>;}
const CalendarDayAction=memo(IconButton);
const calendarActionComposition={size:false,color:false,press:true,ripple:true};
function CalendarDayButton({day,modifiers,children,...props}:DayButtonProps){
 const ref=useRef<HTMLButtonElement>(null),navigation=useContext(CalendarNavigation);
 useEffect(()=>{if(modifiers.focused)ref.current?.focus();},[modifiers.focused]);
 const latest=useRef(props);latest.current=props;
 const handlers=useMemo(()=>({
 onClick:(event:MouseEvent<HTMLButtonElement>)=>latest.current.onClick?.(event),
 onFocus:(event:FocusEvent<HTMLButtonElement>)=>latest.current.onFocus?.(event),
 onBlur:(event:FocusEvent<HTMLButtonElement>)=>latest.current.onBlur?.(event),
 onKeyDown:(event:KeyboardEvent<HTMLButtonElement>)=>latest.current.onKeyDown?.(event),
 onMouseEnter:(event:MouseEvent<HTMLButtonElement>)=>latest.current.onMouseEnter?.(event),
 onMouseLeave:(event:MouseEvent<HTMLButtonElement>)=>latest.current.onMouseLeave?.(event),
 onMouseDown:(event:MouseEvent<HTMLButtonElement>)=>{latest.current.onMouseDown?.(event);if(event.detail>1)event.preventDefault();},
 onDoubleClick:(event:MouseEvent<HTMLButtonElement>)=>{event.preventDefault();latest.current.onDoubleClick?.(event);}
 }),[]);
 const special=navigation?.specialDates?.find(item=>item.date===toDateOnly(day.date));
 return <ButtonCompositionContext.Provider value={calendarActionComposition}><CalendarDayAction {...props} {...handlers} ref={ref} variant="ghost" size={navigation?.size??"md"} label={props['aria-label']??String(children)} data-date={toDateOnly(day.date)} data-outside={modifiers.outside||undefined} data-highlight={special?.highlight||undefined} title={special?.tooltip}
 className={cx(props.className,'mf-calendar-day')}>{children}</CalendarDayAction></ButtonCompositionContext.Provider>;
}
function CalendarDayCell({day,modifiers,children,...props}:DayProps){
 const active=!!(modifiers.range_start||modifiers.range_middle||modifiers.range_end),single=modifiers.range_start&&modifiers.range_end;
 return <DayPickerDay {...props} day={day} modifiers={modifiers}><span aria-hidden="true" className="mf-calendar-range-trail" data-active={active&&!single||undefined} data-kind={modifiers.range_start?'start':modifiers.range_end?'end':'middle'}/>{children}</DayPickerDay>;
}
function CalendarChevron({ orientation = "left" }: { orientation?: "up" | "down" | "left" | "right" }) {
  const { dir } = useMaterialFluid();
  const direction = dir === "rtl" ? orientation === "left" ? "right" : orientation === "right" ? "left" : orientation : orientation;
  return <AnimatedIcon name={`chevron-${direction}`} size={20} animated={false} />;
}
// The grid is a fixed viewport: retain its row/cell controls across month changes.
// DatePicker still supplies fresh dates, modifiers and event handlers to each slot.
function calendarSlots(children: HTMLAttributes<HTMLElement>["children"]) {
  return Children.toArray(children).map((child,index) =>
    isValidElement(child) ? cloneElement(child,{key:`slot-${index}`}) : child);
}
function CalendarWeeks({children,...props}:WeeksProps) {
  return <tbody {...props}>{calendarSlots(children)}</tbody>;
}
function CalendarWeek({ week, children, ...props }: WeekProps) {
  const navigation = useContext(CalendarNavigation);
  if (!navigation?.showOutsideDays && week.days.every(day => day.outside)) return <></>;
  return <tr {...props}>{calendarSlots(children)}</tr>;
}

const calendarComponents = { MonthCaption: CalendarCaptionMarker, DayButton: CalendarDayButton, Day:CalendarDayCell, PreviousMonthButton: CalendarNavButton, NextMonthButton: CalendarNavButton, Chevron: CalendarChevron, Week: CalendarWeek, Weeks:CalendarWeeks };

/** Format and localize once; DayPicker must not wrap the Jalali formatter again. */
function createCalendarLibrary(calendar: CalendarSystem, locale: string) {
  const tag = resolvePickerLocale(locale), fa = tag.startsWith("fa"), numberingLocale = fa ? "fa" : "en";
  const base = fa ? faIR : enUS;
  const math = createCalendarMath(calendar);
  const formats = new Map<string, Intl.DateTimeFormat>();
  const names = (kind: "month" | "weekday", index: number, width?: string) => {
    const resolved = width === "wide" ? "long" : width === "narrow" ? "narrow" : "short";
    const key = `${kind}:${resolved}`;
    if (!formats.has(key)) formats.set(key, new Intl.DateTimeFormat(tag, { calendar: calendarIntlId[calendar], [kind]: resolved }));
    return formats.get(key)!.format(kind === "month" ? math.newDate(math.getYear(new Date(2026,0,1)), index, 1) : new Date(2026, 0, 4 + index));
  };
  const intlLocale = new Intl.Locale(tag) as Intl.Locale & { getWeekInfo?: () => { firstDay: number }; weekInfo?: { firstDay: number } };
  const weekOverride = /(?:^|-)fw-(mon|sun|sat)(?:-|$)/.exec(tag)?.[1];
  const first = weekOverride === "mon" ? 1 : weekOverride === "sun" ? 7 : weekOverride === "sat" ? 6 : calendar === "persian" ? 6 : (intlLocale.getWeekInfo?.() ?? intlLocale.weekInfo)?.firstDay;
  const dateLocale = { ...base, code: tag, options: { ...base.options, weekStartsOn: (first === undefined ? base.options?.weekStartsOn ?? 0 : first % 7) as 0 | 1 | 2 | 3 | 4 | 5 | 6 }, localize: {
    ...base.localize,
    month: (...args: Parameters<typeof base.localize.month>) => names("month", args[0], args[1]?.width),
    day: (...args: Parameters<typeof base.localize.day>) => names("weekday", args[0], args[1]?.width),
  } };
  const library = createCalendarMath(calendar,{ locale: dateLocale, numerals: "latn",weekStartsOn:dateLocale.options.weekStartsOn });
  const format = library.format;
  const labels = new Map<string, string>();
  library.format = (...args: Parameters<typeof format>) => {
    const key = `${args[0].getTime()}:${args[1]}`;
    const cached = labels.get(key);
    if (cached !== undefined) return cached;
    const text = localizeDigits(format(...args), numberingLocale);
    if (labels.size >= 512) labels.delete(labels.keys().next().value!);
    labels.set(key, text);
    return text;
  };
  library.formatNumber = value => localizeDigits(String(value), numberingLocale);
  return library;
}

export type {CalendarSystem} from "./calendar-engine";
export type DateOnly = string;
export interface DateRangeValue {
  from?: DateOnly;
  to?: DateOnly;
}
export function parseDateOnly(value?: string): Date | undefined {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(2000, m - 1, d, 12);
  date.setFullYear(y);
  if (
    date.getFullYear() !== y ||
    date.getMonth() !== m - 1 ||
    date.getDate() !== d
  )
    return;
  return date;
}
export function toDateOnly(date: Date): DateOnly {
  if (Number.isNaN(date.getTime())) throw new Error("Invalid date");
  return `${String(date.getFullYear()).padStart(4, "0")}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
export function formatDateOnly(
  value: string,
  locale: "en" | "fa" = "en",
  calendar: CalendarSystem = "gregorian",
) {
  const date = parseDateOnly(value);
  if (!date) return "";
  return new Intl.DateTimeFormat(locale === "fa" ? "fa-IR" : "en-US", {
    calendar: calendarIntlId[calendar],
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}
export interface CalendarProps
  extends
    Omit<HTMLAttributes<HTMLDivElement>, "defaultValue" | "onChange">,
    Omit<AppearanceProps, "variant"> {
  calendar?: CalendarSystem;
  locale?: string;
  value?: DateOnly;
  defaultValue?: DateOnly;
  onValueChange?: (value: DateOnly | undefined) => void;
  selection?: "single" | "range" | "multiple";
  dates?:DateOnly[];onDatesChange?:(dates:DateOnly[])=>void;
  range?: DateRangeValue;
  onRangeChange?: (range: DateRangeValue) => void;
  min?: DateOnly;
  max?: DateOnly;
  disabled?: boolean;
  showOutsideDays?: boolean;
  initialView?: "day" | "month" | "year";
  initialMonth?: DateOnly;
  hideNavigation?: boolean;
  hideWeekdays?: boolean;
  specialDates?: { date: DateOnly; highlight?: boolean; disabled?: boolean; tooltip?: string }[];
  disabledRanges?: { from: DateOnly; to: DateOnly }[];
  onDaySelect?: (date: DateOnly, event: import("react").MouseEvent | import("react").KeyboardEvent) => void;
}
export type CalendarHandle = HTMLDivElement & {
  goToDate(date: Date | string): void;
  nextMonth(): void; prevMonth(): void; nextYear(): void; prevYear(): void;
  showDayView(): void; showMonthView(): void; showYearView(): void;
  getCurrentView(): "day" | "month" | "year";
};
export function CalendarYearList({ year, min, max, disabled, locale, onSelect, onScrollSelect, label, formatValue }: { year: number; min: number; max: number; disabled?: boolean; locale: "en" | "fa"; onSelect: (year: number) => void; onScrollSelect?: (year:number)=>void; label?:string; formatValue?:(value:number)=>string }) {
  const rowHeight = 48, initial = Math.max(min, Math.min(max, year));
  const [center, setCenter] = useState(initial), root = useRef<HTMLDivElement>(null), id = useId();
  const drag = useRef<{ y: number; top: number; moved: boolean; lastY: number; lastTime: number; velocity: number } | null>(null);
  const userScroll = useRef(false);
  const snapping = useRef(false);
  const snapFrame = useRef<number | undefined>(undefined);
  const wheelTarget = useRef<number | null>(null);
  const wheelHandler = useRef<(event: WheelEvent) => void>(() => {});
  const snapTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined), suppressClick = useRef(false);
  useEffect(() => () => { clearTimeout(snapTimer.current); if (snapFrame.current !== undefined) cancelAnimationFrame(snapFrame.current); }, []);
  useLayoutEffect(() => { if (root.current) { root.current.scrollTop = (initial - min) * rowHeight; setCenter(initial); } }, [initial, min]);
  const move = (value: number) => {
    const next = Math.max(min, Math.min(max, value)); setCenter(next);
    if (root.current) root.current.scrollTop = (next - min) * rowHeight;
  };
  const snap = (element: HTMLDivElement, momentum = 0, onSettled?: (value: number) => void) => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const projected = element.scrollTop + (reducedMotion && !onSettled ? 0 : momentum);
    const next = Math.max(min, Math.min(max, min + Math.round(projected / rowHeight)));
    const top = (next - min) * rowHeight;
    const notify = userScroll.current;
    userScroll.current = false;
    if (Math.abs(element.scrollTop - top) < 1 || reducedMotion) {
      element.scrollTop = top;
      wheelTarget.current = null;
      if (onSettled) onSettled(next); else if (notify) onScrollSelect?.(next);
      return;
    }
    snapping.current = true;
    const start = element.scrollTop, started = performance.now(), duration = momentum ? Math.min(800, 360 + Math.abs(top - start) * 0.8) : 360;
    const animate = (now: number) => {
      const progress = Math.min(1, (now - started) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      element.scrollTop = start + (top - start) * eased;
      if (progress < 1) snapFrame.current = requestAnimationFrame(animate);
      else { snapFrame.current = undefined; snapping.current = false; wheelTarget.current = null; if (onSettled) onSettled(next); else if (notify) onScrollSelect?.(next); }
    };
    snapFrame.current = requestAnimationFrame(animate);
  };
  wheelHandler.current = event => {
    event.preventDefault();
    if (disabled || !event.deltaY || !root.current) return;
    const alreadyMoving = snapping.current && wheelTarget.current !== null;
    if (snapping.current && !alreadyMoving) { if (snapFrame.current !== undefined) cancelAnimationFrame(snapFrame.current); snapping.current = false; }
    clearTimeout(snapTimer.current);
    userScroll.current = true;
    const element = root.current, current = wheelTarget.current ?? Math.max(min, Math.min(max, min + Math.round(element.scrollTop / rowHeight)));
    const next = Math.max(min, Math.min(max, current + Math.sign(event.deltaY)));
    wheelTarget.current = next;
    if (alreadyMoving) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      element.scrollTop = (next - min) * rowHeight;
      wheelTarget.current = null;
      userScroll.current = false;
      onScrollSelect?.(next);
      return;
    }
    snapping.current = true;
    let previous = performance.now(), position = element.scrollTop;
    const animateWheel = (now: number) => {
      const target = wheelTarget.current;
      if (target === null) return;
      const top = (target - min) * rowHeight;
      const fraction = 1 - Math.exp(-Math.min(now - previous, 64) / 110);
      previous = now;
      position += (top - position) * fraction;
      if (Math.abs(top - position) < 0.6) {
        element.scrollTop = top;
        snapFrame.current = undefined;
        snapping.current = false;
        wheelTarget.current = null;
        userScroll.current = false;
        onScrollSelect?.(target);
      } else {
        element.scrollTop = position;
        snapFrame.current = requestAnimationFrame(animateWheel);
      }
    };
    snapFrame.current = requestAnimationFrame(animateWheel);
  };
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const handleWheel = (event: WheelEvent) => wheelHandler.current(event);
    element.addEventListener("wheel", handleWheel, { passive: false });
    return () => element.removeEventListener("wheel", handleWheel);
  }, []);
  const start = Math.max(min, center - 4), end = Math.min(max, center + 4);
  return <div className="mf-calendar-year-wheel">
    <div className="mf-calendar-year-wheel-focus" aria-hidden="true" />
    <div ref={root} className="mf-calendar-years" role="listbox" aria-label={label ?? (locale === "fa" ? "انتخاب سال" : "Choose year")} aria-disabled={disabled || undefined} aria-activedescendant={`${id}-${center}`} tabIndex={disabled ? -1 : 0}
      onScroll={event => {
        const element = event.currentTarget;
        setCenter(Math.max(min, Math.min(max, min + Math.round(element.scrollTop / rowHeight))));
        if (snapping.current) return;
        clearTimeout(snapTimer.current);
        snapTimer.current = setTimeout(() => { if (!drag.current || !drag.current.moved) snap(element); }, 120);
      }}
      onPointerDown={event => { wheelTarget.current=null; if(snapping.current){if(snapFrame.current !== undefined) cancelAnimationFrame(snapFrame.current);snapping.current=false;} userScroll.current=true;suppressClick.current = false; if (!disabled && event.pointerType === "mouse" && event.button === 0) { event.preventDefault(); event.currentTarget.focus({preventScroll:true}); drag.current = { y: event.clientY, top: event.currentTarget.scrollTop, moved: false, lastY: event.clientY, lastTime: performance.now(), velocity: 0 }; } }}
      onPointerMove={event => { const state = drag.current; if (!state || event.buttons !== 1) return; if (Math.abs(event.clientY - state.y) > 4) { state.moved = true; event.currentTarget.setPointerCapture(event.pointerId); } if (state.moved) { const now=performance.now(), elapsed=now-state.lastTime; if(elapsed>0){state.velocity=(state.lastY-event.clientY)/elapsed;state.lastY=event.clientY;state.lastTime=now;} event.preventDefault(); event.currentTarget.scrollTop = state.top + state.y - event.clientY; } }}
      onPointerUp={event => { if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); const state=drag.current; suppressClick.current = !!state?.moved; if (state?.moved) { clearTimeout(snapTimer.current); const velocity=performance.now()-state.lastTime<100 ? state.velocity : 0; snap(event.currentTarget,Math.max(-480,Math.min(480,velocity*180))); } drag.current = null; }}
      onPointerCancel={() => { drag.current = null; }}
      onClickCapture={event => { if (suppressClick.current) { event.preventDefault(); event.stopPropagation(); } suppressClick.current = false; }}
      onKeyDown={event => {
        if (disabled) return;
        userScroll.current=true;
        if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onSelect(center); return; }
        const delta = { ArrowUp: -1, ArrowDown: 1, PageUp: -10, PageDown: 10 }[event.key];
        if (delta || event.key === "Home" || event.key === "End") { event.preventDefault(); move(event.key === "Home" ? min : event.key === "End" ? max : center + delta!); }
      }}>
      <div className="mf-calendar-year-wheel-track" style={{ height: (max - min + 1) * rowHeight + 192 }}>
        {Array.from({ length: end - start + 1 }, (_, index) => { const value = start + index; return <div key={value} className="mf-calendar-year-wheel-row" style={{ top: (value - min) * rowHeight + 96 }}>
          <button className={cx("mf-button mf-scale--sm", value === center ? "mf-button--filled mf-variant--primary" : "mf-variant--ghost")} id={`${id}-${value}`} role="option" type="button" disabled={disabled} aria-selected={value === center} aria-posinset={value - min + 1} aria-setsize={max - min + 1} tabIndex={-1} onClick={() => { const element=root.current; if (!element) return; clearTimeout(snapTimer.current); if(snapFrame.current !== undefined) cancelAnimationFrame(snapFrame.current); snapping.current=false; wheelTarget.current=null; userScroll.current=false; snap(element,(value-min)*rowHeight-element.scrollTop,onSelect); }}><span>{localizeDigits(formatValue ? formatValue(value) : String(value), locale)}</span></button>
        </div>; })}
      </div>
    </div>
  </div>;
}
export const Calendar = forwardRef<HTMLDivElement, CalendarProps>(
  function Calendar(rawProps, ref) {
    const {
      calendar: givenCalendar,
      locale: givenLocale,
      value,
      defaultValue,
      onValueChange,
      selection = "single",
      range,
      onRangeChange, dates=[],onDatesChange,
      min,
      max,
      disabled,
      showOutsideDays = true,
      initialView = "day", initialMonth, hideNavigation = false, hideWeekdays = false, specialDates, disabledRanges, onDaySelect,
      className,
      ...props
    } = useAppearanceProps({ ...rawProps, variant: "outline" });

    const { locale, dir, motion: mode, reducedMotion } = useMaterialFluid();
    const size = (className?.match(/\bmf-scale--(sm|md|lg)\b/)?.[1] ?? "md") as ComponentSize;
    const calendar =
      givenCalendar ?? (locale === "fa" ? "persian" : "gregorian");
    const [selected, set] = useControllable<DateOnly | undefined>(
      value,
      defaultValue,
      onValueChange,
    );
    const selectedDate = parseDateOnly(selected);
    const selectedRange = {
      from: parseDateOnly(range?.from),
      to: parseDateOnly(range?.to),
    };
    const bounds = useMemo(()=>calendarBounds(calendar),[calendar]);
    const requestedMin=parseDateOnly(min),requestedMax=parseDateOnly(max);
    const minimum = requestedMin&&requestedMin>bounds.min?requestedMin:bounds.min,
      maximum = requestedMax&&requestedMax<bounds.max?requestedMax:bounds.max;
    const library = useMemo(() => createCalendarLibrary(calendar, givenLocale ?? locale), [calendar, givenLocale, locale]);
    const [month, setMonth] = useState(() => library.startOfMonth(new Date(Math.max(minimum.getTime(),Math.min(maximum.getTime(),(parseDateOnly(initialMonth) ?? selectedDate ?? selectedRange.from ?? new Date()).getTime())))));
    const [view, setView] = useState<CalendarView>(initialView === "month" ? "months" : initialView === "year" ? "year" : "days");
    const container = useRef<HTMLDivElement | null>(null);
    const monthButton = useRef<HTMLButtonElement | null>(null);
    const yearButton = useRef<HTMLButtonElement | null>(null);
    const wheelDelta = useRef(0);
    const priorMonth = useRef(month.getTime());
    const outgoingMonth = useRef<HTMLElement | null>(null);
    const priorInitialMonth=useRef(initialMonth);
    useLayoutEffect(()=>{if(priorInitialMonth.current===initialMonth)return;priorInitialMonth.current=initialMonth;const date=parseDateOnly(initialMonth);if(date){const next=library.startOfMonth(new Date(Math.max(minimum.getTime(),Math.min(maximum.getTime(),date.getTime()))));setMonth(current=>current.getTime()===next.getTime()?current:next);}},[initialMonth,library,minimum.getTime(),maximum.getTime()]);
    useLayoutEffect(() => {
      const previous = priorMonth.current;
      priorMonth.current = month.getTime();
      if (previous === month.getTime() || mode !== "expressive" || reducedMotion) return;
      const grid = container.current?.querySelector<HTMLElement>(".rdp-weeks");
      if (!grid) return;
      const direction=month.getTime()>previous?1:-1;
      const outgoing=outgoingMonth.current;outgoingMonth.current=null;
      if(!outgoing)return;
      const root=container.current!;const bounds=grid.getBoundingClientRect(),origin=root.getBoundingClientRect();
      const viewport=document.createElement("div");viewport.className="mf-calendar-slide-viewport";
      Object.assign(viewport.style,{position:"absolute",left:(bounds.left-origin.left)+"px",top:(bounds.top-origin.top)+"px",width:bounds.width+"px",height:bounds.height+"px",overflow:"hidden",pointerEvents:"none",zIndex:"2"});
      viewport.setAttribute("aria-hidden","true");viewport.inert=true;
      const snapshot=(body:HTMLElement)=>{const frame=document.createElement("div");frame.className="mf-calendar";Object.assign(frame.style,{position:"absolute",inset:"0",padding:"0",margin:"0"});const table=document.createElement("table");table.className="rdp-month_grid";table.style.cssText="width:100%;table-layout:fixed;border-collapse:collapse;border-spacing:0";body.style.visibility="visible";body.querySelectorAll("[id],[data-date],[tabindex]").forEach(node=>{node.removeAttribute("id");node.removeAttribute("data-date");node.setAttribute("tabindex","-1");});table.append(body);frame.append(table);viewport.append(frame);return frame;};
      const oldFrame=snapshot(outgoing);
      root.append(viewport);
      const options={duration:280,easing:"cubic-bezier(.2,0,0,1)",fill:"both" as const};
      const oldAnimation=oldFrame.animate([{transform:"translateY(0)"},{transform:"translateY("+(-direction*100)+"%)"}],options);
      // Clip the moving live rows to their resting viewport; keep them interactive.
      const entryClip=direction>0?"inset(0 0 100% 0)":"inset(100% 0 0 0)";
      const newAnimation=grid.animate([{transform:"translateY("+(direction*100)+"%)",clipPath:entryClip},{transform:"translateY(0)",clipPath:"inset(0)"}],options);
      let cleaned=false;
      const clean=()=>{if(cleaned)return;cleaned=true;oldAnimation.cancel();newAnimation.cancel();viewport.remove();};
      void Promise.allSettled([oldAnimation.finished,newAnimation.finished]).then(clean);
      return()=>{oldAnimation.cancel();newAnimation.cancel();clean();};
    }, [month, mode, reducedMotion, dir]);
    useEffect(() => { setMonth(current => { const next = library.startOfMonth(new Date(Math.max(minimum.getTime(),Math.min(maximum.getTime(),current.getTime())))); return next.getTime() === current.getTime() ? current : next; }); setView(initialView === "month" ? "months" : initialView === "year" ? "year" : "days"); }, [library]);
    const navigate = useCallback((date: Date) => {
      let next = library.startOfMonth(date);
      if (minimum && next < library.startOfMonth(minimum)) next = library.startOfMonth(minimum);
      if (maximum && next > library.startOfMonth(maximum)) next = library.startOfMonth(maximum);
      if(next.getTime()!==month.getTime()&&mode==="expressive"&&!reducedMotion&&view==="days") outgoingMonth.current=(container.current?.querySelector<HTMLElement>(".rdp-weeks")?.cloneNode(true) as HTMLElement)??null;
      setMonth(current => current.getTime() === next.getTime() ? current : next);
    },[library,minimum.getTime(),maximum.getTime(),month,mode,reducedMotion,view]);
    const openView = (next: CalendarView) => {
      if (view === "days" && container.current) {
        const width = container.current.querySelector<HTMLElement>(".mf-calendar")?.offsetWidth;
        if (width) container.current.style.setProperty("--mf-calendar-view-width", `${width}px`);
      }
      setView(current => current === next ? "days" : next);
    };
    const closeView = () => {
      const trigger = view === "year" ? yearButton : monthButton;
      setView("days");
      requestAnimationFrame(() => trigger.current?.focus());
    };
    useEffect(() => {
      const element = container.current;
      wheelDelta.current = 0;
      if (!element || disabled || hideNavigation || view !== "days") return;
      const wheel = (event: WheelEvent) => {
        if (event.defaultPrevented || event.ctrlKey || !event.deltaY) return;
        event.preventDefault();
        const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? element.clientHeight : 1);
        if (Math.sign(delta) !== Math.sign(wheelDelta.current)) wheelDelta.current = 0;
        wheelDelta.current += delta;
        if (Math.abs(wheelDelta.current) >= 60) { navigate(library.addMonths(month, wheelDelta.current > 0 ? 1 : -1)); wheelDelta.current = 0; }
      };
      element.addEventListener("wheel", wheel, { passive: false });
      return () => element.removeEventListener("wheel", wheel);
    },[disabled,hideNavigation,view,library,month,navigate]);
    const monthOptions=useMemo(()=>{const options:Date[]=[];if(view!=="months")return options;for(let date=library.startOfYear(month),i=0;i<14&&library.getYear(date)===library.getYear(month);i++,date=library.addMonths(date,1))options.push(date);return options;},[library,month,view]);
    const minimumYear = minimum ? library.getYear(minimum) : 1;
    const maximumYear = maximum ? library.getYear(maximum) : calendar === "persian" ? 3000 : 9999;
    const formatters = useMemo(() => ({
      formatDay: (date: Date) => library.format(date, "d"),
      formatWeekdayName: (date: Date) => library.format(date, calendar === "persian" && locale === "fa" ? "ccccc" : "cccccc"),
    }), [library, calendar, locale]);
    const labels = useMemo(() => {
      const formatter = new Intl.DateTimeFormat(resolvePickerLocale(givenLocale ?? locale), { calendar: calendarIntlId[calendar], dateStyle: "full" });
      const names=new Map<number,string>();
      return { labelDayButton: (date: Date) => {
        const key=date.getTime(),cached=names.get(key);if(cached!==undefined)return cached;
        const name=formatter.format(date);if(names.size>=128)names.clear();names.set(key,name);return name;
      } };
    }, [givenLocale, locale, calendar]);
    const common = {
      dir,
      // Keep one interactive month. DayPicker's outgoing clone mounted a second
      // full set of fluid buttons on every page change.
      animate: false,
      disableNavigation: disabled || hideNavigation,
      locale: library.options.locale,
      weekStartsOn:library.options.weekStartsOn,
      numerals: "latn" as const,
      dateLib: library,
      formatters,
      labels,
      month,
      onMonthChange: navigate,
      startMonth: minimum ? library.startOfMonth(minimum) : undefined,
      endMonth: maximum ? library.startOfMonth(maximum) : undefined,
      disabled: disabled
        ? true
        : [
            ...(minimum ? [{ before: minimum }] : []),
            ...(maximum ? [{ after: maximum }] : []),
            ...(specialDates?.filter(item => item.disabled).map(item => parseDateOnly(item.date)).filter((date): date is Date => !!date) ?? []),
            ...(disabledRanges?.flatMap(range => { const from=parseDateOnly(range.from),to=parseDateOnly(range.to); return from && to && from <= to ? [{from,to}] : []; }) ?? []),
          ],
      className: "mf-calendar",
      navLayout: "around" as const,
      fixedWeeks: false,
      showOutsideDays,
      hideWeekdays,
      components: calendarComponents,
    };
    return (
      <CalendarNavigation.Provider value={{ library, view, openView, monthButton, yearButton, disabled, size, showOutsideDays, specialDates }}>
      <div {...props} ref={node => {
        container.current = node;
        if (node) Object.assign(node, {
          goToDate: (date: Date | string) => { const next = typeof date === "string" ? parseDateOnly(date) : date; if (next && !Number.isNaN(next.getTime())) navigate(next); },
          nextMonth: () => navigate(library.addMonths(month, 1)), prevMonth: () => navigate(library.addMonths(month, -1)),
          nextYear: () => navigate(library.addYears(month, 1)), prevYear: () => navigate(library.addYears(month, -1)),
          showDayView: () => setView("days"), showMonthView: () => setView("months"), showYearView: () => setView("year"),
          getCurrentView: () => view === "days" ? "day" : view === "months" ? "month" : "year",
        });
        setRef(ref, node);
      }} className={cx("mf-calendar-wrap", className)} data-calendar-view={view} data-calendar-motion={mode==="expressive"&&!reducedMotion||undefined} data-calendar-selection={selection}
        onKeyDown={event => { props.onKeyDown?.(event); if (event.key === "Escape" && view !== "days") { event.preventDefault(); event.stopPropagation(); closeView(); } }}>
        <div className="mf-calendar-header" hidden={hideNavigation}>
          <CalendarNavButton className="rdp-button_previous" aria-label={locale==="fa"?"ماه قبل":"Go to the Previous Month"} aria-disabled={disabled||!!(minimum&&month<=library.startOfMonth(minimum))} disabled={disabled||!!(minimum&&month<=library.startOfMonth(minimum))} onClick={()=>navigate(library.addMonths(month,-1))}/>
          <CalendarCaption date={month}/>
          <CalendarNavButton className="rdp-button_next" aria-label={locale==="fa"?"ماه بعد":"Go to the Next Month"} aria-disabled={disabled||!!(maximum&&month>=library.startOfMonth(maximum))} disabled={disabled||!!(maximum&&month>=library.startOfMonth(maximum))} onClick={()=>navigate(library.addMonths(month,1))}/>
        </div>
        <AutoHeight className="mf-calendar-size">
        {selection === "single" ? (
          <DayPicker
            {...common}
            mode="single"
            selected={selectedDate}
            onSelect={(date, clicked, _modifiers, event) => { if(!library.isSameMonth(clicked,month)){navigate(clicked);return;}onDaySelect?.(toDateOnly(clicked), event); set(date ? toDateOnly(date) : undefined); }}
          />
        ) : selection === "multiple" ? <DayPicker {...common} mode="multiple" selected={dates.map(parseDateOnly).filter((date):date is Date=>!!date)} onSelect={(next,clicked,_modifiers,event)=>{if(!library.isSameMonth(clicked,month)){navigate(clicked);return;}onDaySelect?.(toDateOnly(clicked),event);onDatesChange?.((next??[]).map(toDateOnly));}}/> : (
          <DayPicker
            {...common}
            mode="range"
            selected={selectedRange}
            onSelect={(next, clicked, _modifiers, event) => {
              if(!library.isSameMonth(clicked,month)){navigate(clicked);return;}onDaySelect?.(toDateOnly(clicked), event);
              if (range?.from && toDateOnly(clicked) < range.from) {
                onRangeChange?.({ from: toDateOnly(clicked), to: undefined });
              } else onRangeChange?.({
                from: next?.from ? toDateOnly(next.from) : undefined,
                to: next?.to ? toDateOnly(next.to) : undefined,
              });
            }}
          />
        )}
        {view === "months" && <div className="mf-calendar-month-grid" role="group" aria-label={locale === "fa" ? "انتخاب ماه" : "Choose month"}>
          {monthOptions.map((date,i) => {
            const unavailable = !!((minimum && library.endOfMonth(date) < minimum) || (maximum && date > maximum));
            return <button type="button" key={i} className={cx("mf-button mf-scale--sm mf-calendar-month", library.getMonth(month) === i ? "mf-button--filled mf-variant--primary" : "mf-variant--ghost")} aria-label={`${library.format(date, "LLLL")}, ${localizeDigits(String(i + 1), locale)}`} disabled={disabled || unavailable} aria-pressed={library.getMonth(month) === i} onClick={() => { navigate(date); closeView(); }}>
              <span>{library.format(date, "LLLL")}<small>{new Intl.NumberFormat(locale === "fa" ? "fa-IR" : "en-US").format(i + 1)}</small></span>
            </button>;
          })}
        </div>}
        {view === "year" && <>
          <CalendarYearList year={library.getYear(month)} min={minimumYear} max={maximumYear} disabled={disabled} locale={locale} onSelect={year => { navigate(library.setYear(month, year)); setView("months"); }} />
        </>}
        </AutoHeight>
      </div>
      </CalendarNavigation.Provider>
    );
  },
);
export { DatePicker, DateRangePicker, type DatePickerProps, type DateRangePickerProps, type DatePickerHandle, type DatePickerEvents } from "./datepicker";
export type { DatePickerSpecialDate, DatePickerDisabledRange, DatePickerChange } from "./datepicker-state";
export type { DatePickerInput, DatePickerValue, DatePickerVariant, DatePickerSelectionMode, DatePickerView } from "./datepicker-values";
export { TimePicker, type TimePickerProps, type TimePickerHandle, type TimePickerEvents } from "./timepicker";
export type { TimeValue, TimePickerType, TimePickerFormat, TimePickerOrientation, TimePickerUnit } from "./timepicker-state";

export type { DatePickerShortcut } from "./datepicker-shortcuts";
