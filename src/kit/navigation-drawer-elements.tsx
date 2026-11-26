import {createRoot,type Root} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {NavigationDrawer,drawerClass,type NavigationDrawerHandle,type NavigationDrawerItemConfig,type NavigationDrawerEvents} from './navigation-drawer';
import {copyDrawerItems,isDrawerDestination} from './navigation-drawer-state';
import {MaterialFluidNavigationRailItemElement} from './navigation-rail-elements';
import {MaterialFluidProvider} from './provider';
const ElementBase=(typeof HTMLElement==='undefined'?class{}:HTMLElement) as typeof HTMLElement;
export class MaterialFluidNavigationDrawerItemElement extends MaterialFluidNavigationRailItemElement {
  get type():'item'|'divider'|'section'{const type=this.getAttribute('type');return type==='divider'||type==='section'?type:'item';}
  set type(value:'item'|'divider'|'section'){this.setAttribute('type',value);}
}
export class MaterialFluidNavigationDrawerElement extends ElementBase {
  static observedAttributes=['value','open','modal','headline','position','width','dense','dismissible','no-close-on-scrim-click','no-close-on-escape','aria-label','size','theme','locale','motion','dir','color-preset','accent-seed'];
  private root?:Root;private mount?:HTMLDivElement;private handle:NavigationDrawerHandle|null=null;
  private entries?:NavigationDrawerItemConfig[];private live:string|null=null;private dirty=false;private dead=false;private queued=false;private reflecting=false;private observer?:MutationObserver;
  private completion=Promise.resolve();private subscriptions=new Map<keyof NavigationDrawerEvents,Set<(event:never)=>void>>();private cancelDialog:HTMLDialogElement|null=null;
  get updateComplete(){return this.completion;}
  private declarations(){return Array.from(this.children).filter((node):node is MaterialFluidNavigationDrawerItemElement=>node.localName===`${this.localName}-item`);}
  private readItems():NavigationDrawerItemConfig[]{return this.entries??this.declarations().flatMap<NavigationDrawerItemConfig>(item=>{
    if(item.type==='divider')return [{type:'divider' as const}];if(item.type==='section')return [{type:'section' as const,label:item.label}];
    if(!item.label)return [];return [{id:item.getAttribute('value')??item.label,label:item.label,icon:item.icon,selectedIcon:item.selectedIcon,badge:item.getAttribute('badge')??undefined,disabled:item.disabled,href:item.getAttribute('href')??undefined}];
  });}
  connectedCallback(){
    if(this.dead)return;if(!this.dirty)this.live=this.defaultValue;
    this.mount??=document.createElement('div');this.mount.dataset.mfDrawerMount='';this.append(this.mount);this.root??=createRoot(this.mount);
    this.observer?.disconnect();this.observer=new MutationObserver(records=>{if(records.some(record=>record.target!==this.mount&&!this.mount?.contains(record.target)))this.schedule();});
    this.observer.observe(this,{subtree:true,attributes:true,childList:true,characterData:true});this.schedule();
  }
  disconnectedCallback(){if(this.handle)this.live=this.handle.getActive();this.observer?.disconnect();queueMicrotask(()=>{if(!this.isConnected){this.root?.unmount();this.root=undefined;this.handle=null;}});}
  attributeChangedCallback(name:string){if(name==='value'&&!this.dirty)this.live=this.defaultValue;if(!this.reflecting)this.schedule();}
  private blockCancel=(event:Event)=>{if(this.hasAttribute('no-close-on-escape')){event.preventDefault();event.stopImmediatePropagation();}};
  private bindCancel(){const next=this.handle?.dialogElement??null;if(next===this.cancelDialog)return;this.cancelDialog?.removeEventListener('cancel',this.blockCancel,true);this.cancelDialog=next;next?.addEventListener('cancel',this.blockCancel,true);}
  private attach=(node:HTMLElement|null)=>{
    this.handle=node as NavigationDrawerHandle|null;this.bindCancel();
    if(this.handle){for(const [name,callbacks]of this.subscriptions)for(const callback of callbacks)this.handle.on(name,callback as (event:NavigationDrawerEvents[typeof name])=>void);this.handle.setActive(this.live);}
  };
  private reflectOpen=(open:boolean)=>{this.reflecting=true;this.toggleAttribute('open',open);this.reflecting=false;this.dispatchEvent(new CustomEvent(open?'open':'close',{detail:null,bubbles:true,composed:true}));};
  private schedule(){
    if(!this.root||!this.isConnected||this.queued||this.dead)return;this.queued=true;
    this.completion=new Promise(resolve=>queueMicrotask(()=>{
      this.queued=false;if(this.root&&this.isConnected&&!this.dead){
        const outer=this.parentElement?.closest<HTMLElement>('.mf-root'),items=this.readItems();if(!this.dirty)this.live=this.defaultValue;
        if(this.live!==null&&!items.some(item=>isDrawerDestination(item)&&item.id===this.live&&!item.disabled))this.live=null;
        flushSync(()=>this.root!.render(<MaterialFluidProvider theme={(this.getAttribute('theme')??outer?.dataset.theme)==='dark'?'dark':'light'} locale={(this.getAttribute('locale')??outer?.dataset.locale)==='fa'?'fa':'en'}  colorPreset={(this.getAttribute('color-preset')??outer?.dataset.colorPreset)==='standard'?'standard':'neutral'} accentSeed={this.getAttribute('accent-seed')??undefined}>
          <NavigationDrawer ref={this.attach} items={items} value={this.live} variant={this.modal?'modal':'standard'} open={this.open} headline={this.headline} width={this.width} position={this.position} dense={this.dense} dismissible={this.getAttribute('dismissible')!=='false'} ariaLabel={this.getAttribute('aria-label')??undefined} size={this.size} dir={this.getAttribute('dir')==='rtl'?'rtl':this.getAttribute('dir')==='ltr'?'ltr':undefined}
            onSelect={event=>{this.live=event.value;this.dirty=true;this.dispatchEvent(new CustomEvent('change',{detail:{value:event.value},bubbles:true,composed:true}));}}
            onOpen={()=>this.reflectOpen(true)} onClose={()=>this.reflectOpen(false)}
            onKeyDown={event=>{if(event.key==='Escape'&&this.hasAttribute('no-close-on-escape'))event.preventDefault();}}
            onClick={event=>{if(event.target===this.handle?.dialogElement&&this.hasAttribute('no-close-on-scrim-click'))event.preventDefault();}}/>
        </MaterialFluidProvider>));
        this.bindCancel();
      }resolve();
    }));
  }
  get element(){return this.handle;}get dialogElement(){return this.handle?.dialogElement??null;}
  get value(){return this.handle?this.handle.getActive():this.live;}set value(value:string|null){this.setActive(value);}
  get defaultValue(){return this.getAttribute('value');}set defaultValue(value:string|null){if(value===null)this.removeAttribute('value');else this.setAttribute('value',value);}
  get open(){return this.hasAttribute('open');}set open(value:boolean){this.toggleAttribute('open',value);}
  get modal(){return this.hasAttribute('modal');}set modal(value:boolean){this.toggleAttribute('modal',value);}
  get headline(){return this.getAttribute('headline')??'';}set headline(value:string){this.setAttribute('headline',value);}
  get dense(){return this.hasAttribute('dense');}set dense(value:boolean){this.toggleAttribute('dense',value);}
  get position():'start'|'end'{return this.getAttribute('position')==='end'?'end':'start';}set position(value:'start'|'end'){this.setAttribute('position',value);}
  get width():string|number{const value=this.getAttribute('width');return value===null?360:/^\d+(\.\d+)?$/.test(value)?Number(value):value;}set width(value:string|number){this.setAttribute('width',String(value));}
  get size():'sm'|'md'|'lg'{const value=this.getAttribute('size');return value==='sm'||value==='lg'?value:'md';}set size(value:'sm'|'md'|'lg'){this.setAttribute('size',value);}
  getActive(){return this.value;}getValue(){return this.value;}
  setActive(id:string|null){if(id&&!this.readItems().some(item=>isDrawerDestination(item)&&item.id===id&&!item.disabled))return this;this.live=id||null;this.dirty=true;this.handle?.setActive(this.live);this.schedule();return this;}
  setItems(items:readonly NavigationDrawerItemConfig[]){const next=copyDrawerItems(items);this.entries=next;this.live=next.find(item=>item.active)?.id??null;this.dirty=true;this.handle?.setItems(next);this.schedule();return this;}
  getItems(){return this.handle?.getItems()??this.readItems().map(item=>({...item}));}
  setBadge(id:string,badge:string){if(this.entries)this.entries=this.entries.map(item=>isDrawerDestination(item)&&item.id===id?{...item,badge}:item);else{const item=this.declarations().find(item=>(item.getAttribute('value')??item.label)===id);if(item)item.setAttribute('badge',badge);}this.handle?.setBadge(id,badge);this.schedule();return this;}
  setHeadline(text:string){this.headline=text;this.handle?.setHeadline(text);return this;}getHeadline(){return this.headline;}
  show(){if(this.handle)this.handle.open();else this.open=true;return this;}hide(){if(this.handle)this.handle.close();else this.open=false;return this;}toggle(){return this.isOpen()?this.hide():this.show();}isOpen(){return this.handle?.isOpen()??this.open;}
  getClass(part:string){return drawerClass(part);}addClass(...classes:string[]){this.handle?.addClass(...classes);return this;}
  on<K extends keyof NavigationDrawerEvents>(name:K,callback:(event:NavigationDrawerEvents[K])=>void){const callbacks=this.subscriptions.get(name)??new Set();callbacks.add(callback as (event:never)=>void);this.subscriptions.set(name,callbacks);this.handle?.on(name,callback);return this;}
  off<K extends keyof NavigationDrawerEvents>(name:K,callback:(event:NavigationDrawerEvents[K])=>void){this.subscriptions.get(name)?.delete(callback as (event:never)=>void);this.handle?.off(name,callback);return this;}
  get lifecycle(){return {destroy:()=>this.destroy()};}
  destroy(){if(this.dead)return;this.dead=true;this.observer?.disconnect();this.cancelDialog?.removeEventListener('cancel',this.blockCancel,true);this.cancelDialog=null;this.root?.unmount();this.root=undefined;this.handle=null;this.subscriptions.clear();}
}
export function defineMaterialFluidNavigationDrawer(tag='mf-navigation-drawer',registry:CustomElementRegistry|undefined=typeof customElements==='undefined'?undefined:customElements){if(!registry)return;if(!registry.get(`${tag}-item`))registry.define(`${tag}-item`,class extends MaterialFluidNavigationDrawerItemElement{});if(!registry.get(tag))registry.define(tag,class extends MaterialFluidNavigationDrawerElement{});}
declare global {interface HTMLElementTagNameMap {'mf-navigation-drawer':MaterialFluidNavigationDrawerElement;'mf-navigation-drawer-item':MaterialFluidNavigationDrawerItemElement;}}
