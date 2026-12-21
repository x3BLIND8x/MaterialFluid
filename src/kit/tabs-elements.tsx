import {createRoot,type Root} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {Tabs,type TabsHandle,type TabConfig,type TabHandle,type TabsChangeEvent,type TabsIndicatorConfig} from './navigation';
import {MaterialFluidProvider} from './provider';
import {configFromTabHandle} from './tabs-api';
const ElementBase=(typeof HTMLElement==='undefined'?class{}:HTMLElement) as typeof HTMLElement;
/** Inert declarations remain owned by their author; the group renders the shared Tabs. */
export class MaterialFluidTabElement extends ElementBase {
  connectedCallback(){if(!this.hidden)this.hidden=true;}
  get value(){return this.getAttribute('value')??this.label;}set value(value:string){this.setAttribute('value',value);}
  get label(){return this.getAttribute('label')??this.textContent?.trim()??'';}set label(value:string){this.setAttribute('label',value);}
  get icon(){return this.getAttribute('icon')??'';}set icon(value:string){this.setAttribute('icon',value);}
  get badge(){return this.getAttribute('badge');}set badge(value:string|number|null){if(value===null)this.removeAttribute('badge');else this.setAttribute('badge',String(value));}
  get disabled(){return this.hasAttribute('disabled');}set disabled(value:boolean){this.toggleAttribute('disabled',value);}
}
export class MaterialFluidTabsElement extends ElementBase {
  static observedAttributes=['value','variant','aria-label','orientation','auto-activate','scrollable','size','theme','locale','motion','dir','color-preset','accent-seed'];
  private root?:Root;private mount?:HTMLDivElement;private handle:TabsHandle|null=null;private observer?:MutationObserver;
  private configs:readonly TabConfig[]=[];private explicit=false;private dirty=false;private live:string|null=null;private queued=false;private dead=false;
  private completion=Promise.resolve();private indicatorConfig?:TabsIndicatorConfig;
  private declarationSnapshot='';
  private listeners=new Set<(event:TabsChangeEvent)=>void>();
  get updateComplete(){return this.completion;}
  private readDeclarations(){const tag=this.localName.replace(/tabs$/,'tab');return Array.from(this.children).filter(child=>child.localName===tag).map(child=>({value:child.getAttribute('value')??child.getAttribute('label')??child.textContent?.trim()??'',text:child.getAttribute('label')??child.textContent?.trim()??'',icon:child.getAttribute('icon')??undefined,ariaLabel:child.getAttribute('aria-label')??undefined,disabled:child.hasAttribute('disabled'),badge:child.getAttribute('badge')??undefined}));}
  connectedCallback(){
    if(this.dead)return;if(!this.dirty)this.live=this.defaultValue;const declared=this.readDeclarations(),signature=JSON.stringify(declared);if(!this.explicit&&(!this.mount||signature!==this.declarationSnapshot))this.configs=declared;this.declarationSnapshot=signature;
    this.mount??=document.createElement('div');this.mount.dataset.mfTabsMount='';this.append(this.mount);this.root??=createRoot(this.mount);
    this.observer?.disconnect();this.observer=new MutationObserver(records=>{if(records.some(record=>record.target!==this.mount&&!this.mount?.contains(record.target)&&record.target!==this)){if(!this.explicit)this.configs=this.readDeclarations();this.schedule();}else if(records.some(record=>record.target===this&&record.type==='childList')){if(!this.explicit)this.configs=this.readDeclarations();this.schedule();}});
    this.observer.observe(this,{subtree:true,attributes:true,childList:true,characterData:true});this.schedule();
  }
  disconnectedCallback(){this.declarationSnapshot=JSON.stringify(this.readDeclarations());if(this.handle){this.live=this.handle.getValue();this.configs=this.handle.getTabs().map(configFromTabHandle);}this.observer?.disconnect();queueMicrotask(()=>{if(!this.isConnected){this.root?.unmount();this.root=undefined;this.handle=null;}});}
  attributeChangedCallback(name:string){if(name==='value'&&!this.dirty){this.live=this.defaultValue;this.handle?.setActiveTab(this.live);}this.schedule();}
  private attach=(node:HTMLDivElement|null)=>{this.handle=node as TabsHandle|null;};
  private changed=(event:TabsChangeEvent)=>{this.live=event.value;this.dirty=true;for(const callback of [...this.listeners])callback(event);this.dispatchEvent(new CustomEvent('change',{detail:event,bubbles:true,composed:true}));};
  private flag(name:string,fallback=false){return this.hasAttribute(name)?this.getAttribute(name)!=='false':fallback;}
  private schedule(){if(!this.root||!this.isConnected||this.queued||this.dead)return;this.queued=true;this.completion=new Promise(resolve=>queueMicrotask(()=>{this.queued=false;if(this.root&&this.isConnected&&!this.dead){const outer=this.parentElement?.closest<HTMLElement>('.mf-root');flushSync(()=>this.root!.render(
    <MaterialFluidProvider theme={(this.getAttribute('theme')??outer?.dataset.theme)==='dark'?'dark':'light'} locale={(this.getAttribute('locale')??outer?.dataset.locale)==='fa'?'fa':'en'}  colorPreset={(this.getAttribute('color-preset')??outer?.dataset.colorPreset)==='standard'?'standard':'neutral'} accentSeed={this.getAttribute('accent-seed')??undefined}>
      <Tabs ref={this.attach} tabs={this.configs} defaultValue={this.live??undefined} variant={this.variant} ariaLabel={this.getAttribute('aria-label')??undefined} groupId={this.id||undefined} orientation={this.orientation} autoActivate={this.autoActivate} scrollable={this.scrollable} size={this.size} indicator={this.indicatorConfig} dir={this.getAttribute('dir')==='rtl'?'rtl':this.getAttribute('dir')==='ltr'?'ltr':undefined} on={{change:this.changed}}/>
    </MaterialFluidProvider>));}resolve();}));}
  get element(){return this.handle;}
  get value(){return this.handle?this.handle.getValue():this.live;}set value(value:string|null){this.setActiveTab(value);}
  get defaultValue(){return this.getAttribute('value');}set defaultValue(value:string|null){if(value===null)this.removeAttribute('value');else this.setAttribute('value',value);}
  get variant():'cards'|'pills'|'ghost'|'primary'{const value=this.getAttribute('variant');return value==='primary'||value==='ghost'||value==='pills'?value:'cards';}set variant(value:'cards'|'pills'|'ghost'|'primary'){this.setAttribute('variant',value);}
  get orientation():'horizontal'|'vertical'{return this.getAttribute('orientation')==='vertical'?'vertical':'horizontal';}set orientation(value:'horizontal'|'vertical'){this.setAttribute('orientation',value);}
  get autoActivate(){return this.flag('auto-activate');}set autoActivate(value:boolean){this.setAttribute('auto-activate',String(value));}
  get scrollable(){return this.flag('scrollable',true);}set scrollable(value:boolean){this.setAttribute('scrollable',String(value));}
  get size():'sm'|'md'|'lg'{const value=this.getAttribute('size');return value==='sm'||value==='lg'?value:'md';}set size(value:'sm'|'md'|'lg'){this.setAttribute('size',value);}
  get indicator(){return this.indicatorConfig;}set indicator(value:TabsIndicatorConfig|undefined){this.indicatorConfig=value;this.schedule();}
  get tabs(){return this.configs;}set tabs(value:readonly TabConfig[]){this.explicit=true;this.configs=value.map(tab=>({...tab}));this.schedule();}
  getValue(){return this.value;}getTabs(){return this.handle?.getTabs()??[];}getActiveTab(){return this.handle?.getActiveTab()??null;}
  setActiveTab(value:TabHandle|string|null){this.dirty=true;this.live=typeof value==='string'||value===null?value:value.getValue();this.handle?.setActiveTab(value);return this;}
  addTab(config:TabConfig){return this.handle?.addTab(config);}
  add(tab:TabHandle){this.handle?.add(tab);return this;}
  removeTab(tab:TabHandle|string){this.handle?.removeTab(tab);return this;}
  getIndicator(){return this.handle?.getIndicator();}
  get scrollContainer(){return this.handle?.scrollContainer;}
  handleTabClick(event:Event|null,tab:TabHandle){this.handle?.handleTabClick(event,tab);}
  getClass(part:string){return this.handle?.getClass(part)??(part==='tabs'?'mf-tabs':`mf-tabs-${part.replace(/^tabs__/, '')}`);}
  emit(name:'change',event:TabsChangeEvent){this.handle?.emit(name,event);return this;}
  on(_name:'change',callback:(event:TabsChangeEvent)=>void){this.listeners.add(callback);return this;}
  off(_name:'change',callback:(event:TabsChangeEvent)=>void){this.listeners.delete(callback);return this;}
  get lifecycle(){return {destroy:()=>this.destroy()};}
  destroy(){if(this.dead)return;this.dead=true;this.observer?.disconnect();this.root?.unmount();this.root=undefined;this.handle=null;this.listeners.clear();}
}
export function defineMaterialFluidTabs(tag='mf-tabs',registry:CustomElementRegistry|undefined=typeof customElements==='undefined'?undefined:customElements){if(!registry)return;const tabTag=tag.replace(/tabs$/,'tab');if(tabTag===tag)throw new Error('Tabs custom tag must end in tabs');if(!registry.get(tabTag))registry.define(tabTag,class extends MaterialFluidTabElement{});if(!registry.get(tag))registry.define(tag,class extends MaterialFluidTabsElement{});}
declare global {interface HTMLElementTagNameMap {'mf-tabs':MaterialFluidTabsElement;'mf-tab':MaterialFluidTabElement;}}
