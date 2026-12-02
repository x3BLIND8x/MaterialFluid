import type {MenuContent,MenuVariant,MenuColor,MenuPosition} from '../../../src/kit/menu-state';
export interface MenuExampleItem {id:string;type:'item'|'checkbox'|'radio'|'divider'|'gap'|'label';checked?:boolean;group?:string;text:string;icon:string;supportingText:string;shortcut:string;disabled:boolean;destructive:boolean;children:MenuExampleItem[];}
export interface MenuExample {preset:string;modal:boolean;variant:MenuVariant;color:MenuColor;size:'sm'|'md'|'lg';trigger:string;ariaLabel:string;selected:string;open:boolean;position:MenuPosition;offset:number;width:string;maxHeight:string;closeOnSelect:boolean;closeOnClickOutside:boolean;closeOnEscape:boolean;closeOnResize:boolean;openSubmenuOnHover:boolean;autoFlip:boolean;manualOpen:boolean;layer:'default'|'top';items:MenuExampleItem[];}
const item=(id:string,text:string):MenuExampleItem=>({id,text,type:'item',icon:'',supportingText:'',shortcut:'',disabled:false,destructive:false,children:[]});
export const menuPresets=['standard','checkboxes','radio','icons','supporting','groups','submenus','selected','persistent','manual','disabled'] as const;
export const menuDefaults:MenuExample={preset:'standard',modal:false,variant:'baseline',color:'standard',size:'md',trigger:'Edit',ariaLabel:'Edit actions',selected:'',open:false,position:'bottom-start',offset:0,width:'',maxHeight:'320px',closeOnSelect:true,closeOnClickOutside:true,closeOnEscape:true,closeOnResize:false,openSubmenuOnHover:true,autoFlip:true,manualOpen:false,layer:'default',items:[item('cut','Cut'),item('copy','Copy'),item('paste','Paste')]};
export function applyMenuPreset(preset:string):MenuExample {const value=structuredClone(menuDefaults);value.preset=preset;if(preset==='checkboxes'){value.closeOnSelect=false;value.items=[{...item('notifications','Notifications'),type:'checkbox',checked:true},{...item('sound','Sound'),type:'checkbox'}];}if(preset==='radio'){value.closeOnSelect=false;value.items=['Small','Medium','Large'].map((text,index)=>({...item('size-'+index,text),type:'radio' as const,group:'size',checked:index===1}));}if(preset==='baseline')value.variant='baseline';if(preset==='icons')value.items.forEach((item,index)=>{item.icon=['content_cut','content_copy','content_paste'][index];item.shortcut=['Ctrl+X','Ctrl+C','Ctrl+V'][index];});if(preset==='supporting'){value.items[1].supportingText='Anyone with the link';value.items[2].text='Delete';value.items[2].destructive=true;}if(preset==='groups')value.items.splice(2,0,{...item('group-gap',''),type:'gap'});if(preset==='submenus'){value.items[1].text='Export as';value.items[1].children=[item('pdf','PDF'),item('png','PNG')];}if(preset==='selected'){value.selected='copy';value.closeOnSelect=false;}if(preset==='persistent'){value.closeOnSelect=false;value.closeOnClickOutside=false;value.closeOnEscape=true;}if(preset==='manual'){value.manualOpen=true;value.trigger='Open with API';}if(preset==='disabled')value.items[2].disabled=true;return value;}
export function localizeMenu(value:MenuExample,fa:boolean):MenuExample {if(!fa)return value;const strings:Record<string,string>={'Edit':'ویرایش','Edit actions':'عملیات ویرایش','Cut':'برش','Copy':'کپی','Paste':'چسباندن','Delete':'حذف','Anyone with the link':'هر کسی که پیوند را دارد','Export as':'خروجی گرفتن','Open with API':'باز کردن با API'};const t=(value:string)=>strings[value]??value,localize=(items:MenuExampleItem[]):MenuExampleItem[]=>items.map(item=>({...item,text:t(item.text),supportingText:t(item.supportingText),children:localize(item.children)}));return {...value,trigger:t(value.trigger),ariaLabel:t(value.ariaLabel),items:localize(value.items)};}
export function menuConfigs(items:readonly MenuExampleItem[]):MenuContent[]{return items.map(item=>item.type==='divider'||item.type==='gap'?{type:item.type,id:item.id}:{id:item.id,text:item.text,kind:['label','checkbox','radio'].includes(item.type)?item.type as 'label'|'checkbox'|'radio':undefined,defaultChecked:item.checked,group:item.group,icon:item.icon||undefined,supportingText:item.supportingText||undefined,shortcut:item.shortcut||undefined,disabled:item.disabled,destructive:item.destructive,submenu:item.children.length?menuConfigs(item.children):undefined});}
export function menuExampleCode(value:MenuExample,framework:'react'|'web'){
  const q=JSON.stringify,escape=(value:string)=>value.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
  if(framework==='react')return `import { useRef, useState } from "react";
import { Menu, Button, MaterialFluidProvider, registerMaterialIcons, type MenuHandle } from "materialfluid";
import { materialIcons } from "materialfluid/icons";
import "materialfluid/styles.css";
registerMaterialIcons(materialIcons);
export default function Example() {
  const menu = useRef<MenuHandle>(null);
  const [open, setOpen] = useState(${value.open});
  const [selected, setSelected] = useState<string | null>(${q(value.selected||null)});
  return <MaterialFluidProvider><Menu ref={menu}
    trigger={<Button${value.manualOpen?' onClick={event => menu.current?.open(event.nativeEvent)}':''}>{${q(value.trigger)}}</Button>}
    ariaLabel={${q(value.ariaLabel)}} variant="baseline" color="${value.color}" size="${value.size}"
    modal={${value.modal??false}} position="${value.position}" offset={${value.offset}} width={${q(value.width||undefined)}} maxHeight={${q(value.maxHeight||undefined)}}${value.layer==='top'?' layer="top"':''}
    closeOnSelect={${value.closeOnSelect}} closeOnClickOutside={${value.closeOnClickOutside}} closeOnEscape={${value.closeOnEscape}} closeOnResize={${value.closeOnResize}}
    openSubmenuOnHover={${value.openSubmenuOnHover}} autoFlip={${value.autoFlip}} manualOpen={${value.manualOpen}}
    items={${JSON.stringify(menuConfigs(value.items),null,2)}} open={open} onOpenChange={setOpen}
    selected={selected} onSelect={event => setSelected(event.value)} /></MaterialFluidProvider>;
}`;
  const declarations=(items:MenuExampleItem[],depth=1):string=>items.map(item=>`${'  '.repeat(depth)}<mf-menu-item${item.type==='divider'||item.type==='gap'?` ${item.type}`:` value="${escape(item.id)}"${item.icon?` icon="${escape(item.icon)}"`:''}${item.shortcut?` shortcut="${escape(item.shortcut)}"`:''}${item.supportingText?` supporting-text="${escape(item.supportingText)}"`:''}${item.disabled?' disabled':''}${item.destructive?' destructive':''}${['label','checkbox','radio'].includes(item.type)?` kind="${item.type}"`:''}${item.checked?' checked':''}${item.group?` group="${escape(item.group)}"`:''}`}>${escape(item.text)}${item.children.length?`\n${declarations(item.children,depth+1)}\n${'  '.repeat(depth)}`:''}</mf-menu-item>`).join('\n');
  return `<mf-button id="edit-menu-opener" type="button">${escape(value.trigger)}</mf-button>
<mf-menu id="edit-menu" anchor="edit-menu-opener" aria-label="${escape(value.ariaLabel)}" variant="baseline" color="${value.color}" size="${value.size}" modal="${value.modal??false}" position="${value.position}" offset="${value.offset}" layer="${value.layer}"${value.width?` width="${escape(value.width)}"`:''}${value.maxHeight?` max-height="${escape(value.maxHeight)}"`:''}${value.open?' open':''}
  close-on-select="${value.closeOnSelect}" close-on-click-outside="${value.closeOnClickOutside}" close-on-escape="${value.closeOnEscape}" close-on-resize="${value.closeOnResize}" open-submenu-on-hover="${value.openSubmenuOnHover}" auto-flip="${value.autoFlip}"${value.manualOpen?' manual-open':''}>
${declarations(value.items)}
</mf-menu>
<script type="module">
  import { defineMaterialFluidMenu, defineMaterialFluidButton } from "materialfluid/elements";
  import { registerMaterialIcons } from "materialfluid";
  import { materialIcons } from "materialfluid/icons";
  import "materialfluid/styles.css";
  registerMaterialIcons(materialIcons);
  defineMaterialFluidButton();
  defineMaterialFluidMenu();
  const menu = document.querySelector("#edit-menu");
  await menu.updateComplete;
  menu.setSelected(${q(value.selected||null).replaceAll('<','\\u003c')});
  menu.addEventListener("select", event => menu.setSelected(event.detail.value));${value.manualOpen?'\n  document.querySelector("#edit-menu-opener").addEventListener("click", event => menu.show(event));':''}
</script>`;
}
