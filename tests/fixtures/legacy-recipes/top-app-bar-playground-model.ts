import type {TopAppBarType} from '../../../src/kit/top-app-bar-state';
export interface TopBarAction {id:string;icon:string;label:string;disabled:boolean;}
export interface TopBarExample {preset:string;type:TopAppBarType;titleAlignment:'start'|'center';headline:string;ariaLabel:string;leadingIcon:string;leadingLabel:string;actions:TopBarAction[];scrollable:boolean;compressible:boolean;scrollThreshold:number;scrolled:boolean;}
export const topBarPresets=['small','center','medium','large','fixed-height','manual','actions','long-title'] as const;
export function applyTopBarPreset(preset:string):TopBarExample {return {preset,type:preset==='center'||preset==='medium'||preset==='large'?preset:preset==='fixed-height'||preset==='manual'?'large':'small',titleAlignment:preset==='center'?'center':'start',headline:preset==='long-title'?'A long screen title that remains available to assistive technology':'Messages',ariaLabel:'Screen navigation',leadingIcon:'arrow-left',leadingLabel:'Back',actions:preset==='actions'?[{id:'search',icon:'search',label:'Search',disabled:false},{id:'more',icon:'more_vert',label:'More options',disabled:false}]:[{id:'search',icon:'search',label:'Search',disabled:false}],scrollable:preset!=='manual',compressible:preset!=='fixed-height',scrollThreshold:4,scrolled:false};}
export function localizeTopBar(value:TopBarExample,fa:boolean):TopBarExample {if(!fa)return value;const strings:Record<string,string>={'Messages':'پیام‌ها','Screen navigation':'پیمایش صفحه','Back':'بازگشت','Search':'جستجو','More options':'گزینه‌های بیشتر','A long screen title that remains available to assistive technology':'عنوان طولانی صفحه که برای فناوری‌های کمکی در دسترس می‌ماند'};const t=(text:string)=>strings[text]??text;return {...value,leadingIcon:value.leadingIcon==='arrow-left'&&value.leadingLabel==='Back'?'arrow-right':value.leadingIcon,headline:t(value.headline),ariaLabel:t(value.ariaLabel),leadingLabel:t(value.leadingLabel),actions:value.actions.map(action=>({...action,label:t(action.label)}))};}
export function topBarExampleCode(value:TopBarExample,framework:'react'|'web'){
 const q=JSON.stringify,escape=(text:string)=>text.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
 if(framework==='react')return `import {useRef,useLayoutEffect} from "react";
import {TopAppBar,IconButton,MaterialFluidProvider,registerMaterialIcons,type TopAppBarHandle} from "materialfluid";
import {materialIcons} from "materialfluid/icons";
import "materialfluid/styles.css";
registerMaterialIcons(materialIcons);
export default function Example(){
 const bar=useRef<TopAppBarHandle>(null);
 useLayoutEffect(()=>{${!value.scrollable?`bar.current?.setScrollState(${value.scrolled});`:''}},[]);
 return <MaterialFluidProvider><div id="appbar-scroll" style={{height:320,overflow:"auto",position:"relative"}}>
 <TopAppBar ref={bar} type="${value.type}" titleAlignment="${value.titleAlignment}" headline={${q(value.headline)}} aria-label={${q(value.ariaLabel)}} scrollTarget="appbar-scroll" scrollThreshold={${value.scrollThreshold}} noScroll={${!value.scrollable}} noCompress={${!value.compressible}} style={{position:"sticky",top:0}}${value.leadingIcon?` leading={<IconButton icon=${q(value.leadingIcon)} ariaLabel=${q(value.leadingLabel)} />}`:''}
 actions={<>{${q(value.actions)}.map(action=><IconButton key={action.id} icon={action.icon} ariaLabel={action.label} disabled={action.disabled}/>)}</>} />
 <div style={{height:700,padding:16}}>Scroll this area</div>
 </div></MaterialFluidProvider>;
}`;
 return `<div id="appbar-scroll" style="height:320px;overflow:auto;position:relative">
 <mf-top-app-bar type="${value.type}" title-alignment="${value.titleAlignment}" headline="${escape(value.headline)}" aria-label="${escape(value.ariaLabel)}" scroll-target="appbar-scroll" scroll-threshold="${value.scrollThreshold}"${!value.scrollable?' no-scroll':''}${!value.compressible?' no-compress':''} style="display:block;position:sticky;top:0">
 ${value.leadingIcon?`<mf-icon-button slot="leading" icon="${escape(value.leadingIcon)}" aria-label="${escape(value.leadingLabel)}"></mf-icon-button>`:''}
 ${value.actions.map(action=>`<mf-icon-button slot="trailing" icon="${escape(action.icon)}" aria-label="${escape(action.label)}"${action.disabled?' disabled':''}></mf-icon-button>`).join('\n ')}
 </mf-top-app-bar><div style="height:700px;padding:16px">Scroll this area</div>
</div>
<script type="module">
 import {defineMaterialFluidTopAppBar,defineMaterialFluidIconButton} from "materialfluid/elements";
 import {registerMaterialIcons} from "materialfluid";
 import {materialIcons} from "materialfluid/icons";
 import "materialfluid/styles.css";
 registerMaterialIcons(materialIcons);defineMaterialFluidIconButton();defineMaterialFluidTopAppBar();
 const bar=document.querySelector('mf-top-app-bar');await bar.updateComplete;${!value.scrollable?`bar.setScrollState(${value.scrolled});`:''}
</script>`;
}
