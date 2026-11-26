import type {ReactNode} from 'react';
import type {CarouselVariant} from './carousel-layout';
export type {CarouselVariant} from './carousel-layout';
export type CarouselNode=ReactNode|HTMLElement;
export interface CarouselSlide {
 image?:string;alt?:string;width?:number;height?:number;loading?:'eager'|'lazy';decoding?:'sync'|'async'|'auto';
 title?:string;description?:string;buttonText?:string;buttonUrl?:string;
 /** Caller content replaces generated image/caption. Strings are literal React content. */
 content?:CarouselNode;
 /** Explicit caller-authored markup; ordinary content strings remain literal. */
 html?:string;
}
export interface CarouselChangePayload {value:number;}
export interface CarouselForwardedEvent<E extends Event> {event:E;originalEvent:E;element:HTMLElement;}
export interface CarouselEvents {change:(payload:CarouselChangePayload)=>void;focus:(payload:CarouselForwardedEvent<FocusEvent>)=>void;blur:(payload:CarouselForwardedEvent<FocusEvent>)=>void;}
export interface CarouselSlidesAPI {
 addSlide(slide:CarouselSlide,index?:number):CarouselSlidesAPI;removeSlide(index:number):CarouselSlidesAPI;updateSlide(index:number,slide:CarouselSlide):CarouselSlidesAPI;
 getSlide(index:number):CarouselSlide|null;getCount():number;getElements():HTMLElement[];
}
/** Native-compatible root plus source methods; historical native element APIs remain available. */
export interface CarouselHandle extends HTMLDivElement {
 readonly element:HTMLDivElement;readonly scroller:HTMLDivElement;readonly track:HTMLDivElement;readonly slides:CarouselSlidesAPI;
 next():CarouselHandle;prev():CarouselHandle;goTo(index:number):CarouselHandle;getCurrentSlide():number;getValue():number;getVariant():CarouselVariant;setWheel(enabled:boolean):CarouselHandle;
 addSlide(slide:CarouselSlide,index?:number):CarouselHandle;removeSlide(index:number):CarouselHandle;
 on<K extends keyof CarouselEvents>(event:K,handler:CarouselEvents[K]):CarouselHandle;off<K extends keyof CarouselEvents>(event:K,handler:CarouselEvents[K]):CarouselHandle;
 getClass(name:string):string;addClass(...classes:string[]):CarouselHandle;destroy():void;readonly lifecycle:{destroy():void};
}
/** Distinguish legacy React content from the additive structured data API. */
export function isCarouselSlide(value:unknown):value is CarouselSlide{return !!value&&typeof value==='object'&&!('$$typeof' in value)&&!('nodeType' in value)&&['image','alt','title','description','buttonText','buttonUrl','content','html','width','height','loading','decoding'].some(key=>key in value);}
export function normalizeCarouselSlides(values:readonly (CarouselSlide|ReactNode)[]):CarouselSlide[]{return values.map(value=>isCarouselSlide(value)?value:{content:value as ReactNode});}
