export const textFieldTypes = ["text", "email", "password", "number", "tel", "url", "search", "multiline", "hidden"] as const;
export interface TextFieldExample {
  preset: string;
  validate: boolean;
  countrySelect: boolean;
  country: string;
  type: typeof textFieldTypes[number];
  size: "sm" | "md" | "lg";
  label: string;
  ariaLabel: string;
  value: string;
  placeholder: string;
  prefixText: string;
  suffixText: string;
  supportingText: string;
  leadingIcon: string;
  trailingIcon: string;
  trailingIconLabel: string;
  maxLength: number;
  min: string;
  max: string;
  name: string;
  required: boolean;
  readOnly: boolean;
  disabled: boolean;
  error: boolean;
  noAsterisk: boolean;
}
export const textFieldDefaults: TextFieldExample = { preset: "standard", validate: false, countrySelect: false, country: "US", type: "text", size: "md", label: "Name", ariaLabel: "", value: "", placeholder: "Enter your name", prefixText: "", suffixText: "", supportingText: "As shown on your account", leadingIcon: "", trailingIcon: "", trailingIconLabel: "", maxLength: 0, min: "", max: "", name: "name", required: false, readOnly: false, disabled: false, error: false, noAsterisk: false };
export const textFieldPresets = ["standard", "email", "password", "amount", "phone", "website", "search", "multiline", "counter", "error", "readonly", "disabled", "required", "hidden"] as const;
export function applyTextFieldPreset(preset: string): TextFieldExample {
  const value = { ...textFieldDefaults, preset };
  const presets: Record<string, Partial<TextFieldExample>> = {
    email: { validate: true, type: "email", label: "Email", name: "email", placeholder: "you@example.com", leadingIcon: "mail", supportingText: "We will use this to contact you" },
    password: { type: "password", label: "Password", name: "password", placeholder: "Enter a password", supportingText: "Use a strong, unique password" },
    amount: { type: "number", label: "Amount", name: "amount", value: "25", prefixText: "$", suffixText: "USD", placeholder: "0", supportingText: "Enter an amount" },
    phone: { validate: true, countrySelect: true, type: "tel", label: "Phone", name: "phone", placeholder: "123 456 7890", leadingIcon: "phone", supportingText: "Enter the number without the country code" },
    website: { validate: true, type: "url", label: "Website", name: "website", placeholder: "https://example.com", leadingIcon: "link", supportingText: "A complete website address" },
    search: { type: "search", label: "Search", name: "query", placeholder: "Search projects", leadingIcon: "search", trailingIcon: "close", trailingIconLabel: "Clear text", supportingText: "Find a project" },
    multiline: { type: "multiline", label: "Notes", name: "notes", value: "First line\nSecond line", placeholder: "Write your notes", supportingText: "Multiple lines are supported", maxLength: 200 },
    counter: { label: "Display name", value: "Alex", maxLength: 20, trailingIcon: "close", trailingIconLabel: "Clear text", supportingText: "Up to 20 characters" },
    error: { type: "email", label: "Email", value: "not-an-email", name: "email", error: true, supportingText: "Enter a valid email address" },
    readonly: { value: "Account owner", readOnly: true, supportingText: "This value cannot be edited" },
    disabled: { value: "Unavailable", disabled: true },
    required: { required: true, supportingText: "This field is required" },
    hidden: { type: "hidden", value: "record-42", name: "record", label: "Record id", supportingText: "" },
  };
  return { ...value, ...presets[preset] };
}
export function localizeTextField(v: TextFieldExample, fa: boolean): TextFieldExample {
  if (!fa) return v;
  const dictionary: Record<string, string> = { "Name": "نام", "Enter your name": "نام خود را وارد کنید", "As shown on your account": "همان نام حساب کاربری", "Email": "ایمیل", "We will use this to contact you": "برای تماس با شما استفاده می‌شود", "Password": "گذرواژه", "Enter a password": "گذرواژه را وارد کنید", "Use a strong, unique password": "از گذرواژه‌ای قوی و یکتا استفاده کنید", "Amount": "مبلغ", "Enter an amount": "مبلغ را وارد کنید", "Phone": "تلفن", "Enter the number without the country code": "شماره را بدون کد کشور وارد کنید", "Website": "وب‌سایت", "A complete website address": "نشانی کامل وب‌سایت", "Search": "جستجو", "Search projects": "جستجوی پروژه‌ها", "Find a project": "پروژه‌ای پیدا کنید", "Clear text": "پاک کردن متن", "Notes": "یادداشت", "Write your notes": "یادداشت خود را بنویسید", "Multiple lines are supported": "نوشتن در چند خط امکان‌پذیر است", "First line\nSecond line": "خط اول\nخط دوم", "Display name": "نام نمایشی", "Up to 20 characters": "حداکثر ۲۰ نویسه", "Enter a valid email address": "ایمیل معتبر وارد کنید", "This value cannot be edited": "این مقدار قابل ویرایش نیست", "Account owner": "مالک حساب", "Unavailable": "در دسترس نیست", "This field is required": "این فیلد الزامی است", "Record id": "شناسه رکورد" };
  return { ...v, label: dictionary[v.label] ?? v.label, value: dictionary[v.value] ?? v.value, placeholder: dictionary[v.placeholder] ?? v.placeholder, supportingText: dictionary[v.supportingText] ?? v.supportingText, trailingIconLabel: dictionary[v.trailingIconLabel] ?? v.trailingIconLabel };
}
const html = (text: string) => text.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
export function textFieldExampleCode(v: TextFieldExample, framework: "react" | "web", fa = false) {
  const icons = !!(v.leadingIcon || v.trailingIcon);
  const minimum = v.type === "number" && v.min !== undefined && v.min !== "" && Number.isFinite(Number(v.min)) ? Number(v.min) : undefined;
  const maximum = v.type === "number" && v.max !== undefined && v.max !== "" && Number.isFinite(Number(v.max)) ? Number(v.max) : undefined;
  const bounds = `${minimum !== undefined ? ` min="${minimum}"` : ""}${maximum !== undefined ? ` max="${maximum}"` : ""}`;
  if (framework === "web") {
    const attrs = [
      ["country", v.country], ["label", v.label], ["aria-label", v.ariaLabel || (!v.label ? "Text field" : "")], ["type", v.type], ["name", v.name], ["value", v.value], ["placeholder", v.placeholder], ["size", v.size],
      ["prefix-text", v.prefixText], ["suffix-text", v.suffixText], ["supporting-text", v.supportingText],
      ["leading-icon", v.leadingIcon], ["trailing-icon", v.trailingIcon], ["trailing-icon-label", v.trailingIconLabel],
    ].filter(([, value]) => value).map(([key, value]) => `${key}="${html(value)}"`).join("\n  ");
    return `<script type="module">
import { defineMaterialFluidTextField } from "materialfluid/elements";
import "materialfluid/styles.css";
${icons ? 'import { registerMaterialIcons } from "materialfluid";\nimport { materialIcons } from "materialfluid/icons";\nregisterMaterialIcons(materialIcons);\n' : ""}defineMaterialFluidTextField();
</script>
<mf-text-field id="example-field"
  ${attrs}${bounds}${fa ? ' locale="fa"' : ""}${v.maxLength > 0 ? `\n  maxlength="${v.maxLength}"` : ""}${v.validate ? " validate" : ""}${v.countrySelect ? " country-select" : ""}${v.required ? " required" : ""}${v.readOnly ? " readonly" : ""}${v.disabled ? " disabled" : ""}${v.error ? " error" : ""}${v.noAsterisk ? " no-asterisk" : ""}></mf-text-field>${v.trailingIcon && v.trailingIconLabel ? '\n<script type="module">\nconst field = document.querySelector("#example-field");\nfield.addEventListener("trailing", () => field.setValue(""));\n</script>' : ""}`;
  }
  const component = "TextField";
  const props = [["label", v.label], ["ariaLabel", v.ariaLabel || (!v.label ? "Text field" : "")], ["name", v.name], ["placeholder", v.placeholder], ["prefixText", v.prefixText], ["suffixText", v.suffixText], ["supportingText", v.supportingText], ["leadingIcon", v.leadingIcon], ["trailingIcon", v.trailingIcon], ["trailingIconLabel", v.trailingIconLabel]].filter(([key, value]) => key === "label" || value).map(([key, value]) => `${key}={${JSON.stringify(value)}}`).join("\n      ");
  return `import { useState } from "react";
import { MaterialFluidProvider, ${component}${icons ? ", registerMaterialIcons" : ""} } from "materialfluid";
import "materialfluid/styles.css";
${icons ? 'import { materialIcons } from "materialfluid/icons";\nregisterMaterialIcons(materialIcons);\n' : ""}
export default function Example() {
  const [value, setValue] = useState(${JSON.stringify(v.value)});
  return <MaterialFluidProvider${fa ? ' locale="fa"' : ""}>
    <${component} ${props}${v.type !== "multiline" ? `\n      type="${v.type}"${v.validate ? " validate" : ""}${v.countrySelect ? ` countrySelect defaultCountry="${v.country}"` : ""}` : " multiline"} size="${v.size}"${minimum !== undefined ? ` min={${minimum}}` : ""}${maximum !== undefined ? ` max={${maximum}}` : ""} value={value} onChange={event => setValue(event.currentTarget.value)}${v.maxLength > 0 ? ` maxLength={${v.maxLength}}` : ""}${v.required ? " required" : ""}${v.readOnly ? " readOnly" : ""}${v.disabled ? " disabled" : ""}${v.error ? " error" : ""}${v.noAsterisk ? " noAsterisk" : ""}${v.trailingIcon && v.trailingIconLabel ? '\n      onTrailingClick={() => setValue("")}' : ""} />
  </MaterialFluidProvider>;
}`;
}
