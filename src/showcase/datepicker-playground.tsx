import {datePickerShortcutOptions} from "../kit/datepicker-shortcuts";
import { startTransition, lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { DatePicker } from "../kit/dates";
import { Button, Switch } from "../kit/controls";
import { TextField } from "../kit/forms";
import { ComponentAppearanceProvider } from "../kit/appearance";
import { materialIcons as coreIcons } from "../kit/icon-map";
import { Choice } from "./foundations/frame";
import { loadIconChoices } from "./icon-picker";
import { applyDatePickerPreset, datePickerIso, datePickerPresets, localizeDatePicker, type DatePickerExample } from "./datepicker-playground-model";
const IconPicker = lazy(() => import("./icon-picker").then(module => ({ default: module.IconPicker })));

export default function DatePickerPlayground({ value: input, onChange, fa }: { value: DatePickerExample; onChange: (value: DatePickerExample) => void; fa: boolean }) {
  const value = useMemo(() => localizeDatePicker(input, fa), [input, fa]);
  const latest = useRef(input); latest.current = input;
  const [status, setStatus] = useState(""), [iconsReady, setIconsReady] = useState(false);
  const t = (en: string, per: string) => fa ? per : en;
  const update = (patch: Partial<DatePickerExample>) => onChange({ ...input, ...patch, preset: "custom" });
  useEffect(() => {
    if (iconsReady || [value.leadingIcon, value.trailingIcon].every(name => !name || coreIcons[name])) return;
    let live = true; void loadIconChoices().then(() => { if (live) setIconsReady(true); }).catch(() => { if (live) setStatus(fa ? "بارگیری آیکون‌ها ناموفق بود." : "Icons could not load. Open the icon picker to retry."); });
    return () => { live = false; };
  }, [value.leadingIcon, value.trailingIcon, iconsReady, fa]);
  const names = ["معمولی", "پنجره", "تمام‌صفحه", "بازه", "چند تاریخ", "محدود", "تاریخ‌های ویژه", "فقط‌خواندنی", "غیرفعال", "الزامی"];
  const text = (label: string, per: string, key: "label" | "ariaLabel" | "placeholder" | "value" | "end" | "dateFormat" | "locale" | "name" | "supportingText" | "min" | "max") => <TextField label={t(label, per)} value={value[key]} onChange={event => update({ [key]: event.currentTarget.value })} />;
  return <section id="examples" aria-label={t("Live examples", "نمونه‌های زنده")}>
    <div className="live-stage"><div className="showcase-canvas"><div className="demo-primary"><form className="demo-stack datepicker-preview" onSubmit={event => { event.preventDefault(); setStatus(JSON.stringify(Object.fromEntries(new FormData(event.currentTarget)))); }}>
      <DatePicker label={value.label} ariaLabel={value.ariaLabel || undefined} placeholder={value.placeholder || undefined} supportingText={value.supportingText} name={value.name}
        shortcuts={value.shortcuts} presentation={value.presentation} openOnFieldClick={value.openOnFieldClick} size={value.size} allowInput={value.allowInput!==false} variant={value.variant} initialView={value.initialView} selectionMode={value.selectionMode} calendar={value.calendar === "auto" ? undefined : value.calendar} locale={value.locale || undefined} dateFormat={value.dateFormat || undefined}
        value={datePickerIso(value)} onValueChange={iso => { const [start = "", end = ""] = iso?.split("/") ?? []; startTransition(()=>onChange({ ...latest.current, value:latest.current.selectionMode==="multiple"?iso??"":start, end })); }} onChange={event => startTransition(()=>setStatus(`${t("Selected", "انتخاب شد")}: ${event.iso}`))}
        disabled={value.disabled} readOnly={value.readOnly} required={value.required} closeOnSelect={value.closeOnSelect} min={value.limits ? value.min : undefined} max={value.limits ? value.max : undefined}
        specialDates={value.specialDates} leadingIcon={value.leadingIcon || undefined} trailingIcon={value.trailingIcon} />
      <div className="demo-row"><Button type="submit" variant="ghost" size="sm">{t("Submit", "ارسال")}</Button></div><output aria-live="polite">{status}</output>
    </form></div></div></div>
    <ComponentAppearanceProvider size="sm" variant="outline"><div className="button-configuration datepicker-configuration">
      <section id="example-presets"><h2>{t("Example Presets", "نمونه‌های آماده")}</h2>
        <Choice label={t("Example Presets", "نمونه‌های آماده")} value={value.preset} onValueChange={preset => { onChange(applyDatePickerPreset(preset)); setStatus(""); }} options={datePickerPresets.map((preset, index) => ({ value: preset, label: fa ? names[index] : preset[0].toUpperCase() + preset.slice(1) }))} />
        <Button variant="ghost" onClick={() => { onChange(applyDatePickerPreset("standard")); setStatus(""); }}>{t("Reset", "بازنشانی")}</Button>
      </section>
      <section id="datepicker-appearance"><h2>{t("Appearance", "ظاهر")}</h2>
        <Choice label={t("Presentation","نمایش")} value={value.presentation} onValueChange={presentation=>update({presentation:presentation as DatePickerExample["presentation"]})} options={[{value:"field",label:t("Field","فیلد")},{value:"button",label:t("Button","دکمه")}]} />
        <Choice label={t("Size", "اندازه")} value={value.size} onValueChange={size => update({ size: size as DatePickerExample["size"] })} options={[{ value: "sm", label: t("Small", "کوچک") }, { value: "md", label: t("Medium", "متوسط") }, { value: "lg", label: t("Large", "بزرگ") }]} />
        <Choice label={t("Variant", "نوع نمایش")} value={value.variant} onValueChange={variant => update({ variant: variant as DatePickerExample["variant"] })} options={[{ value: "docked", label: t("Docked", "متصل") }, { value: "modal", label: t("Modal", "پنجره") }, { value: "fullscreen", label: t("Fullscreen", "تمام‌صفحه") }]} />
        <Choice label={t("Initial view", "نمای آغازین")} value={value.variant === "fullscreen" ? "day" : value.initialView} onValueChange={initialView => update({ initialView: initialView as DatePickerExample["initialView"] })} options={[{ value: "day", label: t("Day", "روز") }, { value: "month", label: t("Month", "ماه"), disabled: value.variant === "fullscreen" }, { value: "year", label: t("Year", "سال"), disabled: value.variant === "fullscreen" }]} />
        <Choice label={t("Calendar", "تقویم")} value={value.calendar} onValueChange={calendar => update({ calendar: calendar as DatePickerExample["calendar"] })} options={[{ value: "auto", label: t("Automatic", "خودکار") }, { value: "gregorian", label: t("Gregorian", "میلادی") }, { value: "persian", label: t("Persian", "شمسی") },{value:"buddhist",label:t("Buddhist","بودایی")},{value:"hebrew",label:t("Hebrew","عبری")},{value:"ethiopic",label:t("Ethiopic","اتیوپیایی")},{value:"hijri",label:t("Hijri (Umm al-Qura)","هجری قمری (ام‌القری)")}]} />
      </section>
      <section id="datepicker-content"><h2>{t("Content", "محتوا")}</h2>
        <Choice label={t("Date format", "قالب تاریخ")} value={["YYYY/MM/DD","YYYY-MM-DD","DD/MM/YYYY","MM/DD/YYYY","D MMMM YYYY"].includes(value.dateFormat || "YYYY/MM/DD") ? value.dateFormat || "YYYY/MM/DD" : "custom"} onValueChange={dateFormat => update({dateFormat:dateFormat === "custom" ? "D MMM YYYY" : dateFormat})} options={[{value:"YYYY/MM/DD",label:"YYYY/MM/DD"},{value:"YYYY-MM-DD",label:"ISO (YYYY-MM-DD)"},{value:"DD/MM/YYYY",label:"DD/MM/YYYY"},{value:"MM/DD/YYYY",label:"MM/DD/YYYY"},{value:"D MMMM YYYY",label:t("Named month","نام ماه")},{value:"custom",label:t("Custom","سفارشی")}]} />
        <div className="button-configuration-fields">
        {text("Label", "عنوان", "label")}{text("Accessible label", "نام دسترس‌پذیر", "ariaLabel")}{text("Date (ISO)", "تاریخ (ISO)", "value")}
        {value.selectionMode === "range" && text("Range end (ISO)", "پایان بازه (ISO)", "end")}
        {text("Placeholder", "متن راهنما", "placeholder")}{text("Supporting text", "متن کمکی", "supportingText")}{text("Form name", "نام فرم", "name")}{text("Locale tag", "شناسه زبان", "locale")}
        {text("Date format", "قالب تاریخ", "dateFormat")}
        <fieldset className="foundation-control-group"><legend>{t("Leading icon", "آیکون ابتدایی")}</legend><Suspense fallback={null}><IconPicker value={value.leadingIcon} onChange={leadingIcon => update({ leadingIcon })} fa={fa} /></Suspense></fieldset>
        <fieldset className="foundation-control-group"><legend>{t("Calendar action icon", "آیکون عملیات تقویم")}</legend><Suspense fallback={null}><IconPicker value={value.trailingIcon} onChange={trailingIcon => update({ trailingIcon })} fa={fa} /></Suspense></fieldset>
      </div>
        {value.specialDates.map((item, index) => {
          const patch = (next: Partial<typeof item>) => update({ specialDates: value.specialDates.map((date, at) => at === index ? { ...date, ...next } : date) });
          return <fieldset className="foundation-control-group" key={index}><legend>{t("Special date", "تاریخ ویژه")} {index + 1}</legend><div className="button-configuration-fields">
            <TextField label={t("Date (ISO)", "تاریخ (ISO)")} value={item.date} onChange={event => patch({ date: event.currentTarget.value })} />
            <TextField label={t("Tooltip", "راهنما")} value={item.tooltip} onChange={event => patch({ tooltip: event.currentTarget.value })} />
            <Switch label={t("Highlight date", "برجسته کردن تاریخ")} checked={item.highlight} onCheckedChange={highlight => patch({ highlight })} />
            <Switch label={t("Disable date", "غیرفعال کردن تاریخ")} checked={item.disabled} onCheckedChange={disabled => patch({ disabled })} />
            <Button variant="ghost" onClick={() => update({ specialDates: value.specialDates.filter((_, at) => at !== index) })}>{t("Remove date", "حذف تاریخ")}</Button>
          </div></fieldset>;
        })}
        <Button variant="ghost" onClick={() => update({ specialDates: [...value.specialDates, { date: value.value || "2026-09-12", highlight: true, disabled: false, tooltip: "" }] })}>{t("Add special date", "افزودن تاریخ ویژه")}</Button>
      </section>
      <section id="datepicker-behavior"><h2>{t("Behavior", "رفتار")}</h2><div className="button-behavior-switches"><Switch label={t("Allow text entry","ورود تاریخ با تایپ")} checked={value.allowInput!==false} onCheckedChange={allowInput=>update({allowInput})}/>
        <Switch label={t("Open on field click","باز کردن با کلیک فیلد")} checked={value.openOnFieldClick} onCheckedChange={openOnFieldClick=>update({openOnFieldClick})}/>
        <Choice label={t("Selection","انتخاب")} value={value.selectionMode} onValueChange={selectionMode=>update({selectionMode:selectionMode as DatePickerExample["selectionMode"],value:"",end:""})} options={[{value:"single",label:t("Single","تکی")},{value:"range",label:t("Range","بازه")},{value:"multiple",label:t("Multiple","چند تاریخ")}]} />
        <fieldset className="foundation-control-group"><legend>{t("Date shortcuts","میانبرهای تاریخ")}</legend>
          {datePickerShortcutOptions.map(option=><Switch key={option.id} label={fa?option.fa:option.label} checked={(value.shortcuts??[]).includes(option.id)} onCheckedChange={enabled=>update({shortcuts:enabled?[...(value.shortcuts??[]),option.id]:(value.shortcuts??[]).filter(id=>id!==option.id)})}/>)}
        </fieldset>
        <Switch label={t("Close on selection", "بستن پس از انتخاب")} checked={value.closeOnSelect} onCheckedChange={closeOnSelect => update({ closeOnSelect })} />
        <Switch label={t("Disabled", "غیرفعال")} checked={value.disabled} onCheckedChange={disabled => update({ disabled })} />
        <Switch label={t("Read only", "فقط‌خواندنی")} checked={value.readOnly} onCheckedChange={readOnly => update({ readOnly })} />
        <Switch label={t("Required", "الزامی")} checked={value.required} onCheckedChange={required => update({ required })} />
        <Switch label={t("Limit dates", "محدود کردن تاریخ")} checked={value.limits} onCheckedChange={limits => update({ limits })} />
      </div>{value.limits && <div className="button-configuration-fields">{text("Earliest date", "اولین تاریخ", "min")}{text("Latest date", "آخرین تاریخ", "max")}</div>}</section>
    </div></ComponentAppearanceProvider>
  </section>;
}
