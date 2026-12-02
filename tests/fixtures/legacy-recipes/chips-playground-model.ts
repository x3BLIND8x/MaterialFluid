import type { ChipConfig, ChipType, ChipsValue } from "../../../src/kit/chips-types";
export interface ChipsExample {
  preset: string;
  reset: number;
  type: ChipType;
  size: "sm" | "md" | "lg";
  set: "interests" | "people" | "actions" | "topics";
  label: string;
  selected: ChipsValue;
  multiple: boolean;
  required: boolean;
  disabled: boolean;
  vertical: boolean;
  align?: "left" | "center" | "right";
  scrollable: boolean;
  leading: string;
  trailing: string;
  avatar: boolean;
  trailingMenu: boolean;
  autoFlip:boolean;
  layer:"default"|"top";
  draggable: boolean;
}
export const chipsSets = {
  interests: [["design", "Design", "طراحی"], ["music", "Music", "موسیقی"], ["coding", "Coding", "برنامه‌نویسی"]],
  people: [["alex", "Alex Morgan", "علی رضایی"], ["sam", "Sam Taylor", "سارا محمدی"], ["lee", "Lee Chen", "رضا احمدی"]],
  topics: [["art","Art","هنر"],["books","Books","کتاب"],["cinema","Cinema","سینما"],["nature","Nature","طبیعت"],["science","Science","علم"],["travel","Travel","سفر"],["photography","Photography","عکاسی"],["technology","Technology","فناوری"]],
  actions: [["calendar", "Add to calendar", "افزودن به تقویم"], ["directions", "Get directions", "مسیریابی"], ["share", "Share location", "اشتراک‌گذاری مکان"]],
} as const;
export const chipsDefaults: ChipsExample = {
  preset: "filters", reset: 0, type: "filter", size: "md", set: "interests", label: "Interests", selected: [],
  multiple: true, required: false, disabled: false, vertical: false, scrollable: false,
  leading: "", trailing: "", avatar: false, trailingMenu: false, autoFlip:true,layer:"default", draggable: false,
};
export const chipsPresets = [
  ["filters", "Filters", "فیلترها"], ["assist", "Assist actions", "کنش‌های کمکی"],
  ["input", "Recipients", "گیرندگان"], ["suggestion", "Suggestions", "پیشنهادها"],
  ["single", "Single selection", "انتخاب تکی"], ["required", "Keep a selection", "حفظ یک انتخاب"],
  ["menu", "Trailing menu", "منوی انتهایی"], ["avatars", "Avatars", "نمایه‌ها"],
  ["vertical", "Vertical", "عمودی"], ["scrollable", "Scrollable", "پیمایش‌پذیر"],
  ["draggable", "Draggable", "کشیدنی"], ["disabled", "Disabled", "غیرفعال"], ["custom", "Custom", "سفارشی"],
] as const;
export function applyChipsPreset(preset: string, value: ChipsExample): ChipsExample {
  if (preset === "custom") return { ...value, preset };
  const patches: Record<string, Partial<ChipsExample>> = {
    assist: { type: "assist", set: "actions", label: "Actions", leading: "calendar_month" },
    input: { type: "input", set: "people", label: "Recipients" },
    suggestion: { type: "suggestion", label: "Suggestions" },
    single: { multiple: false, selected: "music" }, required: { selected: ["music"], required: true },
    menu: { trailingMenu: true }, avatars: { type: "input", set: "people", label: "Recipients", avatar: true },
    vertical: { vertical: true }, scrollable: { scrollable: true, set: "topics" }, draggable: { draggable: true }, disabled: { disabled: true },
  };
  return { ...chipsDefaults, ...patches[preset], preset, reset: value.reset + 1 };
}
export function localizeChips(value: ChipsExample, fa: boolean): ChipsExample {
  const labels: Record<string, string> = { Interests: "علاقه‌مندی‌ها", Actions: "کنش‌ها", Recipients: "گیرندگان", Suggestions: "پیشنهادها" };
  return fa && value.preset !== "custom" ? { ...value, label: labels[value.label] ?? value.label } : value;
}
export function chipsExampleItems(value: ChipsExample, fa = false): ChipConfig[] {
  return chipsSets[value.set].map(([token, en, per]) => ({
    value: token, label: fa ? per : en, type: value.type,autoFlip:value.autoFlip,layer:value.layer==="top"?"top" as const:undefined,
    leadingIcon: value.set === "actions" && value.type === "assist" ? (({calendar:"calendar_month",directions:"directions",share:"share"} as Record<string,string>)[token] ?? value.leading) : value.leading || undefined, trailingIcon: value.trailing || undefined, draggable: value.draggable,
  }));
}
const html = (value: string) => value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
export function chipsExampleCode(value: ChipsExample, framework: "react" | "web", fa = false) {
  const items = chipsExampleItems(value, fa), json = JSON.stringify;
  const selected = value.selected === null ? [] : Array.isArray(value.selected) ? value.selected : [value.selected];
  const iconRegistration = value.leading || value.trailing ? "import {materialIcons} from 'materialfluid/icons';\nregisterMaterialIcons(materialIcons);\n" : "";
  if (framework === "web") return `<!-- Load materialfluid/styles.css and materialfluid/fonts.css. -->
<mf-chips id="choices" label="${html(value.label)}" name="interest" selection="${value.multiple ? "multiple" : "single"}" size="${value.size}" align="${value.align??"left"}" value="${html(selected.join(","))}"${value.required ? " selection-required" : ""}${value.disabled ? " disabled" : ""}${value.vertical ? " vertical" : ""}${value.scrollable ? " scrollable" : ""}${fa ? ' locale="fa" dir="rtl"' : ""}>
${items.map(item => ` <mf-chip value="${item.value}" variant="${value.type}"${typeof item.leadingIcon === "string" && item.leadingIcon ? ` icon="${html(item.leadingIcon)}"` : ""}${value.trailing && value.type !== "suggestion" ? ` trailing-icon="${html(value.trailing)}"` : ""}${value.avatar && value.type === "input" ? ` avatar="${html(item.label!)}"` : ""}${value.trailingMenu && value.type === "filter" ? ` trailing-menu auto-flip="${value.autoFlip!==false}"${value.layer==="top"?' layer="top"':""}` : ""}${value.draggable ? ' draggable="true"' : ""}>${html(item.label!)}</mf-chip>`).join("\n")}
</mf-chips>
<script type="module">
import {defineMaterialFluidChips} from 'materialfluid/elements';
${iconRegistration ? `import {registerMaterialIcons} from 'materialfluid';\n${iconRegistration}` : ""}defineMaterialFluidChips();
document.querySelector('#choices').addEventListener('change',event=>console.log(event.detail.value));
${value.trailingMenu && value.type === "filter" ? `document.querySelectorAll('#choices > mf-chip').forEach(chip=>{
 chip.menuItems=[{id:'select',label:${json(fa ? "انتخاب " : "Select ")}+chip.label,onSelect:()=>{
  const group=document.querySelector('#choices');
  group.value=${value.multiple ? "[...new Set([...(Array.isArray(group.value)?group.value:[]),chip.value])]" : "chip.value"};
 }},{id:'clear',label:${json(fa ? "پاک کردن انتخاب" : "Clear selection")},onSelect:()=>{document.querySelector('#choices').value=${value.multiple ? "[]" : "null"};}}];
});\n` : ""}</script>`;
  return `import {useState} from 'react';
import {Chips,${value.avatar && value.type === "input" ? "Avatar," : ""}${iconRegistration ? "registerMaterialIcons," : ""}type ChipsValue,type ChipConfig} from 'materialfluid';
import 'materialfluid/styles.css';
import 'materialfluid/fonts.css';
${iconRegistration}export default function Example(){
 const [value,setValue]=useState<ChipsValue>(${json(value.selected)});
 const chips:ChipConfig[]=${json(items)};
${value.avatar && value.type === "input" ? " chips.forEach(chip=>{chip.avatar=<Avatar name={chip.label!} tabIndex={-1}/>;});\n" : ""}${value.trailingMenu && value.type === "filter" ? " chips.forEach(chip=>{chip.trailingMenu=true;chip.menuItems=[{id:'select',label:'Select '+chip.label,onSelect:()=>setValue("+ (value.multiple ? "previous=>[...new Set([...(Array.isArray(previous)?previous:[]),chip.value!])]" : "chip.value!") +")},{id:'clear',label:'Clear selection',onSelect:()=>setValue("+(value.multiple?"[]":"null")+")}];});\n" : ""}
 return <Chips label={${json(value.label)}} name="interest" chips={chips} size="${value.size}" selection="${value.multiple ? "multiple" : "single"}" value={value} onValueChange={setValue}${value.required ? " selectionRequired" : ""}${value.disabled ? " disabled" : ""}${value.vertical ? " vertical" : ""}${value.scrollable ? " scrollable" : ""}${fa ? ' dir="rtl"' : ""}/>;
}`;
}
