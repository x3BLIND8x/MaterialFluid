// Navigation drawer contracts adapted from floor/material (MIT).
// Source pin and retained license: licenses/provenance/drawer-source.json.
import {isValidElement,type ReactNode} from 'react';

export type NavigationDrawerVariant='standard'|'modal';
export type NavigationDrawerPosition='start'|'end';
export interface NavigationDrawerItemConfig {
  type?:'item'|'divider'|'section';id?:string;label?:ReactNode;sectionLabel?:string;
  icon?:ReactNode;activeIcon?:ReactNode;selectedIcon?:ReactNode;badge?:string;
  active?:boolean;disabled?:boolean;href?:string;className?:string;
}
export interface NavigationDrawerSelectEvent {id:string;value:string;label:string;index:number;originalEvent:Event;}
export interface NavigationDrawerEvents {
  select:NavigationDrawerSelectEvent;open:undefined;close:undefined;
  click:{event:MouseEvent;originalEvent:MouseEvent;element:HTMLElement};
  keydown:{event:KeyboardEvent;originalEvent:KeyboardEvent;element:HTMLElement};
}
export type NavigationDrawerListeners={[K in keyof NavigationDrawerEvents]?:(event:NavigationDrawerEvents[K])=>void};
export const isDrawerDestination=(item:NavigationDrawerItemConfig)=>!item.type||item.type==='item';
function labelText(node:ReactNode):string{if(typeof node==='string'||typeof node==='number')return String(node);if(Array.isArray(node))return node.map(labelText).join('');return isValidElement(node)?labelText((node.props as {children?:ReactNode}).children):'';}

export function copyDrawerItems(items:readonly NavigationDrawerItemConfig[]){
  const ids=new Set<string>();let selected=false;
  return items.map(item=>{
    if(isDrawerDestination(item)&&item.id){if(ids.has(item.id))throw Error('NavigationDrawer destinations require unique IDs');ids.add(item.id);}
    const active=!!(isDrawerDestination(item)&&item.id&&item.active&&!item.disabled&&!selected);selected||=active;
    return {...item,active};
  });
}
export function nextDrawerDestination(items:readonly NavigationDrawerItemConfig[],current:string,key:string){
  const enabled=items.filter(item=>isDrawerDestination(item)&&item.id&&!item.disabled),index=enabled.findIndex(item=>item.id===current);
  if(index<0)return null;
  if(key==='Home')return enabled[0].id!;if(key==='End')return enabled.at(-1)!.id!;
  if(key==='ArrowDown')return enabled[(index+1)%enabled.length].id!;
  if(key==='ArrowUp')return enabled[(index+enabled.length-1)%enabled.length].id!;
  return null;
}
export class NavigationDrawerModel {
  private items:NavigationDrawerItemConfig[];private opened:boolean;private headline:string;private dead=false;
  private version=0;private observers=new Set<()=>void>();
  private listeners:{[K in keyof NavigationDrawerEvents]:Set<(event:NavigationDrawerEvents[K])=>void>}={select:new Set(),open:new Set(),close:new Set(),click:new Set(),keydown:new Set()};
  constructor(items:readonly NavigationDrawerItemConfig[]=[],open=false,headline=''){this.items=copyDrawerItems(items);this.opened=open;this.headline=headline;}
  subscribe=(callback:()=>void)=>{this.observers.add(callback);return()=>{this.observers.delete(callback);};};
  getVersion=()=>this.version;
  private changed(){if(!this.dead){this.version++;for(const callback of [...this.observers])callback();}}
  private emit<K extends keyof NavigationDrawerEvents>(name:K,event:NavigationDrawerEvents[K]){for(const callback of [...this.listeners[name]]){if(this.dead)break;if(this.listeners[name].has(callback))callback(event);}}
  on<K extends keyof NavigationDrawerEvents>(name:K,callback:(event:NavigationDrawerEvents[K])=>void){if(!this.dead)this.listeners[name].add(callback);return this;}
  off<K extends keyof NavigationDrawerEvents>(name:K,callback:(event:NavigationDrawerEvents[K])=>void){this.listeners[name].delete(callback);return this;}
  forward<K extends 'click'|'keydown'>(name:K,event:NavigationDrawerEvents[K]){if(!this.dead)this.emit(name,event);}
  isOpen(){return this.opened;}
  setOpen(value:boolean,notify=false){if(!this.dead&&value!==this.opened){this.opened=value;this.changed();if(notify)this.emit(value?'open':'close',undefined);}return this;}
  open(){return this.setOpen(true,true);}close(){return this.setOpen(false,true);}toggle(){return this.setOpen(!this.opened,true);}
  getItems(){return this.items.map(item=>({...item}));}
  setItems(items:readonly NavigationDrawerItemConfig[]){if(!this.dead){const next=copyDrawerItems(items);this.items=next;this.changed();}return this;}
  getActive(){return this.items.find(item=>isDrawerDestination(item)&&item.active)?.id??null;}
  getValue(){return this.getActive();}
  setActive(id:string|null){
    if(this.dead||id===this.getActive()||(id&&!this.items.some(item=>isDrawerDestination(item)&&item.id===id&&!item.disabled)))return this;
    this.items=this.items.map(item=>({...item,active:!!id&&isDrawerDestination(item)&&item.id===id}));this.changed();return this;
  }
  select(id:string,originalEvent:Event){
    if(this.dead||originalEvent.defaultPrevented)return this;
    const destinations=this.items.filter(isDrawerDestination),index=destinations.findIndex(item=>item.id===id),item=destinations[index];
    if(!item||item.disabled)return this;
    if(item.href&&originalEvent instanceof MouseEvent&&(originalEvent.ctrlKey||originalEvent.metaKey||originalEvent.shiftKey||originalEvent.altKey||originalEvent.button!==0))return this;
    this.setActive(id);this.emit('select',{id,value:id,label:labelText(item.label),index,originalEvent});return this;
  }
  getHeadline(){return this.headline;}
  setHeadline(text:string){if(!this.dead&&text!==this.headline){this.headline=text;this.changed();}return this;}
  setBadge(id:string,badge:string){if(!this.dead&&this.items.some(item=>isDrawerDestination(item)&&item.id===id)){this.items=this.items.map(item=>isDrawerDestination(item)&&item.id===id?{...item,badge}:item);this.changed();}return this;}
  destroy(){if(this.dead)return;this.dead=true;this.opened=false;this.observers.clear();this.listeners.select.clear();this.listeners.open.clear();this.listeners.close.clear();this.listeners.click.clear();this.listeners.keydown.clear();}
}
