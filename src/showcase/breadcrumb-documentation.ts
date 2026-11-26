import type { PropDoc } from "./catalogue";
import { breadcrumbItems, localizeBreadcrumb, type BreadcrumbExample } from "./breadcrumb-playground-model";

const prop = (name: string, type: string, en: string, fa: string): PropDoc => ({ name, type, description: [en, fa] });

export const breadcrumbProps: PropDoc[] = [
  prop("variant", '"filled" | "tonal" | "outlined" | "ghost" (default "tonal")', "Shared action treatment for parent pills: Filled, Tonal, Outlined or Text (ghost). Only applies when pill is true; the current page and separators stay plain.", "ظاهر مشترک کپسول والدها: پر، تونال، دورخط یا متنی. فقط در حالت pill اعمال می‌شود؛ صفحه فعلی و جداکننده‌ها ساده می‌مانند."),
  prop("pill", "boolean = false", "Give only parent items a rounded tonal surface. The final item (current page) stays plain, even when it has href. Separators remain outside the pills.", "فقط والدها سطح رنگی کپسولی دارند؛ بخش آخر، حتی با پیوند، ساده می‌ماند. جداکننده‌ها بیرون کپسول هستند."),
  prop("items", "{ label: ReactNode; href?: string }[]", "Required ordered ancestry, from the broadest location to the current page. Replace the array to update the path; there is no internal selection state.", "مسیر الزامی از بالاترین سطح تا صفحه فعلی؛ برای تغییر مسیر آرایه را جایگزین کنید. انتخاب داخلی ندارد."),
  prop("items[].label", "ReactNode", "Visible item content, including text or inline React content. Supply a meaningful accessible name when using an icon.", "محتوای هر بخش، شامل متن یا محتوای React؛ برای آیکون تنها نام دسترس‌پذیر تعیین کنید."),
  prop("items[].href", "string | undefined", "An optional native link destination, including hash routes. Omit it for non-interactive text, normally the current page. The final item receives aria-current=page even when it has a link.", "مقصد اختیاری پیوند بومی، از جمله مسیر هش؛ برای متن بدون پیوند، معمولاً صفحه فعلی، حذف شود. آخرین بخش aria-current=page دارد."),
  prop("label", 'string = "Breadcrumb"', "Accessible name of the navigation landmark, not a visible heading. Localize it and distinguish multiple breadcrumb trails on one page.", "نام دسترس‌پذیر ناحیه پیمایش است، نه عنوان دیداری؛ آن را ترجمه کنید و برای مسیرهای متعدد نام متمایز بدهید."),
  prop("size", '"sm" | "md" (default "md")', "Shared supporting-navigation sizes. Explicit size overrides the appearance provider; unsupported sizes normalize to the component policy.", "اندازه‌های مشترک پیمایش؛ اندازه صریح بر فراهم‌کننده ظاهر اولویت دارد و اندازه نامعتبر طبق سیاست اصلاح می‌شود."),
  prop("className / style", "string / CSSProperties", "Applied to the root nav alongside shared classes. Use these for layout and application-specific styling.", "روی nav اصلی همراه کلاس‌های مشترک اعمال می‌شوند؛ برای چیدمان و سبک برنامه استفاده کنید."),
  prop("Native attributes / events", "HTMLAttributes<HTMLElement>", "id, title, data-*, aria-* and native event handlers are forwarded to the nav. Link clicks bubble normally; navigation uses native anchors rather than a component selection callback.", "ویژگی‌های بومی و رویدادها به nav می‌رسند. کلیک پیوند به‌صورت بومی منتشر می‌شود؛ تابع انتخاب اختصاصی ندارد."),
  prop("ref", "Ref<HTMLElement>", "The actual nav element, with native methods such as scrollIntoView(). Set tabIndex=-1 if you need to focus the landmark programmatically. There is no custom imperative handle.", "ارجاع به nav واقعی با متدهای بومی مانند scrollIntoView؛ برای تمرکز برنامه‌ای tabIndex=-1 بدهید. رابط دستوری اختصاصی ندارد."),
  prop("Exports", "Breadcrumb / Breadcrumbs / BreadcrumbsProps", "Breadcrumb is an alias of Breadcrumbs; both use BreadcrumbsProps. This component currently has a React export only; no mf-breadcrumb Web Component is registered.", "Breadcrumb نام جایگزین Breadcrumbs است و هر دو از BreadcrumbsProps استفاده می‌کنند. فعلاً خروجی React دارد و عنصر وب ثبت‌شده‌ای ندارد."),
];

export const breadcrumbNotes: [string, string] = [
  "A named nav contains an ordered list. Separators are supplied by the component and the final item identifies the current page. Tab visits links in path order; text items are not Tab stops. Use real ancestor destinations and normally leave the current page without href. Routing belongs to your application: update items when the route changes. Locale and direction come from MaterialFluidProvider; labels and destinations remain your content. Parent pills use the shared action variants and motion; labelPosition does not create a visible label. Long content uses the shared layout rather than an automatic overflow menu.",
  "مسیر در یک nav نام‌دار و فهرست مرتب نمایش داده می‌شود؛ جداکننده‌ها خودکار هستند و آخرین بخش صفحه فعلی را مشخص می‌کند. Tab فقط روی پیوندها توقف دارد. برای والدها مقصد واقعی بدهید و معمولاً href صفحه فعلی را حذف کنید. با تغییر مسیر برنامه، items را به‌روز کنید. زبان و جهت از MaterialFluidProvider می‌آیند؛ ترجمه متن‌ها و مقصدها بر عهده برنامه است. کپسول والدها از ظاهر و حرکت مشترک کنش‌ها استفاده می‌کند؛ labelPosition برچسب دیداری ایجاد نمی‌کند. محتوای طولانی منوی سرریز خودکار ندارد.",
];

export function breadcrumbUsage(input: BreadcrumbExample, fa: boolean) {
  const value = localizeBreadcrumb(input, fa);
  const items = breadcrumbItems(value);
  return `import { useRef } from "react";
import { Breadcrumb, MaterialFluidProvider, type BreadcrumbsProps } from "materialfluid";
import "materialfluid/styles.css";
import "materialfluid/fonts.css";

export default function Example() {
  const breadcrumbRef = useRef<HTMLElement>(null);
  const items: BreadcrumbsProps["items"] = ${JSON.stringify(items, null, 2).replace(/\n/g, "\n  ")};

  return (
    <MaterialFluidProvider locale="${fa ? "fa" : "en"}">
      <Breadcrumb
        ref={breadcrumbRef}
        label={${JSON.stringify(value.label)}}
        size="${value.size}"
        ${value.pill ? `pill\n        variant="${value.variant}"\n        ` : ""}items={items}
      />
    </MaterialFluidProvider>
  );
}`;
}
