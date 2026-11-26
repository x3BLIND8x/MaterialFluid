import { lazy, Suspense, useEffect } from "react";
import { Slider, Button, Switch } from "../kit/controls";
import { TextField, NumberField } from "../kit/forms";
import { ComponentAppearanceProvider } from "../kit/appearance";
import { Choice } from "./foundations/frame";
import { loadIconChoices } from "./icon-picker";
import { sliderDefaults, sliderPresets, applySliderPreset, localizeSlider, normalizeSliderExample, sliderFormatter, sliderTickLabels, type SliderExample } from "./slider-playground-model";
const IconPicker = lazy(() => import("./icon-picker").then(module => ({ default: module.IconPicker })));
export default function SliderPlayground({ value: input, onChange, fa }: { value: SliderExample; onChange: (value: SliderExample) => void; fa: boolean }) {
  const value = localizeSlider(input, fa), t = (en: string, per: string) => fa ? per : en;
  const update = (patch: Partial<SliderExample>) => onChange(normalizeSliderExample({ ...input, ...patch, preset: "custom" }));
  useEffect(() => { if (value.icon || value.insetIcon || value.insetIconAtMin) void loadIconChoices().catch(() => {}); }, [value.icon, value.insetIcon, value.insetIconAtMin]);
  const options = (items: readonly (readonly [string, string, string])[]) => items.map(([value, en, per]) => ({ value, label: t(en, per) }));
  return <section id="examples" aria-label={t("Live examples", "نمونه‌های زنده")} className="slider-playground">
    <div className="live-stage"><div className="showcase-canvas"><div className="demo-primary slider-preview">
      <Slider key={value.reset} label={value.label} value={value.value} secondValue={value.secondValue} range={value.kind === "range"} centered={value.kind === "centered"}
        min={value.min} max={value.max} step={value.step} mode={value.mode} size={value.size} color={value.color}
        orientation={value.orientation} topToBottom={value.topToBottom} disabled={value.disabled} ticks={value.ticks} showValue={value.showValue} snapToSteps={value.snapToSteps}
        labelPosition={value.labelPosition} icon={value.icon} iconPosition={value.iconPosition} insetIcon={value.insetIcon} insetIconAtMin={value.insetIconAtMin}
        tickLabels={sliderTickLabels(value, fa)} valueFormatter={sliderFormatter(value.format)}
        onChange={event => onChange({ ...input, value: event.value, secondValue: event.secondValue ?? input.secondValue })} />
    </div></div></div>
    <ComponentAppearanceProvider size="sm" variant="outline"><div className="button-configuration slider-configuration">
      <section id="example-presets"><div className="section-heading"><h2>{t("Configuration", "پیکربندی")}</h2>
        <Button size="sm" variant="ghost" onClick={() => onChange({ ...sliderDefaults, reset: input.reset + 1 })}>{t("Reset example", "بازنشانی نمونه")}</Button></div>
        <Choice label={t("Example Presets", "نمونه‌های آماده")} value={value.preset} onValueChange={preset => onChange(applySliderPreset(preset, input))} options={options(sliderPresets)} />
      </section>
      <section id="slider-appearance"><h3>{t("Appearance", "ظاهر")}</h3><div className="button-configuration-fields">
        <Choice label={t("Size", "اندازه")} value={value.size} onValueChange={size => update({ size: size as SliderExample["size"] })} options={options([["md", "Medium", "متوسط"], ["lg", "Large", "بزرگ"], ["xl", "Extra large", "خیلی بزرگ"]])} />
        <Choice label={t("Color", "رنگ")} value={value.color} onValueChange={color => update({ color: color as SliderExample["color"] })} options={options([["primary", "Primary", "اصلی"], ["secondary", "Secondary", "ثانویه"], ["error", "Error", "خطا"]])} />
        <Choice label={t("Orientation", "جهت")} value={value.orientation} onValueChange={orientation => update({ orientation: orientation as SliderExample["orientation"] })} options={options([["horizontal", "Horizontal", "افقی"], ["vertical", "Vertical", "عمودی"]])} />
        <Switch label={t("Ticks", "نشانه‌های گام")} checked={value.mode === "stepped" && value.ticks} disabled={value.mode !== "stepped"} onCheckedChange={ticks => update({ ticks })} />
        <Switch label={t("Tick labels", "برچسب نشانه‌ها")} checked={value.mode === "stepped" && value.ticks && value.tickLabels} disabled={value.mode !== "stepped" || !value.ticks} onCheckedChange={tickLabels => update({ tickLabels })} />
        <Switch label={t("Show value", "نمایش مقدار")} checked={value.showValue} onCheckedChange={showValue => update({ showValue })} />
      </div></section>
      <section id="slider-content"><h3>{t("Content", "محتوا")}</h3><div className="button-configuration-fields">
        <TextField label={t("Label", "برچسب")} value={value.label} onChange={event => update({ label: event.target.value })} />
        <NumberField label={t("Value", "مقدار")} value={value.value} min={value.min} max={value.kind === "range" ? value.secondValue : value.max} step={value.step || 1} onChange={event => { if (event.target.value !== "") update({ value: Number(event.target.value) }); }} />
        {value.kind === "range" && <NumberField label={t("Range end", "انتهای بازه")} value={value.secondValue} min={value.value} max={value.max} step={value.step || 1} onChange={event => { if (event.target.value !== "") update({ secondValue: Number(event.target.value) }); }} />}
        <Choice label={t("Label position", "مکان برچسب")} value={value.labelPosition} onValueChange={labelPosition => update({ labelPosition: labelPosition as SliderExample["labelPosition"] })} options={options([["start", "Above", "بالا"], ["end", "Below", "پایین"]])} />
        <Choice label={t("Value format", "قالب مقدار")} value={value.format} onValueChange={format => update({ format: format as SliderExample["format"] })} options={options([["number", "Number", "عدد"], ["percent", "Percent", "درصد"], ["currency", "Currency", "ارز"], ["decibels", "Decibels", "دسی‌بل"]])} />
        <div><span>{t("Icon", "آیکون")}</span><Suspense fallback={null}><IconPicker value={value.icon} onChange={icon => update({ icon })} fa={fa} /></Suspense></div>
        <div><span>{t("Inset icon", "آیکون درون مسیر")}</span><Suspense fallback={null}><IconPicker value={value.insetIcon} onChange={insetIcon => update({ insetIcon })} fa={fa} /></Suspense></div>
        <div><span>{t("Icon at minimum", "آیکون در کمینه")}</span><Suspense fallback={null}><IconPicker value={value.insetIconAtMin} onChange={insetIconAtMin => update({ insetIconAtMin })} fa={fa} /></Suspense></div>
      </div></section>
      <section id="slider-behavior"><h3>{t("Behavior", "رفتار")}</h3><div className="button-configuration-fields">
        <Choice label={t("Kind", "نوع")} value={value.kind} onValueChange={kind => update({ kind: kind as SliderExample["kind"] })} options={options([["standard", "Standard", "استاندارد"], ["centered", "Centered", "مرکزی"], ["range", "Range", "بازه"]])} />
        <Choice label={t("Movement", "حرکت")} value={value.mode} onValueChange={mode => update({ mode: mode as SliderExample["mode"] })} options={options([["continuous", "Continuous", "پیوسته"], ["stepped", "Stepped", "گام‌دار"]])} />
        <Choice label={t("Step", "گام")} value={String(value.step)} onValueChange={step => update({ step: Number(step) })} options={[1, 5, 10].map(step => ({ value: String(step), label: String(step) }))} />
        <NumberField label={t("Minimum", "کمینه")} value={value.min} onChange={event => { if (event.target.value !== "") update({ min: Number(event.target.value) }); }} />
        <NumberField label={t("Maximum", "بیشینه")} value={value.max} onChange={event => { if (event.target.value !== "") update({ max: Number(event.target.value) }); }} />
        <Switch label={t("Snap to steps", "چسبیدن به گام‌ها")} checked={value.snapToSteps} onCheckedChange={snapToSteps => update({ snapToSteps })} />
        <Switch label={t("Top to bottom", "بالا به پایین")} checked={value.topToBottom} disabled={value.orientation !== "vertical"} onCheckedChange={topToBottom => update({ topToBottom })} />
        <Switch label={t("Disabled", "غیرفعال")} checked={value.disabled} onCheckedChange={disabled => update({ disabled })} />
      </div></section>
    </div></ComponentAppearanceProvider>
  </section>;
}
