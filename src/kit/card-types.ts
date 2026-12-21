import type {ReactNode} from 'react';
import type {ButtonProps} from './controls';
export type CardVariant='surface'|'filled'|'outlined';
export type CardPosition='top'|'bottom';
export type CardActionsAlign='start'|'center'|'end'|'space-between';
export type CardNode=ReactNode|HTMLElement;
export interface CardHeaderConfig {title?:string;subtitle?:string;avatar?:CardNode;action?:CardNode;class?:string;}
export interface CardContentConfig {text?:string;/** Explicit caller-authored markup. Ordinary text is never parsed as HTML. */html?:string;children?:readonly CardNode[];padding?:boolean;class?:string;}
export interface CardMediaConfig {src?:string;alt?:string;element?:CardNode;aspectRatio?:'16:9'|'4:3'|'1:1'|string;contain?:boolean;position?:CardPosition;class?:string;}
export interface CardActionsConfig {actions?:readonly CardNode[];align?:CardActionsAlign;fullBleed?:boolean;vertical?:boolean;class?:string;}
export type CardButtonConfig=Omit<ButtonProps,'children'> & {text?:string};
export interface CardAriaAttributes {label?:string;labelledby?:string;describedby?:string;role?:string;[key:string]:string|undefined;}
export type CardForwardedEvent<E extends Event>=E&{event:E;element:HTMLElement;originalEvent:E};
export interface CardTapPayload {clientX:number;clientY:number;pageX:number;pageY:number;target:EventTarget;type:string;preventDefault():void;stopPropagation():void;}
export interface CardEvents {
 click:(event:CardForwardedEvent<MouseEvent>)=>void;mouseenter:(event:CardForwardedEvent<MouseEvent>)=>void;mouseleave:(event:CardForwardedEvent<MouseEvent>)=>void;
 keydown:(event:CardForwardedEvent<KeyboardEvent>)=>void;focus:(event:CardForwardedEvent<FocusEvent>)=>void;blur:(event:CardForwardedEvent<FocusEvent>)=>void;
 tap:(payload:CardTapPayload)=>void;swipe:(payload:{direction:'left'|'right';deltaX:number;deltaY:number})=>void;
 dragstart:(detail:{event:DragEvent})=>void;dragend:(detail:{event:DragEvent})=>void;
}
export function cardMediaRatio(value:string|undefined){if(!value)return undefined;const match=/^(\d+(?:\.\d+)?)\s*[:/]\s*(\d+(?:\.\d+)?)$/.exec(value);return match&&Number(match[1])>0&&Number(match[2])>0?`${match[1]} / ${match[2]}`:undefined;}
/** Reject executable schemes; relative, HTTP(S), blob and image data sources remain usable. */
export function cardMediaSource(value:string|undefined){if(!value)return undefined;const normalized=Array.from(value).filter(character=>character.charCodeAt(0)>32).join('');return /^(?:javascript|vbscript):/i.test(normalized)||(/^data:/i.test(normalized)&&!/^data:image\/(?:png|jpeg|gif|webp|avif|svg\+xml);/i.test(normalized))?undefined:value;}
