import { Breadcrumb } from "../kit/navigation";
import { Button, Switch } from "../kit/controls";
import { TextField } from "../kit/forms";
import { Choice } from "./foundations/frame";
import { applyBreadcrumbPreset, breadcrumbItems, breadcrumbPresets, localizeBreadcrumb, type BreadcrumbExample } from "./breadcrumb-playground-model";

export default function BreadcrumbPlayground({ value: input, onChange, fa }: { value: BreadcrumbExample; onChange: (value: BreadcrumbExample) => void; fa: boolean }) {
  const value = localizeBreadcrumb(input, fa);
  const t = (en: string, per: string) => fa ? per : en;
  const update = (patch: Partial<BreadcrumbExample>) => onChange({ ...value, ...patch, preset: "custom" });
  const editItem = (index: number, patch: Partial<BreadcrumbExample["items"][number]>) => update({ items: value.items.map((item, i) => i === index ? { ...item, ...patch } : item) });
  return <section id="examples">
    <h2 className="mf-sr-only">{t("Live preview", "پیش‌نمایش زنده")}</h2>
    <div className="live-stage"><div className="showcase-canvas"><div className="demo-primary">
      <Breadcrumb label={value.label} items={breadcrumbItems(value)} pill={value.pill} variant={value.variant} size={value.size} />
    </div></div></div>
    <div className="button-configuration">
      <section id="example-presets"><h2>{t("Example Presets", "نمونه‌های آماده")}</h2>
        <Choice label={t("Example Presets", "نمونه‌های آماده")} value={value.preset} onValueChange={preset => preset === "custom" ? update({}) : onChange(applyBreadcrumbPreset(preset))} options={breadcrumbPresets.map((preset, index) => ({ value: preset, label: [t("Default", "پیش‌فرض"), t("Parent pills", "والدهای کپسولی"), t("Outlined", "دورخط"), t("Long path", "مسیر طولانی"), t("Custom", "سفارشی")][index] }))} />
      </section>
      <section id="breadcrumb-appearance"><h2>{t("Appearance", "ظاهر")}</h2>
        <Switch label={t("Pill parents", "والدهای کپسولی")} checked={value.pill} onCheckedChange={pill => update({ pill })} />
        {value.pill && <Choice label={t("Variant", "گونه")} value={value.variant} onValueChange={variant => update({ variant: variant as BreadcrumbExample["variant"] })} options={[{ value: "filled", label: t("Filled", "پر") }, { value: "tonal", label: t("Tonal", "تونال") }, { value: "outlined", label: t("Outlined", "دورخط") }, { value: "ghost", label: t("Text", "متنی") }]} />}
        <Choice label={t("Size", "اندازه")} value={value.size} onValueChange={size => update({ size: size as BreadcrumbExample["size"] })} options={[{ value: "sm", label: t("Small", "کوچک") }, { value: "md", label: t("Medium", "متوسط") }]} />
      </section>
      <section id="breadcrumb-content"><h2>{t("Content", "محتوا")}</h2>
        <TextField label={t("Accessible name", "نام دسترس‌پذیر")} value={value.label} onChange={event => update({ label: event.currentTarget.value })} />
        {value.items.map((item, index) => <div key={index} style={{ display: "grid", gap: 12 }}>
          <TextField label={`${t("Item", "بخش")} ${index + 1}`} value={item.label} onChange={event => editItem(index, { label: event.currentTarget.value })} />
          <TextField label={`${t("Destination", "مقصد")} ${index + 1}`} value={item.href ?? ""} onChange={event => editItem(index, { href: event.currentTarget.value || undefined })} />
        </div>)}
        <Button variant="ghost" size="sm" onClick={() => update({ items: [...value.items.slice(0, -1), { label: t("Parent", "والد"), href: "#/parent" }, ...value.items.slice(-1)] })}>{t("Add parent", "افزودن والد")}</Button>
        <Button variant="ghost" size="sm" disabled={value.items.length < 2} onClick={() => update({ items: [...value.items.slice(0, -2), ...value.items.slice(-1)] })}>{t("Remove parent", "حذف والد")}</Button>
      </section>
      <section id="breadcrumb-behavior"><h2>{t("Behavior", "رفتار")}</h2>
        <Switch label={t("Enable links", "فعال‌سازی پیوندها")} checked={value.links} onCheckedChange={links => update({ links })} />
        <p>{t("The last item is always the current page and stays plain. Empty destinations render as text.", "آخرین بخش همیشه صفحه فعلی است و ساده می‌ماند. مقصد خالی به‌صورت متن نمایش داده می‌شود.")}</p>
      </section>
    </div>
  </section>;
}
