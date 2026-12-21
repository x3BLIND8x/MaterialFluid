import {Children,Fragment,forwardRef,isValidElement,useEffect,useLayoutEffect,useMemo,useRef,useState,useSyncExternalStore,type HTMLAttributes,type ReactNode,type CSSProperties} from "react";
import {useAppearanceProps,type AppearanceProps} from "./appearance";
import {useMaterialFluid} from "./provider";
import {boundedMotionCurve} from "./bounded-motion";
import {RailDestination} from "./navigation-rail";
import {barClass,NavigationBarModel,NavigationBarScrollIntent,nextBarDestination,type NavigationBarItemConfig,type NavigationBarItemLayout,type NavigationBarEvents,type NavigationBarListeners} from "./navigation-bar-state";
import {cx,setRef} from "./utils";
import "./navigation-bar.css";
import { DestinationSelection } from "./destination-selection";
export type * from "./navigation-bar-state";
type LegacyItem=Omit<NavigationBarItemConfig,"id">&{value:string;id?:string};
export interface NavigationBarItemProps extends Omit<NavigationBarItemConfig,"id"|"label"> {value:string;label?:ReactNode;children?:ReactNode;}
export function NavigationBarItem(_props:NavigationBarItemProps){return null;}
export interface NavigationBarProps extends Omit<HTMLAttributes<HTMLElement>,"onChange"|"onSelect"|"defaultValue"|"children">,AppearanceProps {
  items?:readonly (NavigationBarItemConfig|LegacyItem)[];children?:ReactNode;
  value?:string|null;defaultValue?:string|null;onValueChange?:(value:string)=>void;
  onChange?:(event:{detail:{value:string}})=>void;onSelect?:(event:NavigationBarEvents["select"])=>void;
  onVisibilityChange?:(event:{hidden:boolean})=>void;on?:NavigationBarListeners;
  itemLayout?:NavigationBarItemLayout;hideOnScroll?:boolean|{target?:HTMLElement|Window};
  label?:string;ariaLabel?:string;selectionId?:string;
}
export interface NavigationBarHandle extends HTMLElement {
  readonly element:HTMLElement;getActive():string|null;getValue():string|null;setActive(id:string|null):NavigationBarHandle;
  getItems():NavigationBarItemConfig[];setItems(items:readonly NavigationBarItemConfig[]):NavigationBarHandle;
  setBadge(id:string,badge?:NavigationBarItemConfig["badge"],label?:string):NavigationBarHandle;
  hide():NavigationBarHandle;show():NavigationBarHandle;isHidden():boolean;getClass(part:string):string;
  on<K extends keyof NavigationBarEvents>(name:K,callback:(event:NavigationBarEvents[K])=>void):NavigationBarHandle;
  off<K extends keyof NavigationBarEvents>(name:K,callback:(event:NavigationBarEvents[K])=>void):NavigationBarHandle;
  destroy():void;lifecycle:{destroy():void};
}
function declarations(children:ReactNode):NavigationBarItemConfig[]{return Children.toArray(children).flatMap(child=>{
  if(!isValidElement(child))return [];if(child.type===Fragment)return declarations((child.props as {children:ReactNode}).children);
  if(child.type!==NavigationBarItem)return [];const {value,label,children:text,...rest}=child.props as NavigationBarItemProps;return [{...rest,id:value,label:label??text}];
});}
const curve=boundedMotionCurve("spatial");
export const NavigationBar=forwardRef<HTMLElement|NavigationBarHandle,NavigationBarProps>(function NavigationBar(rawProps,ref){
  const {items:supplied,children,value,defaultValue,onValueChange:_valueChange,onChange:_change,onSelect:_select,onVisibilityChange:_visibility,on:_on,itemLayout="auto",hideOnScroll=false,label,ariaLabel,selectionId:_selectionId,className,...native}=useAppearanceProps(rawProps);
  const context=useMaterialFluid(),animated=context.motion==="expressive"&&!context.reducedMotion;
  const items=useMemo(()=>supplied?supplied.map(item=>({...item,id:item.id??(item as LegacyItem).value})):declarations(children),[supplied,children]);
  const [model]=useState(()=>{const state=new NavigationBarModel(items);if(value!==undefined||defaultValue!==undefined)state.setActive(value??defaultValue??null);else if(supplied?.some(item=>"value" in item&&!item.id))state.setActive(items.find(item=>!item.disabled)?.id??null);return state;});
  useSyncExternalStore(model.subscribe,model.getVersion,model.getVersion);
  const root=useRef<NavigationBarHandle>(null),latest=useRef(rawProps);latest.current=rawProps;
  const [destroyed,setDestroyed]=useState(false),previousItems=useRef(items),previousValue=useRef(value),mounted=useRef(false);
  useLayoutEffect(()=>{if(previousItems.current!==items){model.setItems(items);previousItems.current=items;if(value!==undefined)model.setActive(value);}if(value!==previousValue.current&&value!==undefined)model.setActive(value);previousValue.current=value;},[items,value,model]);
  useLayoutEffect(()=>{
    const {onSelect,onVisibilityChange,on}=rawProps;
    if(onSelect)model.on("select",onSelect);if(on?.select)model.on("select",on.select);
    if(onVisibilityChange)model.on("visibility",onVisibilityChange);if(on?.visibility)model.on("visibility",on.visibility);
    const select=(event:NavigationBarEvents["select"])=>{latest.current.onValueChange?.(event.value);latest.current.onChange?.({detail:{value:event.value}});};
    model.on("select",select);
    return()=>{if(onSelect)model.off("select",onSelect);if(on?.select)model.off("select",on.select);if(onVisibilityChange)model.off("visibility",onVisibilityChange);if(on?.visibility)model.off("visibility",on.visibility);model.off("select",select);};
  },[model,rawProps.onSelect,rawProps.onVisibilityChange,rawProps.on]);
  useLayoutEffect(()=>{
    const node=root.current;if(!node||destroyed)return;const destroy=()=>{model.destroy();setDestroyed(true);};
    Object.defineProperty(node,"element",{configurable:true,get:()=>node});
    Object.assign(node,{getActive:()=>model.getActive(),getValue:()=>model.getValue(),getItems:()=>model.getItems(),setActive:(id:string|null)=>{model.setActive(id);return node;},setItems:(items:readonly NavigationBarItemConfig[])=>{model.setItems(items);return node;},setBadge:(id:string,badge?:NavigationBarItemConfig["badge"],label?:string)=>{model.setBadge(id,badge,label);return node;},hide:()=>{model.hide();return node;},show:()=>{model.show();return node;},isHidden:()=>model.isHidden(),getClass:barClass,on:(name:keyof NavigationBarEvents,callback:never)=>{model.on(name,callback);return node;},off:(name:keyof NavigationBarEvents,callback:never)=>{model.off(name,callback);return node;},destroy,lifecycle:{destroy}});
    setRef(ref,node);return()=>setRef(ref,null);
  },[model,ref,destroyed]);
  useEffect(()=>{
    if(!hideOnScroll||destroyed)return;const target=typeof hideOnScroll==="object"?hideOnScroll.target??window:window,intent=new NavigationBarScrollIntent();
    const scroll=()=>{const position=target===window?window.scrollY:(target as HTMLElement).scrollTop;const hidden=intent.sample(position);if(hidden!==null)model.setHidden(hidden);};
    target.addEventListener("scroll",scroll,{passive:true});return()=>target.removeEventListener("scroll",scroll);
  },[hideOnScroll,model,destroyed]);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;queueMicrotask(()=>{if(!mounted.current)model.destroy();});};},[model]);
  useLayoutEffect(()=>{
    const element=root.current;if(!element||destroyed)return;
    const measure=()=>element.toggleAttribute("data-wide",element.clientWidth>=600);
    measure();if(typeof ResizeObserver==="undefined")return;
    const observer=new ResizeObserver(measure);observer.observe(element);return()=>observer.disconnect();
  },[destroyed]);
  if(destroyed)return null;
  return <nav {...native} ref={root} aria-label={ariaLabel??label??(context.locale==="fa"?"پیمایش اصلی":"Primary navigation")} className={cx("mf-navigation-bar",className)} data-item-layout={itemLayout} data-hidden={model.isHidden()||undefined} data-motion={animated||undefined}
    style={{...native.style,"--mf-bar-duration":`${animated?curve.duration:0}ms`,"--mf-bar-ease":curve.easing} as CSSProperties}
    onFocusCapture={event=>{native.onFocusCapture?.(event);model.show();}}
    onKeyDown={event=>{native.onKeyDown?.(event);if(event.defaultPrevented)return;const item=(event.target as Element).closest<HTMLElement>("[data-id]");if(!item)return;const next=nextBarDestination(model.getItems(),item.dataset.id!,event.key,getComputedStyle(event.currentTarget).direction==="rtl");if(next){event.preventDefault();Array.from(event.currentTarget.querySelectorAll<HTMLElement>("[data-id]")).find(node=>node.dataset.id===next)?.focus();}}}>
    <DestinationSelection value={model.getActive()} className="mf-navigation-bar-items" selectionClassName="mf-navigation-bar-selection">
      {displayed=>model.getItems().map(item=><RailDestination key={item.id} item={{...item,active:item.id===displayed}} model={model} expanded={false} animated={animated} sharedSelection/>)}
    </DestinationSelection>
  </nav>;
});
