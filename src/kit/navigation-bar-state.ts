// Navigation Bar contracts adapted from floor/material (MIT).
// Shared destination validation and selection semantics belong to the rail model.
import { NavigationRailModel, type NavigationRailItemConfig, type NavigationRailSelectEvent } from "./navigation-rail-state";

export type NavigationBarItemConfig = NavigationRailItemConfig;
export type NavigationBarSelectEvent = NavigationRailSelectEvent;
export type NavigationBarItemLayout = "auto" | "vertical" | "horizontal";
export interface NavigationBarEvents {
  select: NavigationBarSelectEvent;
  visibility: { hidden: boolean };
}
export type NavigationBarListeners = { [K in keyof NavigationBarEvents]?: (event: NavigationBarEvents[K]) => void };

/** Resolve source API part names to the actual shared destination classes. */
export function barClass(part:string){
  const suffix=part.replace(/^navigation-bar/,"").replace(/^__/,"").replace(/^[-]+/,"");
  if(!suffix||suffix==="root")return "mf-navigation-bar";
  if(suffix==="items")return "mf-navigation-bar-items";
  if(suffix==="active-indicator"||suffix==="indicator")return "mf-destination-selection";
  return `mf-rail-${suffix}`;
}

/** Horizontal focus navigation is independent of the current destination. */
export function nextBarDestination(items: readonly NavigationBarItemConfig[], current: string, key: string, rtl = false) {
  const enabled=items.filter(item=>!item.disabled),index=enabled.findIndex(item=>item.id===current);
  if(index<0)return null;
  if(key==="Home")return enabled[0].id;
  if(key==="End")return enabled.at(-1)!.id;
  if(key===(rtl?"ArrowLeft":"ArrowRight"))return enabled[(index+1)%enabled.length].id;
  if(key===(rtl?"ArrowRight":"ArrowLeft"))return enabled[(index+enabled.length-1)%enabled.length].id;
  return null;
}

/** Scroll intent accumulates until the reference's ten-pixel threshold. */
export class NavigationBarScrollIntent {
  private previous: number | null=null;
  sample(position:number):boolean|null {
    if(!Number.isFinite(position))return null;
    const current=Math.max(0,position);
    if(this.previous===null){this.previous=current;return null;}
    if(current>this.previous+10){this.previous=current;return true;}
    if(current<this.previous-10){this.previous=current;return false;}
    return null;
  }
  reset(){this.previous=null;}
}

export class NavigationBarModel {
  private destinations:NavigationRailModel;
  private hidden=false;
  private dead=false;
  private version=0;
  private observers=new Set<()=>void>();
  private listeners:{[K in keyof NavigationBarEvents]:Set<(event:NavigationBarEvents[K])=>void>}={select:new Set(),visibility:new Set()};
  constructor(items:readonly NavigationBarItemConfig[]=[]){
    this.destinations=new NavigationRailModel(items);
    this.destinations.subscribe(()=>this.changed());
    this.destinations.on("select",event=>this.emit("select",event));
  }
  subscribe=(callback:()=>void)=>{this.observers.add(callback);return()=>{this.observers.delete(callback);};};
  getVersion=()=>this.version;
  private changed(){if(!this.dead){this.version++;for(const callback of [...this.observers])callback();}}
  private emit<K extends keyof NavigationBarEvents>(name:K,event:NavigationBarEvents[K]){for(const callback of [...this.listeners[name]]){if(this.dead)break;if(this.listeners[name].has(callback))callback(event);}}
  on<K extends keyof NavigationBarEvents>(name:K,callback:(event:NavigationBarEvents[K])=>void){if(!this.dead)this.listeners[name].add(callback);return this;}
  off<K extends keyof NavigationBarEvents>(name:K,callback:(event:NavigationBarEvents[K])=>void){this.listeners[name].delete(callback);return this;}
  getActive(){return this.destinations.getActive();}
  getValue(){return this.getActive();}
  getItems(){return this.destinations.getItems();}
  setActive(id:string|null){if(!this.dead)this.destinations.setActive(id);return this;}
  setItems(items:readonly NavigationBarItemConfig[]){if(!this.dead)this.destinations.setItems(items);return this;}
  setBadge(id:string,badge?:NavigationBarItemConfig["badge"],label?:string){if(!this.dead)this.destinations.setBadge(id,badge,label);return this;}
  select(id:string,event:MouseEvent){if(!this.dead)this.destinations.select(id,event);return this;}
  isHidden(){return this.hidden;}
  setHidden(value:boolean,notify=true){if(!this.dead&&value!==this.hidden){this.hidden=value;this.changed();if(notify)this.emit("visibility",{hidden:value});}return this;}
  hide(){return this.setHidden(true);}
  show(){return this.setHidden(false);}
  destroy(){if(this.dead)return;this.dead=true;this.destinations.destroy();this.observers.clear();this.listeners.select.clear();this.listeners.visibility.clear();}
}
