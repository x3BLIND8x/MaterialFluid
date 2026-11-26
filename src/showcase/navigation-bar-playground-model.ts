import {railDefaults,localizeRail,railItems,type RailExampleItem} from "./navigation-rail-playground-model.ts";
export interface BarExample {preset:string;size:"sm"|"md"|"lg";itemLayout:"auto"|"vertical"|"horizontal";hideOnScroll:boolean;ariaLabel:string;value:string;items:RailExampleItem[];}
export const barPresets=["standard","horizontal","badges","links","disabled","scroll"] as const;
export const barDefaults:BarExample={preset:"standard",size:"md",itemLayout:"auto",hideOnScroll:false,ariaLabel:"Workspace",value:"inbox",items:structuredClone(railDefaults.items)};
export function applyBarPreset(preset:string):BarExample{const value=structuredClone(barDefaults);value.preset=preset;if(preset==="horizontal")value.itemLayout="horizontal";if(preset==="badges"){value.items[0].badge="8";value.items[2].dot=true;}if(preset==="links")value.items.forEach(item=>{item.href=`#${item.id}`;});if(preset==="disabled")value.items[1].disabled=true;if(preset==="scroll")value.hideOnScroll=true;return value;}
export function localizeBar(value:BarExample,fa:boolean):BarExample{const localized=localizeRail({...railDefaults,items:value.items,ariaLabel:value.ariaLabel},fa);return {...value,items:localized.items,ariaLabel:localized.ariaLabel};}
export const barItems=(value:BarExample)=>railItems({...railDefaults,items:value.items});
export function barExampleCode(value:BarExample,framework:"react"|"web"){
  const q=JSON.stringify,escape=(value:string)=>value.replaceAll("&","&amp;").replaceAll('"',"&quot;").replaceAll("<","&lt;");
  if(framework==="react")return `import { useState } from "react";
import { NavigationBar, MaterialFluidProvider, registerMaterialIcons } from "materialfluid";
import { materialIcons } from "materialfluid/icons";
import "materialfluid/styles.css";
registerMaterialIcons(materialIcons);
export default function Example() {
  const [value, setValue] = useState(${q(value.value)});
  return <MaterialFluidProvider><NavigationBar ariaLabel={${q(value.ariaLabel)}} size="${value.size}"
    itemLayout="${value.itemLayout}" hideOnScroll={${value.hideOnScroll}}
    items={${JSON.stringify(barItems(value),null,2)}} value={value} onValueChange={setValue} /></MaterialFluidProvider>;
}`;
  return `<mf-navigation-bar value="${escape(value.value)}" aria-label="${escape(value.ariaLabel)}" size="${value.size}" item-layout="${value.itemLayout}"${value.hideOnScroll?" hide-on-scroll":""}>
${value.items.map(item=>`  <mf-navigation-bar-item value="${escape(item.id)}" icon="${escape(item.icon)}"${item.selectedIcon?` selected-icon="${escape(item.selectedIcon)}"`:""}${item.href?` href="${escape(item.href)}"`:""}${item.badge||item.dot?` badge="${item.dot?"":escape(item.badge)}"`:""}${item.badgeLabel?` badge-label="${escape(item.badgeLabel)}"`:""}${item.disabled?" disabled":""}>${escape(item.label||item.id)}</mf-navigation-bar-item>`).join("\n")}
</mf-navigation-bar>
<script type="module">
  import { defineMaterialFluidNavigationBar } from "materialfluid/elements";
  import { registerMaterialIcons } from "materialfluid";
  import { materialIcons } from "materialfluid/icons";
  import "materialfluid/styles.css";
  registerMaterialIcons(materialIcons);
  defineMaterialFluidNavigationBar();
  document.querySelector("mf-navigation-bar").addEventListener("change", event => console.log(event.detail.value));
</script>`;
}
