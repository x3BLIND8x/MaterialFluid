import type {TabConfig} from '../../../src/kit/tabs-state';
export interface TabsExampleItem {value:string;text:string;icon:string;ariaLabel:string;badge:string;disabled:boolean;content:string;}
export interface TabsExample {preset:string;variant:'cards'|'ghost'|'primary';size:'sm'|'md'|'lg';orientation:'horizontal'|'vertical';autoActivate:boolean;scrollable:boolean;ariaLabel:string;value:string;items:TabsExampleItem[];}
export const tabsPresets=['standard','primary','ghost','icons','icon-only','badges','disabled','scrollable','vertical','unselected'] as const;
export const tabsDefaults:TabsExample={preset:'standard',variant:'cards',size:'md',orientation:'horizontal',autoActivate:false,scrollable:true,ariaLabel:'Library views',value:'all',items:[{value:'all',text:'All',icon:'',ariaLabel:'',badge:'',disabled:false,content:'Everything in your library.'},{value:'saved',text:'Saved',icon:'',ariaLabel:'',badge:'',disabled:false,content:'Your saved items.'},{value:'recent',text:'Recent',icon:'',ariaLabel:'',badge:'',disabled:false,content:'Your recently opened items.'}]};
export function applyTabsPreset(preset:string):TabsExample {const value=structuredClone(tabsDefaults);value.preset=preset;if(preset==='primary')value.variant='primary';if(preset==='ghost')value.variant='ghost';if(preset==='icons'||preset==='icon-only'){value.items.forEach((item,index)=>{item.icon=['home','bookmark','history'][index];if(preset==='icon-only'){item.ariaLabel=item.text;item.text='';}});}if(preset==='badges'){value.items[1].badge='8';value.items[2].badge='New';}if(preset==='disabled')value.items[1].disabled=true;if(preset==='vertical')value.orientation='vertical';if(preset==='unselected')value.value='';if(preset==='scrollable')value.items.push(...Array.from({length:5},(_,index)=>({value:`collection-${index+1}`,text:`Collection ${index+1}`,icon:'',ariaLabel:'',badge:'',disabled:false,content:`Items in collection ${index+1}.`})));return value;}
export function localizeTabs(value:TabsExample,fa:boolean):TabsExample {if(!fa)return value;const translations:Record<string,string>={'Library views':'نمای کتابخانه','All':'همه','Saved':'ذخیره‌شده','Recent':'اخیر','Everything in your library.':'همه موارد کتابخانه شما.','Your saved items.':'موارد ذخیره‌شده شما.','Your recently opened items.':'مواردی که اخیراً باز کرده‌اید.','New':'جدید'};const t=(text:string)=>translations[text]??text;return {...value,ariaLabel:t(value.ariaLabel),items:value.items.map(item=>({...item,text:t(item.text),ariaLabel:t(item.ariaLabel),badge:t(item.badge),content:t(item.content)}))};}
export function tabsConfigs(value:TabsExample):TabConfig[]{return value.items.map(item=>({...item,text:item.text,icon:item.icon||undefined,ariaLabel:item.ariaLabel||undefined,badge:item.badge||undefined}));}
export function tabsExampleCode(value:TabsExample,framework:'react'|'web'){
  const q=JSON.stringify,escape=(text:string)=>text.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
  if(framework==='react')return `import { useState } from "react";
import { Tabs, MaterialFluidProvider, registerMaterialIcons } from "materialfluid";
import { materialIcons } from "materialfluid/icons";
import "materialfluid/styles.css";
registerMaterialIcons(materialIcons);
export default function Example() {
  const [value, setValue] = useState<string | null>(${q(value.value||null)});
  return <MaterialFluidProvider><Tabs ariaLabel={${q(value.ariaLabel)}} variant="${value.variant}" size="${value.size}"
    orientation="${value.orientation}" autoActivate={${value.autoActivate}} scrollable={${value.scrollable}}
    tabs={${JSON.stringify(tabsConfigs(value),null,2)}} value={value} onValueChange={setValue} /></MaterialFluidProvider>;
}`;
  return `<mf-tabs id="library-tabs" aria-label="${escape(value.ariaLabel)}"${value.value?` value="${escape(value.value)}"`:''} variant="${value.variant}" size="${value.size}" orientation="${value.orientation}" auto-activate="${value.autoActivate}" scrollable="${value.scrollable}">
${value.items.map(item=>`  <mf-tab value="${escape(item.value)}"${item.icon?` icon="${escape(item.icon)}"`:''}${item.ariaLabel?` aria-label="${escape(item.ariaLabel)}"`:''}${item.badge?` badge="${escape(item.badge)}"`:''}${item.disabled?' disabled':''}>${escape(item.text)}</mf-tab>`).join('\n')}
</mf-tabs>
<div id="library-panels"></div>
<script type="module">
  import { defineMaterialFluidTabs } from "materialfluid/elements";
  import { registerMaterialIcons } from "materialfluid";
  import { materialIcons } from "materialfluid/icons";
  import "materialfluid/styles.css";
  registerMaterialIcons(materialIcons);
  // Create external panels before upgrading the group. Text is never parsed as HTML.
  const panels = ${JSON.stringify(value.items.map(item=>({value:item.value,text:item.content}))).replaceAll('<','\\u003c')};
  const scopedId = (prefix, value) => /^[\\w-]*$/.test(value)
    ? prefix + "-library-tabs-" + value
    : prefix + "x-library-tabs-" + value.replace(/[^A-Za-z0-9-]/gu, char => char === "_" ? "__" : "_" + char.codePointAt(0).toString(16) + "_");
  for (const item of panels) {
    const panel = document.createElement("section");
    panel.id = scopedId("tabpanel", item.value);
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", scopedId("tab", item.value));
    panel.textContent = item.text;
    document.querySelector("#library-panels").append(panel);
  }
  defineMaterialFluidTabs();
  document.querySelector("mf-tabs").addEventListener("change", event => console.log(event.detail.value));
</script>`;
}
