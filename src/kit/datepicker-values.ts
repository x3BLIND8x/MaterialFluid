// Source behavior: Floor IO Material (MIT), pinned in licenses/provenance/datepicker-source.json.
// MaterialFluid adds strict Persian-calendar entry while keeping ISO values Gregorian.
import {calendarMath,calendarIntlId,calendarBounds,type CalendarSystem} from "./calendar-engine";
import { localizeDigits } from "./numerals";

export type PickerCalendarSystem = CalendarSystem;
export type DatePickerInput = Date | string | (Date | string)[] | { start: Date | string; end: Date | string };
export type DatePickerValue = Date | Date[] | null;
export type DatePickerSelectionMode = "single" | "range" | "multiple";
export type DatePickerVariant = "docked" | "modal" | "fullscreen";
export type DatePickerView = "day" | "month" | "year";
const tokens = /(YYYY|MMMM|MMM|YY|MM|DD|M|D)/g;
const persian = calendarMath("persian");
const digits = (value: string) => value.replace(/[۰-۹٠-٩]/g, digit => String(digit.charCodeAt(0) - (digit >= "۰" ? 1776 : 1632)));
const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export function resolvePickerLocale(locale = "en-US"): string {
  try { return Intl.DateTimeFormat.supportedLocalesOf(locale)[0] ?? "en-US"; } catch { return "en-US"; }
}
export function pickerWeekdays(locale = "en-US",calendar:PickerCalendarSystem="gregorian") {
  const tag = resolvePickerLocale(locale), info = new Intl.Locale(tag) as Intl.Locale & { getWeekInfo?: () => { firstDay: number }; weekInfo?: { firstDay: number } };
  const first = (info.getWeekInfo?.() ?? info.weekInfo)?.firstDay;
  const region = info.maximize().region ?? "US";
  const start = calendar === "persian" ? 6 : first !== undefined ? first % 7 : /^(IR|AF|EG|SY)$/.test(region) ? 6 : /^(US|CA|JP|KR|IL|SA)$/.test(region) ? 0 : 1;
  const short = new Intl.DateTimeFormat(tag, { weekday: "narrow" }), long = new Intl.DateTimeFormat(tag, { weekday: "long" });
  return Array.from({ length: 7 }, (_, offset) => { const date = new Date(2026, 0, 4 + (start + offset) % 7); return { short: short.format(date), long: long.format(date), weekday: date.getDay() }; });
}
function formatter(locale: string, calendar: PickerCalendarSystem, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(resolvePickerLocale(locale), { calendar: calendarIntlId[calendar], numberingSystem: "latn", ...options });
}
function fields(date: Date, calendar: PickerCalendarSystem) {
  const math=calendarMath(calendar);
  return {year:math.getYear(date),month:math.getMonth(date)+1,day:Number(digits(math.format(date,"d")))};
}
function makeDate(year:number,month:number,day:number,calendar:PickerCalendarSystem):Date|null{
 if(year<1||month<1||month>13||day<1||day>31)return null;
 try {const date=calendar==='gregorian'?new Date(0):calendarMath(calendar).newDate(year,month-1,day);if(calendar==='gregorian')date.setFullYear(year,month-1,day);date.setHours(0,0,0,0);const actual=fields(date,calendar);return actual.year===year&&actual.month===month&&actual.day===day?date:null;}catch{return null;}
}
export function parsePickerDate(value: Date | string | null | undefined): Date | null {
  if (!value) return null;
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split("-").map(Number);
    return makeDate(year, month, day, "gregorian");
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  date.setHours(0, 0, 0, 0);
  return date;
}
export function pickerDateFormat(locale = "en-US", calendar: PickerCalendarSystem = "gregorian"): string {
  const sample = calendar === "persian" ? persian.newDate(1405, 10, 22) : makeDate(3333, 11, 22, "gregorian")!;
  const names: Record<string, string> = { year: "YYYY", month: "MM", day: "DD" };
  return formatter(locale, calendar, { year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(sample)
    .filter(part => part.type !== "era")
    .map(part => names[part.type] ?? part.value.replace(/[\u200e\u200f]/g, "")).join("").trim();
}
export function formatPickerDate(date: Date | null, format = "YYYY/MM/DD", locale = "en-US", calendar: PickerCalendarSystem = "gregorian"): string {
  if (!date || Number.isNaN(date.getTime())) return "";
  const bounds=calendarBounds(calendar);if(date<bounds.min||date>bounds.max)return "";
  const { year, month, day } = fields(date, calendar), pad = (n: number) => String(n).padStart(2, "0");
  const text = format.replace(tokens, token => token.startsWith("MMM") ? formatter(locale, calendar, { month: token === "MMMM" ? "long" : "short" }).format(date)
    : ({ YYYY: String(year).padStart(4, "0"), YY: String(year).slice(-2), MM: pad(month), M: String(month), DD: pad(day), D: String(day) }[token] ?? token));
  return localizeDigits(text, resolvePickerLocale(locale).startsWith("fa") ? "fa" : "en");
}
export function parsePickerEntry(text: string, format: string, locale = "en-US", calendar: PickerCalendarSystem = "gregorian"): Date | null {
  const order: string[] = [];
  const monthNames = (long: boolean,year=calendarMath(calendar).getYear(new Date(2026,0,1))) => Array.from({ length: 13 }, (_, month) => {
    const date = makeDate(year, month + 1, 1, calendar);
    if(!date)return "";
    return digits(formatter(locale, calendar, { month: long ? "long" : "short" }).format(date));
  });
  const pattern = format.split(tokens).map((part, index) => {
    if (!(index & 1)) return escape(digits(part));
    order.push(part);
    if (part === "MMMM" || part === "MMM") return "(.+?)";
    return part === "YYYY" ? "(\\d{4})" : part === "YY" ? "(\\d{2})" : "(\\d{1,2})";
  }).join("");
  const match = new RegExp(`^${pattern}$`, "iu").exec(digits(text.trim()));
  if (!match) return null;
  const yearIndex=order.findIndex(token=>token==="YYYY"||token==="YY"),yearToken=order[yearIndex];
  let year = yearIndex<0?0:Number(match[yearIndex+1])+(yearToken==="YY"?(Math.floor(calendarMath(calendar).getYear(new Date())/100)*100):0), month = 0, day = 0;
  order.forEach((token, index) => {
    const value = match[index + 1];
    if (token === "YYYY") year = Number(value);
    else if (token === "YY") year = (Math.floor(calendarMath(calendar).getYear(new Date())/100)*100) + Number(value);
    else if (token.startsWith("MMM")) month = monthNames(token === "MMMM",year).findIndex(name => name.toLocaleLowerCase(resolvePickerLocale(locale)) === value.toLocaleLowerCase(resolvePickerLocale(locale))) + 1;
    else if (token.startsWith("M")) month = Number(value);
    else day = Number(value);
  });
  return makeDate(year, month, day, calendar);
}
export function clonePickerValue(value: DatePickerValue): DatePickerValue {
  return Array.isArray(value) ? value.map(date=>new Date(date)) : value ? new Date(value) : null;
}
export function pickerIso(value: DatePickerValue, mode:DatePickerSelectionMode="range"): string {
  if (!value) return "";
  const iso = (date: Date) => `${String(date.getFullYear()).padStart(4, "0")}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  return Array.isArray(value) ? value.map(iso).join(mode==="multiple"?",":"/") : iso(value);
}
export function normalizePickerValue(input: DatePickerInput | null | undefined, mode: DatePickerSelectionMode): DatePickerValue {
  if (input == null || input === "") return null;
  if(mode==="multiple"){
    const source=Array.isArray(input)?input:typeof input==="string"?input.split(","):input instanceof Date?[input]:[input.start,input.end];
    const parsed=source.map(value=>parsePickerDate(value));if(parsed.some(date=>!date))return null;
    const unique=[...new Map(parsed.map(date=>[date!.getTime(),date!])).values()].sort((a,b)=>a.getTime()-b.getTime());return unique.length?unique:null;
  }
  const given = typeof input === "object" && !(input instanceof Date) && !Array.isArray(input) ? [input.start, input.end] : input;
  // ISO intervals are also accepted at the React boundary for matching Web recipes.
  const value = typeof given === "string" && given.includes("/") && /^\d{4}-\d{2}-\d{2}\//.test(given) ? given.split("/") : given;
  if (Array.isArray(value)) {
    if (mode !== "range" || value.length !== 2) return null;
    const start = parsePickerDate(value[0]), end = parsePickerDate(value[1]);
    return start && end ? start <= end ? [start, end] : [end, start] : null;
  }
  const date = parsePickerDate(value);
  return date ? mode === "range" ? [date, new Date(date)] : date : null;
}
