import { lazy, Suspense, useState } from "react";
import { Button, Switch } from "../kit/controls";
import { Select, TextField } from "../kit/forms";
import { ComponentAppearanceProvider } from "../kit/appearance";
import { Choice } from "./foundations/frame";
import { applySelectPreset, localizeSelect, selectPresets, type SelectExample, type SelectExampleOption } from "./select-playground-model";
const IconPicker = lazy(() => import("./icon-picker").then(module => ({ default: module.IconPicker })));

export default function SelectPlayground({ value, onChange, fa }: { value: SelectExample; onChange: (value: SelectExample) => void; fa: boolean }) {
  const [status, setStatus] = useState("");
  const t = (en: string, per: string) => fa ? per : en;
  const update = (patch: Partial<SelectExample>) => onChange({ ...value, ...patch, preset: "custom" });
  const editOptions = (options: SelectExampleOption[], change: (options: SelectExampleOption[]) => void): React.ReactNode => options.map((option, index) => {
    const edit = (patch: Partial<SelectExampleOption>) => change(options.map((item, i) => i === index ? { ...item, ...patch } : item));
    return <fieldset className="button-configuration-fields" key={index}><legend>{t("Option", "گزینه")} {index + 1}</legend>
      <TextField label={t("Label", "عنوان")} value={option.text} onChange={event => edit({ text: event.target.value })} />
      <TextField label={t("Value", "مقدار")} value={option.id} onChange={event => edit({ id: event.target.value })} />
      <Suspense fallback={null}><IconPicker value={option.icon ?? ""} onChange={icon => edit({ icon })} fa={fa} /></Suspense>
      <Switch label={t("Disabled option", "گزینه غیرفعال")} checked={!!option.disabled} onCheckedChange={disabled => edit({ disabled })} />
      {option.submenu && editOptions(option.submenu, submenu => edit({ submenu }))}
      <Button variant="ghost" onClick={() => change(options.filter((_, i) => i !== index))}>{t("Remove option", "حذف گزینه")}</Button>
    </fieldset>;
  });
  return <section id="examples"><div className="live-stage"><div className="showcase-canvas"><div className="demo-primary"><form className="demo-stack select-preview" onSubmit={event => { event.preventDefault(); setStatus(JSON.stringify(Object.fromEntries(new FormData(event.currentTarget)))); }}>
    <Select {...localizeSelect(value, fa)} layer={value.layer === "top" ? "top" : undefined} menu={{ maxHeight: value.maxHeight, autoFlip: value.autoFlip }} onValueChange={selected => update({ value: selected })} />
    <Button type="submit" variant="ghost" size="sm">{t("Submit", "ارسال")}</Button><output aria-live="polite">{status}</output>
  </form></div></div></div>
  <ComponentAppearanceProvider size="sm" variant="outline"><div className="button-configuration select-configuration">
    <section id="example-presets"><h2>{t("Example Presets", "نمونه‌های آماده")}</h2><Choice label={t("Example Presets", "نمونه‌های آماده")} value={value.preset} onValueChange={preset => onChange(applySelectPreset(preset))} options={selectPresets.map(preset => ({ value: preset, label: t(({ standard: "Standard", icons: "Icons", nested: "Nested", long: "Long list", disabled: "Disabled", error: "Error", required: "Required", empty: "Empty" })[preset], ({ standard: "استاندارد", icons: "آیکون‌ها", nested: "تودرتو", long: "فهرست بلند", disabled: "غیرفعال", error: "خطا", required: "ضروری", empty: "خالی" })[preset]) }))} /><Button variant="ghost" onClick={() => onChange(applySelectPreset("standard"))}>{t("Reset", "بازنشانی")}</Button></section>
    <section id="select-appearance"><h2>{t("Appearance", "ظاهر")}</h2><Choice label={t("Size", "اندازه")} value={value.size} onValueChange={size => update({ size: size as SelectExample["size"] })} options={[{ value: "sm", label: t("Small", "کوچک") }, { value: "md", label: t("Medium", "متوسط") }, { value: "lg", label: t("Large", "بزرگ") }]} /></section>
    <section id="select-content"><h2>{t("Content", "محتوا")}</h2>
      {([ ["label", "Label", "عنوان"], ["placeholder", "Placeholder", "راهنمای ورودی"], ["supportingText", "Supporting text", "متن راهنما"], ["name", "Form name", "نام فرم"] ] as const).map(([key, en, per]) => <TextField key={key} label={t(en, per)} value={value[key]} onChange={event => update({ [key]: event.target.value })} />)}
      <Suspense fallback={null}><IconPicker value={value.leadingIcon} onChange={leadingIcon => update({ leadingIcon })} fa={fa} /></Suspense>
      {editOptions(value.options, options => update({ options }))}
      <Button onClick={() => { let index = value.options.length + 1; while (value.options.some(option => option.id === `option-${index}`)) index++; update({ options: [...value.options, { id: `option-${index}`, text: t("New option", "گزینه جدید") }] }); }}>{t("Add option", "افزودن گزینه")}</Button>
    </section>
    <section id="select-behavior"><h2>{t("Behavior", "رفتار")}</h2>
      <Switch label={t("Required", "ضروری")} checked={value.required} onCheckedChange={required => update({ required })} /><Switch label={t("Disabled", "غیرفعال")} checked={value.disabled} onCheckedChange={disabled => update({ disabled })} /><Switch label={t("Error", "خطا")} checked={value.error} onCheckedChange={error => update({ error })} />
      <Switch label={t("Top layer", "لایه بالایی")} checked={value.layer === "top"} onCheckedChange={top => update({ layer: top ? "top" : "default" })} />
      <Switch label={t("Automatic placement", "جانمایی خودکار")} checked={value.autoFlip} onCheckedChange={autoFlip => update({ autoFlip })} />
      <Choice label={t("Placement", "محل نمایش")} value={value.placement} onValueChange={placement => update({ placement: placement as SelectExample["placement"] })} options={["bottom-start", "top-start", "bottom-end"].map(placement => ({ value: placement, label: placement }))} />
      <TextField label={t("Maximum menu height", "بیشترین ارتفاع فهرست")} value={value.maxHeight} onChange={event => update({ maxHeight: event.target.value })} />
      <Button variant="ghost" onClick={() => update({ value: "" })}>{t("Clear selection", "پاک کردن انتخاب")}</Button>
    </section>
  </div></ComponentAppearanceProvider></section>;
}
