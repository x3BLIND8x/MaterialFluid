import { DestinationSelection } from "./destination-selection";
import {Children,Fragment,forwardRef,isValidElement,useEffect,useLayoutEffect,useMemo,useRef,useState,useSyncExternalStore,type CSSProperties,type HTMLAttributes,type ReactNode} from 'react';
import {useAppearanceProps,type AppearanceProps,type ComponentVariant} from './appearance';
import {useMaterialFluid} from './provider';
import {RailDestination} from './navigation-rail';
import {lockPickerModal} from './picker-modal';
import {boundedMotionCurve} from './bounded-motion';
import {NavigationDrawerModel,isDrawerDestination,nextDrawerDestination,type NavigationDrawerItemConfig,type NavigationDrawerEvents,type NavigationDrawerListeners,type NavigationDrawerVariant,type NavigationDrawerPosition} from './navigation-drawer-state';
import {cx,setRef} from './utils';
import './navigation-drawer.css';
import './navigation-modal-motion.css';
export type * from './navigation-drawer-state';
export interface NavigationDrawerItemProps extends Omit<NavigationDrawerItemConfig,'id'> {value?:string;children?:ReactNode;}
export function NavigationDrawerItem(_props:NavigationDrawerItemProps){return null;}
type LegacyItem=Omit<NavigationDrawerItemConfig,'id'>&{value:string;label:ReactNode;id?:string};
export interface NavigationDrawerProps extends Omit<HTMLAttributes<HTMLElement>,'onSelect'|'onChange'|'defaultValue'|'children'>,Omit<AppearanceProps,'variant'> {
  items?:readonly (NavigationDrawerItemConfig|LegacyItem)[];children?:ReactNode;
  value?:string|null;defaultValue?:string|null;onValueChange?:(value:string)=>void;onChange?:(event:{detail:{value:string}})=>void;
  variant?:NavigationDrawerVariant|ComponentVariant;position?:NavigationDrawerPosition;open?:boolean;defaultOpen?:boolean;onOpenChange?:(open:boolean)=>void;
  dismissible?:boolean;layer?:'top';headline?:string;label?:string;ariaLabel?:string;width?:number|string;dense?:boolean;selectionId?:string;
  onSelect?:(event:NavigationDrawerEvents['select'])=>void;onOpen?:()=>void;onClose?:()=>void;on?:NavigationDrawerListeners;
}
export interface NavigationDrawerHandle extends HTMLElement {
  readonly element:HTMLElement;readonly dialogElement:HTMLDialogElement|null;
  open():NavigationDrawerHandle;close():NavigationDrawerHandle;toggle():NavigationDrawerHandle;isOpen():boolean;
  setActive(id:string|null):NavigationDrawerHandle;getActive():string|null;getValue():string|null;
  setItems(items:readonly NavigationDrawerItemConfig[]):NavigationDrawerHandle;getItems():NavigationDrawerItemConfig[];
  setBadge(id:string,badge:string):NavigationDrawerHandle;setHeadline(text:string):NavigationDrawerHandle;getHeadline():string;
  getClass(part:string):string;addClass(...classes:string[]):NavigationDrawerHandle;
  on<K extends keyof NavigationDrawerEvents>(name:K,callback:(event:NavigationDrawerEvents[K])=>void):NavigationDrawerHandle;
  off<K extends keyof NavigationDrawerEvents>(name:K,callback:(event:NavigationDrawerEvents[K])=>void):NavigationDrawerHandle;
  destroy():void;lifecycle:{destroy():void};
}
function declarations(children:ReactNode):NavigationDrawerItemConfig[]{return Children.toArray(children).flatMap(child=>{
  if(!isValidElement(child))return [];if(child.type===Fragment)return declarations((child.props as {children:ReactNode}).children);
  if(child.type!==NavigationDrawerItem)return [];const {value,children:text,...item}=child.props as NavigationDrawerItemProps;return [{...item,id:value,label:item.label??text}];
});}
export function drawerClass(part:string){
  const suffix=part.replace(/^(navigation-)?drawer/,'').replace(/^__|^-+/,'');
  if(!suffix||suffix==='root')return 'mf-navigation-drawer';
  if(suffix==='active-indicator'||suffix==='indicator')return 'mf-destination-selection';
  const destination:Record<string,string>={item:'item','active-indicator':'indicator','item-icon':'icon','item-label':'label','item-badge':'badge'};
  return destination[suffix]?`mf-rail-${destination[suffix]}`:`mf-navigation-drawer-${suffix}`;
}
const slide=boundedMotionCurve('spatial'),resize=boundedMotionCurve('spatial');
export const NavigationDrawer=forwardRef<HTMLElement|NavigationDrawerHandle,NavigationDrawerProps>(function NavigationDrawer(rawProps,forwardedRef){
  const {variant:inputVariant,...appearanceInput}=rawProps;
  const variant=inputVariant==='modal'?'modal':'standard';
  const {items:supplied,children,value,defaultValue,open:controlledOpen,defaultOpen,position='start',dismissible=true,layer:_layer,headline,label,ariaLabel,width=360,dense=false,selectionId:_selectionId,onValueChange:_valueChange,onChange:_change,onOpenChange:_openChange,onSelect:_select,onOpen:_open,onClose:_close,on:_on,className,...native}=useAppearanceProps({...appearanceInput,variant:inputVariant&&inputVariant!=='modal'&&inputVariant!=='standard'?inputVariant:undefined});
  const context=useMaterialFluid(),animated=context.motion==='expressive'&&!context.reducedMotion;
  const legacy=!!supplied?.some(item=>'value' in item&&!item.id);
  const entries=useMemo(()=>supplied?supplied.map(item=>({...item,id:item.id??(item as LegacyItem).value})):declarations(children),[supplied,children]);
  const [model]=useState(()=>{const state=new NavigationDrawerModel(entries,controlledOpen??defaultOpen??legacy,headline);if(value!==undefined)state.setActive(value);else if(defaultValue!==undefined)state.setActive(defaultValue);else if(legacy)state.setActive(entries.find(item=>isDrawerDestination(item)&&!item.disabled)?.id??null);return state;});
  useSyncExternalStore(model.subscribe,model.getVersion,model.getVersion);
  const root=useRef<HTMLDivElement&NavigationDrawerHandle>(null),dialog=useRef<HTMLDialogElement>(null),latest=useRef(rawProps);latest.current=rawProps;
  const previous=useRef({entries,value,open:controlledOpen,headline}),mounted=useRef(false),[destroyed,setDestroyed]=useState(false);
  const opened=model.isOpen(),items=model.getItems(),modal=variant==='modal';
  const [closing,setClosing]=useState(false);
  useLayoutEffect(()=>{
    if(previous.current.entries!==entries){model.setItems(entries);if(value!==undefined)model.setActive(value);}
    if(previous.current.value!==value&&value!==undefined)model.setActive(value);
    if(previous.current.open!==controlledOpen&&controlledOpen!==undefined)model.setOpen(controlledOpen);
    if(previous.current.headline!==headline&&headline!==undefined)model.setHeadline(headline);
    previous.current={entries,value,open:controlledOpen,headline};
  },[model,entries,value,controlledOpen,headline]);
  useLayoutEffect(()=>{
    const {onSelect,onOpen,onClose,on}=rawProps;
    if(onSelect)model.on('select',onSelect);if(onOpen)model.on('open',onOpen);if(onClose)model.on('close',onClose);
    if(on?.select)model.on('select',on.select);if(on?.open)model.on('open',on.open);if(on?.close)model.on('close',on.close);
    if(on?.click)model.on('click',on.click);if(on?.keydown)model.on('keydown',on.keydown);
    const select=(event:NavigationDrawerEvents['select'])=>{latest.current.onValueChange?.(event.value);latest.current.onChange?.({detail:{value:event.value}});};
    const open=()=>latest.current.onOpenChange?.(true),close=()=>latest.current.onOpenChange?.(false);
    model.on('select',select).on('open',open).on('close',close);
    return()=>{if(onSelect)model.off('select',onSelect);if(onOpen)model.off('open',onOpen);if(onClose)model.off('close',onClose);if(on?.select)model.off('select',on.select);if(on?.open)model.off('open',on.open);if(on?.close)model.off('close',on.close);if(on?.click)model.off('click',on.click);if(on?.keydown)model.off('keydown',on.keydown);model.off('select',select).off('open',open).off('close',close);};
  },[model,rawProps.onSelect,rawProps.onOpen,rawProps.onClose,rawProps.on]);
  useLayoutEffect(()=>{
    const node=root.current;if(!node||destroyed)return;
    const destroy=()=>{model.destroy();setDestroyed(true);};
    Object.defineProperties(node,{element:{configurable:true,get:()=>node},dialogElement:{configurable:true,get:()=>dialog.current}});
    Object.assign(node,{open:()=>{model.open();return node;},close:()=>{model.close();return node;},toggle:()=>{model.toggle();return node;},isOpen:()=>model.isOpen(),setActive:(id:string|null)=>{model.setActive(id);return node;},getActive:()=>model.getActive(),getValue:()=>model.getValue(),setItems:(items:readonly NavigationDrawerItemConfig[])=>{model.setItems(items);return node;},getItems:()=>model.getItems(),setBadge:(id:string,badge:string)=>{model.setBadge(id,badge);return node;},setHeadline:(text:string)=>{model.setHeadline(text);return node;},getHeadline:()=>model.getHeadline(),getClass:drawerClass,addClass:(...classes:string[])=>{node.classList.add(...classes);return node;},on:(name:keyof NavigationDrawerEvents,callback:never)=>{model.on(name,callback);return node;},off:(name:keyof NavigationDrawerEvents,callback:never)=>{model.off(name,callback);return node;},destroy,lifecycle:{destroy}});
    setRef(forwardedRef,node);return()=>setRef(forwardedRef,null);
  },[model,forwardedRef,destroyed]);
  useLayoutEffect(()=>{
    const node=dialog.current;if(!modal||!node||destroyed)return;
    let unlock:(()=>void)|undefined,opener:HTMLElement|null=null,timer:ReturnType<typeof setTimeout>|undefined;
    const release=()=>{unlock?.();unlock=undefined;if(opener?.isConnected)opener.focus();opener=null;};
    const finish=()=>{timer=undefined;if(node.open)node.close();if(node.matches(':popover-open'))node.hidePopover();release();setClosing(false);};
    const sync=()=>{if(model.isOpen()){
      clearTimeout(timer);timer=undefined;setClosing(false);
      if(node.matches(':popover-open'))node.hidePopover();
      node.inert=false;node.removeAttribute('aria-hidden');node.setAttribute('aria-modal','true');
      if(!node.open){opener=node.ownerDocument.activeElement as HTMLElement;node.showModal();unlock=lockPickerModal(node.ownerDocument);queueMicrotask(()=>{if(model.isOpen())(node.querySelector<HTMLElement>('[aria-current="page"]')??node.querySelector<HTMLElement>('[data-id]:not([aria-disabled="true"])')??node).focus();});}
    }else if(node.open&&animated&&typeof node.showPopover==='function'){
      setClosing(true);node.inert=true;node.setAttribute('aria-hidden','true');node.removeAttribute('aria-modal');
      node.close();release();node.showPopover();timer=setTimeout(finish,slide.duration);
    }else if(!node.matches(':popover-open')||timer===undefined)finish();};
    const cancel=(event:Event)=>{event.preventDefault();if(latest.current.dismissible!==false)model.close();};
    const close=()=>{if(!node.open&&model.isOpen())model.close();};
    node.addEventListener('cancel',cancel);node.addEventListener('close',close);const unsubscribe=model.subscribe(sync);sync();
    return()=>{clearTimeout(timer);unsubscribe();node.removeEventListener('cancel',cancel);node.removeEventListener('close',close);if(node.open)node.close();if(node.matches(':popover-open'))node.hidePopover();release();};
  },[model,modal,animated,destroyed]);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;queueMicrotask(()=>{if(!mounted.current)model.destroy();});};},[model]);
  if(destroyed)return null;
  const name=ariaLabel??native['aria-label']??label??(model.getHeadline()||(context.locale==='fa'?'پیمایش':'Navigation'));
  const keyDown=(event:React.KeyboardEvent<HTMLElement>)=>{
    native.onKeyDown?.(event);if(root.current)model.forward('keydown',{event:event.nativeEvent,originalEvent:event.nativeEvent,element:root.current});if(event.defaultPrevented||event.nativeEvent.defaultPrevented)return;
    const current=(event.target as Element).closest<HTMLElement>('[data-id]');if(current&&!event.ctrlKey&&!event.metaKey&&!event.altKey){const next=nextDrawerDestination(items,current.dataset.id!,event.key);if(next){event.preventDefault();Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[data-id]')).find(node=>node.dataset.id===next)?.focus();}}
    if(modal&&event.key==='Escape'){event.preventDefault();if(dismissible)model.close();}
    if(modal&&event.key==='Tab'){const focusable=Array.from(event.currentTarget.querySelectorAll<HTMLElement>('button,a[href],[tabindex]')).filter(node=>node.tabIndex>=0&&!node.matches(':disabled,[aria-disabled="true"]')&&node.getClientRects().length),first=focusable[0],last=focusable.at(-1);if(event.shiftKey&&(document.activeElement===first||document.activeElement===event.currentTarget)){event.preventDefault();last?.focus();}else if(!event.shiftKey&&(document.activeElement===last||document.activeElement===event.currentTarget)){event.preventDefault();first?.focus();}}
  };
  const click=(event:React.MouseEvent<HTMLElement>)=>{native.onClick?.(event);if(root.current)model.forward('click',{event:event.nativeEvent,originalEvent:event.nativeEvent,element:root.current});};
  const body=<div className="mf-navigation-drawer-sheet">
    {model.getHeadline()&&<div className="mf-navigation-drawer-headline">{model.getHeadline()}</div>}
    <DestinationSelection className="mf-navigation-drawer-items" selectionClassName="mf-drawer-selection" value={model.getActive()} orientation="vertical">{displayed=>items.map((item,index)=>item.type==='divider'?<hr key={`divider-${index}`} className="mf-navigation-drawer-divider"/>:item.type==='section'?<div key={`section-${index}`} className="mf-navigation-drawer-section">{item.sectionLabel??item.label}</div>:<RailDestination key={item.id??`item-${index}`} item={{...item,id:item.id??`item-${index}`,label:item.label??'',active:item.id===displayed}} model={model} expanded animated={animated} badgeText sharedSelection/>)}</DestinationSelection>
  </div>;
  return <div {...native} ref={root} role={modal?undefined:'navigation'} aria-label={modal?undefined:name} className={cx('mf-navigation-drawer',className)} data-variant={variant} data-position={position} data-open={opened} data-dense={dense||undefined} inert={!modal&&!opened||undefined} aria-hidden={!modal&&!opened||undefined} onKeyDown={modal?undefined:keyDown} onClick={modal?undefined:click}
    style={{...native.style,'--mf-drawer-width':typeof width==='number'?`${width}px`:width,'--mf-drawer-duration':`${animated?(modal?slide.duration:resize.duration):0}ms`,'--mf-drawer-ease':modal?slide.easing:resize.easing} as CSSProperties}>
    {modal?<dialog ref={dialog} popover="manual" className="mf-navigation-drawer-modal" aria-label={name} aria-modal={opened?true:undefined} aria-hidden={!opened||undefined} data-motion={animated} data-closing={closing} data-open={opened} inert={!opened||undefined} tabIndex={-1} onKeyDown={keyDown} onClick={event=>{click(event);if(event.target===event.currentTarget&&!event.defaultPrevented&&!event.nativeEvent.defaultPrevented&&dismissible)model.close();}}>{body}</dialog>:body}
  </div>;
});
