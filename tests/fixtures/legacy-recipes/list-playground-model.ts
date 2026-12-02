import {cardPreviewImage} from './card-playground-model.ts';
export interface ListExample {preset:string;variant:'standard'|'segmented';lines:1|2|3;leading:'none'|'icon'|'avatar'|'image'|'video';trailing:'none'|'icon'|'text'|'checkbox'|'radio'|'switch'|'button';dividers:'none'|'full'|'inset';subheader:string;headlines:string[];supportingText:string;overline:string;ariaLabel:string;leadingIcon:string;trailingIcon:string;mediaSrc:string;selection:'none'|'single'|'multiple';disabledLast:boolean;selected:string[];}
export const listPresets=['one-line','two-line','three-line','segmented','avatars','images','video','checkboxes','radios','switches','actions','dividers','disabled'] as const;
export function applyListPreset(preset:string):ListExample {return {preset,variant:preset==='segmented'?'segmented':'standard',lines:preset==='three-line'?3:preset==='two-line'?2:1,leading:preset==='avatars'?'avatar':preset==='images'?'image':preset==='video'?'video':'icon',trailing:preset==='checkboxes'?'checkbox':preset==='radios'?'radio':preset==='switches'?'switch':preset==='actions'?'button':'none',dividers:preset==='dividers'?'inset':'none',subheader:preset==='dividers'?'Team':'',headlines:['Ava Reed','Noah Kim','Mia Chen'],supportingText:'Available for a conversation',overline:'Design team',ariaLabel:'Team members',leadingIcon:'heart',trailingIcon:'menu',mediaSrc:cardPreviewImage,selection:['checkboxes','switches'].includes(preset)?'multiple':'single',disabledLast:preset==='disabled',selected:[]};}
export function normalizeListExample(value:ListExample):ListExample {let next={...value};if(next.variant==='segmented')next.dividers='none';if(next.trailing==='radio')next={...next,selection:'single',selected:next.selected.slice(0,1)};if(['checkbox','switch'].includes(next.trailing)&&next.selection==='none')next.selection='multiple';if(next.selection==='none')next.selected=[];return next;}
export function localizeList(value:ListExample,fa:boolean):ListExample {if(!fa)return value;const words:Record<string,string>={'Ava Reed':'آوا رضایی','Noah Kim':'نوید کیانی','Mia Chen':'مینا احمدی','Available for a conversation':'آماده گفت‌وگو','Design team':'گروه طراحی','Team members':'اعضای گروه','Team':'گروه'};const t=(text:string)=>words[text]??text;return {...value,headlines:value.headlines.map(t),supportingText:t(value.supportingText),overline:t(value.overline),ariaLabel:t(value.ariaLabel)};}
/** One item factory is emitted into both recipes, so their configured anatomy stays identical. */
export function listItemFactory(value:ListExample,typed=false){const q=JSON.stringify;return `const config${typed?":{variant:'standard'|'segmented';leading:string;trailing:string;selection:'none'|'single'|'multiple';lines:1|2|3;headlines:string[];subheader:string;disabledLast:boolean;selected:string[];mediaSrc:string;leadingIcon:string;trailingIcon:string;supportingText:string;overline:string;dividers:string;ariaLabel:string;preset:string}":""}=${q(value)};
const items${typed?":ListItemData[]":""}=[];
if(config.subheader)items.push({kind:'subheader',headline:config.subheader});
config.headlines.forEach((headline,index)=>{
 const id=String(index),disabled=config.disabledLast&&index===config.headlines.length-1;
 const checked=selected.includes(id),setChecked=${typed?"(next:boolean)":"next"}=>setSelected(current=>next?(config.selection==='single'?[id]:[...new Set([...current,id])]):current.filter(value=>value!==id));
 const leading${typed?":ListSlot|undefined":""}=config.leading==='none'?undefined:{type:${typed?"config.leading as 'icon'|'avatar'|'image'|'video'":'config.leading'},content:config.leading==='icon'?config.leadingIcon:config.leading==='avatar'?h(Avatar,{name:headline}):config.leading==='video'?h('img',{src:config.mediaSrc,alt:''}):config.mediaSrc};
 let trailing${typed?":ListSlot|undefined":""}=config.trailing==='none'?undefined:{type:config.trailing==='icon'?'icon':'text',content:config.trailing==='icon'?config.trailingIcon:'09:41'};
 if(config.trailing==='checkbox')trailing={type:'control',content:h(Checkbox,{checked,disabled,ariaLabel:headline,onCheckedChange:${typed?"(next:boolean|\"indeterminate\")":"next"}=>setChecked(next===true)})};
 if(config.trailing==='switch')trailing={type:'control',content:h(Switch,{checked,disabled,ariaLabel:headline,onCheckedChange:${typed?"(next:boolean|\"indeterminate\")":"next"}=>setChecked(next===true)})};
 if(config.trailing==='radio')trailing={type:'control',content:h(Radios,{name:radioName,value:selected[0]??'',options:[{value:id,label:'',ariaLabel:headline,disabled}],onValueChange:${typed?"(next:string|null)":"next"}=>setSelected(next?[next]:[])})};
 if(config.trailing==='button')trailing={type:'custom',content:h(IconButton,{icon:config.trailingIcon,ariaLabel:'More: '+headline,disabled})};
 items.push({id,headline,lines:config.lines,supportingText:config.lines>1?config.supportingText:undefined,overline:config.lines===3?config.overline:undefined,leading,trailing,disabled});
 if(config.dividers!=='none'&&index<config.headlines.length-1)items.push({kind:'divider',inset:config.dividers==='inset'});
});`;}
export function listExampleCode(input:ListExample,framework:'react'|'web'){const value=normalizeListExample(input),q=JSON.stringify;const imports=`import {createElement as h,useId,useState} from "react";
import {List,Avatar,Checkbox,Switch,Radios,IconButton,MaterialFluidProvider,registerMaterialIcons} from "materialfluid";
import type {ListItemData,ListSlot} from "materialfluid";
import {materialIcons} from "materialfluid/icons";import "materialfluid/styles.css";
registerMaterialIcons(materialIcons);`;
if(framework==='react')return `${imports}
export default function Example(){
 const [selected,setSelected]=useState<string[]>(${q(value.selected)}),radioName=useId();
 ${listItemFactory(value,true)}
 return <MaterialFluidProvider><List items={items} ariaLabel={config.ariaLabel} variant={config.variant} selection={config.selection} values={selected} onSelectionChange={({values})=>setSelected(values)}/></MaterialFluidProvider>;
}`;
return `<mf-list></mf-list>
<script type="module">
import React from "react";
const h=React.createElement;
import {Avatar,Checkbox,Switch,Radios,IconButton,registerMaterialIcons} from "materialfluid";
import {materialIcons} from "materialfluid/icons";
import {defineMaterialFluidList} from "materialfluid/elements";
import "materialfluid/styles.css";
registerMaterialIcons(materialIcons);defineMaterialFluidList();
const list=document.querySelector('mf-list'),radioName='list-radio';
let selected=${q(value.selected)};
function setSelected(next){selected=typeof next==='function'?next(selected):next;render();}
function render(){
 ${listItemFactory(value)}
 list.setAttribute('aria-label',config.ariaLabel);list.setAttribute('variant',config.variant);list.setAttribute('selection',config.selection);
 list.items=items;list.values=selected;
}
list.addEventListener('change',event=>{selected=event.detail.values;render();});
render();await list.updateComplete;
</script>`;}
