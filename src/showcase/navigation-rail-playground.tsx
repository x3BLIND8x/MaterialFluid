import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { NavigationRail } from "../kit/navigation-rail";
import { ExtendedFAB } from "../kit/extended-fab";
import { Button, Switch } from "../kit/controls";
import { TextField, NumberField } from "../kit/forms";
import { Choice } from "./foundations/frame";
import { loadIconChoices } from "./icon-picker";
import { materialIcons as coreIcons } from "../kit/icon-map";
import { applyRailPreset, localizeRail, railItems, railPresets, type RailExample, type RailExampleItem } from "./navigation-rail-playground-model";
const IconPicker = lazy(() => import("./icon-picker").then(module => ({ default: module.IconPicker })));
export default function NavigationRailPlayground({ value: input, onChange, fa }: { value: RailExample; onChange: (value: RailExample) => void; fa: boolean }) {
  const value = useMemo(() => localizeRail(input, fa), [input, fa]), latest = useRef(input); latest.current = input;
  const t = (en: string, per: string) => fa ? per : en, update = (patch: Partial<RailExample>) => onChange({ ...latest.current, ...patch, preset: "custom" });
  const [status, setStatus] = useState(""), [iconsReady, setIconsReady] = useState(false);
  useEffect(() => {
    if (iconsReady || [value.expandIcon, value.collapseIcon, ...value.items.flatMap(item => [item.icon, item.selectedIcon])].every(name => !name || coreIcons[name])) return;
    let live = true; void loadIconChoices().then(() => { if (live) setIconsReady(true); }).catch(() => { if (live) setStatus(t("Icons could not load.", "بارگیری آیکون ناموفق بود.")); }); return () => { live = false; };
  }, [value.expandIcon, value.collapseIcon, value.items, iconsReady, fa]);
  const updateItem = (index: number, patch: Partial<RailExampleItem>) => update({ items: input.items.map((item, i) => i === index ? { ...item, ...patch } : item) });
  const icon = (label: string, selected: string, change: (name: string) => void) => <fieldset className="foundation-control-group"><legend>{label}</legend><Suspense fallback={null}><IconPicker value={selected} onChange={change} fa={fa} /></Suspense></fieldset>;
  const presets: Record<string, [string, string]> = { standard: ["Standard", "استاندارد"], expanded: ["Expanded", "گسترده"], modal: ["Modal", "پنجره"], hidden: ["Hidden collapsed", "بستهٔ پنهان"], badges: ["Badges", "نشان‌ها"], header: ["Header action", "اقدام سربرگ"], links: ["Links", "پیوندها"], disabled: ["Disabled destination", "مقصد غیرفعال"] };
  return <>
    <div className="demo-stack navigation-rail-preview">
      {(value.layout === "modal" || value.hideWhenCollapsed) && <Button onClick={() => update({ expanded: true })}>{t("Open navigation", "باز کردن پیمایش")}</Button>}
      <NavigationRail ariaLabel={value.ariaLabel} size={value.size} items={railItems(value)} value={value.value || null} onValueChange={value => update({ value })} expanded={value.expanded} onExpandedChange={expanded => update({ expanded })} layout={value.layout} expandedWidth={value.expandedWidth} hideWhenCollapsed={value.hideWhenCollapsed} showToggle={value.showToggle} expandLabel={value.expandLabel} collapseLabel={value.collapseLabel} expandIcon={value.expandIcon} collapseIcon={value.collapseIcon} header={value.header ? <ExtendedFAB icon="plus" text={value.headerLabel} onClick={() => setStatus(value.headerLabel)} /> : undefined} onSelect={event => { if (event.originalEvent) event.originalEvent.preventDefault(); setStatus(event.value); }} />
      <output aria-live="polite">{status}</output>
    </div>
    <div className="button-configuration">
      <section id="example-presets"><h2>{t("Example Presets", "نمونه‌های آماده")}</h2><Choice label={t("Example Presets", "نمونه‌های آماده")} value={value.preset} options={railPresets.map(preset => ({ value: preset, label: t(...presets[preset]) }))} onValueChange={preset => { setStatus(""); onChange(applyRailPreset(preset)); }} /><Button variant="ghost" size="sm" onClick={() => onChange(applyRailPreset("standard"))}>{t("Reset", "بازنشانی")}</Button></section>
      <section id="rail-appearance"><h2>{t("Appearance", "ظاهر")}</h2>
        <Choice label={t("Size", "اندازه")} value={value.size} options={[{ value: "sm", label: t("Small", "کوچک") }, { value: "md", label: t("Medium", "متوسط") }, { value: "lg", label: t("Large", "بزرگ") }]} onValueChange={size => update({ size: size as RailExample["size"] })} />
        <Choice label={t("Layout", "چیدمان")} value={value.layout} options={[{ value: "standard", label: t("Standard", "استاندارد") }, { value: "modal", label: t("Modal", "پنجره") }]} onValueChange={layout => update({ layout: layout as RailExample["layout"], expanded: false })} />
        <NumberField label={t("Expanded width", "عرض گسترده")} min={220} max={360} step={20} value={value.expandedWidth} onChange={event => update({ expandedWidth: Math.max(220, Math.min(360, Number(event.currentTarget.value) || 280)) })} />
      </section>
      <section id="rail-content"><h2>{t("Content", "محتوا")}</h2><div className="button-configuration-fields">
        <TextField label={t("Accessible label", "نام دسترس‌پذیر")} value={value.ariaLabel} onChange={event => update({ ariaLabel: event.currentTarget.value })} />
        <TextField label={t("Expand label", "عنوان گسترش")} value={value.expandLabel} onChange={event => update({ expandLabel: event.currentTarget.value })} /><TextField label={t("Collapse label", "عنوان بستن")} value={value.collapseLabel} onChange={event => update({ collapseLabel: event.currentTarget.value })} />
        {icon(t("Expand icon", "آیکون گسترش"), value.expandIcon, expandIcon => update({ expandIcon }))}{icon(t("Collapse icon", "آیکون بستن"), value.collapseIcon, collapseIcon => update({ collapseIcon }))}
        <Switch label={t("Header action", "اقدام سربرگ")} checked={value.header} onCheckedChange={header => update({ header })} />
        {value.header && <TextField label={t("Header label", "عنوان سربرگ")} value={value.headerLabel} onChange={event => update({ headerLabel: event.currentTarget.value })} />}
      </div>
        {value.items.map((item, index) => <fieldset className="foundation-control-group" key={item.id}><legend>{t("Destination", "مقصد")} {index + 1}</legend><div className="button-configuration-fields">
          <TextField label={t("Label", "عنوان")} value={item.label} onChange={event => updateItem(index, { label: event.currentTarget.value })} /><TextField label={t("Link", "پیوند")} value={item.href} onChange={event => updateItem(index, { href: event.currentTarget.value })} />
          {icon(t("Icon", "آیکون"), item.icon, icon => updateItem(index, { icon }))}{icon(t("Selected icon (optional)", "آیکون انتخابی (اختیاری)"), item.selectedIcon, selectedIcon => updateItem(index, { selectedIcon }))}
          <TextField label={t("Badge", "نشان")} value={item.badge} onChange={event => updateItem(index, { badge: event.currentTarget.value })} /><TextField label={t("Badge label", "عنوان نشان")} value={item.badgeLabel} onChange={event => updateItem(index, { badgeLabel: event.currentTarget.value })} />
          <Switch label={t("Dot badge", "نشان نقطه‌ای")} checked={item.dot} onCheckedChange={dot => updateItem(index, { dot })} /><Switch label={t("Disabled", "غیرفعال")} checked={item.disabled} onCheckedChange={disabled => updateItem(index, { disabled })} />
          <Button variant="ghost" disabled={value.items.length <= 1} onClick={() => update({ items: input.items.filter((_, i) => index !== i), value: input.value === item.id ? input.items.find((_, i) => i !== index)?.id ?? "" : input.value })}>{t("Remove destination", "حذف مقصد")}</Button>
        </div></fieldset>)}
        <Button variant="outlined" disabled={value.items.length >= 7} onClick={() => { let count = value.items.length + 1; while (value.items.some(item => item.id === `destination-${count}`)) count++; update({ items: [...input.items, { id: `destination-${count}`, label: t(`Destination ${count}`, `مقصد ${count}`), icon: "home", selectedIcon: "", href: "", badge: "", badgeLabel: "", dot: false, disabled: false }] }); }}>{t("Add destination", "افزودن مقصد")}</Button>
      </section>
      <section id="rail-behavior"><h2>{t("Behavior", "رفتار")}</h2><Choice label={t("Selected destination", "مقصد انتخابی")} value={value.value} options={[{ value: "", label: t("None", "هیچ‌کدام") }, ...value.items.map(item => ({ value: item.id, label: item.label, disabled: item.disabled }))]} onValueChange={value => update({ value })} />
        <div className="button-configuration-switches"><Switch label={t("Expanded", "گسترده")} checked={value.expanded} onCheckedChange={expanded => update({ expanded })} /><Switch label={t("Hide when collapsed", "پنهان هنگام بسته بودن")} checked={value.hideWhenCollapsed} onCheckedChange={hideWhenCollapsed => update({ hideWhenCollapsed })} /><Switch label={t("Menu button", "دکمه منو")} checked={value.showToggle} onCheckedChange={showToggle => update({ showToggle })} /></div>
      </section>
    </div>
  </>;
}
