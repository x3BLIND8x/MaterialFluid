import { lazy, Suspense, useEffect, useState } from "react";
import { materialIcons as coreIcons } from "../kit/icon-map";
import { Chips } from "../kit/chips";
import { Avatar } from "../kit/surfaces";
import { Button, Switch } from "../kit/controls";
import { TextField } from "../kit/forms";
import { ComponentAppearanceProvider } from "../kit/appearance";
import { Choice } from "./foundations/frame";
import { loadIconChoices } from "./icon-picker";
import { chipsDefaults, chipsPresets, chipsSets, applyChipsPreset, localizeChips, chipsExampleItems, type ChipsExample } from "./chips-playground-model";
const IconPicker = lazy(() => import("./icon-picker").then(module => ({ default: module.IconPicker })));
export default function ChipsPlayground({ value: input, onChange, fa }: { value: ChipsExample; onChange: (value: ChipsExample) => void; fa: boolean }) {
  const value = localizeChips(input, fa), t = (en: string, per: string) => fa ? per : en;
  const update = (patch: Partial<ChipsExample>) => onChange({ ...input, ...patch, preset: "custom" });
  const [iconsReady,setIconsReady]=useState(false);
  useEffect(() => { if (value.leading || value.trailing || value.type === "assist") {let live=true;void loadIconChoices().then(()=>{if(live)setIconsReady(true);}).catch(()=>{});return()=>{live=false;};} }, [value.leading, value.trailing, value.type]);
  const items = chipsExampleItems(value, fa).map(item => ({ ...item,
    leadingIcon: typeof item.leadingIcon === "string" && !iconsReady && !coreIcons[item.leadingIcon] ? undefined : item.leadingIcon,
    avatar: value.avatar && value.type === "input" ? <Avatar name={item.label!} tabIndex={-1} /> : undefined,
    trailingMenu: value.trailingMenu,
    menuItems: value.type === "filter" && value.trailingMenu ? [{ id: "select", label: `${t("Select", "انتخاب")} ${item.label}`,
      onSelect: () => onChange({ ...input, selected: value.multiple ? [...new Set([...(Array.isArray(value.selected) ? value.selected : []), item.value!])] : item.value! }) },
      { id: "clear", label: t("Clear selection", "پاک کردن انتخاب"), onSelect: () => onChange({ ...input, selected: value.multiple ? [] : null }) }] : undefined,
  }));
  return <section id="examples" aria-label={t("Live examples", "نمونه‌های زنده")} className="chips-playground">
    <div className="live-stage"><div className="showcase-canvas"><div className="demo-primary chips-preview">
      <Chips key={value.reset} label={value.label} chips={items} size={value.size} value={value.selected}
        onValueChange={selected => onChange({ ...input, selected })} multiSelect={value.multiple}
        selectionRequired={value.required} disabled={value.disabled} vertical={value.vertical} align={value.align??"left"} scrollable={value.scrollable} />
    </div></div></div>
    <ComponentAppearanceProvider size="sm" variant="outline"><div className="button-configuration chips-configuration">
      <section id="example-presets"><div className="section-heading"><h2>{t("Configuration", "پیکربندی")}</h2>
        <Button size="sm" variant="ghost" onClick={() => onChange({ ...chipsDefaults, reset: input.reset + 1 })}>{t("Reset example", "بازنشانی نمونه")}</Button></div>
        <Choice label={t("Example Presets", "نمونه‌های آماده")} value={value.preset} onValueChange={preset => onChange(applyChipsPreset(preset, input))}
          options={chipsPresets.map(([value, en, per]) => ({ value, label: t(en, per) }))} />
      </section>
      <section id="chips-appearance"><h3>{t("Appearance", "ظاهر")}</h3><div className="button-configuration-fields">
        <Choice label={t("Type", "نوع")} value={value.type} onValueChange={type => update({ type: type as ChipsExample["type"] })}
          options={[["assist", "Assist", "کمکی"], ["filter", "Filter", "فیلتر"], ["input", "Input", "ورودی"], ["suggestion", "Suggestion", "پیشنهاد"]].map(([value, en, per]) => ({ value, label: t(en, per) }))} />
        <Choice label={t("Size", "اندازه")} value={value.size} onValueChange={size => update({ size: size as ChipsExample["size"] })}
          options={[["sm", "Small", "کوچک"], ["md", "Medium", "متوسط"], ["lg", "Large", "بزرگ"]].map(([value, en, per]) => ({ value, label: t(en, per) }))} />
        <Switch label={t("Vertical layout", "چیدمان عمودی")} checked={value.vertical} onCheckedChange={vertical => update({ vertical })} />
        {value.vertical && <Choice label={t("Alignment","تراز")} value={value.align??"left"} onValueChange={align=>update({align:align as ChipsExample["align"]})} options={[{value:"left",label:t("Left","چپ")},{value:"center",label:t("Center","وسط")},{value:"right",label:t("Right","راست")}]} />}
        <Switch label={t("Scrollable", "پیمایش‌پذیر")} checked={value.scrollable} onCheckedChange={scrollable => update({ scrollable })} />
        <Switch label={t("Avatar", "نمایه")} checked={value.avatar} disabled={value.type !== "input"} onCheckedChange={avatar => update({ avatar })} />
        {value.type==="filter"&&value.trailingMenu&&<><Switch label={t("Automatic placement","جانمایی خودکار")} checked={value.autoFlip!==false} onCheckedChange={autoFlip=>update({autoFlip})}/><Switch label={t("Top layer","لایه بالایی")} checked={value.layer==="top"} onCheckedChange={top=>update({layer:top?"top":"default"})}/></>}
        <Switch label={t("Trailing menu", "منوی انتهایی")} checked={value.trailingMenu} disabled={value.type !== "filter"} onCheckedChange={trailingMenu => update({ trailingMenu })} />
        <Switch label={t("Draggable", "کشیدنی")} checked={value.draggable} onCheckedChange={draggable => update({ draggable })} />
      </div></section>
      <section id="chips-content"><h3>{t("Content", "محتوا")}</h3><div className="button-configuration-fields">
        <Choice label={t("Chip set", "مجموعه تراشه‌ها")} value={value.set} onValueChange={set => update({ set: set as ChipsExample["set"], selected: value.multiple ? [] : null, reset: value.reset + 1 })}
          options={(Object.keys(chipsSets) as (keyof typeof chipsSets)[]).map(value => ({ value, label: t({ interests: "Interests", people: "People", actions: "Actions", topics:"Topics" }[value], { interests: "علاقه‌مندی‌ها", people: "افراد", actions: "کنش‌ها", topics:"موضوع‌ها" }[value]) }))} />
        <TextField label={t("Group label", "برچسب گروه")} value={value.label} onChange={event => update({ label: event.target.value })} />
        <div><span>{t("Leading icon", "آیکون آغازین")}</span><Suspense fallback={null}><IconPicker value={value.leading} onChange={leading => update({ leading })} fa={fa} /></Suspense></div>
        {value.type !== "suggestion" && <div><span>{t("Trailing icon", "آیکون انتهایی")}</span><Suspense fallback={null}><IconPicker value={value.trailing} onChange={trailing => update({ trailing })} fa={fa} /></Suspense></div>}
      </div></section>
      <section id="chips-behavior"><h3>{t("Behavior", "رفتار")}</h3><div className="button-configuration-fields">
        <Switch label={t("Multiple selection", "انتخاب چندتایی")} checked={value.multiple} onCheckedChange={multiple => update({ multiple, selected: multiple ? typeof value.selected === "string" ? [value.selected] : value.selected ?? [] : Array.isArray(value.selected) ? value.selected[0] ?? null : value.selected })} />
        <Switch label={t("Selection required", "انتخاب الزامی")} checked={value.required} onCheckedChange={required => update({ required })} />
        <Switch label={t("Disabled", "غیرفعال")} checked={value.disabled} onCheckedChange={disabled => update({ disabled })} />
      </div></section>
    </div></ComponentAppearanceProvider>
  </section>;
}
