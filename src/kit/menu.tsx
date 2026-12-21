import {Children,Fragment,forwardRef,isValidElement,useContext,useEffect,useId,useLayoutEffect,useMemo,useRef,useState,useSyncExternalStore,type ReactNode,type Ref,type CSSProperties} from 'react';
import * as Primitive from '@radix-ui/react-menu';
import {flushSync} from 'react-dom';
import {AnimatePresence,motion,type Transition} from 'motion/react';
import {MenuModel,menuGroups,menuText,menuEventNames,resolveMenuOpener,type MenuOpener,type MenuContent,type MenuItemConfig,type MenuEntry,type MenuPosition,type MenuVariant,type MenuColor,type MenuEvents,type MenuSelectEvent} from './menu-state';
import {MenuModelContext} from './menu-context';
import {MenuSurface} from './menu-surface';
import {Portal,TopLayer} from './portal';
import {useMaterialFluid} from './provider';
import {useAppearanceProps,type AppearanceProps,type ComponentVariant} from './appearance';
import {ButtonCompositionContext,MotionPreviewContext} from './internal-motion';
import {Button} from './controls';
import {getButtonRestingRect} from './button-geometry';
import {AnimatedIcon,type IconName} from './icons';
import {savedMotionPresets} from './motion-presets';
import {settledSpring} from './motion-engine';
import {cx,setRef} from './utils';
import {boundedMotionCurve} from './bounded-motion';
const menuItemComposition={size:false,color:false,press:true,ripple:true};
const shapeCurve=boundedMotionCurve('spatial'),pressCurve=boundedMotionCurve('feedback');
const shapeTokens={'--mf-menu-radius-easing':shapeCurve.easing,'--mf-menu-radius-duration':`${shapeCurve.duration}ms`,'--mf-menu-press-easing':pressCurve.easing,'--mf-menu-press-duration':`${pressCurve.duration}ms`} as CSSProperties;
export type {MenuContent,MenuItemConfig,MenuDivider,MenuGap,MenuPosition,MenuVariant,MenuColor,MenuEvent,MenuCloseEvent,MenuSelectEvent,MenuEvents,MenuOpener} from './menu-state';
/** Existing label-based item type stays compatible with its declarative namesake. */
export interface MenuItem extends MenuItemConfig {label:ReactNode;items?:MenuItem[];}
export interface MenuItemProps extends Omit<MenuItemConfig,'id'|'items'|'submenu'> {id?:string;value?:string;divider?:boolean;gap?:boolean;children?:ReactNode;}
export function MenuItem(_props:MenuItemProps){return null;}
export function MenuCheckboxItem(_props:Omit<MenuItemProps,'kind'>){return null;}
export function MenuRadioItem(_props:Omit<MenuItemProps,'kind'>){return null;}
export interface MenuRadioGroupProps {id?:string;value?:string;defaultValue?:string;onValueChange?:(value:string)=>void;children?:ReactNode;}
export function MenuRadioGroup(_props:MenuRadioGroupProps){return null;}

