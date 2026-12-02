export interface RailExampleItem { id: string; label: string; icon: string; selectedIcon: string; href: string; badge: string; badgeLabel: string; dot: boolean; disabled: boolean; }
export interface RailExample {
  preset: string; size: "sm" | "md" | "lg"; layout: "standard" | "modal"; expanded: boolean; expandedWidth: number; hideWhenCollapsed: boolean;
  showToggle: boolean; header: boolean; headerLabel: string; ariaLabel: string; expandLabel: string; collapseLabel: string; expandIcon: string; collapseIcon: string; value: string;
  items: RailExampleItem[];
}
export const railPresets = ["standard", "expanded", "modal", "hidden", "badges", "header", "links", "disabled"] as const;
export const railDefaults: RailExample = {
  preset: "standard", size: "md", layout: "standard", expanded: false, expandedWidth: 280, hideWhenCollapsed: false, showToggle: true, header: false,
  headerLabel: "Compose", ariaLabel: "Workspace", expandLabel: "Expand navigation", collapseLabel: "Collapse navigation", expandIcon: "menu", collapseIcon: "menu_open", value: "inbox",
  items: [{ id: "inbox", label: "Inbox", icon: "mail", selectedIcon: "", href: "", badge: "", badgeLabel: "", dot: false, disabled: false }, { id: "outbox", label: "Outbox", icon: "send", selectedIcon: "", href: "", badge: "", badgeLabel: "", dot: false, disabled: false }, { id: "saved", label: "Saved", icon: "star", selectedIcon: "", href: "", badge: "", badgeLabel: "", dot: false, disabled: false }],
};
export function applyRailPreset(preset: string): RailExample {
  const value = structuredClone(railDefaults); value.preset = preset;
  if (preset === "expanded") value.expanded = true;
  if (preset === "modal") value.layout = "modal";
  if (preset === "hidden") value.hideWhenCollapsed = true;
  if (preset === "header") value.header = true;
  if (preset === "badges") { value.items[0].badge = "24"; value.items[0].badgeLabel = "24 unread"; value.items[2].dot = true; }
  if (preset === "links") value.items.forEach(item => { item.href = `#${item.id}`; });
  if (preset === "disabled") value.items[1].disabled = true;
  return value;
}
export function localizeRail(value: RailExample, fa: boolean): RailExample {
  if (!fa) return value;
  const words: Record<string, string> = { Inbox: "صندوق ورودی", Outbox: "صندوق خروجی", Saved: "ذخیره‌شده", Compose: "نوشتن", Workspace: "فضای کاری", "Expand navigation": "گسترش پیمایش", "Collapse navigation": "بستن پیمایش", "24 unread": "۲۴ خوانده‌نشده" };
  const text = (value: string) => words[value] ?? value;
  return { ...value, ariaLabel: text(value.ariaLabel), expandLabel: text(value.expandLabel), collapseLabel: text(value.collapseLabel), headerLabel: text(value.headerLabel), items: value.items.map(item => ({ ...item, label: text(item.label), badgeLabel: text(item.badgeLabel) })) };
}
export function railItems(value: RailExample) {
  return value.items.map(item => ({ id: item.id, label: item.label || item.id, icon: item.icon, selectedIcon: item.selectedIcon || null, href: item.href || undefined, badge: item.dot ? true : item.badge || undefined, badgeLabel: item.badgeLabel || undefined, disabled: item.disabled }));
}
export function railExampleCode(value: RailExample, framework: "react" | "web") {
  const q = JSON.stringify;
  const optional = [...value.items.flatMap(item => [item.icon, item.selectedIcon]), value.expandIcon, value.collapseIcon].filter(Boolean).some(name => !["home", "mail", "star", "menu", "menu_open", "send"].includes(name));
  if (framework === "react") return `import { useState } from "react";
import { Button, ExtendedFAB, NavigationRail${optional ? ", registerMaterialIcons" : ""} } from "materialfluid";
import "materialfluid/styles.css";${optional ? '\nimport { materialIcons } from "materialfluid/icons";\nregisterMaterialIcons(materialIcons);' : ""}

export default function Example() {
  const [value, setValue] = useState(${q(value.value)});
  const [expanded, setExpanded] = useState(${value.expanded});
  return <>
    ${value.layout === "modal" || value.hideWhenCollapsed ? '<Button onClick={() => setExpanded(true)}>Open navigation</Button>' : ""}
    <NavigationRail
      ariaLabel={${q(value.ariaLabel)}} size=${q(value.size)}
      layout=${q(value.layout)} expandedWidth={${value.expandedWidth}}
      hideWhenCollapsed={${value.hideWhenCollapsed}} showToggle={${value.showToggle}}
      expandLabel={${q(value.expandLabel)}} collapseLabel={${q(value.collapseLabel)}}
      expandIcon={${q(value.expandIcon)}} collapseIcon={${q(value.collapseIcon)}}
      items={${JSON.stringify(railItems(value), null, 2).replaceAll("\n", "\n      ")}}
      value={value} onValueChange={setValue}
      expanded={expanded} onExpandedChange={setExpanded}
      ${value.header ? `header={<ExtendedFAB icon="plus" text={${q(value.headerLabel)}} onClick={() => console.log("compose")} />}` : ""}
    />
  </>;
}`;
  const escape = (text: string) => text.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  const attrs: Record<string, string> = { id: "workspace-rail", value: value.value, "aria-label": value.ariaLabel, size: value.size, layout: value.layout, "expanded-width": String(value.expandedWidth), "expand-label": value.expandLabel, "collapse-label": value.collapseLabel, "expand-icon": value.expandIcon, "collapse-icon": value.collapseIcon };
  return `${value.layout === "modal" || value.hideWhenCollapsed ? '<button id="open-navigation" type="button">Open navigation</button>\n' : ""}<mf-navigation-rail ${Object.entries(attrs).map(([name, text]) => `${name}="${escape(text)}"`).join(" ")}${value.expanded ? " expanded" : ""}${value.hideWhenCollapsed ? " hide-when-collapsed" : ""}${!value.showToggle ? " no-toggle" : ""}>
${value.items.map(item => `  <mf-navigation-rail-item value="${escape(item.id)}" icon="${escape(item.icon)}"${item.selectedIcon ? ` selected-icon="${escape(item.selectedIcon)}"` : ""}${item.href ? ` href="${escape(item.href)}"` : ""}${item.dot || item.badge ? ` badge="${item.dot ? "" : escape(item.badge)}"` : ""}${item.badgeLabel ? ` badge-label="${escape(item.badgeLabel)}"` : ""}${item.disabled ? " disabled" : ""}>${escape(item.label || item.id)}</mf-navigation-rail-item>`).join("\n")}
  ${value.header ? `<mf-extended-fab slot="header" icon="plus">${escape(value.headerLabel)}</mf-extended-fab>` : ""}
</mf-navigation-rail>
<script type="module">
  import { defineMaterialFluidNavigationRail${value.header ? ", defineMaterialFluidExtendedFAB" : ""} } from "materialfluid/elements";
  import "materialfluid/styles.css";${optional ? '\n  import { registerMaterialIcons } from "materialfluid";\n  import { materialIcons } from "materialfluid/icons";\n  registerMaterialIcons(materialIcons);' : ""}
  defineMaterialFluidNavigationRail();${value.header ? "\n  defineMaterialFluidExtendedFAB();" : ""}
  const rail = document.querySelector("#workspace-rail");
  document.querySelector("#open-navigation")?.addEventListener("click", () => rail.expand());
  rail.addEventListener("change", event => console.log(event.detail.value));
</script>`;
}
