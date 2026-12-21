import { describe, expect, it } from "vitest";
import { DatePickerModel, type DatePickerChange } from "../src/kit/datepicker-state";
import { formatPickerDate, normalizePickerValue, parsePickerDate, parsePickerEntry, pickerDateFormat, pickerIso } from "../src/kit/datepicker-values";
const start = "2026-09-10", end = "2026-09-15";
const date = (value: string) => parsePickerDate(value)!;

describe("Date Picker value and entry contract", () => {
  it("defaults to year-first slash display and accepts an explicit display format", () => {
    expect(new DatePickerModel({value:start,locale:"en-GB"}).getFormattedValue()).toBe("2026/09/10");
    expect(new DatePickerModel({value:start,dateFormat:"DD/MM/YYYY"}).getFormattedValue()).toBe("10/09/2026");
  });
  it("rejects rolled-over dates and keeps local ISO dates and early years", () => {
    expect(parsePickerDate("2026-02-30")).toBeNull(); expect(parsePickerDate("2025-02-29")).toBeNull();
    expect(pickerIso(parsePickerDate("2024-02-29"))).toBe("2024-02-29");
    expect(pickerIso(parsePickerDate("0001-01-02"))).toBe("0001-01-02");
    expect(parsePickerDate(new Date(NaN))).toBeNull();
  });
  it("supports all source format tokens and literal separators", () => {
    expect(formatPickerDate(date("2026-02-09"), "YYYY YY MMMM MMM MM M DD D")).toBe("2026 26 February Feb 02 2 09 9");
    expect(pickerIso(parsePickerEntry("9 February 2026", "D MMMM YYYY"))).toBe("2026-02-09");
    expect(pickerIso(parsePickerEntry("09.02.2026", "DD.MM.YYYY"))).toBe("2026-02-09");
    expect(parsePickerEntry("09x02x2026", "DD.MM.YYYY")).toBeNull();
    expect(formatPickerDate(null)).toBe("");
  });
  it("derives locale order and parses localized month names", () => {
    expect(pickerDateFormat("en-US")).toBe("MM/DD/YYYY"); expect(pickerDateFormat("en-GB")).toBe("DD/MM/YYYY");
    const text = formatPickerDate(date(start), "D MMMM YYYY", "fr-FR");
    expect(pickerIso(parsePickerEntry(text, "D MMMM YYYY", "fr-FR"))).toBe(start);
    expect(pickerDateFormat("not_a_locale")).toBe("MM/DD/YYYY");
  });
  it("round trips Persian dates and digits while keeping submitted ISO Gregorian", () => {
    const iso = "2026-03-21";
    expect(formatPickerDate(date(iso), "YYYY/MM/DD", "fa-IR", "persian")).toBe("۱۴۰۵/۰۱/۰۱");
    expect(pickerIso(parsePickerEntry("۱۴۰۵/۰۱/۰۱", "YYYY/MM/DD", "fa-IR", "persian"))).toBe(iso);
    expect(parsePickerEntry("1405/12/30", "YYYY/MM/DD", "fa-IR", "persian")).toBeNull();
    const text = formatPickerDate(date(iso), "D MMMM YYYY", "fa-IR", "persian");
    expect(pickerIso(parsePickerEntry(text, "D MMMM YYYY", "fa-IR", "persian"))).toBe(iso);
  });
  it("normalizes pairs, objects, ISO intervals and one-day ranges without mutation", () => {
    for (const value of [[end, start] as [string, string], { start: end, end: start }, `${end}/${start}`]) expect(pickerIso(normalizePickerValue(value, "range"))).toBe(`${start}/${end}`);
    expect(pickerIso(normalizePickerValue(start, "range"))).toBe(`${start}/${start}`);
    expect(normalizePickerValue([start, end], "single")).toBeNull();
    const original = date(start), result = normalizePickerValue(original, "single") as Date; result.setFullYear(2040);
    expect(pickerIso(original)).toBe(start);
  });
});

