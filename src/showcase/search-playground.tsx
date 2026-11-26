import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Button, Switch } from "../kit/controls";
import { TextField } from "../kit/forms";
import { Search } from "../kit/search";
import type { SearchHandle, SearchTrailingItem } from "../kit/search-types";
import { ComponentAppearanceProvider } from "../kit/appearance";
import { Choice } from "./foundations/frame";
import { loadIconChoices } from "./icon-picker";
import { materialIcons as coreIcons } from "../kit/icon-map";
import { applySearchPreset, localizeSearch, searchDefaults, searchPresets, type SearchExample } from "./search-playground-model";
const IconPicker = lazy(() => import("./icon-picker").then(module => ({ default: module.IconPicker })));

export default function SearchPlayground({ value: input, onChange, fa }: { value: SearchExample; onChange: (value: SearchExample) => void; fa: boolean; onKindChange?: (kind: string) => void }) {
  const value = useMemo(() => localizeSearch(input, fa), [input, fa]);
  const ref = useRef<HTMLInputElement>(null), latest = useRef(input); latest.current = input;
  const [status, setStatus] = useState(""), [iconsReady, setIconsReady] = useState(false);
  const t = (en: string, per: string) => fa ? per : en;
  const update = (patch: Partial<SearchExample>) => onChange({ ...input, ...patch, preset: "custom" });
  const iconNames = [value.leadingIcon, value.trailingIcon, ...value.suggestions.map(item => item.icon)].join(",");
  useEffect(() => {
    if (iconsReady || iconNames.split(",").every(name => !name || coreIcons[name])) return;
    let live = true;
    void loadIconChoices().then(() => { if (live) setIconsReady(true); }).catch(() => { if (live) setStatus(fa ? "بارگیری آیکون‌ها ناموفق بود." : "Icons could not load. Open the icon picker to retry."); });
    return () => { live = false; };
  }, [iconNames, iconsReady, fa]);
  useEffect(() => {
    const api = ref.current as SearchHandle | null;
    if (value.state === "view") api?.expand(); else api?.collapse();
  }, [value.state]);
  const trailing = useMemo<SearchTrailingItem[]>(() => [
    ...(value.trailingIcon ? [{ id: "filters", type: "icon" as const, content: value.trailingIcon, ariaLabel: value.trailingLabel || t("Filters", "فیلترها"), onClick: () => setStatus(t("Filters requested", "درخواست فیلترها")) }] : []),
  ], [value.trailingIcon, value.trailingLabel, fa]);
  const stateChanged = (state: SearchExample["state"]) => {
    if (latest.current.state !== state) onChange({ ...latest.current, state });
  };
  const presetNames = ["معمولی", "تمام‌صفحه", "گروه‌بندی", "عملیات", "بدون پیشنهاد", "غیرفعال", "فرم"];
  const iconPicker = (label: string, name: string, change: (name: string) => void) => <fieldset className="foundation-control-group"><legend>{label}</legend><Suspense fallback={null}><IconPicker value={name} onChange={change} fa={fa} /></Suspense></fieldset>;
  return <section id="examples" aria-label={t("Live examples", "نمونه‌های زنده")}>
    <div className="live-stage"><div className="showcase-canvas"><div className="demo-primary">
      <form className="demo-stack search-preview" onSubmit={event => { event.preventDefault(); setStatus(String(new FormData(event.currentTarget).get(value.name) ?? "")); }}>
        <Search ref={ref} size={value.size} variant={value.variant} initialState={value.state} viewMode={value.viewMode} name={value.name}
          ariaLabel={value.placeholder || t("Search", "جستجو")} placeholder={value.placeholder} value={value.query}
          suggestions={value.suggestions} leadingIcon={value.leadingIcon || undefined} trailingItems={trailing}
          fullWidth={value.fullWidth} showClearButton={value.showClearButton} expandOnFocus={value.expandOnFocus} collapseOnBlur={value.collapseOnBlur} disabled={value.disabled}
          onValueChange={query => onChange({ ...latest.current, query })}
          onSubmit={event => setStatus(`${t("Submitted", "ارسال شد")}: ${event.value}`)} onSuggestionSelect={event => setStatus(`${t("Selected", "انتخاب شد")}: ${event.value}`)}
          onExpand={() => stateChanged("view")} onCollapse={() => stateChanged("bar")} />
        <output aria-live="polite">{status}</output>
      </form>
    </div></div></div>
    <ComponentAppearanceProvider size="sm" variant="outline"><div className="button-configuration search-configuration">
      <section id="example-presets"><h2>{t("Example Presets", "نمونه‌های آماده")}</h2>
        <Choice label={t("Example Presets", "نمونه‌های آماده")} value={value.preset} onValueChange={preset => { onChange(applySearchPreset(preset)); setStatus(""); }} options={searchPresets.map((preset, i) => ({ value: preset, label: fa ? presetNames[i] : preset[0].toUpperCase() + preset.slice(1) }))} />
        <Button variant="ghost" onClick={() => { onChange(applySearchPreset(searchDefaults.preset)); setStatus(""); }}>{t("Reset", "بازنشانی")}</Button>
      </section>
      <section id="search-appearance"><h2>{t("Appearance", "ظاهر")}</h2>
        <Choice label={t("Size", "اندازه")} value={value.size} onValueChange={size => update({ size: size as SearchExample["size"] })} options={[{ value: "sm", label: t("Small", "کوچک") }, { value: "md", label: t("Medium", "متوسط") }, { value: "lg", label: t("Large", "بزرگ") }]} />
        <Choice label={t("State", "حالت")} value={value.state} onValueChange={state => update({ state: state as SearchExample["state"] })} options={[{ value: "bar", label: t("Bar", "نوار") }, { value: "view", label: t("View", "نمایش") }]} />
        <Choice label={t("View mode", "نوع نمایش")} value={value.viewMode} onValueChange={viewMode => update({ viewMode: viewMode as SearchExample["viewMode"] })} options={[{ value: "docked", label: t("Docked", "متصل") }, { value: "fullscreen", label: t("Fullscreen", "تمام‌صفحه") }]} />
        <Switch label={t("Full width", "تمام‌عرض")} checked={value.fullWidth} onCheckedChange={fullWidth => update({ fullWidth })} />
      </section>
      <section id="search-content"><h2>{t("Content", "محتوا")}</h2><div className="button-configuration-fields">
        <TextField label={t("Placeholder", "متن راهنما")} value={value.placeholder} onChange={event => update({ placeholder: event.currentTarget.value })} />
        <TextField label={t("Query", "عبارت جستجو")} value={value.query} onChange={event => update({ query: event.currentTarget.value })} />
        <TextField label={t("Form name", "نام فرم")} value={value.name} onChange={event => update({ name: event.currentTarget.value })} />
        {iconPicker(t("Leading icon", "آیکون ابتدایی"), value.leadingIcon, leadingIcon => update({ leadingIcon }))}
        {iconPicker(t("Trailing icon", "آیکون انتهایی"), value.trailingIcon, trailingIcon => update({ trailingIcon }))}
        <TextField label={t("Trailing action label", "عنوان عملیات انتهایی")} value={value.trailingLabel} onChange={event => update({ trailingLabel: event.currentTarget.value })} />
      </div>
        {value.suggestions.map((item, index) => {
          const patch = (change: Partial<typeof item>) => update({ suggestions: value.suggestions.map((other, at) => at === index ? { ...other, ...change } : other) });
          return <fieldset className="foundation-control-group" key={index}><legend>{t("Suggestion", "پیشنهاد")} {index + 1}</legend><div className="button-configuration-fields">
            <TextField label={t("Text", "متن")} value={item.text} onChange={event => patch({ text: event.currentTarget.value })} />
            <TextField label={t("Value", "مقدار")} value={item.value} onChange={event => patch({ value: event.currentTarget.value })} />
            <TextField label={t("Supporting text", "متن کمکی")} value={item.supportingText} onChange={event => patch({ supportingText: event.currentTarget.value })} />
            <TextField label={t("Group", "گروه")} value={item.group} onChange={event => patch({ group: event.currentTarget.value })} />
            {iconPicker(t("Icon", "آیکون"), item.icon, icon => patch({ icon }))}
            <Button variant="ghost" onClick={() => update({ suggestions: value.suggestions.filter((_, at) => at !== index) })}>{t("Remove suggestion", "حذف پیشنهاد")}</Button>
          </div></fieldset>;
        })}
        <Button variant="ghost" onClick={() => update({ suggestions: [...value.suggestions, { text: t("New place", "مکان جدید"), value: `place-${value.suggestions.length + 1}`, supportingText: "", icon: "", group: "" }] })}>{t("Add suggestion", "افزودن پیشنهاد")}</Button>
      </section>
      <section id="search-behavior"><h2>{t("Behavior", "رفتار")}</h2><div className="button-behavior-switches">
        <Switch label={t("Clear button", "دکمه پاک کردن")} checked={value.showClearButton} onCheckedChange={showClearButton => update({ showClearButton })} />
        <Switch label={t("Expand on focus", "باز شدن هنگام فوکوس")} checked={value.expandOnFocus} onCheckedChange={expandOnFocus => update({ expandOnFocus })} />
        <Switch label={t("Collapse on blur", "بسته شدن با خروج فوکوس")} checked={value.collapseOnBlur} onCheckedChange={collapseOnBlur => update({ collapseOnBlur })} />
        <Switch label={t("Disabled", "غیرفعال")} checked={value.disabled} onCheckedChange={disabled => update({ disabled, state: disabled ? "bar" : value.state })} />
      </div></section>
    </div></ComponentAppearanceProvider>
  </section>;
}
