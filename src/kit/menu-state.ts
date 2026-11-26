// Source contracts: Floor IO Material (MIT), licenses/provenance/menu-source.json.
import {isValidElement,type ReactNode} from 'react';
export const menuPositions=['bottom-start','bottom','bottom-end','top-start','top','top-end','right-start','right','right-end','left-start','left','left-end'] as const;
export type MenuPosition=typeof menuPositions[number];
export type MenuVariant='baseline'|'vertical';
export type MenuColor='standard'|'vibrant';
export type MenuOpener=HTMLElement|string|{element:HTMLElement|null};
export function resolveMenuOpener(value:MenuOpener|null|undefined,document:Document):HTMLElement|null {let element:HTMLElement|null;if(typeof value==='string'){try{element=document.getElementById(value)??document.querySelector<HTMLElement>(value);}catch{return null;}}else element=value&&'element'in value?value.element:value??null;return element?.localName.includes('-')?element.querySelector<HTMLElement>('button,input,[role="button"],[role="combobox"]')??element:element;}
export interface MenuItemConfig<TData=unknown>{
  id:string;text?:ReactNode;label?:ReactNode;icon?:ReactNode;shortcut?:string;supportingText?:ReactNode;
  checked?:boolean;defaultChecked?:boolean;group?:string;value?:string;trailing?:ReactNode;onCheckedChange?:(checked:boolean)=>void;onClick?:(event?:Event)=>void;disabled?:boolean;hasSubmenu?:boolean;submenu?:readonly MenuContent<TData>[];data?:TData;
  /** Existing MaterialFluid item vocabulary remains supported. */
  kind?:'item'|'checkbox'|'radio'|'separator'|'label'|'gap';items?:readonly MenuContent<TData>[];destructive?:boolean;onSelect?:(event?:Event)=>void;
}
export interface MenuDivider {type:'divider';id?:string;}
export interface MenuGap {type:'gap';id?:string;}
export type MenuContent<TData=unknown>=MenuItemConfig<TData>|MenuDivider|MenuGap;
export interface MenuEntry {id:string;type:'item'|'divider'|'gap'|'label';text:ReactNode;icon?:ReactNode;shortcut?:string;supportingText?:ReactNode;disabled:boolean;destructive:boolean;hasSubmenu:boolean;children:MenuEntry[];source:MenuContent;}
export interface MenuEvent<TMenu=unknown>{menu:TMenu;originalEvent?:Event;}
export interface MenuCloseEvent<TMenu=unknown> extends MenuEvent<TMenu>{restoreFocus:boolean;skipAnimation:boolean;}
export interface MenuSelectEvent<TMenu=unknown,TData=unknown> extends MenuEvent<TMenu>{item:MenuItemConfig<TData>;itemId:string;value:string;itemData?:TData;checked?:boolean;preventDefault():void;defaultPrevented:boolean;}
export interface MenuEvents<TMenu=unknown>{open:MenuEvent<TMenu>;close:MenuCloseEvent<TMenu>;select:MenuSelectEvent<TMenu>;
  'menu-closing':MenuEvent<TMenu>&{event?:Event;restoreFocus:boolean};
  'submenu-opened':MenuEvent<TMenu>&{item:MenuItemConfig;level:number;submenuElement:HTMLElement;parentItem:HTMLElement};
  'submenu-closed':MenuEvent<TMenu>&{level:number};'all-submenus-closed':MenuEvent<TMenu>;
}
export const menuEventNames=['open','close','select','menu-closing','submenu-opened','submenu-closed','all-submenus-closed'] as const;
export interface MenuStateOptions {visible?:boolean;position?:MenuPosition;closeOnSelect?:boolean;}
export function menuText(node:ReactNode):string {if(typeof node==='string'||typeof node==='number')return String(node);if(Array.isArray(node))return node.map(menuText).join('');return isValidElement(node)?menuText((node.props as {children?:ReactNode}).children):'';}
export function copyMenuContent<TData>(items:readonly MenuContent<TData>[]):MenuContent<TData>[] {return items.map(item=>'type'in item?{...item}:{...item,submenu:item.submenu&&copyMenuContent(item.submenu),items:item.items&&copyMenuContent(item.items)});}
export function menuEntries(items:readonly MenuContent[],path='root'):MenuEntry[]{return items.map((source,index)=>{
  const id=source.id??`${path}-${index}`;
  if('type'in source)return {id,type:source.type,text:'',disabled:true,destructive:false,hasSubmenu:false,children:[],source};
  const children=menuEntries(source.items??source.submenu??[],`${path}-${index}`),type=source.kind==='separator'?'divider':source.kind==='gap'?'gap':source.kind==='label'?'label':'item';
  return {id,type,text:source.text??source.label,icon:source.icon,shortcut:source.shortcut,supportingText:source.supportingText,disabled:!!source.disabled,destructive:!!source.destructive,hasSubmenu:source.hasSubmenu===true||children.length>0,children,source};
});}
export function menuGroups(entries:readonly MenuEntry[]):MenuEntry[][] {const groups:MenuEntry[][]=[[]];for(const entry of entries){if(entry.type==='gap'){if(groups.at(-1)!.length)groups.push([]);}else groups.at(-1)!.push(entry);}return groups.filter(group=>group.length>0);}
export const enabledMenuEntries=(entries:readonly MenuEntry[])=>entries.filter(entry=>entry.type==='item'&&!entry.disabled);
export function nextMenuItem(entries:readonly MenuEntry[],current:string|null,key:string):string|null {const enabled=enabledMenuEntries(entries);if(!enabled.length)return null;if(key==='Home')return enabled[0].id;if(key==='End')return enabled.at(-1)!.id;const index=enabled.findIndex(entry=>entry.id===current);if(key==='ArrowDown')return enabled[(index+1)%enabled.length].id;if(key==='ArrowUp')return enabled[index<=0?enabled.length-1:index-1].id;return null;}
export function menuTypeahead(entries:readonly MenuEntry[],query:string,current:string|null):string|null {const enabled=enabledMenuEntries(entries),index=enabled.findIndex(entry=>entry.id===current),search=query.toLocaleLowerCase();if(!search)return null;for(let offset=1;offset<=enabled.length;offset++){const entry=enabled[(index+offset)%enabled.length];if(menuText(entry.text).toLocaleLowerCase().startsWith(search))return entry.id;}return null;}
interface RootRegistration {close(event?:Event):void;}
let openRoot:RootRegistration|null=null;
/** Synchronous state/events are independent of the asynchronous surface reveal. */
export class MenuModel<TMenu=unknown>{
  private checkedItems=new Map<string,boolean>();private radioValues=new Map<string,string>();
  private cachedEntries:MenuEntry[]|undefined;private items:MenuContent[];private visible=false;private selected:string|null=null;private position:MenuPosition;
  private dead=false;private version=0;private observers=new Set<()=>void>();private options:MenuStateOptions;
  private listeners:{[K in keyof MenuEvents<TMenu>]:Set<(event:MenuEvents<TMenu>[K])=>void>}={open:new Set(),close:new Set(),select:new Set(),'menu-closing':new Set(),'submenu-opened':new Set(),'submenu-closed':new Set(),'all-submenus-closed':new Set()};
  private registration:RootRegistration={close:event=>{this.close(event,false);}};
  interaction:'mouse'|'keyboard'='mouse';focusEdge:'first'|'last'='first';
  constructor(items:readonly MenuContent[]=[],options:MenuStateOptions={},private publicMenu?:()=>TMenu){this.items=copyMenuContent(items);this.options={...options};this.position=options.position??'bottom-start';this.visible=options.visible===true;}
  private owner(){return this.publicMenu?this.publicMenu():this as unknown as TMenu;}
  getOwner(){return this.owner();}
  subscribe=(callback:()=>void)=>{this.observers.add(callback);return()=>{this.observers.delete(callback);};};
  getVersion=()=>this.version;
  private changed(){if(this.dead)return;this.version++;for(const observer of [...this.observers])observer();}
  configure(options:MenuStateOptions){this.options={...this.options,...options};}
  isOpen(){return this.visible;}
  isDestroyed(){return this.dead;}
  getItems(){return copyMenuContent(this.items);}
  setItems(items:readonly MenuContent[]){if(!this.dead){this.items=copyMenuContent(items);this.cachedEntries=undefined;this.changed();}return this;}
  getEntries(){return this.cachedEntries??=menuEntries(this.items);}
  isChecked(item:MenuItemConfig){
    if(item.checked!==undefined)return item.checked;
    if(item.kind==='radio'){const value=this.radioValues.get(item.group??'default');if(value!==undefined)return value===(item.value??item.id);return !!item.defaultChecked;}
    return this.checkedItems.get(item.id)??!!item.defaultChecked;
  }
  getSelected(){return this.selected;}
  setSelected(value:string|null){if(!this.dead&&this.selected!==value){this.selected=value;this.changed();}return this;}
  getPosition(){return this.position;}
  setPosition(position:MenuPosition){if(!this.dead&&this.position!==position){this.position=position;this.changed();}return this;}
  /** Claim an initially visible root once its renderer mounts. */
  claim(event?:Event){if(this.dead||!this.visible)return;const previous=openRoot;openRoot=this.registration;if(previous&&previous!==this.registration)previous.close(event);}
  /** Controlled props and Web open-state attributes apply quietly. */
  syncOpen(visible:boolean){if(this.dead||this.visible===visible)return this;this.visible=visible;if(visible)this.claim();else if(openRoot===this.registration)openRoot=null;this.changed();return this;}
  open(event?:Event,interactionType?:'mouse'|'keyboard'){
    if(this.dead||this.visible)return this;
    this.interaction=interactionType??(event?.type.startsWith('key')?'keyboard':'mouse');this.focusEdge=(event as KeyboardEvent|undefined)?.key==='ArrowUp'?'last':'first';
    this.visible=true;this.claim(event);this.changed();this.emit('open',{menu:this.owner(),originalEvent:event});return this;
  }
  close(event?:Event,restoreFocus=true,skipAnimation=false){if(this.dead||!this.visible)return this;this.visible=false;if(openRoot===this.registration)openRoot=null;this.changed();this.emit('menu-closing',{menu:this.owner(),originalEvent:event,event,restoreFocus});this.emit('close',{menu:this.owner(),originalEvent:event,restoreFocus,skipAnimation});return this;}
  toggle(event?:Event,interactionType?:'mouse'|'keyboard'){return this.visible?this.close(event):this.open(event,interactionType);}
  /** Selection is an action; only setSelected changes the persistent selected marker. */
  select(itemOrId:MenuItemConfig|string,originalEvent?:Event){
    if(this.dead||!this.visible)return null;
    const find=(entries:MenuEntry[]):MenuEntry|undefined=>{for(const entry of entries){if(entry.disabled)continue;if(entry.type==='item'&&entry.id===(typeof itemOrId==='string'?itemOrId:itemOrId.id))return entry;const child=find(entry.children);if(child)return child;}return undefined;};
    const entry=find(this.getEntries());if(!entry||entry.disabled||entry.hasSubmenu)return null;
    const item=entry.source as MenuItemConfig;const event:MenuSelectEvent<TMenu>={menu:this.owner(),item,itemId:item.id,value:item.id,itemData:item.data,originalEvent,defaultPrevented:false,preventDefault(){this.defaultPrevented=true;}};
    const selectable=item.kind==='checkbox'||item.kind==='radio';
    if(selectable){const checked=item.kind==='radio'?true:!this.isChecked(item);
      if(item.kind==='radio')this.radioValues.set(item.group??'default',item.value??item.id);else this.checkedItems.set(item.id,checked);
      event.checked=checked;item.onCheckedChange?.(checked);this.changed();
    }
    item.onClick?.(originalEvent);item.onSelect?.(originalEvent);if(originalEvent?.defaultPrevented)event.preventDefault();this.emit('select',event);
    if((this.options.closeOnSelect??!selectable)&&!event.defaultPrevented)this.close(originalEvent,true);return event;
  }
  on<K extends keyof MenuEvents<TMenu>>(name:K,callback:(event:MenuEvents<TMenu>[K])=>void){if(!this.dead)this.listeners[name].add(callback);return this;}
  off<K extends keyof MenuEvents<TMenu>>(name:K,callback:(event:MenuEvents<TMenu>[K])=>void){this.listeners[name].delete(callback);return this;}
  emit<K extends keyof MenuEvents<TMenu>>(name:K,event:MenuEvents<TMenu>[K]){if(!this.dead)for(const callback of [...this.listeners[name]]){if(this.dead)break;if(this.listeners[name].has(callback))callback(event);}return this;}
  destroy(){if(this.dead)return;this.visible=false;if(openRoot===this.registration)openRoot=null;this.dead=true;for(const observer of [...this.observers])observer();this.observers.clear();for(const listeners of Object.values(this.listeners))listeners.clear();}
}