describe("Date Picker commit boundary", () => {
  it("rejects individual disabled dates and inclusive disabled ranges", () => {
    const model = new DatePickerModel({ specialDates:[{date:'2026-09-10',disabled:true}], disabledRanges:[{from:'2026-09-12',to:'2026-09-14'}, {from:'2026-09-20',to:'2026-09-19'}] });
    for (const value of ['2026-09-10','2026-09-12','2026-09-13','2026-09-14']) expect(model.isAllowed(date(value))).toBe(false);
    for (const value of ['2026-09-11','2026-09-15','2026-09-19']) expect(model.isAllowed(date(value))).toBe(true);
    expect(model.commitEntry('2026/09/13')).toBe(false);
    model.open().select(date('2026-09-12')); expect(model.getValue()).toBeNull();
  });
  it("setters and clear are quiet, reject disallowed input, and return detached values", () => {
    const model = new DatePickerModel({ selectionMode: "range", minDate: start, maxDate: end });
    const events: DatePickerChange[] = []; model.on("change", event => events.push(event));
    expect(model.setValue([end, start])).toBe(model); expect(pickerIso(model.getValue())).toBe(`${start}/${end}`);
    model.setValue("2026-09-01"); expect(pickerIso(model.getValue())).toBe(`${start}/${end}`);
    (model.getValue() as [Date, Date])[0].setFullYear(2040); expect(pickerIso(model.getValue())).toBe(`${start}/${end}`);
    model.clear(); expect(model.getValue()).toBeNull(); expect(events).toEqual([]);
  });
  it("one click selects a one-day range, an earlier date restarts and repeat clears",()=>{
    const model=new DatePickerModel({selectionMode:"range"}),events:string[]=[];model.on("change",event=>events.push(event.iso)).open();
    model.select(date(end));expect(pickerIso(model.getValue())).toBe(`${end}/${end}`);expect(model.canConfirm()).toBe(true);
    model.select(date(start));expect(pickerIso(model.getValue())).toBe(`${start}/${start}`);
    model.select(date(end));expect(pickerIso(model.getValue())).toBe(`${start}/${end}`);
    model.select(date(end));expect(model.getValue()).toBeNull();
    model.select(date("2026-09-09"));expect(pickerIso(model.getValue())).toBe("2026-09-09/2026-09-09");
    model.select(date("2026-09-09"));expect(model.getValue()).toBeNull();expect(events.at(-1)).toBe("");
  });
  it("multiple dates toggle independently, sort and deduplicate, keep ISO lists and detached values",()=>{
    const model=new DatePickerModel({selectionMode:"multiple",value:[end,start,start]});expect(pickerIso(model.getValue(),"multiple")).toBe(`${start},${end}`);
    model.open().select(date(start));expect(pickerIso(model.getValue(),"multiple")).toBe(end);model.select(date("2026-09-12"));expect(model.getFormattedValue()).toBe("2026/09/12, 2026/09/15");
    (model.getValue() as Date[])[0].setFullYear(2040);expect(pickerIso(model.getValue(),"multiple")).toBe("2026-09-12,2026-09-15");
    model.setValue([]);expect(model.getValue()).toBeNull();expect(model.commitEntry("2026/09/10, 2026/09/15")).toBe(true);expect(pickerIso(model.getValue(),"multiple")).toBe(`${start},${end}`);
    const dialog=new DatePickerModel({selectionMode:"multiple",variant:"modal",value:[start]});dialog.open().select(date(end));expect(pickerIso(dialog.getValue(),"multiple")).toBe(start);dialog.close();expect(dialog.getDraft().dates).toHaveLength(1);dialog.open().select(date(end)).confirm();expect(pickerIso(dialog.getValue(),"multiple")).toBe(`${start},${end}`);
  });
  it("modal cancel discards drafts and confirmation emits change before close", () => {
    const model = new DatePickerModel({ variant: "modal", value: start }), events: string[] = [];
    model.on("change", event => events.push(`change:${event.iso}`)).on("close", event => events.push(`close:${pickerIso(event.value)}`));
    model.open().select(date(end)); expect(pickerIso(model.getValue())).toBe(start);
    model.close(); expect(pickerIso(model.getDraft().start)).toBe(start); expect(events).toEqual([`close:${start}`]);
    model.open().select(date(end)).confirm(); expect(events.slice(1)).toEqual([`change:${end}`, `close:${end}`]);
  });
  it("accept-on-select and keyboard acceptance close only complete selections", () => {
    const model = new DatePickerModel({ variant: "modal", selectionMode: "range", closeOnSelect: true });
    model.open().select(date(start)); expect(model.isOpen()).toBe(false);expect(pickerIso(model.getValue())).toBe(`${start}/${start}`);
    model.open().select(date(end)); expect(model.isOpen()).toBe(false); expect(pickerIso(model.getValue())).toBe(`${start}/${end}`);
    const single = new DatePickerModel({ variant: "modal" }); single.open().select(date(start), true); expect(single.isOpen()).toBe(false);
  });
  it("typing rejects invalid, out-of-bounds, blocked and reverse ranges", () => {
    const model = new DatePickerModel({ variant: "modal", selectionMode: "range", value: [start, end], minDate: start, maxDate: end, specialDates: [{ date: "2026-09-12", disabled: true }] });
    model.open().setEntries("2026/09/15", "2026/09/10"); expect(model.entryErrors).toEqual(["", "order"]); model.confirm(); expect(model.isOpen()).toBe(true);
    model.setEntries("2026/02/30", "2026/09/15"); expect(model.entryErrors[0]).toBe("invalid");
    model.setEntries("2026/09/12", "2026/09/15"); expect(model.entryErrors[0]).toBe("unavailable");
    model.setEntries("2026/09/10", "2026/09/15").confirm(); expect(model.isOpen()).toBe(false);
  });
  it("numeric field entry commits once for every presentation", () => {
    const model = new DatePickerModel(), changes: string[] = []; model.on("change", event => changes.push(event.iso));
    expect(model.commitEntry("2026/02/30")).toBe(false); expect(model.commitEntry("2026/09/10")).toBe(true);
    expect(model.commitEntry("2026/09/10")).toBe(true);expect(model.commitEntry("")).toBe(true);expect(model.commitEntry("")).toBe(true); expect(changes).toEqual([start, ""]);
    for(const variant of ["docked","modal","fullscreen"] as const){const picker=new DatePickerModel({variant});expect(picker.commitEntry("2026/09/10")).toBe(true);expect(pickerIso(picker.getValue())).toBe(start);}expect(new DatePickerModel({allowInput:false}).commitEntry("2026/09/10")).toBe(false);
  });
  it("read-only, disabled and required state preserve source semantics", () => {
    const model = new DatePickerModel({ required: true }); expect(model.checkValidity()).toBe(false);
    model.setValue(start); expect(model.checkValidity()).toBe(true);
    model.open().setReadOnly(true); expect(model.isOpen()).toBe(false); model.open(); expect(model.isOpen()).toBe(false);
    model.setReadOnly(false).open().setDisabled(true); expect(model.isOpen()).toBe(false);
    model.clear().setRequired(false); expect(model.checkValidity()).toBe(true);
  });
  it("visibility events are idempotent, callbacks deduplicate and destroy stays silent", () => {
    const model = new DatePickerModel({ value: start }), events: string[] = [];
    const open = () => events.push("open"), close = () => events.push("close");
    model.on("open", open).on("open", open).on("close", close).open().open().close().close(); expect(events).toEqual(["open", "close"]);
    model.off("open", open).open(); model.destroy(); model.close().setValue(end).open(); expect(events).toEqual(["open", "close"]);
    expect(pickerIso(model.getValue())).toBe(start);
  });
});
