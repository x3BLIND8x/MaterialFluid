export interface ToggleGroupExample {
  preset: string;
  label: string;
  size: "sm" | "md" | "lg";
  orientation: "horizontal" | "vertical";
  align: "left" | "center" | "right";
  equalWidth: boolean;
  iconOnly: boolean;
  required: boolean;
  disabled: boolean;
  name: string;
  value: string;
  defaultValue: string;
  options: { value: string; label: string; icon: string; disabled: boolean }[];
}
export const toggleGroupDefaults: ToggleGroupExample = {
  preset: "calendar", label: "Calendar system", size: "md", orientation: "horizontal", equalWidth: false,
  align:"left", iconOnly: false, required: true, disabled: false, name: "calendar", value: "gregorian", defaultValue: "",
  options: [{ value: "gregorian", label: "Gregorian", icon: "", disabled: false }, { value: "persian", label: "Persian", icon: "", disabled: false }],
};
export const toggleGroupPresets = ["calendar", "views", "optional", "vertical", "icons", "disabled"] as const;
export function applyToggleGroupPreset(preset: string): ToggleGroupExample {
  const base = { ...toggleGroupDefaults, preset, options: toggleGroupDefaults.options.map(option => ({ ...option })) };
  if (preset === "calendar") return base;
  return { ...base, label: "View", name: "view", value: "list", required: preset !== "optional", disabled: preset === "disabled", orientation: preset === "vertical" ? "vertical" : "horizontal", iconOnly: preset === "icons",
    options: [{ value: "list", label: "List", icon: "list", disabled: false }, { value: "grid", label: "Grid", icon: "grid_view", disabled: false }, { value: "table", label: "Table", icon: "table", disabled: false }] };
}
const html = (text: string) => text.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll("'", "&#39;");
export function toggleGroupExampleCode(v: ToggleGroupExample, framework: "react" | "web") {
  if (framework === "web") return `<script type="module">
import { defineMaterialFluidToggleGroup } from "materialfluid/elements";
import "materialfluid/styles.css";
${v.options.some(option => option.icon) ? 'import { registerMaterialIcons } from "materialfluid";\nimport { materialIcons } from "materialfluid/icons";\nregisterMaterialIcons(materialIcons);\n' : ""}defineMaterialFluidToggleGroup();
</script>
<mf-toggle-group label="${html(v.label)}" name="${html(v.name)}" value="${html(v.value)}" default-value="${html(v.defaultValue)}" size="${v.size}" orientation="${v.orientation}" align="${v.align??"left"}" required="${v.required}"${v.disabled ? " disabled" : ""}${v.equalWidth ? " equal-width" : ""}${v.iconOnly ? " icon-only" : ""}
  options='${html(JSON.stringify(v.options))}'></mf-toggle-group>`;
  return `import { useState } from "react";
import { MaterialFluidProvider, ToggleGroup${v.options.some(option => option.icon) ? ", registerMaterialIcons" : ""} } from "materialfluid";
import "materialfluid/styles.css";
${v.options.some(option => option.icon) ? 'import { materialIcons } from "materialfluid/icons";\nregisterMaterialIcons(materialIcons);\n' : ""}
export default function Example() {
  const [value, setValue] = useState(${JSON.stringify(v.value)});
  return <MaterialFluidProvider>
    <ToggleGroup label={${JSON.stringify(v.label)}} name={${JSON.stringify(v.name)}}
      options={${JSON.stringify(v.options, null, 2)}} value={value} defaultValue={${JSON.stringify(v.defaultValue)}} onValueChange={setValue}
      size="${v.size}" orientation="${v.orientation}" required={${v.required}}${v.disabled ? " disabled" : ""}${v.equalWidth ? " equalWidth" : ""}${v.iconOnly ? " iconOnly" : ""} />
  </MaterialFluidProvider>;
}`;
}
