import type { PropDoc } from "./catalogue";
const prop = (name: string, type: string, en: string, fa: string): PropDoc => ({
  name,
  type,
  description: [en, fa],
});
export const toastProps: PropDoc[] = [
  prop(
    "title / description",
    "string",
    "Title and optional supporting message.",
    "عنوان و توضیح اختیاری.",
  ),
  prop("size", "sm | md | lg", "Shared component scale.", "مقیاس مشترک مؤلفه."),
  prop(
    "duration",
    "number",
    "Milliseconds; default 5000. Zero keeps the toast visible. Hover/focus pauses the timer.",
    "میلی‌ثانیه؛ پیش‌فرض ۵۰۰۰. صفر برای نمایش نامحدود؛ توقف شمارش با اشاره‌گر یا تمرکز.",
  ),
  prop(
    "dismissible / closeLabel",
    "boolean / string",
    "Close button defaults on, with a localized accessible name.",
    "کنش بستن به‌طور پیش‌فرض فعال است و نام دسترس‌پذیر محلی دارد.",
  ),
  prop(
    "open / defaultOpen / onOpenChange",
    "boolean / boolean / callback",
    "Controlled or uncontrolled visibility. React defaults open for compatibility.",
    "نمایش کنترل‌شده یا داخلی؛ پیش‌فرض React برای سازگاری باز است.",
  ),
  prop(
    "ref / apiRef",
    "HTMLLIElement / ToastHandle",
    "Native LI ref while rendered; apiRef stays available while hidden. Controller: element, show, hide, isOpen, setTitle, setDescription, setDuration. isOpen includes waiting notifications; element is null while hidden or waiting.",
    "ارجاع LI هنگام نمایش؛ کنترل‌گر حتی در حالت پنهان در دسترس است. شامل نمایش، پنهان‌سازی، وضعیت و تنظیم محتوا و مدت.",
  ),
  prop(
    "image / actions / onReply / action",
    "image / NotificationAction[] / callback / ReactNode",
    "Image, async actions, reply callback and legacy custom action content remain supported. Errors retain a retryable action.",
    "تصویر، کنش ناهمگام، پاسخ و محتوای کنش سفارشی حفظ شده‌اند.",
  ),
  prop(
    "useNotifications",
    "notify / dismiss / clear / update",
    "Provider-scoped queue and history. Dismissal preserves history; opening the center closes floating notifications. Overflow waits for space.",
    "صف و سابقه در محدوده Provider؛ بستن اعلان سابقه را حفظ می‌کند. مرکز اعلان‌ها موارد شناور را می‌بندد.",
  ),
  prop(
    "Web Components",
    "mf-toast",
    "Register defineMaterialFluidToast. Title/description/duration/size/dismissible/close-label/open attributes; actions/image/onReply properties, show/hide/isOpen, setters, element and updateComplete. Defaults closed. Emits open/close for show/hide and dismissal. Each element owns its notification provider.",
    "ثبت mf-toast؛ ویژگی‌ها، کنش‌ها، متدهای نمایش و تنظیم محتوا و رویدادها؛ پیش‌فرض بسته. هر عنصر Provider مستقل دارد.",
  ),
];
export const toastNotes: [string, string] = [
  "Toast preserves rich notifications and provider-scoped history. Snackbar has a separate queue for brief task feedback. F8 enters the toast viewport; focus and hover pause dismissal. Use duration 0 for messages that need interaction. Both recipes expose the same configured content and behavior.",
  "اعلان، محتوای غنی و سابقه در محدوده Provider را حفظ می‌کند. پیام کوتاه صف جداگانه دارد. F8 تمرکز را وارد اعلان‌ها می‌کند؛ تمرکز و اشاره‌گر زمان را متوقف می‌کنند. برای تعامل مدت صفر انتخاب کنید. هر دو دستور ساخت محتوا و رفتار تنظیم‌شده را نمایش می‌دهند.",
];
