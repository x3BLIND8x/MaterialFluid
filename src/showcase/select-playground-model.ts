export interface SelectExampleOption { id: string; text: string; icon?: string; disabled?: boolean; hasSubmenu?: boolean; submenu?: SelectExampleOption[]; }
export interface SelectExample {
  preset: string; size: "sm" | "md" | "lg"; label: string; value: string; placeholder: string;
  supportingText: string; leadingIcon: string; name: string; required: boolean; disabled: boolean; error: boolean;
  layer: "default" | "top"; placement: "bottom-start" | "top-start" | "bottom-end"; maxHeight: string; autoFlip: boolean; options: SelectExampleOption[];
}
export const selectDefaults: SelectExample = { preset: "standard", size: "md", label: "Fruit", value: "", placeholder: "Choose a fruit", supportingText: "Choose one option", leadingIcon: "", name: "fruit", required: false, disabled: false, error: false, layer: "default", placement: "bottom-start", maxHeight: "320px", autoFlip: true,
  options: [{ id: "apple", text: "Apple" }, { id: "banana", text: "Banana" }, { id: "cherry", text: "Cherry" }] };
export const selectPresets = ["standard", "icons", "nested", "long", "disabled", "error", "required", "empty"] as const;
export function applySelectPreset(preset: string): SelectExample {
  const base = structuredClone(selectDefaults); base.preset = preset;
  switch (preset) {
    case "icons": base.leadingIcon = "category"; base.options = [{ id: "work", text: "Work", icon: "work" }, { id: "home", text: "Home", icon: "home" }, { id: "travel", text: "Travel", icon: "flight" }]; base.label = "Category"; base.placeholder = "Choose a category"; break;
    case "nested": base.options = [{ id: "fruit", text: "Fruit", hasSubmenu: true, submenu: base.options }, { id: "vegetables", text: "Vegetables", hasSubmenu: true, submenu: [{ id: "carrot", text: "Carrot" }, { id: "pea", text: "Pea" }] }]; base.layer = "top"; break;
    case "long": base.options = Array.from({ length: 40 }, (_, index) => ({ id: `option-${index + 1}`, text: `Option ${index + 1}` })); break;
    case "disabled": base.disabled = true; base.value = "apple"; break;
    case "error": base.error = true; base.supportingText = "Select an available fruit"; break;
    case "required": base.required = true; break;
    case "empty": base.options = []; break;
  }
  return base;
}
const html = (value: string) => value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
export function localizeSelect(value: SelectExample, fa: boolean): SelectExample {
  if (!fa) return value;
  const labels: Record<string, string> = { Fruit: "میوه", Apple: "سیب", Banana: "موز", Cherry: "گیلاس", "Choose a fruit": "یک میوه انتخاب کنید", "Choose one option": "یک گزینه انتخاب کنید", "Select an available fruit": "یک میوه موجود انتخاب کنید", Category: "دسته‌بندی", "Choose a category": "یک دسته انتخاب کنید", Work: "کار", Home: "خانه", Travel: "سفر", Vegetables: "سبزیجات", Carrot: "هویج", Pea: "نخود" };
  const translate = (text: string) => labels[text] ?? text;
  const options = (items: SelectExampleOption[]): SelectExampleOption[] => items.map(option => ({ ...option, text: translate(option.text), submenu: option.submenu ? options(option.submenu) : undefined }));
  return { ...value, label: translate(value.label), placeholder: translate(value.placeholder), supportingText: translate(value.supportingText), options: options(value.options) };
}
export function selectExampleCode(v: SelectExample, framework: "react" | "web", fa = false): string {
  const icons = !!v.leadingIcon || JSON.stringify(v.options).includes('"icon"');
  if (framework === "web") return `<script type="module">
import { defineMaterialFluidSelect } from "materialfluid/elements";
import "materialfluid/styles.css";
${icons ? 'import { registerMaterialIcons } from "materialfluid";\nimport { materialIcons } from "materialfluid/icons";\nregisterMaterialIcons(materialIcons);\n' : ""}defineMaterialFluidSelect();
</script>
<mf-select label="${html(v.label)}" name="${html(v.name)}" value="${html(v.value)}" size="${v.size}"
  placeholder="${html(v.placeholder)}" supporting-text="${html(v.supportingText)}"
  options="${html(JSON.stringify(v.options))}" placement="${v.placement}" max-height="${html(v.maxHeight)}" auto-flip="${v.autoFlip}"${v.leadingIcon ? ` leading-icon="${html(v.leadingIcon)}"` : ""}${v.layer === "top" ? ' layer="top"' : ""}${v.required ? " required" : ""}${v.disabled ? " disabled" : ""}${v.error ? " error" : ""}${fa ? ' locale="fa"' : ""}></mf-select>`;
  return `import { useState } from "react";
import { Select, MaterialFluidProvider${icons ? ", registerMaterialIcons" : ""} } from "materialfluid";
import "materialfluid/styles.css";
${icons ? 'import { materialIcons } from "materialfluid/icons";\nregisterMaterialIcons(materialIcons);\n' : ""}
export default function Example() {
  const [value, setValue] = useState(${JSON.stringify(v.value)});
  return <MaterialFluidProvider${fa ? ' locale="fa"' : ""}>
    <Select label={${JSON.stringify(v.label)}} name={${JSON.stringify(v.name)}} size="${v.size}" value={value} onValueChange={setValue}
      options={${JSON.stringify(v.options)}} placeholder={${JSON.stringify(v.placeholder)}} supportingText={${JSON.stringify(v.supportingText)}}
      placement="${v.placement}" menu={{ maxHeight: ${JSON.stringify(v.maxHeight)}, autoFlip: ${v.autoFlip} }}${v.leadingIcon ? ` leadingIcon={${JSON.stringify(v.leadingIcon)}}` : ""}${v.layer === "top" ? ' layer="top"' : ""}${v.required ? " required" : ""}${v.disabled ? " disabled" : ""}${v.error ? " error" : ""} />
  </MaterialFluidProvider>;
}`;
}
