import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Button, Switch } from "../kit/controls";
import type { CountryCode } from "../kit/field-validation";
import { TextField, NumberField } from "../kit/forms";
import { ComponentAppearanceProvider } from "../kit/appearance";
import { materialIcons as coreIcons } from "../kit/icon-map";
import { Choice } from "./foundations/frame";
import { loadIconChoices } from "./icon-picker";
import { applyTextFieldPreset, localizeTextField, textFieldDefaults, textFieldPresets, textFieldTypes, type TextFieldExample } from "./text-field-playground-model";
const IconPicker = lazy(() => import("./icon-picker").then(module => ({ default: module.IconPicker })));

export default function TextFieldPlayground({ value: input, onChange, fa }: { value: TextFieldExample; onChange: (value: TextFieldExample) => void; fa: boolean; onKindChange?: (kind: string) => void }) {
  const value = useMemo(() => localizeTextField(input, fa), [input, fa]);
  const live = useRef(input); live.current = input;
  const resetValue = useRef(input.value);
  const [status, setStatus] = useState(""), [iconsReady, setIconsReady] = useState(false);
  const t = (en: string, per: string) => fa ? per : en;
  const update = (patch: Partial<TextFieldExample>) => { live.current = { ...live.current, ...patch, preset: "custom" }; onChange(live.current); };
  useEffect(() => {
    if (iconsReady || [value.leadingIcon, value.trailingIcon].every(name => !name || coreIcons[name])) return;
    let live = true;
    void loadIconChoices().then(() => { if (live) setIconsReady(true); }).catch(() => { if (live) setStatus(fa ? "بارگیری آیکون‌ها ناموفق بود؛ انتخاب‌گر آیکون را باز کنید." : "Icons could not load. Open the icon picker to retry."); });
    return () => { live = false; };
  }, [value.leadingIcon, value.trailingIcon, iconsReady, fa]);
  const presetsFa = ["معمولی", "ایمیل", "گذرواژه", "مبلغ", "تلفن", "وب‌سایت", "جستجو", "چندخطی", "شمارنده", "خطا", "فقط‌خواندنی", "غیرفعال", "الزامی", "پنهان"];
  const previewProps = {
    label: value.label, ariaLabel: value.ariaLabel || (!value.label ? t("Text field", "فیلد متن") : undefined),
    name: value.name, value: value.value, placeholder: value.placeholder, size: value.size,
    prefixText: value.prefixText, suffixText: value.suffixText, supportingText: value.supportingText,
    leadingIcon: value.leadingIcon || undefined, trailingIcon: value.trailingIcon || undefined, trailingIconLabel: value.trailingIconLabel || undefined,
    maxLength: value.maxLength > 0 ? value.maxLength : undefined,
    ...(value.type === "number" ? { min: value.min || undefined, max: value.max || undefined } : {}),
    required: value.required, disabled: value.disabled, readOnly: value.readOnly, error: value.error, noAsterisk: value.noAsterisk,
    onTrailingClick: () => { update({ value: "" }); setStatus(t("Text cleared", "متن پاک شد")); },
  };
  return <section id="examples" aria-label={t("Live examples", "نمونه‌های زنده")}>
    <div className="live-stage"><div className="showcase-canvas"><div className="demo-primary">
      <form className="demo-stack text-field-preview" onSubmit={event => { event.preventDefault(); setStatus(`${t("Submitted", "ارسال شد")}: ${String(new FormData(event.currentTarget).get(value.name) ?? "")}`); }}
        onReset={() => { update({ value: resetValue.current }); setStatus(t("Form reset", "فرم بازنشانی شد")); }}>
        {value.type === "multiline" ? <TextField multiline {...previewProps} onChange={event => update({ value: event.currentTarget.value })} /> : <TextField {...previewProps} validate={value.validate} countrySelect={value.countrySelect} country={value.country as CountryCode} onCountryChange={country => update({ country })} type={value.type} onChange={event => update({ value: event.currentTarget.value })} />}
        <div className="demo-row"><Button type="submit" variant="ghost" size="sm">{t("Submit", "ارسال")}</Button><Button type="reset" variant="ghost" size="sm">{t("Reset form", "بازنشانی فرم")}</Button></div>
        <output aria-live="polite">{status}</output>
      </form>
    </div></div></div>
    <ComponentAppearanceProvider size="sm" variant="outline"><div className="button-configuration text-field-configuration">
      <section id="example-presets"><h2>{t("Example Presets", "نمونه‌های آماده")}</h2>
        <Choice label={t("Example Presets", "نمونه‌های آماده")} value={value.preset} onValueChange={preset => { const next = applyTextFieldPreset(preset); resetValue.current = next.value; onChange(next); setStatus(""); }} options={textFieldPresets.map((preset, i) => ({ value: preset, label: fa ? presetsFa[i] : preset[0].toUpperCase() + preset.slice(1) }))} />
        <Button variant="ghost" onClick={() => { resetValue.current = textFieldDefaults.value; onChange({ ...textFieldDefaults }); setStatus(""); }}>{t("Reset", "بازنشانی")}</Button>
      </section>
      <section id="text-field-appearance"><h2>{t("Appearance", "ظاهر")}</h2>
        <Choice label={t("Size", "اندازه")} value={value.size} onValueChange={size => update({ size: size as TextFieldExample["size"] })} options={[{ value: "sm", label: t("Small", "کوچک") }, { value: "md", label: t("Medium", "متوسط") }, { value: "lg", label: t("Large", "بزرگ") }]} />
      </section>
      <section id="text-field-content"><h2>{t("Content", "محتوا")}</h2>
        <Choice label={t("Input type", "نوع ورودی")} value={value.type} onValueChange={type => update({ type: type as TextFieldExample["type"] })} options={textFieldTypes.map(type => ({ value: type, label: type }))} />
        <div className="button-configuration-fields">
          <TextField label={t("Label", "عنوان")} value={value.label} onChange={event => update({ label: event.currentTarget.value })} />
          <TextField label={t("Accessible label", "نام دسترس‌پذیر")} value={value.ariaLabel} onChange={event => update({ ariaLabel: event.currentTarget.value })} />
          {value.type === "multiline" ? <TextField multiline label={t("Value", "مقدار")} value={value.value} onChange={event => update({ value: event.currentTarget.value })} /> : <TextField label={t("Value", "مقدار")} value={value.value} onChange={event => update({ value: event.currentTarget.value })} />}
          <TextField label={t("Placeholder", "متن راهنما")} value={value.placeholder} onChange={event => update({ placeholder: event.currentTarget.value })} />
          <TextField label={t("Prefix", "پیشوند")} value={value.prefixText} onChange={event => update({ prefixText: event.currentTarget.value })} />
          <TextField label={t("Suffix", "پسوند")} value={value.suffixText} onChange={event => update({ suffixText: event.currentTarget.value })} />
          <TextField label={t("Supporting text", "متن کمکی")} value={value.supportingText} onChange={event => update({ supportingText: event.currentTarget.value })} />
          <TextField label={t("Form name", "نام فرم")} value={value.name} onChange={event => update({ name: event.currentTarget.value })} />
          {value.type === "number" && <>
            <NumberField label={t("Minimum number", "کمترین عدد")} step="any" value={value.min ?? ""} placeholder={t("No minimum", "بدون کمینه")} onChange={event => { const min = event.currentTarget.value; update({ min, ...(min !== "" && value.max && Number(min) > Number(value.max) ? { max: min } : {}) }); }} />
            <NumberField label={t("Maximum number", "بیشترین عدد")} step="any" value={value.max ?? ""} placeholder={t("No maximum", "بدون بیشینه")} onChange={event => { const max = event.currentTarget.value; update({ max, ...(max !== "" && value.min && Number(max) < Number(value.min) ? { min: max } : {}) }); }} />
          </>}
          <NumberField label={t("Maximum length", "بیشترین طول")} min={0} step={1} value={value.maxLength} onChange={event => update({ maxLength: Math.max(0, Math.floor(Number(event.currentTarget.value) || 0)) })} />
          <TextField label={t("Trailing icon label", "عنوان آیکون انتهایی")} value={value.trailingIconLabel} onChange={event => update({ trailingIconLabel: event.currentTarget.value })} />
          <fieldset className="foundation-control-group"><legend>{t("Leading icon", "آیکون ابتدایی")}</legend><Suspense fallback={null}><IconPicker value={value.leadingIcon} onChange={leadingIcon => update({ leadingIcon })} fa={fa} /></Suspense></fieldset>
          <fieldset className="foundation-control-group"><legend>{t("Trailing icon", "آیکون انتهایی")}</legend><Suspense fallback={null}><IconPicker value={value.trailingIcon} onChange={trailingIcon => update({ trailingIcon })} fa={fa} /></Suspense></fieldset>
        </div>
      </section>
      <section id="text-field-behavior"><h2>{t("Behavior", "رفتار")}</h2><div className="button-behavior-switches">
        <Switch label={t("Error", "خطا")} checked={value.error} onCheckedChange={error => update({ error })} />
        <Switch label={t("Validate input", "اعتبارسنجی ورودی")} checked={value.validate} onCheckedChange={validate => update({ validate })} />
        {value.type === "tel" && <Switch label={t("Country code selector", "انتخاب کد کشور")} checked={value.countrySelect} onCheckedChange={countrySelect => update({ countrySelect })} />}
        <Switch label={t("Required", "الزامی")} checked={value.required} onCheckedChange={required => update({ required })} />
        <Switch label={t("Read only", "فقط‌خواندنی")} checked={value.readOnly} onCheckedChange={readOnly => update({ readOnly })} />
        <Switch label={t("Disabled", "غیرفعال")} checked={value.disabled} onCheckedChange={disabled => update({ disabled })} />
        <Switch label={t("Hide required asterisk", "پنهان کردن ستاره الزام")} checked={value.noAsterisk} onCheckedChange={noAsterisk => update({ noAsterisk })} />
      </div></section>
    </div></ComponentAppearanceProvider>
  </section>;
}
