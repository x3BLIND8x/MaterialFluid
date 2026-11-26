import type {ReactNode} from 'react';
import type {ListEntryIdentity} from './list-state';
import type {ListHandle} from './list';
export type {ListVariant,ListSelectionMode,ListSnapshot,ListStateOptions} from './list-state';
export type ListNode=ReactNode|HTMLElement|{element:HTMLElement};
export interface ListSlot {type:'icon'|'avatar'|'image'|'video'|'text'|'control'|'custom';content:ListNode;}
export interface ListItemData extends ListEntryIdentity {
 headline?:ReactNode;text?:ReactNode;title?:ReactNode;name?:ReactNode;description?:ReactNode;supportingText?:ReactNode;overline?:ReactNode;lines?:1|2|3;inset?:boolean;
 leading?:ListSlot|ListNode;trailing?:ListSlot|ListNode;onClick?:()=>void;
}
export interface ListForwardedEvent<E extends Event=Event> {event:E;element:HTMLElement;originalEvent:E;}
export interface ListSelectEvent<T=ListItemData,H=ListHandle<T>> {item:T;value:string;element:HTMLElement;action?:HTMLButtonElement;originalEvent:Event;component:H;defaultPrevented:boolean;preventDefault():void;}
export interface ListLoadEvent<T=ListItemData,H=ListHandle<T>> {items:T[];loading:false;hasNext:false;hasPrev:false;component:H;}
export interface ListEvents<T=ListItemData,H=ListHandle<T>> {select:(event:ListSelectEvent<T,H>)=>void;load:(event:ListLoadEvent<T,H>)=>void;scroll:(event:ListForwardedEvent)=>void;keydown:(event:ListForwardedEvent<KeyboardEvent>)=>void;}
export function listItemLabel(item:ListItemData):ReactNode{return item.headline??item.text??item.title??item.name??(item.id===undefined?'':String(item.id));}
export function listText(value:ReactNode):string {if(value===null||value===undefined||typeof value==='boolean')return '';if(typeof value==='string'||typeof value==='number'||typeof value==='bigint')return String(value);if(Array.isArray(value))return value.map(listText).join('');if(typeof value==='object'&&'props'in value)return listText((value.props as {children?:ReactNode}).children);return '';}
export function listSlot(value:ListSlot|ListNode|undefined):value is ListSlot {return !!value&&typeof value==='object'&&'content'in value&&'type'in value&&['icon','avatar','image','video','text','control','custom'].includes(String(value.type));}
