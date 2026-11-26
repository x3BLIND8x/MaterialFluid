import {multiBrowseKeylines,heroKeylines,cappedKeylines,fullScreenKeylines} from './carousel-keylines';
import {createStrategy,snapPositionOffset,maxScrollOffset,keylinesForScrollOffset,placeItem} from './carousel-strategy';
export type CarouselVariant='multi-browse'|'uncontained'|'hero'|'hero-center'|'full-screen';
export interface CarouselLayoutOptions {variant?:CarouselVariant;count:number;size:number;itemWidth?:number;gap?:number;padding?:number;snap?:boolean;reducedMotion?:boolean;minSmallItemWidth?:number;maxSmallItemWidth?:number;}
export interface CarouselItemGeometry {start:number;size:number;inset:number;fade:number;hidden:boolean;}
const positive=(value:number|undefined,fallback:number)=>typeof value==='number'&&Number.isFinite(value)&&value>0?value:fallback;
const nonnegative=(value:number|undefined,fallback:number)=>typeof value==='number'&&Number.isFinite(value)&&value>=0?value:fallback;
/** Logical-axis geometry shared by native scroll, pointer dragging and Web/React renderers. */
export function createCarouselLayout(options:CarouselLayoutOptions){
 const variant=options.variant??'multi-browse',vertical=variant==='full-screen',size=nonnegative(options.size,0),count=Math.max(0,Math.floor(nonnegative(options.count,0))),gap=nonnegative(options.gap,vertical?16:8),padding=nonnegative(options.padding,vertical?0:16),preferred=positive(options.itemWidth,280),uncontained=variant==='uncontained';
 const rules={minSmallSize:positive(options.minSmallItemWidth,40),maxSmallSize:positive(options.maxSmallItemWidth,56),anchorSize:10,mediumLargeThreshold:.85};rules.maxSmallSize=Math.max(rules.minSmallSize,rules.maxSmallSize);
 const keylines=size>0&&count>0&&!uncontained?(vertical?fullScreenKeylines(size,gap,rules):options.reducedMotion?cappedKeylines(size,variant.startsWith('hero')?Math.min(options.itemWidth??size,size):preferred,gap,rules):variant.startsWith('hero')?heroKeylines(size,options.itemWidth??null,gap,count,variant==='hero-center',rules):multiBrowseKeylines(size,preferred,gap,count,rules)):null;
 const candidate=keylines?createStrategy(keylines,size,gap,padding,padding):null,strategy=candidate?.valid?candidate:null,itemSize=uncontained?preferred:strategy?.itemSize??size,unit=itemSize+gap,startOffset=strategy?-snapPositionOffset(strategy,0,count):0;
 const snaps=Array.from({length:count},(_,index)=>uncontained?index*unit:strategy?index*unit-snapPositionOffset(strategy,index,count)-startOffset:0),range=Math.max(0,snaps[count-1]??0);
 // Capped hero keylines can place multiple final items at one focal stop.
 // Keep logical snaps inside the final range and monotone, even for a narrow cap.
 snaps.forEach((position,index)=>{snaps[index]=Math.max(index?snaps[index-1]:0,Math.min(range,Math.max(0,position)));});
 const nearest=(position:number)=>{let best=0,distance=Infinity;snaps.forEach((snap,index)=>{const next=Math.abs(snap-position);if(next<distance){best=index;distance=next;}});return best;};
 return {variant,vertical,snap:options.snap??!uncontained,size,count,gap,padding,itemSize,snaps,range,trackSize:size+range,nearest,
 position(index:number){return snaps[Math.max(0,Math.min(count-1,Math.floor(Number.isFinite(index)?index:0)))]??0;},
 items(position:number):CarouselItemGeometry[]{const offset=position+startOffset,keylines=strategy?keylinesForScrollOffset(strategy,offset,maxScrollOffset(strategy,count)):null;return Array.from({length:count},(_,index)=>{
 if(!strategy||!keylines)return {start:padding+index*unit,size:itemSize,inset:0,fade:1,hidden:false};
 const placement=placeItem(strategy,keylines,index,offset),visible=Math.max(0,Math.min(itemSize,placement.size)),fadeRange=strategy.maxItemSize-strategy.minItemSize;
 return {start:placement.center-itemSize/2+position,size:itemSize,inset:Math.max(0,(itemSize-visible)/2),fade:fadeRange>0?Math.max(0,Math.min(1,(visible-strategy.minItemSize)/fadeRange)):1,hidden:placement.center+visible/2< -itemSize||placement.center-visible/2>size+itemSize};
 });}
 };
}
