export interface DrawerExampleItem {type:'item'|'section'|'divider';id:string;label:string;icon:string;selectedIcon:string;badge:string;disabled:boolean;}
export interface DrawerExample {preset:string;variant:'standard'|'modal';position:'start'|'end';width:number;dense:boolean;size:'sm'|'md'|'lg';open:boolean;dismissible:boolean;headline:string;ariaLabel:string;value:string;items:DrawerExampleItem[];}
const item=(id:string,label:string,icon=''):DrawerExampleItem=>({type:'item',id,label,icon,selectedIcon:'',badge:'',disabled:false});
export const drawerPresets=['standard','modal','end','dense','badges','sections','disabled'] as const;
export const drawerDefaults:DrawerExample={preset:'standard',variant:'standard',position:'start',width:320,dense:false,size:'md',open:true,dismissible:true,headline:'Mail',ariaLabel:'Workspace',value:'inbox',items:[item('inbox','Inbox','mail'),item('outbox','Outbox','send'),item('saved','Saved','star')]};
export function applyDrawerPreset(preset:string):DrawerExample{
  const value=structuredClone(drawerDefaults);value.preset=preset;
  if(preset==='modal'){value.variant='modal';value.open=false;}if(preset==='end')value.position='end';if(preset==='dense')value.dense=true;
  if(preset==='badges'){value.items[0].badge='24';value.items[2].badge='New';}
  if(preset==='sections')value.items=[{...item('mail-section','Mail'),type:'section'},...value.items.slice(0,2),{...item('divider',''),type:'divider'},{...item('labels-section','Labels'),type:'section'},value.items[2]];
  if(preset==='disabled')value.items[1].disabled=true;return value;
}
const translations:Record<string,string>={Mail:'نامه',Workspace:'فضای کار',Inbox:'صندوق ورودی',Outbox:'صندوق خروجی',Saved:'ذخیره‌شده',Labels:'برچسب‌ها',New:'جدید'};
export function localizeDrawer(value:DrawerExample,fa:boolean):DrawerExample{if(!fa)return value;return {...value,headline:translations[value.headline]??value.headline,ariaLabel:translations[value.ariaLabel]??value.ariaLabel,items:value.items.map(item=>({...item,label:translations[item.label]??item.label,badge:translations[item.badge]??item.badge}))};}
export const drawerItems=(value:DrawerExample)=>value.items.map(item=>item.type==='divider'?{type:'divider' as const}:item.type==='section'?{type:'section' as const,label:item.label}:{id:item.id,label:item.label,icon:item.icon||undefined,selectedIcon:item.selectedIcon||undefined,badge:item.badge||undefined,disabled:item.disabled});
export function drawerExampleCode(value:DrawerExample,framework:'react'|'web',fa=false){
  const q=JSON.stringify,optional=value.items.some(item=>[item.icon,item.selectedIcon].some(icon=>icon&&!['home','mail','send','star','settings'].includes(icon)));
  if(framework==='react')return `import { useState } from "react";
import { NavigationDrawer, Button, MaterialFluidProvider${optional?', registerMaterialIcons':''} } from "materialfluid";
import "materialfluid/styles.css";${optional?'\nimport { materialIcons } from "materialfluid/icons";\nregisterMaterialIcons(materialIcons);':''}

export default function Example() {
  const [value, setValue] = useState(${q(value.value)});
  const [open, setOpen] = useState(${value.open});
  return <MaterialFluidProvider${fa?' locale="fa"':''}>
    <Button onClick={() => setOpen(true)}>${fa?'باز کردن پیمایش':'Open navigation'}</Button>
    <NavigationDrawer variant="${value.variant}" position="${value.position}" width={${value.width}} size="${value.size}"
      dense={${value.dense}} dismissible={${value.dismissible}} headline={${q(value.headline)}} ariaLabel={${q(value.ariaLabel)}}
      open={open} onOpenChange={setOpen} value={value || null} onValueChange={setValue}
      items={${JSON.stringify(drawerItems(value),null,2)}} />
  </MaterialFluidProvider>;
}`;
  const escape=(text:string)=>text.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  return `<button id="open-navigation" type="button">${fa?'باز کردن پیمایش':'Open navigation'}</button>
<mf-navigation-drawer id="workspace-drawer" value="${escape(value.value)}" headline="${escape(value.headline)}" aria-label="${escape(value.ariaLabel)}" position="${value.position}" width="${value.width}" size="${value.size}"${fa?' locale="fa"':''}${value.variant==='modal'?' modal':''}${value.open?' open':''}${value.dense?' dense':''}${!value.dismissible?' dismissible="false"':''}>
${value.items.map(item=>item.type==='divider'?'  <mf-navigation-drawer-item type="divider"></mf-navigation-drawer-item>':item.type==='section'?`  <mf-navigation-drawer-item type="section">${escape(item.label)}</mf-navigation-drawer-item>`:`  <mf-navigation-drawer-item value="${escape(item.id)}"${item.icon?` icon="${escape(item.icon)}"`:''}${item.selectedIcon?` selected-icon="${escape(item.selectedIcon)}"`:''}${item.badge?` badge="${escape(item.badge)}"`:''}${item.disabled?' disabled':''}>${escape(item.label)}</mf-navigation-drawer-item>`).join('\n')}
</mf-navigation-drawer>
<script type="module">
  import { defineMaterialFluidNavigationDrawer } from "materialfluid/elements";
  import "materialfluid/styles.css";${optional?'\n  import { registerMaterialIcons } from "materialfluid";\n  import { materialIcons } from "materialfluid/icons";\n  registerMaterialIcons(materialIcons);':''}
  defineMaterialFluidNavigationDrawer();
  const drawer = document.querySelector("#workspace-drawer");
  document.querySelector("#open-navigation").addEventListener("click", () => drawer.show());
  drawer.addEventListener("change", event => console.log(event.detail.value));
</script>`;
}
