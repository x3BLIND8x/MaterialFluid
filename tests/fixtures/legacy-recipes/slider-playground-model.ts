import {normalizeSliderSize} from "../../../src/kit/slider-types";
import type { SliderColor, SliderSize } from "../../../src/kit/slider-types";
export interface SliderExample {
  preset: string; reset: number; size: SliderSize; color: SliderColor;
  kind: "standard" | "centered" | "range"; orientation: "horizontal" | "vertical";
  label: string; labelPosition: "start" | "end"; icon: string; iconPosition: "start" | "end"; insetIcon: string; insetIconAtMin: string;
  min: number; max: number; value: number; secondValue: number; step: number;
  mode: "continuous" | "stepped"; ticks: boolean; tickLabels: boolean; showValue: boolean; snapToSteps: boolean;
  format: "number" | "percent" | "currency" | "decibels"; disabled: boolean; topToBottom: boolean;
}
export const sliderDefaults: SliderExample = {
  preset: "standard", reset: 0, size: "md", color: "primary", kind: "standard", orientation: "horizontal",
  label: "Volume", labelPosition: "start", icon: "", iconPosition: "start", insetIcon: "", insetIconAtMin: "",
  min: 0, max: 100, value: 40, secondValue: 80, step: 1, mode: "continuous", ticks: false, tickLabels: false, showValue: true, snapToSteps: true,
  format: "number", disabled: false, topToBottom: false,
};
export const sliderPresets = [
  ["standard", "Standard", "استاندارد"], ["volume", "Volume", "صدا"], ["centered", "Centered", "مرکزی"],
  ["range", "Range", "بازه"], ["stepped", "Stepped", "گام‌دار"], ["vertical", "Vertical", "عمودی"],
  ["disabled", "Disabled", "غیرفعال"], ["custom", "Custom", "سفارشی"],
] as const;
export function applySliderPreset(preset: string, current: SliderExample): SliderExample {
  if (preset === "custom") return { ...current, preset };
  const settings: Record<string, Partial<SliderExample>> = {
    volume: { insetIcon: "volume_up", insetIconAtMin: "volume_off", format: "percent" },
    centered: { kind: "centered", min: -50, max: 50, value: 15, label: "Balance", mode: "stepped", ticks: true, step: 5 },
    range: { kind: "range", value: 20, secondValue: 80, label: "Budget", mode: "stepped", step: 5, format: "currency" },
    stepped: { mode: "stepped", step: 10, ticks: true, tickLabels: true },
    vertical: { orientation: "vertical", insetIcon: "volume_up", insetIconAtMin: "volume_off" },
    disabled: { disabled: true },
  };
  return { ...sliderDefaults, ...settings[preset], preset, reset: current.reset + 1 };
}
export function localizeSlider(value: SliderExample, fa: boolean): SliderExample {
  const labels: Record<string, string> = { Volume: "صدا", Balance: "توازن", Budget: "بودجه" };
  return fa && value.preset !== "custom" ? { ...value, label: labels[value.label] ?? value.label } : value;
}
export function normalizeSliderExample(value: SliderExample): SliderExample {
  const min = Number.isFinite(value.min) ? value.min : 0, max = Math.max(min + 1, Number.isFinite(value.max) ? value.max : 100);
  const clamp = (number: number) => Math.min(max, Math.max(min, number));
  const high = clamp(value.secondValue), low = clamp(value.value);
  return { ...value,size:normalizeSliderSize(value.size),iconPosition:"start", min, max, step: Math.max(0, Number.isFinite(value.step) ? value.step : 1), value: value.kind === "range" ? Math.min(low, high) : low, secondValue: high };
}
export function sliderFormatter(format: SliderExample["format"]) {
  return format === "percent" ? (value: number) => `${value}%` : format === "currency" ? (value: number) => `$${value}` : format === "decibels" ? (value: number) => `${value} dB` : undefined;
}
export function sliderTickLabels(value: SliderExample, fa = false) {
  return value.tickLabels ? { [value.min]: fa ? "کم" : "Low", [(value.min + value.max) / 2]: fa ? "میانه" : "Mid", [value.max]: fa ? "زیاد" : "High" } : undefined;
}
const html = (value: string) => value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
export function sliderExampleCode(input: SliderExample, framework: "react" | "web", fa = false) {
  const value = normalizeSliderExample(input), json = JSON.stringify, range = value.kind === "range";
  const icons = !!(value.icon || value.insetIcon || value.insetIconAtMin);
  const register = icons ? "import {materialIcons} from 'materialfluid/icons';\nregisterMaterialIcons(materialIcons);\n" : "";
  const formatter = value.format === "number" ? "" : value.format === "percent" ? "value => `${value}%`" : value.format === "currency" ? "value => `$${value}`" : "value => `${value} dB`";
  const ticks = sliderTickLabels(value, fa);
  if (framework === "web") return `<!-- Load materialfluid/styles.css and materialfluid/fonts.css. -->
<mf-slider id="level" label="${html(value.label)}" name="level" value="${value.value}"${range ? ` range second-value="${value.secondValue}"` : ""}${value.kind === "centered" ? " centered" : ""} min="${value.min}" max="${value.max}" step="${value.step}" mode="${value.mode}" size="${value.size}" color="${value.color}" orientation="${value.orientation}" label-position="${value.labelPosition}"${value.icon ? ` icon="${html(value.icon)}" icon-position="${value.iconPosition}"` : ""}${value.insetIcon ? ` inset-icon="${html(value.insetIcon)}"` : ""}${value.insetIconAtMin ? ` inset-icon-at-min="${html(value.insetIconAtMin)}"` : ""}${value.ticks ? " ticks" : ""}${value.showValue ? " show-value" : ""}${value.disabled ? " disabled" : ""}${value.topToBottom ? " top-to-bottom" : ""}${!value.snapToSteps ? ' snap-to-steps="false"' : ""}${fa ? ' locale="fa" dir="rtl"' : ""}></mf-slider>
<script type="module">
import {defineMaterialFluidSlider} from 'materialfluid/elements';
${icons ? "import {registerMaterialIcons} from 'materialfluid';\n" : ""}${register}defineMaterialFluidSlider();
const slider = document.querySelector('#level');
${formatter ? `slider.valueFormatter = ${formatter};\n` : ""}${ticks ? `slider.tickLabels = ${json(ticks)};\n` : ""}slider.addEventListener('input', event => console.log(event.detail));
slider.addEventListener('change', event => console.log('Committed', event.detail));
</script>`;
  return `import {useState} from 'react';
import {Slider, MaterialFluidProvider${icons ? ", registerMaterialIcons" : ""}} from 'materialfluid';
import 'materialfluid/styles.css';
import 'materialfluid/fonts.css';
${register}export default function Example() {
 const [value, setValue] = useState(${value.value});
${range ? ` const [end, setEnd] = useState(${value.secondValue});\n` : ""} return <MaterialFluidProvider locale="${fa ? "fa" : "en"}">
  <Slider label={${json(value.label)}} name="level" value={value}${range ? " range secondValue={end}" : ""}${value.kind === "centered" ? " centered" : ""}
   min={${value.min}} max={${value.max}} step={${value.step}} mode="${value.mode}" size="${value.size}" color="${value.color}" orientation="${value.orientation}"
   labelPosition="${value.labelPosition}"${value.icon ? ` icon={${json(value.icon)}} iconPosition="${value.iconPosition}"` : ""}${value.insetIcon ? ` insetIcon={${json(value.insetIcon)}}` : ""}${value.insetIconAtMin ? ` insetIconAtMin={${json(value.insetIconAtMin)}}` : ""}
   ticks={${value.ticks}} showValue={${value.showValue}} snapToSteps={${value.snapToSteps}}${value.disabled ? " disabled" : ""}${value.topToBottom ? " topToBottom" : ""}${formatter ? ` valueFormatter={${formatter}}` : ""}${ticks ? ` tickLabels={${json(ticks)}}` : ""}
   onInput={event => { setValue(event.value);${range ? " if (event.secondValue !== null) setEnd(event.secondValue);" : ""} }}
   onChange={event => console.log('Committed', event.detail)} />
 </MaterialFluidProvider>;
}`;
}
