// Source contracts: floor/material, MIT; see licenses/provenance/tabs-source.json.
import {isValidElement,type ReactNode} from 'react';
export type TabsVariant='cards'|'pills'|'ghost'|'primary';
export type TabState='active'|'inactive'|'disabled';
export interface TabBadgeConfig {variant?:string;color?:string;size?:string;position?:string;max?:number;}
export const tabBadgeIsDot=(config?:TabBadgeConfig)=>config?.variant==='small'||config?.size==='small';
export function tabBadgeText(content:string,config?:TabBadgeConfig){const max=config?.max??999,numeric=Number(content);return Number.isFinite(numeric)&&Number.isFinite(max)&&numeric>max?`${max}+`:content.slice(0,4);}
export interface TabConfig {
  value?:string;text?:ReactNode;icon?:ReactNode;ariaLabel?:string;state?:TabState;disabled?:boolean;
  badge?:string|number;badgeConfig?:TabBadgeConfig;content?:ReactNode;class?:string;className?:string;
}
export interface TabEvents {
  click:{event:MouseEvent;originalEvent:MouseEvent;element:HTMLElement};focus:FocusEvent;blur:FocusEvent;
}
export interface TabsModelEvents {change:{tab:TabModel;value:string};}
export function tabText(node:ReactNode):string {if(typeof node==='string'||typeof node==='number')return String(node);if(Array.isArray(node))return node.map(tabText).join('');return isValidElement(node)?tabText((node.props as {children?:ReactNode}).children):'';}
const derive=(prefix:string,groupId:string,value:string)=>/^[\w-]*$/.test(value)?`${prefix}-${groupId}-${value}`:`${prefix}x-${groupId}-${value.replace(/[^A-Za-z0-9-]/gu,char=>char==='_'?'__':`_${char.codePointAt(0)!.toString(16)}_`)}`;
export const tabIdFor=(groupId:string,value:string)=>derive('tab',groupId,value);
export const tabPanelIdFor=(groupId:string,value:string)=>derive('tabpanel',groupId,value);
let nextGroup=0,tabSequence=0;
export class TabModel {
  readonly key=`mf-tab-${++tabSequence}`;
  private config:TabConfig;private active:boolean;private disabledState:boolean;private dead=false;
  private badgeAllocated:boolean;private badgeHidden=false;private version=0;private observers=new Set<()=>void>();
  private listeners:{[K in keyof TabEvents]:Set<(event:TabEvents[K])=>void>}={click:new Set(),focus:new Set(),blur:new Set()};
  constructor(config:TabConfig={}){this.config={...config,badgeConfig:config.badgeConfig&&{...config.badgeConfig}};this.active=config.state==='active';this.disabledState=config.disabled===true||config.state==='disabled';this.badgeAllocated=config.badge!==undefined;}
  subscribe=(callback:()=>void)=>{this.observers.add(callback);return()=>{this.observers.delete(callback);};};
  getVersion=()=>this.version;
  private changed(){if(!this.dead){this.version++;for(const callback of [...this.observers])callback();}}
  getConfig():TabConfig{return {...this.config,value:this.getValue(),state:this.active?'active':this.disabledState?'disabled':'inactive',disabled:this.disabledState,badgeConfig:this.config.badgeConfig&&{...this.config.badgeConfig}};}
  /** Reconcile declared props while retaining the tab's identity and live selection. */
  updateConfig(config:TabConfig){if(this.dead)return;const badge=this.config.badge;this.config={...config,badge:config.badge??badge,badgeConfig:config.badgeConfig&&{...config.badgeConfig}};this.disabledState=config.disabled===true||config.state==='disabled';if(config.state!==undefined)this.active=config.state==='active';if(config.badge!==undefined){this.badgeAllocated=true;this.badgeHidden=false;}else this.badgeHidden=true;this.changed();}
  getValue(){return this.config.value??'';}setValue(value:string){if(!this.dead&&value!==this.getValue()){this.config.value=value||'';this.changed();}return this;}
  isActive(){return this.active;}activate(){if(!this.dead&&!this.active){this.active=true;this.changed();}return this;}deactivate(){if(!this.dead&&this.active){this.active=false;this.changed();}return this;}
  isDisabled(){return this.disabledState;}enable(){if(!this.dead&&this.disabledState){this.disabledState=false;this.changed();}return this;}disable(){if(!this.dead&&!this.disabledState){this.disabledState=true;this.changed();}return this;}
  getText(){return tabText(this.config.text);}setText(text:ReactNode){if(!this.dead&&text!==this.config.text){this.config.text=text;this.changed();}return this;}
  getAriaLabel(){return this.config.ariaLabel;}setAriaLabel(label:string|undefined){if(!this.dead&&label!==this.config.ariaLabel){this.config.ariaLabel=label;this.changed();}return this;}
  getIcon(){return this.config.icon;}setIcon(icon:ReactNode){if(!this.dead&&icon!==this.config.icon){this.config.icon=icon;this.changed();}return this;}
  getBadge(){return this.badgeAllocated?String(this.config.badge??''):'';}
  hasBadge(){return this.badgeAllocated;}
  setBadgeConfig(config:Partial<TabBadgeConfig>){if(!this.dead){this.config.badgeConfig={...this.config.badgeConfig,...config};this.changed();}return this;}
  private canShowBadge(){return this.badgeAllocated&&(tabBadgeIsDot(this.config.badgeConfig)||(this.getBadge()!==''&&this.getBadge()!=='0'));}
  isBadgeVisible(){return !this.badgeHidden&&this.canShowBadge();}
  setBadge(content:string|number){if(!this.dead){this.badgeAllocated=true;this.config.badge=content;this.badgeHidden=false;this.changed();}return this;}
  hideBadge(){if(!this.dead&&!this.badgeHidden){this.badgeHidden=true;this.changed();}return this;}
  showBadge(){if(!this.dead&&this.badgeHidden&&this.canShowBadge()){this.badgeHidden=false;this.changed();}return this;}
  on<K extends keyof TabEvents>(name:K,callback:(event:TabEvents[K])=>void){if(!this.dead)this.listeners[name].add(callback);return this;}
  off<K extends keyof TabEvents>(name:K,callback:(event:TabEvents[K])=>void){this.listeners[name].delete(callback);return this;}
  emit<K extends keyof TabEvents>(name:K,event:TabEvents[K]){if(!this.dead)for(const callback of [...this.listeners[name]]){if(this.dead)break;if(this.listeners[name].has(callback))callback(event);}return this;}
  isDestroyed(){return this.dead;}
  destroy(){if(this.dead)return;this.dead=true;for(const callback of [...this.observers])callback();this.observers.clear();this.listeners.click.clear();this.listeners.focus.clear();this.listeners.blur.clear();}
}
export class TabsModel {
  readonly groupId:string;private tabs:TabModel[]=[];private dead=false;private version=0;private observers=new Set<()=>void>();
  private listeners=new Set<(event:TabsModelEvents['change'])=>void>();private subscriptions=new Map<TabModel,()=>void>();
  private depth=0;private dirty=false;
  constructor(tabs:readonly TabConfig[]=[],groupId=`mf-tabs-${++nextGroup}`){this.groupId=groupId;for(const config of tabs)this.addTab(config);}
  subscribe=(callback:()=>void)=>{this.observers.add(callback);return()=>{this.observers.delete(callback);};};
  getVersion=()=>this.version;
  private changed(){if(this.dead)return;if(this.depth){this.dirty=true;return;}this.version++;for(const callback of [...this.observers])callback();}
  private transaction(callback:()=>void){this.depth++;try{callback();}finally{this.depth--;if(!this.depth&&this.dirty){this.dirty=false;this.changed();}}}
  getTabs(){return [...this.tabs];}
  getActiveTab(){return this.tabs.find(tab=>!tab.isDestroyed()&&tab.isActive())??null;}
  getValue(){return this.getActiveTab()?.getValue()??null;}
  addTab(config:TabConfig){const tab=new TabModel(config);this.add(tab);return tab;}
  add(tab:TabModel){if(this.dead||tab.isDestroyed()||this.tabs.includes(tab))return this;this.tabs.push(tab);this.subscriptions.set(tab,tab.subscribe(()=>{if(tab.isDestroyed()){this.subscriptions.get(tab)?.();this.subscriptions.delete(tab);this.tabs=this.tabs.filter(item=>item!==tab);}this.changed();}));this.changed();return this;}
  replaceConfigs(configs:readonly TabConfig[]){if(this.dead)return;this.transaction(()=>{const old=[...this.tabs],used=new Set<TabModel>(),next=configs.map(config=>{const tab=old.find(tab=>!used.has(tab)&&tab.getValue()===(config.value??''));if(tab){used.add(tab);tab.updateConfig(config);return tab;}return this.addTab(config);});for(const tab of old)if(!used.has(tab))this.removeTab(tab);this.tabs=next;this.changed();});}
  setActiveTab(tabOrValue:TabModel|string|null){if(this.dead)return this;const target=typeof tabOrValue==='string'?this.tabs.find(tab=>tab.getValue()===tabOrValue):tabOrValue;this.transaction(()=>{for(const tab of this.tabs)tab.deactivate();target?.activate();});return this;}
  removeTab(tabOrValue:TabModel|string){if(this.dead)return this;const target=typeof tabOrValue==='string'?this.tabs.find(tab=>tab.getValue()===tabOrValue):tabOrValue;if(!target||!this.tabs.includes(target))return this;this.subscriptions.get(target)?.();this.subscriptions.delete(target);this.tabs=this.tabs.filter(tab=>tab!==target);target.destroy();this.changed();return this;}
  handleTabClick(event:Event|null,tab:TabModel){event?.preventDefault();if(this.dead||tab.isDestroyed()||tab.isDisabled()||!this.tabs.includes(tab))return this;this.setActiveTab(tab);return this.emit('change',{tab,value:tab.getValue()});}
  on(_name:'change',callback:(event:TabsModelEvents['change'])=>void){if(!this.dead)this.listeners.add(callback);return this;}
  off(_name:'change',callback:(event:TabsModelEvents['change'])=>void){this.listeners.delete(callback);return this;}
  emit(_name:'change',event:TabsModelEvents['change']){if(!this.dead)for(const callback of [...this.listeners]){if(this.dead)break;if(this.listeners.has(callback))callback(event);}return this;}
  destroy(){if(this.dead)return;this.dead=true;for(const unsubscribe of this.subscriptions.values())unsubscribe();this.subscriptions.clear();for(const tab of this.tabs)tab.destroy();this.tabs=[];this.listeners.clear();this.observers.clear();}
}
/** Only enabled tabs participate in roving focus; selection is separate. */
export function nextTab(tabs:readonly TabModel[],current:TabModel,key:string,rtl=false,orientation:'horizontal'|'vertical'='horizontal'){
  const enabled=tabs.filter(tab=>!tab.isDestroyed()&&!tab.isDisabled()),index=enabled.indexOf(current);if(index<0)return null;
  if(key==='Home')return enabled[0];if(key==='End')return enabled.at(-1)!;
  const forward=orientation==='vertical'?'ArrowDown':rtl?'ArrowLeft':'ArrowRight',backward=orientation==='vertical'?'ArrowUp':rtl?'ArrowRight':'ArrowLeft';
  if(key===forward)return enabled[(index+1)%enabled.length];if(key===backward)return enabled[(index+enabled.length-1)%enabled.length];return null;
}