export interface MenuHandle extends HTMLDivElement {
  readonly element:HTMLElement;open(event?:Event,interactionType?:'mouse'|'keyboard'):MenuHandle;close(event?:Event,restoreFocus?:boolean,skipAnimation?:boolean):MenuHandle;
  toggle(event?:Event):MenuHandle;isOpen():boolean;setItems(items:readonly MenuContent[]):MenuHandle;getItems():MenuContent[];
  setSelected(id:string|null):MenuHandle;getSelected():string|null;setOpener(opener:MenuOpener):MenuHandle;getOpener():HTMLElement|null;
  setPosition(position:MenuPosition):MenuHandle;getPosition():MenuPosition;getClass(part:string):string;
  on<K extends keyof MenuEvents<MenuHandle>>(name:K,callback:(event:MenuEvents<MenuHandle>[K])=>void):MenuHandle;
  off<K extends keyof MenuEvents<MenuHandle>>(name:K,callback:(event:MenuEvents<MenuHandle>[K])=>void):MenuHandle;
  destroy():void;lifecycle:{destroy():void};
}
const menuModels=new WeakMap<MenuHandle,MenuModel<MenuHandle>>();
/** Internal Web-state bridge: property/attribute changes do not emit user events. */
export function syncMenuOpen(handle:MenuHandle,open:boolean){const restore=!open&&handle.element.contains(handle.ownerDocument.activeElement);flushSync(()=>menuModels.get(handle)?.syncOpen(open));if(restore&&!handle.isOpen())handle.getOpener()?.focus({preventScroll:true});}
/** Shared placement options for every component that launches a Menu popup. */
export type MenuSurfaceAppearance = 'neutral' | 'surface' | 'filled' | 'tonal';
export interface MenuPlacementProps {autoFlip?:boolean;layer?:'top'|'default';menuAppearance?:MenuSurfaceAppearance;}
export interface MenuProps extends Omit<AppearanceProps,'variant'>,MenuPlacementProps {
  trigger?:ReactNode;items?:readonly MenuContent[];children?:ReactNode;opener?:MenuOpener;anchor?:MenuOpener|null;positionTarget?:HTMLElement|null;
  content?:ReactNode;embedded?:boolean;dir?:"ltr"|"rtl";
  modal?:boolean;variant?:MenuVariant|ComponentVariant;surfaceAppearance?:MenuSurfaceAppearance;color?:MenuColor;position?:MenuPosition;offset?:number;visible?:boolean;manualOpen?:boolean;
  closeOnSelect?:boolean;closeOnClickOutside?:boolean;closeOnEscape?:boolean;closeOnResize?:boolean;openSubmenuOnHover?:boolean;
  width?:string;maxHeight?:string;container?:HTMLElement|null;listbox?:boolean;dense?:boolean;
  side?:'top'|'right'|'bottom'|'left';align?:'start'|'center'|'end';sideOffset?:number;focusFirst?:boolean;
  label?:string;ariaLabel?:string;className?:string;open?:boolean;defaultOpen?:boolean;selected?:string|null;onOpenChange?:(open:boolean)=>void;
  onOpen?:(event:MenuEvents<MenuHandle>['open'])=>void;onClose?:(event:MenuEvents<MenuHandle>['close'])=>void;onSelect?:(event:MenuSelectEvent<MenuHandle>)=>void;
  on?:Partial<{[K in keyof MenuEvents<MenuHandle>]:(event:MenuEvents<MenuHandle>[K])=>void}>;
}
export interface MenuMotionSettings {x:number;y:number;scale:number;rotate:number;opacity:number;blur:number;transition:Transition;}
const saved=savedMotionPresets.menu.values;
export const menuMotionDefaults:MenuMotionSettings={x:saved.x,y:saved.y,scale:saved.scale,rotate:saved.rotate,opacity:saved.opacity,blur:saved.blur,transition:settledSpring({type:'spring',stiffness:saved.stiffness,damping:saved.damping,mass:saved.mass,velocity:saved.velocity,restDelta:saved.restDelta,restSpeed:saved.restSpeed,delay:saved.delay})};
function declarations(children:ReactNode):MenuContent[]{return Children.toArray(children).flatMap((child,index)=>{
  if(!isValidElement(child))return [];if(child.type===Fragment)return declarations((child.props as {children?:ReactNode}).children);if(child.type===MenuRadioGroup){const group=child.props as MenuRadioGroupProps;return declarations(group.children).map(item=>'type'in item?item:{...item,kind:'radio' as const,group:group.id??`radio-group-${index}`,checked:group.value===undefined?undefined:group.value===(item.value??item.id),defaultChecked:group.defaultValue===(item.value??item.id),onCheckedChange:(checked:boolean)=>{if(checked)group.onValueChange?.(item.value??item.id);}});}
  if(child.type!==MenuItem&&child.type!==MenuCheckboxItem&&child.type!==MenuRadioItem)return [];
  const {children,id,value,divider,gap,...item}=child.props as MenuItemProps;if(divider||gap)return [{type:divider?'divider':'gap',id:id??value}];
  const nested=declarations(children),text=item.text??item.label??Children.toArray(children).filter(child=>!isValidElement(child)||child.type!==MenuItem);
  return [{...item,kind:child.type===MenuCheckboxItem?'checkbox':child.type===MenuRadioItem?'radio':item.kind,id:id??value??(menuText(text)||`item-${index}`),text,value:value??id,submenu:nested.length?nested:undefined}];
});}
const directItems=(element:HTMLElement)=>Array.from(element.querySelectorAll<HTMLElement>('[data-menu-id]')).filter(node=>node.closest('[role="menu"],[role="listbox"]')===element&&!node.hasAttribute('data-disabled'));
function useMenuController(props:MenuProps,ref:Ref<HTMLDivElement|MenuHandle>){
  const injected=useContext(MenuModelContext) as MenuModel<MenuHandle>|null;
  const host=useRef<MenuHandle>(null),surface=useRef<HTMLDivElement>(null),lastSurface=useRef<HTMLElement|null>(null),trigger=useRef<HTMLSpanElement>(null),latest=useRef(props);latest.current=props;
  const configs=useMemo(()=>props.items??declarations(props.children),[props.items,props.children]);
  const [model]=useState(()=>{if(injected)return injected;const state=new MenuModel<MenuHandle>(configs,{visible:props.open??props.visible??props.defaultOpen,position:props.position??`${props.side??'bottom'}${props.align?`-${props.align}`:'-start'}` as MenuPosition,closeOnSelect:props.closeOnSelect},()=>host.current!);if(props.selected!==undefined)state.setSelected(props.selected);return state;});
  useSyncExternalStore(model.subscribe,model.getVersion,model.getVersion);
  const [openerOverride,setOpenerOverride]=useState<MenuOpener>(),[destroyed,setDestroyed]=useState(false),skipExit=useRef(false),openingEvent=useRef<Event|undefined>(undefined),original=useRef<Event|undefined>(undefined),mounted=useRef(false);
  const currentOpenerOverride=useRef(openerOverride);currentOpenerOverride.current=openerOverride;
  const keyboardClick=useRef(false);
  const openSubmenus=useRef(new Map<string,{level:number}>()),[submenuCount,setSubmenuCount]=useState(0);
  const reportSubmenu=(entry:MenuEntry,level:number,open:boolean,element:HTMLElement|null,parent:HTMLElement|null)=>{const key=`${level}:${entry.id}`;if(open){if(openSubmenus.current.has(key)||!element||!parent)return;openSubmenus.current.set(key,{level});model.emit('submenu-opened',{menu:model.getOwner(),item:entry.source as MenuItemConfig,level,submenuElement:element,parentItem:parent});}else if(openSubmenus.current.delete(key)){model.emit('submenu-closed',{menu:model.getOwner(),level});if(!openSubmenus.current.size)model.emit('all-submenus-closed',{menu:model.getOwner()});}setSubmenuCount(openSubmenus.current.size);};
  const hasOpenBelow=(level:number)=>Array.from(openSubmenus.current.values()).some(submenu=>submenu.level>level);
  const previous=useRef({configs,open:props.open,visible:props.visible,position:props.position,selected:props.selected}),id=useId().replace(/\W/g,'_'),surfaceId=`mf-menu-${id}`;
  const getOpener=()=>{const document=host.current?.ownerDocument??trigger.current?.ownerDocument??(typeof window==='undefined'?undefined:window.document);if(!document)return null;return resolveMenuOpener(currentOpenerOverride.current??latest.current.opener??latest.current.anchor,document)??trigger.current?.querySelector<HTMLElement>('button,a,input,[role="button"],[role="combobox"]')??trigger.current?.firstElementChild as HTMLElement|null;};
  const getTarget=()=>latest.current.positionTarget??getOpener();
  const virtual=useRef({getBoundingClientRect:()=>{const target=getTarget();return target?(latest.current.positionTarget?target.getBoundingClientRect():getButtonRestingRect(target)):new DOMRect();},get contextElement(){return getTarget()??undefined;}});
  model.configure({closeOnSelect:props.closeOnSelect});
  useLayoutEffect(()=>{const before=previous.current;if(before.configs!==configs)model.setItems(configs);if(props.open!==undefined&&props.open!==model.isOpen())model.syncOpen(props.open);else if(props.visible!==before.visible&&props.visible!==undefined)model.syncOpen(props.visible);if(props.position!==before.position&&props.position)model.setPosition(props.position);if(props.selected!==before.selected&&props.selected!==undefined)model.setSelected(props.selected);previous.current={configs,open:props.open,visible:props.visible,position:props.position,selected:props.selected};},[model,configs,props.open,props.visible,props.position,props.selected,model.getVersion()]);
  useLayoutEffect(()=>{const node=host.current;if(!node||destroyed)return;const chain=(action:()=>unknown)=>{action();return node;};const destroy=()=>{model.destroy();setDestroyed(true);};
    menuModels.set(node,model);
    Object.defineProperty(node,'element',{configurable:true,get:()=>surface.current??lastSurface.current??node});
    node.focus=options=>{if(surface.current)surface.current.focus(options);};
    node.getBoundingClientRect=()=>surface.current?.getBoundingClientRect()??new DOMRect();
    Object.assign(node,{open:(event?:Event,interaction?:'mouse'|'keyboard')=>chain(()=>{openingEvent.current=event;skipExit.current=false;model.open(event,interaction);}),close:(event?:Event,restore=true,skip=false)=>chain(()=>model.close(event,restore,skip)),toggle:(event?:Event)=>chain(()=>{openingEvent.current=event;model.toggle(event);}),isOpen:()=>model.isOpen(),setItems:(items:readonly MenuContent[])=>chain(()=>flushSync(()=>{model.setItems(items);})),getItems:()=>model.getItems(),setSelected:(id:string|null)=>chain(()=>flushSync(()=>{model.setSelected(id);})),getSelected:()=>model.getSelected(),setOpener:(value:MenuOpener)=>chain(()=>{currentOpenerOverride.current=value;setOpenerOverride(value);}),getOpener,setPosition:(value:MenuPosition)=>chain(()=>model.setPosition(value)),getPosition:()=>model.getPosition(),getClass:(part:string)=>part==='menu'?'mf-menu':part==='menu__list'?'mf-menu-body':`mf-menu-${part.replace(/^menu__/, '')}`,on:<K extends keyof MenuEvents<MenuHandle>>(name:K,callback:(event:MenuEvents<MenuHandle>[K])=>void)=>chain(()=>model.on(name,callback)),off:<K extends keyof MenuEvents<MenuHandle>>(name:K,callback:(event:MenuEvents<MenuHandle>[K])=>void)=>chain(()=>model.off(name,callback)),destroy,lifecycle:{destroy}});
    setRef(ref,node);model.claim();return()=>setRef(ref,null);
  });
  useLayoutEffect(()=>{const bindings: (()=>void)[]=[];for(const name of menuEventNames){const callbacks=[props.on?.[name],name==='open'?props.onOpen:name==='close'?props.onClose:name==='select'?props.onSelect:undefined].filter(Boolean);for(const callback of callbacks){const handler=callback as (event:MenuEvents<MenuHandle>[typeof name])=>void;model.on(name,handler);bindings.push(()=>model.off(name,handler));}}return()=>bindings.forEach(clean=>clean());},[model,props.on,props.onOpen,props.onClose,props.onSelect]);
  useLayoutEffect(()=>{
    const opened=()=>latest.current.onOpenChange?.(true),closed=(event:MenuEvents<MenuHandle>['close'])=>{skipExit.current=event.skipAnimation;latest.current.onOpenChange?.(false);if(event.restoreFocus&&!model.isOpen())getOpener()?.focus({preventScroll:true});};model.on('open',opened).on('close',closed);return()=>{model.off('open',opened).off('close',closed);};
  },[model,openerOverride]);
  useLayoutEffect(()=>{const closing=()=>{const levels=Array.from(openSubmenus.current.values()).map(submenu=>submenu.level).sort((a,b)=>b-a);openSubmenus.current.clear();setSubmenuCount(0);for(const level of levels)model.emit('submenu-closed',{menu:model.getOwner(),level});if(levels.length)model.emit('all-submenus-closed',{menu:model.getOwner()});};model.on('menu-closing',closing);return()=>{model.off('menu-closing',closing);};},[model]);
  const opener=getOpener();
  useLayoutEffect(()=>{const element=getOpener();if(!element||injected||props.manualOpen)return;const old=['aria-haspopup','aria-expanded','aria-controls'].map(name=>[name,element.getAttribute(name)] as const);if(!props.listbox){element.setAttribute('aria-haspopup','menu');element.setAttribute('aria-expanded',String(model.isOpen()));if(model.isOpen())element.setAttribute('aria-controls',surfaceId);else element.removeAttribute('aria-controls');}
    const click=(event:MouseEvent)=>{if(props.manualOpen||event.defaultPrevented)return;if(keyboardClick.current&&event.detail===0){keyboardClick.current=false;return;}openingEvent.current=event;model.toggle(event);};
    const key=(event:KeyboardEvent)=>{if(props.manualOpen||event.defaultPrevented||!['Enter',' ','ArrowDown','ArrowUp'].includes(event.key))return;event.preventDefault();keyboardClick.current=true;openingEvent.current=event;model.open(event,'keyboard');};
    const pointer=(event:PointerEvent)=>{if(event.pointerType)keyboardClick.current=false;};
    element.addEventListener('click',click);element.addEventListener('keydown',key);element.addEventListener('pointerdown',pointer);
    return()=>{element.removeEventListener('click',click);element.removeEventListener('keydown',key);element.removeEventListener('pointerdown',pointer);for(const [name,value] of old){if(value===null)element.removeAttribute(name);else element.setAttribute(name,value);}};
  },[opener,model.getVersion(),props.manualOpen,props.listbox,surfaceId,injected]);
  useEffect(()=>{if(!model.isOpen()||!props.closeOnResize)return;const resized=(event:Event)=>model.close(event,false);window.addEventListener('resize',resized);return()=>window.removeEventListener('resize',resized);},[model,model.getVersion(),props.closeOnResize]);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;queueMicrotask(()=>{if(!mounted.current&&!injected)model.destroy();});};},[model,injected]);
  return {host,surface,lastSurface,trigger,model,virtual,skipExit,openingEvent,original,destroyed,surfaceId,getOpener,reportSubmenu,hasOpenBelow,submenuCount};
}
const menuSurfaceAppearance=(props:MenuProps):'neutral'|'surface'=>{const value=props.surfaceAppearance ?? props.menuAppearance ?? (props.variant==='tonal'||props.variant==='vertical'?'surface':'neutral');return value==='surface'||value==='tonal'?'surface':'neutral';};
interface EntriesProps {entries:MenuEntry[];controller:ReturnType<typeof useMenuController>;props:MenuProps;variant:MenuVariant;className:string;level?:number;}
function RowContent({entry,leading,selected,variant,shortcuts}:{entry:MenuEntry;leading:boolean;selected:boolean;variant:MenuVariant;shortcuts:boolean}){return <>{leading&&<span className="mf-menu-leading" aria-hidden="true">{(entry.source as MenuItemConfig).kind==='checkbox'||(entry.source as MenuItemConfig).kind==='radio'?(selected?<AnimatedIcon name="check" animated={false}/>:null):typeof entry.icon==='string'?<AnimatedIcon name={entry.icon as IconName} animated={false}/>:entry.icon}</span>}<span className="mf-menu-text"><span>{entry.text}</span>{entry.supportingText&&<span className="mf-menu-supporting">{entry.supportingText}</span>}</span>{shortcuts&&<span className="mf-menu-shortcut" aria-hidden={!((entry.source as MenuItemConfig).trailing??entry.shortcut)||undefined}>{(entry.source as MenuItemConfig).trailing??entry.shortcut}</span>}{entry.hasSubmenu?<AnimatedIcon name="chevron-right" className="mf-menu-sub-arrow" aria-hidden="true"/>:variant==='baseline'&&selected&&!['checkbox','radio'].includes((entry.source as MenuItemConfig).kind??'')?<AnimatedIcon name="check" className="mf-menu-selected-icon" aria-hidden="true"/>:null}</>;}
function Nested({entry,leading,shortcuts,...options}:EntriesProps&{entry:MenuEntry;leading:boolean;shortcuts:boolean}){

  const [open,setOpen]=useState(false),openState=useRef(open),subTrigger=useRef<HTMLDivElement>(null),subSurface=useRef<HTMLDivElement>(null);openState.current=open;const {controller,props,variant,className}=options,level=(options.level??0)+1,report=useRef(controller.reportSubmenu),description=useRef(entry);report.current=controller.reportSubmenu;description.current=entry;
  useLayoutEffect(()=>{report.current(description.current,level,open,subSurface.current,subTrigger.current);return()=>{report.current(description.current,level,false,null,null);};},[open,entry.id,level]);
  return <Primitive.Sub open={controller.model.isOpen()&&open} onOpenChange={setOpen}><Primitive.SubTrigger asChild ref={subTrigger} disabled={entry.disabled} data-menu-id={entry.id} data-id={entry.id} className="mf-menu-sub-anchor" onPointerMove={event=>{if(props.openSubmenuOnHover===false)event.preventDefault();}}><span><Button type="button" variant={entry.destructive?"danger":"ghost"} className={cx("mf-menu-item mf-menu-subtrigger",entry.destructive&&"mf-destructive")} tabIndex={-1} role="presentation" onMouseDown={event=>event.preventDefault()} disabled={entry.disabled}><RowContent entry={entry} leading={leading} shortcuts={shortcuts} selected={controller.model.getSelected()===entry.id} variant={variant}/></Button></span></Primitive.SubTrigger>
    <Portal className={className} container={props.layer==='top'?undefined:props.container}><AnimatePresence>{open&&controller.model.isOpen()&&<TopLayer key="submenu" enabled={props.layer==='top'}><Primitive.SubContent ref={subSurface} forceMount asChild sideOffset={4} collisionPadding={12} avoidCollisions={props.autoFlip!==false} onEscapeKeyDown={event=>{event.preventDefault();event.stopPropagation();if(openState.current){setOpen(false);subTrigger.current?.focus();}else controller.model.close(event,true);}} style={{...shapeTokens,maxHeight:props.maxHeight}} className={cx('mf-floating mf-menu',className)} data-menu-variant={variant} data-menu-appearance={menuSurfaceAppearance(props)} data-menu-color={props.color??'standard'} data-has-open-submenu={controller.hasOpenBelow(level)||undefined} data-menu-groups={variant==='vertical'&&entry.children.some(child=>child.type==='gap')||undefined}><MenuSurface><Entries {...options} level={level} entries={entry.children}/></MenuSurface></Primitive.SubContent></TopLayer>}</AnimatePresence></Portal>
  </Primitive.Sub>;
}
function Entries(options:EntriesProps){const {entries,controller,props,variant}=options,leading=entries.some(entry=>!!entry.icon||['checkbox','radio'].includes((entry.source as MenuItemConfig).kind??'')),shortcuts=entries.some(entry=>!!((entry.source as MenuItemConfig).trailing??entry.shortcut)),selected=controller.model.getSelected();
  const render=(entry:MenuEntry)=>entry.type==='divider'?<Primitive.Separator key={entry.id} className="mf-menu-separator"/>:entry.type==='gap'?<div key={entry.id} className="mf-menu-gap" aria-hidden="true"/>:entry.type==='label'?<Primitive.Label key={entry.id} className="mf-menu-label">{entry.text}</Primitive.Label>:entry.hasSubmenu?<Nested {...options} key={entry.id} entry={entry} leading={leading} shortcuts={shortcuts}/>:<Primitive.Item asChild key={entry.id} disabled={entry.disabled} role={props.listbox?'option':(entry.source as MenuItemConfig).kind==='checkbox'?'menuitemcheckbox':(entry.source as MenuItemConfig).kind==='radio'?'menuitemradio':'menuitem'} aria-checked={['checkbox','radio'].includes((entry.source as MenuItemConfig).kind??'')?controller.model.isChecked(entry.source as MenuItemConfig):undefined} textValue={menuText(entry.text)} data-menu-id={entry.id} data-id={entry.id} id={`${controller.surfaceId}-option-${encodeURIComponent(entry.id)}`} aria-selected={props.listbox?selected===entry.id:undefined} aria-current={!props.listbox&&!['checkbox','radio'].includes((entry.source as MenuItemConfig).kind??'')&&selected===entry.id?'true':undefined} data-selected={(['checkbox','radio'].includes((entry.source as MenuItemConfig).kind??'')?controller.model.isChecked(entry.source as MenuItemConfig):selected===entry.id)||undefined} className={cx('mf-menu-item',entry.destructive&&'mf-destructive',(['checkbox','radio'].includes((entry.source as MenuItemConfig).kind??'')?controller.model.isChecked(entry.source as MenuItemConfig):selected===entry.id)&&'mf-menu-item-selected')} onMouseDown={event=>{if(props.listbox)event.preventDefault();}} onPointerMove={event=>{if(props.listbox)event.preventDefault();}} onSelect={event=>{event.preventDefault();controller.model.select(entry.source as MenuItemConfig,controller.original.current);}}><Button type="button" variant={entry.destructive?"danger":"ghost"} disabled={entry.disabled}><RowContent entry={entry} leading={leading} shortcuts={shortcuts} selected={['checkbox','radio'].includes((entry.source as MenuItemConfig).kind??'')?controller.model.isChecked(entry.source as MenuItemConfig):selected===entry.id} variant={variant}/></Button></Primitive.Item>;
  return <ButtonCompositionContext.Provider value={menuItemComposition}>{entries.some(entry=>entry.type==='gap')?<>{menuGroups(entries).map((group,index)=><Primitive.Group className="mf-menu-group" key={group[0]?.id??index}>{group.map(render)}</Primitive.Group>)}</>:<>{entries.map(render)}</>}</ButtonCompositionContext.Provider>;
}
const PopupMenu=forwardRef<HTMLDivElement|MenuHandle,MenuProps>(function PopupMenu(rawProps,ref){
  const controller=useMenuController(rawProps,ref),{dir:providerDir,motion:mode,reducedMotion}=useMaterialFluid(),dir=rawProps.dir??providerDir,motionSettings=useContext(MotionPreviewContext).menu;
  const appearance=useAppearanceProps({...rawProps,variant:'outline'}),className=appearance.className??'',isOpen=controller.model.isOpen(),entries=controller.model.getEntries();
  const variant:MenuVariant=rawProps.variant==='vertical'?'vertical':'baseline';
  const [modelSide,alignment]=controller.model.getPosition().split('-') as ['top'|'bottom'|'left'|'right','start'|'end'|undefined],side=rawProps.position?modelSide:rawProps.side??modelSide,align=rawProps.position?alignment??'center':rawProps.align??alignment??'start';
  const capture=(event:Event)=>{controller.original.current=event;};
  const focusEntry=()=>{const surface=controller.surface.current;if(!surface)return;if(rawProps.listbox){if(rawProps.focusFirst)surface.querySelector<HTMLElement>('input:not(:disabled),button:not(:disabled)')?.focus({preventScroll:true});return;}if(controller.model.interaction==='keyboard'||rawProps.focusFirst){const items=directItems(surface);((controller.model.focusEdge==='last'?items.at(-1):items[0])??surface).focus();}else surface.focus({preventScroll:true});};
  const tabAway=(event:React.KeyboardEvent)=>{const opener=controller.getOpener(),document=event.currentTarget.ownerDocument;const targets=Array.from(document.querySelectorAll<HTMLElement>('button,a[href],input,select,textarea,[tabindex]:not([tabindex="-1"])')).filter(node=>!node.closest('[role="menu"],[role="listbox"],[inert]')&&!node.matches(':disabled')&&node.getClientRects().length>0);const index=opener?targets.indexOf(opener):-1;event.preventDefault();controller.model.close(event.nativeEvent,false);targets[index+(event.shiftKey?-1:1)]?.focus();};
  const config={...menuMotionDefaults,...motionSettings},expressive=mode==='expressive'&&!reducedMotion;
  if(controller.destroyed)return null;
  return <Primitive.Root dir={dir} modal={rawProps.modal??false} open={isOpen} onOpenChange={open=>{if(open)controller.model.open();else controller.model.close(undefined,false);}}><Primitive.Anchor virtualRef={controller.virtual}/>
    {rawProps.trigger&&<span ref={controller.trigger} className="mf-menu-opener" style={{display:'contents'}}>{rawProps.trigger}</span>}
    <Portal className={className} container={rawProps.layer==='top'?undefined:rawProps.container}><div ref={controller.host} className="mf-menu-host" style={{display:'contents'}} tabIndex={-1} onFocus={event=>{if(event.target===event.currentTarget)controller.surface.current?.focus();}}><AnimatePresence>{isOpen&&<TopLayer key="menu" enabled={rawProps.layer==='top'}><Primitive.Content forceMount asChild ref={node=>{controller.surface.current=node;if(node)controller.lastSurface.current=node;}} loop side={side} align={align} sideOffset={rawProps.offset??rawProps.sideOffset??4} avoidCollisions={rawProps.autoFlip!==false} collisionPadding={12}
      {...{onOpenAutoFocus:(event:Event)=>{event.preventDefault();queueMicrotask(focusEntry);}}} onEntryFocus={event=>event.preventDefault()} onCloseAutoFocus={event=>event.preventDefault()} onEscapeKeyDown={event=>{event.preventDefault();if(rawProps.closeOnEscape!==false)controller.model.close(event,true);}}
      onPointerDownOutside={event=>{event.preventDefault();const original=event.detail.originalEvent,opener=controller.getOpener();if(original===controller.openingEvent.current||opener&&original.composedPath().includes(opener))return;if(rawProps.closeOnClickOutside!==false)controller.model.close(original,false);}}
      onFocusOutside={event=>event.preventDefault()} onKeyDownCapture={event=>{capture(event.nativeEvent);if(event.key==='Tab')tabAway(event);}} onClickCapture={event=>{if(event.detail!==0||controller.original.current?.type!=='keydown')capture(event.nativeEvent);}}
      role={rawProps.content!==undefined?'presentation':rawProps.listbox?'listbox':'menu'} id={controller.surfaceId} aria-label={rawProps.ariaLabel??rawProps.label} className={cx('mf-floating mf-menu mf-menu-motion',className,rawProps.dense&&'mf-scale--sm')} data-menu-variant={variant} data-menu-appearance={menuSurfaceAppearance(rawProps)} data-menu-color={rawProps.color??'standard'} data-has-open-submenu={controller.hasOpenBelow(0)||undefined} style={{...shapeTokens,width:rawProps.width,maxWidth:rawProps.width?'calc(100vw - 24px)':undefined,maxHeight:rawProps.maxHeight}}>
      <MenuSurface skipExitRef={controller.skipExit}><ButtonCompositionContext.Provider value={menuItemComposition}>{rawProps.content!==undefined?<div onKeyDown={event=>{if(event.target instanceof HTMLInputElement&&event.key.length===1)event.stopPropagation();}}>{rawProps.content}</div>:motionSettings?<motion.div initial={expressive?{x:config.x,y:config.y,scale:config.scale,rotate:config.rotate,opacity:config.opacity,filter:`blur(${config.blur}px)`}:false} animate={{x:0,y:0,scale:1,rotate:0,opacity:1,filter:'blur(0px)'}} transition={expressive?config.transition:{duration:0}}><Entries entries={entries} controller={controller} props={rawProps} variant={variant} className={className}/></motion.div>:<Entries entries={entries} controller={controller} props={rawProps} variant={variant} className={className}/>}</ButtonCompositionContext.Provider></MenuSurface>
    </Primitive.Content></TopLayer>}</AnimatePresence></div></Portal>
  </Primitive.Root>;
});

/** The same Menu listing can live inside a resident search dialog. */
export const Menu=forwardRef<HTMLDivElement|MenuHandle,MenuProps>(function Menu(props,ref){
  const appearance=useAppearanceProps({...props,variant:"outline"}),{dir:providerDir}=useMaterialFluid(),dir=props.dir??providerDir;
  return props.embedded?<div ref={ref as Ref<HTMLDivElement>} dir={dir} data-menu-appearance={menuSurfaceAppearance(props)} className={cx("mf-menu mf-menu-surface mf-menu-embedded",appearance.className)}><ButtonCompositionContext.Provider value={menuItemComposition}><div className="mf-menu-body">{props.content}</div></ButtonCompositionContext.Provider></div>:<PopupMenu {...props} ref={ref}/>;
});
