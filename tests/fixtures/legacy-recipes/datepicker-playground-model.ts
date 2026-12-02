import type {DatePickerShortcut} from "../../../src/kit/datepicker-shortcuts";
import type {CalendarSystem} from "../../../src/kit/calendar-engine";
import type { DatePickerSelectionMode, DatePickerVariant, DatePickerView } from "../../../src/kit/datepicker-values";
export interface DatePickerExample {
  shortcuts?: DatePickerShortcut[];
  preset: string; presentation:"field"|"button"; openOnFieldClick:boolean; size: "sm" | "md" | "lg"; variant: DatePickerVariant; initialView: DatePickerView; calendar: "auto" | CalendarSystem;
  selectionMode: DatePickerSelectionMode; value: string; end: string; label: string; ariaLabel: string; placeholder: string; dateFormat: string; locale: string;
  name: string; supportingText: string; leadingIcon: string; trailingIcon: string;
  allowInput?:boolean; closeOnSelect: boolean; disabled: boolean; readOnly: boolean; required: boolean; limits: boolean; min: string; max: string;
  specialDates: { date: string; highlight: boolean; disabled: boolean; tooltip: string }[];
}
export const datePickerDefaults: DatePickerExample = {
  shortcuts:[], preset: "standard", presentation:"field", openOnFieldClick:false, size: "md", variant: "docked", initialView: "day", calendar: "auto", selectionMode: "single", value: "2026-09-10", end: "2026-09-15",
  label: "Departure", ariaLabel: "", placeholder: "", dateFormat: "YYYY/MM/DD", allowInput:true, locale: "", name: "departure", supportingText: "", leadingIcon: "", trailingIcon: "calendar_month",
  closeOnSelect: false, disabled: false, readOnly: false, required: false, limits: false, min: "2026-09-01", max: "2026-11-30", specialDates: [],
};
export const datePickerPresets = ["standard", "modal", "fullscreen", "range", "multiple", "limited", "special", "readonly", "disabled", "required"] as const;
export function applyDatePickerPreset(preset: string): DatePickerExample {
  const changes: Record<string, Partial<DatePickerExample>> = {
    modal: { variant: "modal" }, fullscreen: { variant: "fullscreen", limits: true },
    multiple:{selectionMode:"multiple",value:"2026-09-10,2026-09-15",label:"Dates"},
    range: { variant: "fullscreen", selectionMode: "range", label: "Stay", name: "stay", limits: true }, limited: { limits: true, supportingText: "Choose a date within the allowed period" },
    special: { specialDates: [{ date: "2026-09-12", highlight: true, disabled: false, tooltip: "Event" }, { date: "2026-09-14", highlight: false, disabled: true, tooltip: "Unavailable" }] },
    readonly: { readOnly: true }, disabled: { disabled: true }, required: { required: true, value: "", supportingText: "A date is required" },
  };
  const value = { ...datePickerDefaults, ...changes[preset], preset };
  return { ...value, specialDates: value.specialDates.map(date => ({ ...date })) };
}
export function localizeDatePicker(v: DatePickerExample, fa: boolean): DatePickerExample {
  if (!fa) return v;
  const words: Record<string, string> = { Departure: "تاریخ حرکت", Stay: "اقامت", "Choose a date within the allowed period": "تاریخی در بازه مجاز انتخاب کنید", "A date is required": "انتخاب تاریخ الزامی است", Event: "رویداد", Unavailable: "در دسترس نیست" };
  return { ...v, label: words[v.label] ?? v.label, supportingText: words[v.supportingText] ?? v.supportingText, specialDates: v.specialDates.map(date => ({ ...date, tooltip: words[date.tooltip] ?? date.tooltip })) };
}
const html = (text: string) => text.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
export const datePickerIso = (v: DatePickerExample) => v.value ? v.selectionMode === "range" ? `${v.value}/${v.end || v.value}` : v.value : "";
export function datePickerExampleCode(v: DatePickerExample, framework: "react" | "web", fa = false) {
  const icons = !!(v.leadingIcon || v.trailingIcon && v.trailingIcon !== "calendar_month"), initial = datePickerIso(v);
  const setup = icons ? 'import { materialIcons } from "materialfluid/icons";\nregisterMaterialIcons(materialIcons);\n' : "";
  if (framework === "web") {
    const attributes = [["shortcuts",(v.shortcuts??[]).join(",")],["presentation",v.presentation],["label", v.label], ["aria-label", v.ariaLabel], ["value", initial], ["name", v.name], ["size", v.size], ["variant", v.variant], ["initial-view", v.initialView], ["selection-mode", v.selectionMode], ["calendar", v.calendar === "auto" ? "" : v.calendar], ["locale", v.locale || (fa ? "fa-IR" : "")], ["date-format", v.dateFormat], ["placeholder", v.placeholder], ["supporting-text", v.supportingText], ["leading-icon", v.leadingIcon], ["trailing-icon", v.trailingIcon], ...(v.limits ? [["min", v.min], ["max", v.max]] : []), ...(v.specialDates.length ? [["special-dates", JSON.stringify(v.specialDates)]] : [])].filter(([name, value]) => value || name === "trailing-icon").map(([name, value]) => `${name}="${html(value)}"`).join("\n  ");
    const flags = [[v.openOnFieldClick,"open-on-field-click"],[v.allowInput===false,"no-input"],[v.disabled, "disabled"], [v.readOnly, "readonly"], [v.required, "required"], [v.closeOnSelect, "close-on-select"]].filter(([enabled]) => enabled).map(([, name]) => ` ${name}`).join("");
    return `<script type="module">\nimport { defineMaterialFluidDatePicker } from "materialfluid/elements";\n${icons ? 'import { registerMaterialIcons } from "materialfluid";\n' : ""}import "materialfluid/styles.css";\n${setup}defineMaterialFluidDatePicker();\n</script>\n<form id="date-form">\n<mf-datepicker id="example-date"\n  ${attributes}${flags}></mf-datepicker>\n<output id="date-result" aria-live="polite"></output>\n</form>\n<script type="module">\nconst picker = document.querySelector("#example-date");\npicker.addEventListener("change", event => { document.querySelector("#date-result").textContent = event.detail.value; });\ndocument.querySelector("#date-form").addEventListener("submit", event => event.preventDefault());\n</script>`;
  }
  const props = [["presentation",v.presentation],["label", v.label], ["ariaLabel", v.ariaLabel], ["name", v.name], ["dateFormat", v.dateFormat], ["placeholder", v.placeholder], ["supportingText", v.supportingText], ["locale", v.locale], ["calendar", v.calendar === "auto" ? "" : v.calendar], ["leadingIcon", v.leadingIcon], ["trailingIcon", v.trailingIcon], ...(v.limits ? [["min", v.min], ["max", v.max]] : [])].filter(([name, value]) => value || name === "trailingIcon").map(([name, value]) => `${name}={${JSON.stringify(value)}}`).join("\n        ");
  return `import { useState } from "react";\nimport { DatePicker, MaterialFluidProvider${icons ? ", registerMaterialIcons" : ""} } from "materialfluid";\nimport "materialfluid/styles.css";\n${setup}\nexport default function Example() {\n  const [value, setValue] = useState<string | undefined>(${JSON.stringify(initial)});\n  const [status, setStatus] = useState("");\n  return <MaterialFluidProvider${fa ? ' locale="fa"' : ""}>\n    <form onSubmit={event => event.preventDefault()}>\n      <DatePicker ${props}\n        shortcuts={${JSON.stringify(v.shortcuts??[])}} openOnFieldClick={${v.openOnFieldClick}} size="${v.size}" variant="${v.variant}" initialView="${v.initialView}" selectionMode="${v.selectionMode}"\n        value={value} onValueChange={setValue} onChange={event => setStatus(event.iso)}\n        disabled={${v.disabled}} readOnly={${v.readOnly}} allowInput={${v.allowInput!==false}} required={${v.required}} closeOnSelect={${v.closeOnSelect}}${v.specialDates.length ? `\n        specialDates={${JSON.stringify(v.specialDates)}}` : ""} />\n      <output aria-live="polite">{status}</output>\n    </form>\n  </MaterialFluidProvider>;\n}`;
}
