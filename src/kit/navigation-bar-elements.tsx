import {barClass} from "./navigation-bar-state";
import {createRoot,type Root} from "react-dom/client";
import {flushSync} from "react-dom";
import {NavigationBar,type NavigationBarHandle,type NavigationBarItemConfig,type NavigationBarItemLayout,type NavigationBarEvents} from "./navigation-bar";
import {MaterialFluidNavigationRailItemElement} from "./navigation-rail-elements";
import {copyRailItems} from "./navigation-rail-state";
import {MaterialFluidProvider} from "./provider";
const ElementBase=(typeof HTMLElement==="undefined"?class{}:HTMLElement) as typeof HTMLElement;
export class MaterialFluidNavigationBarItemElement extends MaterialFluidNavigationRailItemElement {}
export class MaterialFluidNavigationBarElement extends ElementBase {
  static observedAttributes=["value","item-layout","hide-on-scroll","aria-label","size","theme","locale","motion","dir","color-preset","accent-seed"];
  private root?:Root;private mount?:HTMLDivElement;private handle:NavigationBarHandle|null=null;
  private entries?:NavigationBarItemConfig[];private live:string|null=null;private dirty=false;private queued=false;private dead=false;private observer?:MutationObserver;
  private completion=Promise.resolve();private hiddenState=false;
  private listeners=new Map<keyof NavigationBarEvents,Set<(event:never)=>void>>();
  get updateComplete(){return this.completion;}
  private declarations(){return Array.from(this.children).filter((child):child is MaterialFluidNavigationBarItemElement=>child.localName===`${this.localName}-item`);}
  private readItems(){return this.entries??this.declarations().map(item=>({id:item.value,label:item.label,icon:item.icon,selectedIcon:item.selectedIcon,href:item.getAttribute("href")??undefined,badge:item.hasAttribute("badge")?(item.getAttribute("badge")===""?true:item.getAttribute("badge")!):undefined,badgeLabel:item.getAttribute("badge-label")??undefined,disabled:item.disabled}));}
  connectedCallback(){
    if(this.dead)return;if(!this.dirty)this.live=this.defaultValue;
    this.mount??=document.createElement("div");this.mount.dataset.mfBarMount="";this.append(this.mount);this.root??=createRoot(this.mount);
    this.observer?.disconnect();this.observer=new MutationObserver(records=>{if(records.some(record=>!this.mount?.contains(record.target)&&record.target!==this.mount))this.schedule();});
    this.observer.observe(this,{subtree:true,childList:true,attributes:true,characterData:true});this.schedule();
  }
  disconnectedCallback(){if(this.handle){this.live=this.handle.getActive();this.hiddenState=this.handle.isHidden();}this.observer?.disconnect();queueMicrotask(()=>{if(!this.isConnected){this.root?.unmount();this.root=undefined;this.handle=null;}});}
  attributeChangedCallback(name:string){if(name==="value"&&!this.dirty)this.live=this.defaultValue;this.schedule();}
  private attach=(node:HTMLElement|null)=>{this.handle=node as NavigationBarHandle|null;if(this.handle){for(const [name,callbacks]of this.listeners)for(const callback of callbacks)this.handle.on(name,callback as (event:NavigationBarEvents[typeof name])=>void);this.handle.setActive(this.live);if(this.hiddenState)this.handle.hide();}};
  private schedule(){
    if(!this.root||!this.isConnected||this.queued||this.dead)return;this.queued=true;
    this.completion=new Promise(resolve=>queueMicrotask(()=>{
      this.queued=false;if(this.root&&this.isConnected&&!this.dead){
        const outer=this.parentElement?.closest<HTMLElement>(".mf-root"),items=this.readItems();
        if(!this.dirty)this.live=this.defaultValue;
        if(this.live!==null&&!items.some(item=>item.id===this.live&&!item.disabled))this.live=null;
        flushSync(()=>this.root!.render(<MaterialFluidProvider theme={(this.getAttribute("theme")??outer?.dataset.theme)==="dark"?"dark":"light"} locale={(this.getAttribute("locale")??outer?.dataset.locale)==="fa"?"fa":"en"}  colorPreset={(this.getAttribute("color-preset")??outer?.dataset.colorPreset)==="standard"?"standard":"neutral"} accentSeed={this.getAttribute("accent-seed")??undefined}>
          <NavigationBar ref={this.attach} items={items} value={this.live} itemLayout={this.itemLayout} hideOnScroll={this.hideOnScroll} ariaLabel={this.getAttribute("aria-label")??undefined} size={this.size} dir={this.getAttribute("dir")==="rtl"?"rtl":this.getAttribute("dir")==="ltr"?"ltr":undefined}
            onSelect={event=>{this.live=event.value;this.dirty=true;this.dispatchEvent(new CustomEvent("change",{detail:{value:event.value},bubbles:true,composed:true}));}}
            onVisibilityChange={event=>{this.hiddenState=event.hidden;this.dispatchEvent(new CustomEvent("visibility",{detail:event,bubbles:true,composed:true}));}}/>
        </MaterialFluidProvider>));
      }resolve();
    }));
  }
  get element(){return this.handle;}
  get value(){return this.handle?.getActive()??this.live;}set value(value:string|null){this.setActive(value);}
  get defaultValue(){return this.getAttribute("value");}set defaultValue(value:string|null){if(value===null)this.removeAttribute("value");else this.setAttribute("value",value);}
  get itemLayout():NavigationBarItemLayout{const value=this.getAttribute("item-layout");return value==="vertical"||value==="horizontal"?value:"auto";}set itemLayout(value:NavigationBarItemLayout){this.setAttribute("item-layout",value);}
  get hideOnScroll(){return this.hasAttribute("hide-on-scroll")&&this.getAttribute("hide-on-scroll")!=="false";}set hideOnScroll(value:boolean){this.toggleAttribute("hide-on-scroll",value);}
  get size():"sm"|"md"|"lg"{const value=this.getAttribute("size");return value==="sm"||value==="lg"?value:"md";}set size(value:"sm"|"md"|"lg"){this.setAttribute("size",value);}
  getActive(){return this.value;}getValue(){return this.value;}
  setActive(value:string|null){if(value!==null&&!this.readItems().some(item=>item.id===value&&!item.disabled))return this;this.live=value;this.dirty=true;this.handle?.setActive(value);this.schedule();return this;}
  getItems(){return this.handle?.getItems()??this.readItems().map(item=>({...item}));}
  setItems(items:readonly NavigationBarItemConfig[]){this.entries=copyRailItems(items);this.live=this.entries.find(item=>item.active)?.id??null;this.dirty=true;this.handle?.setItems(this.entries);this.schedule();return this;}
  setBadge(id:string,badge?:NavigationBarItemConfig["badge"],label?:string){
    if(this.entries)this.entries=this.entries.map(item=>item.id===id?{...item,badge,badgeLabel:label}:item);
    else {const item=this.declarations().find(item=>item.value===id);if(item){if(badge===undefined||badge===false)item.removeAttribute("badge");else item.setAttribute("badge",badge===true?"":String(badge));if(label===undefined)item.removeAttribute("badge-label");else item.setAttribute("badge-label",label);}}
    this.handle?.setBadge(id,badge,label);this.schedule();return this;
  }
  hide(){this.hiddenState=true;this.handle?.hide();return this;}show(){this.hiddenState=false;this.handle?.show();return this;}isHidden(){return this.handle?.isHidden()??this.hiddenState;}
  getClass(part:string){return barClass(part);}
  on<K extends keyof NavigationBarEvents>(name:K,callback:(event:NavigationBarEvents[K])=>void){const callbacks=this.listeners.get(name)??new Set();callbacks.add(callback as (event:never)=>void);this.listeners.set(name,callbacks);this.handle?.on(name,callback);return this;}
  off<K extends keyof NavigationBarEvents>(name:K,callback:(event:NavigationBarEvents[K])=>void){this.listeners.get(name)?.delete(callback as (event:never)=>void);this.handle?.off(name,callback);return this;}
  get lifecycle(){return {destroy:()=>this.destroy()};}
  destroy(){if(this.dead)return;this.dead=true;this.observer?.disconnect();this.handle?.destroy();this.root?.unmount();this.root=undefined;this.handle=null;this.listeners.clear();}
}
export function defineMaterialFluidNavigationBar(tag="mf-navigation-bar",registry:CustomElementRegistry|undefined=typeof customElements==="undefined"?undefined:customElements){if(!registry)return;if(!registry.get(`${tag}-item`))registry.define(`${tag}-item`,class extends MaterialFluidNavigationBarItemElement{});if(!registry.get(tag))registry.define(tag,class extends MaterialFluidNavigationBarElement{});}
declare global {interface HTMLElementTagNameMap {"mf-navigation-bar":MaterialFluidNavigationBarElement;"mf-navigation-bar-item":MaterialFluidNavigationBarItemElement;}}
