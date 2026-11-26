import type { BreadcrumbsProps } from "../kit/navigation";

export interface BreadcrumbExample {
  preset: string;
  size: "sm" | "md";
  variant: "filled" | "tonal" | "outlined" | "ghost";
  pill: boolean;
  links: boolean;
  label: string;
  items: { label: string; href?: string }[];
}
export const breadcrumbDefaults: BreadcrumbExample = {
  preset: "default", size: "md", variant: "tonal", pill: false, links: true, label: "Page location",
  items: [{ label: "Workspace", href: "#/workspace" }, { label: "Projects", href: "#/projects" }, { label: "MaterialFluid" }],
};
export const breadcrumbPresets = ["default", "pills", "outlined", "long", "custom"] as const;
export function applyBreadcrumbPreset(preset: string): BreadcrumbExample {
  return { ...breadcrumbDefaults, preset, items: breadcrumbDefaults.items.map((item, index) => ({ ...item, ...(preset === "long" && index === 2 ? { label: "A shared creative workspace for the whole team" } : {}) })), pill: preset === "pills" || preset === "outlined", variant: preset === "outlined" ? "outlined" : "tonal" };
}
export function localizeBreadcrumb(value: BreadcrumbExample, fa: boolean): BreadcrumbExample {
  if (!fa || value.preset === "custom") return value;
  return { ...value, label: "مسیر صفحه", items: value.items.map((item, index) => ({ ...item, label: ["فضای کاری", "پروژه‌ها", value.preset === "long" ? "فضای کاری خلاقانه مشترک برای تمام تیم" : "متریال‌فلوید"][index] ?? item.label })) };
}
export function breadcrumbItems(value: BreadcrumbExample): BreadcrumbsProps["items"] {
  return value.items.map(item => ({ ...item, href: value.links && item.href ? item.href : undefined }));
}
