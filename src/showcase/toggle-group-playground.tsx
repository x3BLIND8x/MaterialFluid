import { lazy, Suspense, useEffect, useState } from "react";
import { Button, Switch, ToggleGroup } from "../kit/controls";
import { TextField } from "../kit/forms";
import { ComponentAppearanceProvider } from "../kit/appearance";
import { Choice } from "./foundations/frame";
import { loadIconChoices } from "./icon-picker";
import { materialIcons as coreIcons } from "../kit/icon-map";
import { applyToggleGroupPreset, toggleGroupDefaults, toggleGroupPresets, type ToggleGroupExample } from "./toggle-group-playground-model";
const IconPicker = lazy(() => import("./icon-picker").then(module => ({ default: module.IconPicker })));

export default function ToggleGroupPlayground({ value, onChange, fa }: { value: ToggleGroupExample; onChange: (value: ToggleGroupExample) => void; fa: boolean }) {
  const [status, setStatus] = useState("");
  const [iconsReady, setIconsReady] = useState(false);
  useEffect(() => {
    if (iconsReady || value.options.every(option => !option.icon || coreIcons[option.icon])) return;
    let live = true;
    void loadIconChoices().then(() => { if (live) setIconsReady(true); }).catch(() => { if (live) setStatus(fa ? "بارگیری آیکون‌ها ناموفق بود؛ انتخاب‌گر آیکون را باز کنید." : "Icons could not load. Open the icon picker to retry."); });
    return () => { live = false; };
  }, [value.options, iconsReady, fa]);
  const t = (en: string, per: string) => fa ? per : en;
  const update = (patch: Partial<ToggleGroupExample>) => onChange({ ...value, ...patch, preset: "custom" });
  const changeOption = (index: number, patch: Partial<ToggleGroupExample["options"][number]>) => update({ options: value.options.map((option, i) => i === index ? { ...option, ...patch } : option) });
  return <section id="examples"><div className="live-stage"><div className="showcase-canvas"><div className="demo-primary">
    <div className="demo-stack toggle-group-preview-stage">
    <form className="toggle-group-preview" onSubmit={event => { event.preventDefault(); setStatus(JSON.stringify(Object.fromEntries(new FormData(event.currentTarget)))); }}>
      <ToggleGroup {...value} onValueChange={selected => onChange({ ...value, value: selected })} />
      <Button type="submit" variant="ghost" size="sm">{t("Submit", "ارسال")}</Button>
      <output aria-live="polite">{status}</output>
    </form></div></div></div></div>
    <ComponentAppearanceProvider size="sm" variant="outline"><div className="button-configuration toggle-group-configuration">
      <section id="example-presets"><h2>{t("Example Presets", "نمونه‌های آماده")}</h2><Choice label={t("Example Presets", "نمونه‌های آماده")} value={value.preset} onValueChange={preset => onChange(applyToggleGroupPreset(preset))} options={toggleGroupPresets.map(preset => ({ value: preset, label: t(({ calendar: "Calendar", views: "Views", optional: "Optional", vertical: "Vertical", icons: "Icons", disabled: "Disabled" })[preset], ({ calendar: "تقویم", views: "نمایش", optional: "اختیاری", vertical: "عمودی", icons: "آیکون", disabled: "غیرفعال" })[preset]) }))} /><Button variant="ghost" onClick={() => onChange({ ...toggleGroupDefaults, options: toggleGroupDefaults.options.map(option => ({ ...option })) })}>{t("Reset", "بازنشانی")}</Button></section>
      <section id="toggle-group-appearance"><h2>{t("Appearance", "ظاهر")}</h2>
        <Choice label={t("Size", "اندازه")} value={value.size} onValueChange={size => update({ size: size as ToggleGroupExample["size"] })} options={[{ value: "sm", label: t("Small", "کوچک") }, { value: "md", label: t("Medium", "متوسط") }, { value: "lg", label: t("Large", "بزرگ") }]} />
        <Choice label={t("Orientation", "جهت")} value={value.orientation} onValueChange={orientation => update({ orientation: orientation as ToggleGroupExample["orientation"] })} options={[{ value: "horizontal", label: t("Horizontal", "افقی") }, { value: "vertical", label: t("Vertical", "عمودی") }]} />
        {value.orientation==="vertical"&&<Choice label={t("Alignment","تراز")} value={value.align??"left"} onValueChange={align=>update({align:align as ToggleGroupExample["align"]})} options={[{value:"left",label:t("Left","چپ")},{value:"center",label:t("Center","وسط")},{value:"right",label:t("Right","راست")}]} />}
        <Switch label={t("Equal widths", "عرض برابر")} checked={value.orientation === "vertical" || value.equalWidth} disabled={value.orientation === "vertical"} onCheckedChange={equalWidth => update({ equalWidth })} />
      </section>
      <section id="toggle-group-content"><h2>{t("Content", "محتوا")}</h2>
        <TextField label={t("Accessible group label", "نام دسترس‌پذیر گروه")} value={value.label} onChange={event => update({ label: event.target.value })} />
        <TextField label={t("Form name", "نام فرم")} value={value.name} onChange={event => update({ name: event.target.value })} />
        <Switch label={t("Icon only", "فقط آیکون")} checked={value.iconOnly} onCheckedChange={iconOnly => update({ iconOnly })} />
        {value.options.map((option, index) => <fieldset className="button-configuration-fields toggle-group-option-editor" key={index}><legend>{t("Option", "گزینه")} {index + 1}</legend>
          <TextField label={t("Label", "عنوان")} value={option.label} onChange={event => changeOption(index, { label: event.target.value })} />
          <TextField label={t("Value", "مقدار")} value={option.value} onChange={event => { const next = event.target.value; update({ options: value.options.map((item, i) => i === index ? { ...item, value: next } : item), value: value.value === option.value ? next : value.value }); }} />
          <Suspense fallback={null}><IconPicker value={option.icon} onChange={icon => changeOption(index, { icon })} fa={fa} /></Suspense>
          <Switch label={t("Disabled", "غیرفعال")} checked={option.disabled} onCheckedChange={disabled => changeOption(index, { disabled })} />
          <Button variant="ghost" disabled={value.options.length < 2} onClick={() => update({ options: value.options.filter((_, i) => i !== index), value: value.value === option.value ? "" : value.value })}>{t("Remove option", "حذف گزینه")}</Button>
        </fieldset>)}
        <Button onClick={() => { let id = value.options.length + 1; while (value.options.some(option => option.value === `option-${id}`)) id++; update({ options: [...value.options, { value: `option-${id}`, label: t("New option", "گزینه جدید"), icon: "", disabled: false }] }); }}>{t("Add option", "افزودن گزینه")}</Button>
      </section>
      <section id="toggle-group-behavior"><h2>{t("Behavior", "رفتار")}</h2>
        <Switch label={t("Required selection", "حفظ انتخاب")} checked={value.required} onCheckedChange={required => update({ required })} />
        <Switch label={t("Disabled", "غیرفعال")} checked={value.disabled} onCheckedChange={disabled => update({ disabled })} />
        <Choice label={t("Selected value", "مقدار انتخاب‌شده")} value={value.value} onValueChange={selected => update({ value: selected })} options={[{ value: "", label: t("None", "هیچ‌کدام") }, ...value.options]} />
        <Choice label={t("Default value", "مقدار پیش‌فرض")} value={value.defaultValue} onValueChange={defaultValue => update({ defaultValue })} options={[{ value: "", label: t("None", "هیچ‌کدام") }, ...value.options]} />
      </section>
    </div></ComponentAppearanceProvider>
  </section>;
}
