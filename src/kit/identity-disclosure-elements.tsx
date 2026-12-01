import {createRoot,type Root} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {Avatar,AvatarGroup,type AvatarHandle,type AvatarProps} from './avatar';
import {Accordion,type AccordionHandle,type AccordionProps} from './accordion';
import {MaterialFluidProvider} from './provider';
import {inheritedProviderTokens} from './provider-inheritance';
const ElementBase=(typeof HTMLElement==='undefined'?class{}:HTMLElement) as typeof HTMLElement;
export class SurfaceElement extends ElementBase {
 protected root?:Root;protected mount?:HTMLDivElement;protected handle:AvatarHandle|AccordionHandle|HTMLDivElement|HTMLLIElement|null=null;private queued=false;private completion=Promise.resolve();private observer?:MutationObserver;
 get updateComplete(){return Promise.resolve().then(()=>this.completion);}
 connectedCallback(){if(!this.mount){this.mount=document.createElement('div');this.append(this.mount);}if(!this.root)this.root=createRoot(this.mount);const outer=this.parentElement?.closest<HTMLElement>('.mf-root');if(outer){this.observer=new MutationObserver(()=>this.schedule());this.observer.observe(outer,{attributes:true,attributeFilter:['style','data-theme','lang','dir','data-motion']});}this.schedule();}
 disconnectedCallback(){this.observer?.disconnect();queueMicrotask(()=>{if(!this.isConnected){this.root?.unmount();this.root=undefined;this.handle=null;}});}
 attributeChangedCallback(){this.schedule();}
 protected content(){return <span/>;}
 protected schedule(){if(this.queued||!this.isConnected||!this.root)return;this.queued=true;this.completion=new Promise(resolve=>queueMicrotask(()=>{this.queued=false;if(this.root&&this.isConnected){const outer=this.parentElement?.closest<HTMLElement>('.mf-root'),theme=this.getAttribute('theme')??outer?.dataset.theme;flushSync(()=>this.root!.render(<MaterialFluidProvider theme={theme==='dark'?'dark':theme==='light'?'light':'system'} locale={(this.getAttribute('locale')??outer?.lang)==='fa'?'fa':'en'} dir={(this.getAttribute('dir')??outer?.dir)==='rtl'?'rtl':'ltr'} style={inheritedProviderTokens(outer??null)}>{this.content()}</MaterialFluidProvider>));}resolve();}));}
 get element(){return this.handle;}
 destroy(){this.observer?.disconnect();this.root?.unmount();this.root=undefined;this.handle=null;}
}
export class MaterialFluidAvatarElement extends SurfaceElement {
 static observedAttributes=['name','src','color','size','tooltip','tooltip-text','theme','locale','dir'];
 private tooltipOptions:AvatarProps['tooltip'];
 get tooltip():NonNullable<AvatarProps['tooltip']>{if(this.tooltipOptions!==undefined)return this.tooltipOptions;const mode=this.getAttribute('tooltip');if(mode==='false')return false;if(mode==='profile')return 'profile';if(mode==='rich')return {variant:'rich',title:this.getAttribute('name')??'',text:this.getAttribute('tooltip-text')??'',avatar:{name:this.getAttribute('name')??'',src:this.getAttribute('src')??undefined}};return true;}
 set tooltip(value:NonNullable<AvatarProps['tooltip']>){this.tooltipOptions=value;this.schedule();}
 setTooltip(value:NonNullable<AvatarProps['tooltip']>){this.tooltip=value;return this;}
 protected content(){return <Avatar tooltip={this.tooltip} tooltipText={this.getAttribute('tooltip-text')??undefined} ref={node=>{this.handle=node as AvatarHandle|null;}} name={this.getAttribute('name')??''} src={this.getAttribute('src')??undefined} color={(this.getAttribute('color')??undefined) as AvatarProps['color']} size={(this.getAttribute('size')??'md') as AvatarProps['size']}/>;}
 setName(value:string){this.setAttribute('name',value);return this;}getName(){return this.getAttribute('name')??'';}
 setSrc(value:string|undefined){if(value)this.setAttribute('src',value);else this.removeAttribute('src');return this;}getSrc(){return this.getAttribute('src')??undefined;}
 setColor(value:AvatarProps['color']){if(value)this.setAttribute('color',value);else this.removeAttribute('color');return this;}
 setSize(value:NonNullable<AvatarProps['size']>){this.setAttribute('size',value);return this;}
}
export class MaterialFluidAvatarGroupElement extends SurfaceElement {
 static observedAttributes=['label','max','hover','theme','locale','dir'];private entries:AvatarProps[]=[];
 get items(){return this.entries.map(item=>({...item}));}set items(value:AvatarProps[]){this.entries=value.map(item=>({...item}));this.schedule();}
 protected content(){const max=Number(this.getAttribute('max')??4);return <AvatarGroup ref={node=>{this.handle=node;}} label={this.getAttribute('label')??'Team'} max={Number.isFinite(max)?max:4} hover={this.getAttribute('hover')!=='false'}>{this.entries.map((item,index)=><Avatar key={index} {...item}/>)}</AvatarGroup>;}
}
export function defineMaterialFluidAvatarGroup(name='mf-avatar-group'){if(typeof customElements!=='undefined'&&!customElements.get(name))customElements.define(name,name==='mf-avatar-group'?MaterialFluidAvatarGroupElement:class extends MaterialFluidAvatarGroupElement{});}
export class MaterialFluidAccordionElement extends SurfaceElement {
 static observedAttributes=['type','value','size','theme','locale','dir'];
 private entries:AccordionProps['items']=[];
 get items(){return this.entries.map(item=>({...item}));}set items(value:AccordionProps['items']){this.entries=value.map(item=>({...item}));this.schedule();}
 private get selection():string|string[]{const value=this.getAttribute('value')??'';if(this.getAttribute('type')!=='multiple')return value;try{const parsed:unknown=JSON.parse(value||'[]');return Array.isArray(parsed)?parsed.filter((item):item is string=>typeof item==='string'):[];}catch{return [];}}
 protected content(){const shared={ref:(node:AccordionHandle|null)=>{this.handle=node;},items:this.entries,size:(this.getAttribute('size')??'md') as AccordionProps['size'],'aria-label':this.getAttribute('aria-label')??undefined};const change=(value:string|string[])=>{this.setAttribute('value',Array.isArray(value)?JSON.stringify(value):value);this.dispatchEvent(new CustomEvent('change',{detail:{value},bubbles:true,composed:true}));};return this.getAttribute('type')==='multiple'?<Accordion {...shared} type="multiple" value={this.selection as string[]} onValueChange={change}/>:<Accordion {...shared} type="single" value={this.selection as string} onValueChange={change}/>;}
 getValue(){const value=this.selection;return Array.isArray(value)?[...value]:value;}setValue(value:string|string[]){this.setAttribute('value',Array.isArray(value)?JSON.stringify(value):value);return this;}
 open(value:string){(this.handle as AccordionHandle|null)?.open(value);return this;}close(value:string){(this.handle as AccordionHandle|null)?.close(value);return this;}toggle(value:string){(this.handle as AccordionHandle|null)?.toggle(value);return this;}expandAll(){(this.handle as AccordionHandle|null)?.expandAll();return this;}collapseAll(){(this.handle as AccordionHandle|null)?.collapseAll();return this;}
}
export function defineMaterialFluidAvatar(name='mf-avatar'){if(typeof customElements!=='undefined'&&!customElements.get(name))customElements.define(name,name==='mf-avatar'?MaterialFluidAvatarElement:class extends MaterialFluidAvatarElement{});}
export function defineMaterialFluidAccordion(name='mf-accordion'){if(typeof customElements!=='undefined'&&!customElements.get(name))customElements.define(name,name==='mf-accordion'?MaterialFluidAccordionElement:class extends MaterialFluidAccordionElement{});}
declare global {interface HTMLElementTagNameMap {'mf-avatar':MaterialFluidAvatarElement;'mf-avatar-group':MaterialFluidAvatarGroupElement;'mf-accordion':MaterialFluidAccordionElement;}}
