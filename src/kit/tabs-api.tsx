import {Children,Fragment,isValidElement,useEffect,useId,useLayoutEffect,useMemo,useRef,useState,useSyncExternalStore,type ReactNode,type Ref} from 'react';
import {flushSync} from 'react-dom';
import {TabsModel,TabModel,type TabConfig,type TabEvents} from './tabs-state';
import {setRef} from './utils';
export type {TabConfig,TabEvents,TabsVariant,TabState,TabBadgeConfig} from './tabs-state';
export interface TabProps extends TabConfig {children?:ReactNode;}
/** A declarative tab, consumed by its parent Tabs group. */
export function Tab(_props:TabProps){return null;}
export interface TabsIndicatorConfig {height?:number;widthStrategy?:'fixed'|'dynamic'|'content'|'auto';fixedWidth?:number;color?:string;visible?:boolean;}
export interface TabsIndicatorHandle {readonly element:HTMLElement;moveToTab(tab:TabHandle,immediate?:boolean):void;show():void;hide():void;setColor(color:string):void;update():void;destroy():void;}
export interface TabBadgeHandle {readonly element:HTMLElement;getContent():string;getLabel():string;setContent(content:string|number):TabBadgeHandle;setLabel(content:string|number):TabBadgeHandle;show():TabBadgeHandle;hide():TabBadgeHandle;toggle(visible?:boolean):TabBadgeHandle;isVisible():boolean;setMax(max:number):TabBadgeHandle;setColor(color:string):TabBadgeHandle;setVariant(variant:string):TabBadgeHandle;setPosition(position:string):TabBadgeHandle;}
export interface TabHandle {
  readonly element:HTMLElement;getValue():string;setValue(value:string):TabHandle;
  activate():TabHandle;deactivate():TabHandle;isActive():boolean;enable():TabHandle;disable():TabHandle;isDisabled():boolean;
  setText(text:ReactNode):TabHandle;getText():string;setIcon(icon:ReactNode):TabHandle;getIcon():ReactNode;
  setAriaLabel(label:string|undefined):TabHandle;getBadge():string;setBadge(content:string|number):TabHandle;showBadge():TabHandle;hideBadge():TabHandle;
  getClass(part:string):string;on<K extends keyof TabEvents>(name:K,callback:(event:TabEvents[K])=>void):TabHandle;off<K extends keyof TabEvents>(name:K,callback:(event:TabEvents[K])=>void):TabHandle;
  destroy():void;lifecycle:{destroy():void};
  readonly button:Pick<TabHandle,'getValue'|'setValue'|'getText'|'setText'|'getIcon'|'setIcon'>;
  readonly disabled:{enable():void;disable():void;isDisabled():boolean};readonly badge:TabBadgeHandle|undefined;
  getBadgeComponent():TabBadgeHandle|undefined;updateLayoutStyle():void;
}
export interface TabsChangeEvent {tab:TabHandle;value:string;}
export interface TabsHandle extends HTMLDivElement {
  readonly element:HTMLDivElement;getValue():string|null;getTabs():TabHandle[];getActiveTab():TabHandle|null;
  setActiveTab(tab:TabHandle|string|null):TabsHandle;addTab(config:TabConfig):TabHandle;add(tab:TabHandle):TabsHandle;removeTab(tab:TabHandle|string):TabsHandle;
  handleTabClick(event:Event|null,tab:TabHandle):void;getClass(part:string):string;
  on(name:'change',callback:(event:TabsChangeEvent)=>void):TabsHandle;off(name:'change',callback:(event:TabsChangeEvent)=>void):TabsHandle;
  emit(name:'change',event:TabsChangeEvent):TabsHandle;destroy():void;lifecycle:{destroy():void};
  getIndicator():TabsIndicatorHandle;readonly scrollContainer:HTMLElement;
}
const handleModels=new WeakMap<TabHandle,TabModel>();
/** Internal adapter snapshot keeps authored React content during reconnect. */
export function configFromTabHandle(handle:TabHandle):TabConfig{return {...handleModels.get(handle)?.getConfig(),state:undefined};}
function declarations(children:ReactNode):TabConfig[]{return Children.toArray(children).flatMap(child=>{if(!isValidElement(child))return [];if(child.type===Fragment)return declarations((child.props as {children:ReactNode}).children);if(child.type!==Tab)return [];const {children:text,...config}=child.props as TabProps;return [{...config,text:config.text??text}];});}
export interface TabsControllerProps {
  tabs?:readonly TabConfig[];items?:readonly {value:string;label:ReactNode;icon?:ReactNode;disabled?:boolean;content:ReactNode;className?:string;badge?:string|number}[];children?:ReactNode;
  value?:string|null;defaultValue?:string|null;groupId?:string;
  onValueChange?:(value:string)=>void;onChange?:(event:{detail:{value:string}})=>void;on?:{change?:(event:TabsChangeEvent)=>void};
  indicator?:TabsIndicatorConfig;responsive?:(tabs:TabsHandle)=>void;
}
export function useTabsController(props:TabsControllerProps,forwardedRef:Ref<HTMLDivElement|TabsHandle>){
  const root=useRef<TabsHandle>(null),reactId=useId(),latest=useRef(props);latest.current=props;
  const legacy=props.items!==undefined;
  const configs=useMemo(()=>props.tabs??(props.items?props.items.map(item=>({...item,text:item.label})):declarations(props.children)),[props.tabs,props.items,props.children]);
  const [model]=useState(()=>{const state=new TabsModel(configs,props.groupId??`mf_${reactId.replace(/\W/g,'_')}`);if(props.value!==undefined)state.setActiveTab(props.value);else if(props.defaultValue!==undefined)state.setActiveTab(props.defaultValue);else if(legacy&&configs.length)state.setActiveTab(configs[0].value??'');return state;});
  useSyncExternalStore(model.subscribe,model.getVersion,model.getVersion);
  const [destroyed,setDestroyed]=useState(false),mounted=useRef(false),handles=useRef(new WeakMap<TabModel,TabHandle>()),previous=useRef({configs,value:props.value});
  const [indicatorVisible,setIndicatorVisible]=useState(props.indicator?.visible!==false),[indicatorColor,setIndicatorColor]=useState<string>(),[indicatorDestroyed,setIndicatorDestroyed]=useState(false),[indicatorRevision,redrawIndicator]=useState(0);
  const indicatorOverride=useRef<TabModel|null>(null),indicatorInstant=useRef(false),selectionKey=useRef(''),indicatorApi=useRef<TabsIndicatorHandle|null>(null);
  const callbackWrappers=useRef(new WeakMap<(event:TabsChangeEvent)=>void,(event:{tab:TabModel;value:string})=>void>());
  const getHandle=(tab:TabModel):TabHandle=>{
    const known=handles.current.get(tab);if(known)return known;
    const findElement=()=>Array.from(root.current?.querySelectorAll<HTMLElement>('[data-mf-tab-key]')??[]).find(node=>node.dataset.mfTabKey===tab.key);
    let lastElement=findElement();
    const chain=(change:()=>unknown)=>{change();return handle;};
    const badge:TabBadgeHandle={get element(){return handle.element.querySelector<HTMLElement>('.mf-tab-badge')!;},getContent:()=>tab.getBadge(),getLabel:()=>tab.getBadge(),setContent:content=>{tab.setBadge(content);return badge;},setLabel:content=>{tab.setBadge(content);return badge;},show:()=>{tab.showBadge();return badge;},hide:()=>{tab.hideBadge();return badge;},toggle:visible=>{if(visible??!tab.isBadgeVisible())tab.showBadge();else tab.hideBadge();return badge;},isVisible:()=>tab.isBadgeVisible(),setMax:max=>{tab.setBadgeConfig({max});return badge;},setColor:color=>{tab.setBadgeConfig({color});return badge;},setVariant:variant=>{tab.setBadgeConfig({variant});return badge;},setPosition:position=>{tab.setBadgeConfig({position});return badge;}};
    const handle:TabHandle={get element(){lastElement=findElement()??lastElement;return lastElement!;},getValue:()=>tab.getValue(),setValue:value=>chain(()=>tab.setValue(value)),activate:()=>chain(()=>model.setActiveTab(tab)),deactivate:()=>chain(()=>tab.deactivate()),isActive:()=>tab.isActive(),enable:()=>chain(()=>tab.enable()),disable:()=>chain(()=>tab.disable()),isDisabled:()=>tab.isDisabled(),setText:text=>chain(()=>tab.setText(text)),getText:()=>tab.getText(),setIcon:icon=>chain(()=>tab.setIcon(icon)),getIcon:()=>tab.getIcon(),setAriaLabel:label=>chain(()=>tab.setAriaLabel(label)),getBadge:()=>tab.getBadge(),setBadge:content=>chain(()=>tab.setBadge(content)),showBadge:()=>chain(()=>tab.showBadge()),hideBadge:()=>chain(()=>tab.hideBadge()),getClass:part=>part==='tab'?'mf-tab':`mf-tab-${part.replace(/^tab__/,'')}`,on:(name,callback)=>chain(()=>tab.on(name,callback)),off:(name,callback)=>chain(()=>tab.off(name,callback)),destroy:()=>model.removeTab(tab),lifecycle:{destroy:()=>model.removeTab(tab)},get button(){return handle;},disabled:{enable:()=>{tab.enable();},disable:()=>{tab.disable();},isDisabled:()=>tab.isDisabled()},get badge(){return tab.hasBadge()?badge:undefined;},getBadgeComponent:()=>tab.hasBadge()?badge:undefined,updateLayoutStyle:()=>{const element=handle.element;if(element){if(tab.getIcon())element.dataset.hasIcon="true";else delete element.dataset.hasIcon;if(tab.getText())element.dataset.hasText="true";else delete element.dataset.hasText;element.dispatchEvent(new Event('mf-tab-layout',{bubbles:true}));}indicatorInstant.current=true;redrawIndicator(value=>value+1);}};
    handles.current.set(tab,handle);handleModels.set(handle,tab);return handle;
  };
  if(!indicatorApi.current){let lastElement:HTMLElement|undefined;indicatorApi.current={get element(){lastElement=root.current?.querySelector<HTMLElement>('[data-mf-tabs-indicator]')??lastElement;return lastElement!;},moveToTab:(tab,immediate=false)=>{const state=handleModels.get(tab);if(!state||!model.getTabs().includes(state))return;indicatorOverride.current=state;indicatorInstant.current=immediate;redrawIndicator(value=>value+1);},show:()=>setIndicatorVisible(true),hide:()=>setIndicatorVisible(false),setColor:color=>setIndicatorColor(color),update:()=>{indicatorInstant.current=true;redrawIndicator(value=>value+1);},destroy:()=>setIndicatorDestroyed(true)};}
  useLayoutEffect(()=>{setIndicatorVisible(props.indicator?.visible!==false);},[props.indicator?.visible]);
  useLayoutEffect(()=>{setIndicatorColor(undefined);},[props.indicator?.color]);
  const wrapCallback=(callback:(event:TabsChangeEvent)=>void)=>{let wrapped=callbackWrappers.current.get(callback);if(!wrapped){wrapped=event=>callback({tab:getHandle(event.tab),value:event.value});callbackWrappers.current.set(callback,wrapped);}return wrapped;};
  useLayoutEffect(()=>{if(previous.current.configs!==configs){model.replaceConfigs(configs);if(props.value!==undefined)model.setActiveTab(props.value);}if(props.value!==previous.current.value&&props.value!==undefined)model.setActiveTab(props.value);previous.current={configs,value:props.value};},[model,configs,props.value]);
  useLayoutEffect(()=>{const configured=props.on?.change,callback=configured&&wrapCallback(configured),notify=(event:{value:string})=>{latest.current.onValueChange?.(event.value);latest.current.onChange?.({detail:{value:event.value}});};if(callback)model.on('change',callback);model.on('change',notify);return()=>{if(callback)model.off('change',callback);model.off('change',notify);};},[model,props.on?.change]);
  useLayoutEffect(()=>{
    const node=root.current;if(!node||destroyed)return;
    const resolve=(tab:TabHandle|string|null)=>typeof tab==='string'||tab===null?tab:handleModels.get(tab)??null;
    const destroy=()=>{model.destroy();setDestroyed(true);};
    Object.defineProperty(node,'element',{configurable:true,get:()=>node});
    Object.defineProperty(node,'scrollContainer',{configurable:true,get:()=>node.querySelector(':scope > [role="tablist"]')!});
    node.getIndicator=()=>indicatorApi.current!;
    Object.assign(node,{getValue:()=>model.getValue(),getTabs:()=>model.getTabs().map(getHandle),getActiveTab:()=>{const tab=model.getActiveTab();return tab?getHandle(tab):null;},setActiveTab:(tab:TabHandle|string|null)=>{model.setActiveTab(resolve(tab));return node;},addTab:(config:TabConfig)=>{let tab:TabModel;flushSync(()=>{tab=model.addTab(config);});return getHandle(tab!);},add:(tab:TabHandle)=>{const state=handleModels.get(tab);if(state)flushSync(()=>{model.add(state);});return node;},removeTab:(tab:TabHandle|string)=>{const state=resolve(tab);if(state!==null)model.removeTab(state);return node;},handleTabClick:(event:Event|null,tab:TabHandle)=>{const state=handleModels.get(tab);if(state)model.handleTabClick(event,state);},getClass:(part:string)=>part==='tabs'?'mf-tabs':part==='tabs__scroll'?'mf-tab-list':`mf-tabs-${part.replace(/^tabs__/, '')}`,on:(_name:'change',callback:(event:TabsChangeEvent)=>void)=>{model.on('change',wrapCallback(callback));return node;},off:(_name:'change',callback:(event:TabsChangeEvent)=>void)=>{model.off('change',wrapCallback(callback));return node;},emit:(_name:'change',event:TabsChangeEvent)=>{const tab=handleModels.get(event.tab);if(tab)model.emit('change',{tab,value:event.value});return node;},destroy,lifecycle:{destroy}});
    setRef(forwardedRef,node);return()=>setRef(forwardedRef,null);
  },[model,forwardedRef,destroyed]);
  useLayoutEffect(()=>{if(root.current&&!destroyed)props.responsive?.(root.current);},[props.responsive,destroyed]);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;queueMicrotask(()=>{if(!mounted.current)model.destroy();});};},[model]);
  useLayoutEffect(()=>{
    const cleanups=model.getTabs().map(tab=>{const element=getHandle(tab).element;if(!element)return()=>{};
      const click=(event:MouseEvent)=>tab.emit('click',{event,originalEvent:event,element}),focus=(event:FocusEvent)=>tab.emit('focus',event),blur=(event:FocusEvent)=>tab.emit('blur',event);
      element.addEventListener('click',click);element.addEventListener('focus',focus);element.addEventListener('blur',blur);
      return()=>{element.removeEventListener('click',click);element.removeEventListener('focus',focus);element.removeEventListener('blur',blur);};
    });return()=>cleanups.forEach(cleanup=>cleanup());
  });
  const tabs=model.getTabs(),selected=model.getValue();let unselected='_mf_no_selection_';while(tabs.some(tab=>tab.getValue()===unselected))unselected+='_';
  const active=model.getActiveTab(),signature=active?`${active.key}:${active.getValue()}`:'';if(selectionKey.current!==signature){selectionKey.current=signature;indicatorOverride.current=null;indicatorInstant.current=false;}
  const indicatorTarget=indicatorOverride.current&&tabs.includes(indicatorOverride.current)?indicatorOverride.current:active;
  const select=(value:string)=>{if(value===model.getValue())return;const tab=model.getTabs().find(tab=>tab.getValue()===value);if(tab)model.handleTabClick(null,tab);};
  return {root,model,tabs,legacy,selected:selected??unselected,select,getHandle,destroyed,groupId:model.groupId,indicator:{target:indicatorTarget,visible:indicatorVisible,color:indicatorColor??props.indicator?.color,destroyed:indicatorDestroyed,instant:indicatorInstant.current,revision:indicatorRevision,config:props.indicator??{},line:!legacy||props.indicator?.height!==undefined||props.indicator?.widthStrategy!==undefined||props.indicator?.fixedWidth!==undefined}};
}
