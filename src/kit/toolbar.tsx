import {Children,Fragment,cloneElement,forwardRef,isValidElement,useImperativeHandle,useLayoutEffect,useRef,useState,useSyncExternalStore,type CSSProperties,type HTMLAttributes,type ReactElement,type ReactNode} from 'react';
import {flushSync} from 'react-dom';
import {Button,IconButton,type ButtonProps,type IconButtonProps} from './controls';
import {useAppearanceProps,type AppearanceProps,type ComponentVariant} from './appearance';
import {useMaterialFluid} from './provider';
import {boundedMotionCurve} from './bounded-motion';
import {ToolbarModel,resolveToolbarLayout,type ToolbarVariant,type ToolbarColor,type ToolbarOrientation,type ToolbarPlacement,type ToolbarArrangement,type ToolbarScrollBehavior,type ToolbarFabPosition,type ToolbarEvent,type ToolbarEvents} from './toolbar-state';
import {useToolbarRoving} from './toolbar-roving';
import {cx} from './utils';
import './toolbar.css';
export type {ToolbarVariant,ToolbarColor,ToolbarOrientation,ToolbarPlacement,ToolbarArrangement,ToolbarScrollBehavior,ToolbarFabPosition,ToolbarEvent,ToolbarEvents} from './toolbar-state';
export type ToolbarElementItem=HTMLElement|{element:HTMLElement};
export type ToolbarButtonItem=Omit<ButtonProps,'children'> & {text:string};
export type ToolbarIconItem=Omit<IconButtonProps,'variant'|'text'> & {variant?:IconButtonProps['variant']|'standard'};
export type ToolbarItem=ToolbarElementItem|ToolbarButtonItem|ToolbarIconItem|ReactElement;
/** Related controls share the toolbar's keyboard navigation. */
export const ToolbarGroup=forwardRef<HTMLDivElement,HTMLAttributes<HTMLDivElement>>(function ToolbarGroup({className,...props},ref){return <div {...props} ref={ref} role="group" className={cx('mf-toolbar-group',className)}/>;});
export function ToolbarSeparator(){return <span className="mf-toolbar-separator" role="separator"/>;}

export interface ToolbarHandle extends HTMLDivElement {
  readonly element:HTMLDivElement;readonly bar:HTMLElement;readonly overflowButton:HTMLButtonElement|null;
  add(item:ToolbarItem):HTMLElement;remove():void;remove(item:ToolbarElementItem):ToolbarHandle;getItems():HTMLElement[];
  show():ToolbarHandle;hide():ToolbarHandle;isVisible():boolean;setColor(color:string):ToolbarHandle;getColor():ToolbarColor;
  on(event:ToolbarEvent,callback:()=>void):ToolbarHandle;off(event:ToolbarEvent,callback:()=>void):ToolbarHandle;
  destroy():void;lifecycle:{destroy():void};
}
export interface ToolbarProps extends Omit<HTMLAttributes<HTMLDivElement>,'color'>,Omit<AppearanceProps,'variant'> {
  label?:string;ariaLabel?:string;variant?:ToolbarVariant|ComponentVariant;color?:ToolbarColor;
  orientation?:ToolbarOrientation;placement?:ToolbarPlacement;arrangement?:ToolbarArrangement;
  items?:readonly ToolbarItem[];fab?:ReactNode|ToolbarElementItem;fabPosition?:ToolbarFabPosition;
  overflow?:((opener:HTMLButtonElement)=>unknown)|ReactElement;overflowIcon?:ReactNode;overflowLabel?:string;
  scrollBehavior?:ToolbarScrollBehavior;scrollTarget?:HTMLElement|Window|string|null;scrollThreshold?:number;
  on?:Partial<ToolbarEvents>;
}
interface Entry {key:string;item:ToolbarItem|ReactNode;}
function NativeItem({element}:{element:HTMLElement}){const host=useRef<HTMLSpanElement>(null);useLayoutEffect(()=>{host.current?.replaceChildren(element);return()=>{element.parentNode?.removeChild(element);};},[element]);return <span ref={host} data-toolbar-native="" style={{display:'contents'}}/>;}
function existingElement(item:unknown):HTMLElement|null {if(typeof HTMLElement==='undefined')return null;if(item instanceof HTMLElement)return item;if(item&&typeof item==='object'&&'element' in item&&(item as {element:unknown}).element instanceof HTMLElement)return (item as {element:HTMLElement}).element;return null;}
function OwnedItem({item,size}:{item:ToolbarItem|ReactNode;size:"sm"|"md"}){
  const native=existingElement(item);if(native)return <NativeItem element={native}/>;
  if(isValidElement(item)||item==null||typeof item!=='object')return item as ReactNode;
  const config=item as ToolbarIconItem|ToolbarButtonItem;
  if('text' in config){const {text,...props}=config;return <Button size={size} {...props} className={cx(props.className,'mf-toolbar-owned-action')} variant={props.variant??'ghost'} aria-label={props['aria-label']??props.ariaLabel??text} data-toolbar-icon={!!props.icon||undefined}><span className="mf-toolbar-item-label">{text}</span></Button>;}
  const {variant,...props}=config;return <IconButton size={size} {...props} ariaLabel={props.ariaLabel??props.label??props['aria-label']??(typeof props.icon==='string'?props.icon:'Action')} variant={variant==='standard'?'ghost':variant??'ghost'}/>;
}
function childEntries(children:ReactNode,prefix='child'):Entry[]{return Children.toArray(children).flatMap((item,index)=>{const key=`${prefix}-${isValidElement(item)?item.key??index:index}`;return isValidElement<{children?:ReactNode}>(item)&&item.type===Fragment?childEntries(item.props.children,key):[{key,item}];});}
const curve=boundedMotionCurve('spatial');
const nativeKeys=new WeakMap<HTMLElement,number>();let nextNativeKey=0;
function itemKey(item:ToolbarItem,index:number){const native=existingElement(item);if(native){if(!nativeKeys.has(native))nativeKeys.set(native,++nextNativeKey);return `native-${nativeKeys.get(native)}`;}return !isValidElement(item)&&typeof item==='object'&&item&&'id'in item&&typeof item.id==='string'?item.id:index;}
export const Toolbar=forwardRef<HTMLDivElement|ToolbarHandle,ToolbarProps>(function Toolbar(rawProps,ref){
  const {variant:requestedVariant,...appearanceInput}=rawProps;
  const sourceRequested=[rawProps.items,rawProps.ariaLabel,rawProps.color,rawProps.orientation,rawProps.placement,rawProps.arrangement,rawProps.fab,rawProps.fabPosition,rawProps.overflow,rawProps.overflowIcon,rawProps.overflowLabel,rawProps.scrollBehavior,rawProps.scrollTarget,rawProps.scrollThreshold].some(value=>value!==undefined);
  const legacy=rawProps.label!==undefined&&requestedVariant!=='floating'&&requestedVariant!=='docked'&&!sourceRequested;
  const appearance=useAppearanceProps({...appearanceInput,variant:requestedVariant==='floating'||requestedVariant==='docked'?'ghost':requestedVariant??(legacy?undefined:'ghost')});
  const {label,ariaLabel,color,orientation,placement,arrangement,items,fab,fabPosition,overflow,overflowIcon,overflowLabel,scrollBehavior,scrollTarget,scrollThreshold,on,children,className,style,onKeyDown,...props}=appearance;
  const {locale,motion,reducedMotion}=useMaterialFluid();
  const [model]=useState(()=>new ToolbarModel({variant:requestedVariant==='floating'?'floating':'docked',color,orientation,placement,arrangement,fabPosition,scrollBehavior,scrollThreshold}));
  const snapshot=useSyncExternalStore(model.subscribe,model.getSnapshot,model.getSnapshot),settings=resolveToolbarLayout({variant:requestedVariant==='floating'?'floating':'docked',color,orientation,placement,arrangement,fabPosition,scrollBehavior,scrollThreshold});
  const root=useRef<HTMLDivElement>(null),bar=useRef<HTMLElement>(null),overflowButton=useRef<HTMLButtonElement>(null),frames=useRef(new Map<string,HTMLSpanElement>()),dead=useRef(false),mounted=useRef(false),serial=useRef(0),previousColor=useRef(color);
  const [added,setAdded]=useState<Entry[]>([]),[removed,setRemoved]=useState(()=>new Set<string>()),[destroyed,setDestroyed]=useState(false),[overflowContent,setOverflowContent]=useState<ReactNode>(null);
  const config={variant:requestedVariant==='floating'?'floating' as const:'docked' as const,color,orientation,placement,arrangement,fabPosition,scrollBehavior,scrollThreshold};
  useLayoutEffect(()=>{const nextColor=previousColor.current===color?model.getSnapshot().color:color;previousColor.current=color;model.configure({...config,color:nextColor});},[model,requestedVariant,color,orientation,placement,arrangement,fabPosition,scrollBehavior,scrollThreshold]);
  useLayoutEffect(()=>{for(const event of ['show','hide','collapse','expand'] as const)if(on?.[event])model.on(event,on[event]!);return()=>{for(const event of ['show','hide','collapse','expand'] as const)if(on?.[event])model.off(event,on[event]!);};},[model,on]);
  useLayoutEffect(()=>{if(destroyed||(!settings.exit&&!settings.collapse))return;const doc=root.current!.ownerDocument,win=doc.defaultView!,resolve=()=>typeof scrollTarget==='string'?doc.getElementById(scrollTarget.replace(/^#/,'')):scrollTarget??win;
    const offset=()=>{const target=resolve();return target===win?win.scrollY:(target as HTMLElement|null)?.scrollTop??0;};model.resetScroll(offset());
    const changed=(event:Event)=>{const target=resolve();if(target===win?(event.target===doc||event.target===win):!!target&&event.composedPath().includes(target))model.trackScroll(offset());};
    doc.addEventListener('scroll',changed,{capture:true,passive:true});win.addEventListener('scroll',changed,{passive:true});return()=>{doc.removeEventListener('scroll',changed,true);win.removeEventListener('scroll',changed);};
  },[model,destroyed,settings.exit,settings.collapse,settings.scrollThreshold,scrollTarget]);
  useLayoutEffect(()=>{if(snapshot.visible)return;const active=root.current?.ownerDocument.activeElement;if(active instanceof HTMLElement&&root.current?.contains(active))active.blur();},[snapshot.visible]);
  const rovingKeyDown=useToolbarRoving(bar,settings.orientation==='vertical',snapshot.visible,legacy,destroyed);
  useLayoutEffect(()=>{bar.current?.querySelectorAll('[role="separator"]').forEach(node=>node.setAttribute('aria-orientation',settings.orientation==='vertical'?'horizontal':'vertical'));});
  useLayoutEffect(()=>{if(!overflow||!overflowButton.current||destroyed){setOverflowContent(null);return;}
    const result=typeof overflow==='function'?overflow(overflowButton.current):cloneElement(overflow as ReactElement<{opener?:HTMLElement}>,{opener:overflowButton.current});
    if(isValidElement(result))setOverflowContent(result);else setOverflowContent(null);
    return()=>{if(result&&typeof result==='object'&&'destroy' in result&&typeof result.destroy==='function')result.destroy();};
  },[overflow,destroyed]);
  const declared:Entry[]=[...(items??[]).map((item,index)=>({key:`item-${itemKey(item,index)}`,item})),...childEntries(children)];
  const entries=[...declared,...added].filter(entry=>!removed.has(entry.key));
  const elementFor=(frame:HTMLSpanElement)=>{let element:HTMLElement=frame;while(element.childElementCount===1&&(element===frame||element.hasAttribute('data-toolbar-native')))element=element.firstElementChild as HTMLElement;return element;};
  useImperativeHandle(ref,()=>{const element=root.current! as ToolbarHandle,savedBar=bar.current!;const destroy=()=>{if(dead.current)return;dead.current=true;model.destroy();setDestroyed(true);};const chain=(action:()=>void)=>{if(!dead.current)flushSync(action);return element;};
    Object.defineProperties(element,{element:{configurable:true,get:()=>element},bar:{configurable:true,get:()=>bar.current??savedBar},overflowButton:{configurable:true,get:()=>overflowButton.current}});
    return Object.assign(element,{add:(item:ToolbarItem)=>{if(dead.current)throw new Error('Cannot add to a destroyed Toolbar.');const key=`added-${++serial.current}`;flushSync(()=>setAdded(old=>[...old,{key,item}]));return elementFor(frames.current.get(key)!);},remove:(item?:ToolbarElementItem)=>{if(item===undefined){destroy();return;}const target=existingElement(item),entry=[...frames.current].find(([,frame])=>frame===target||elementFor(frame)===target);if(entry)chain(()=>{if(!entry[0].startsWith('added-'))setRemoved(old=>new Set([...old,entry[0]]));setAdded(old=>old.filter(item=>item.key!==entry[0]));});return element;},getItems:()=>[...(bar.current??savedBar).querySelectorAll<HTMLSpanElement>(':scope > [data-mf-toolbar-item]')].map(elementFor),show:()=>chain(()=>model.show()),hide:()=>chain(()=>model.hide()),isVisible:()=>model.getSnapshot().visible,setColor:(value:string)=>chain(()=>model.setColor(value)),getColor:()=>model.getSnapshot().color,on:(event:ToolbarEvent,callback:()=>void)=>{model.on(event,callback);return element;},off:(event:ToolbarEvent,callback:()=>void)=>{model.off(event,callback);return element;},destroy,lifecycle:{destroy}});
  },[model]);
  useLayoutEffect(()=>{mounted.current=true;return()=>{mounted.current=false;queueMicrotask(()=>{if(!mounted.current){dead.current=true;model.destroy();}});};},[model]);
  const body=<>{entries.map(entry=><span key={entry.key} ref={node=>{if(node)frames.current.set(entry.key,node);else frames.current.delete(entry.key);}} data-mf-toolbar-item="" style={{display:'contents'}}><OwnedItem item={entry.item} size={rawProps.size==='sm'?'sm':'md'}/></span>)}{overflow&&<IconButton ref={overflowButton} className="mf-toolbar-overflow" icon={overflowIcon??'more_vert'} ariaLabel={overflowLabel??(locale==='fa'?'گزینه‌های بیشتر':'More options')}/>}</>;
  const accessibleLabel=ariaLabel||label||props['aria-label']||(locale==='fa'?'نوار ابزار':'Toolbar');
  const floatingFab = settings.variant === 'floating' ? fab : undefined;
  const nativeFab=existingElement(floatingFab),fabContent=nativeFab?<NativeItem element={nativeFab}/>:floatingFab as ReactNode;
  const motionStyle={'--mf-toolbar-duration':`${curve.duration}ms`,'--mf-toolbar-curve':curve.easing,...style} as CSSProperties;
  if(destroyed)return null;
  return <div {...props} onKeyDown={event=>{onKeyDown?.(event);if(!event.defaultPrevented)rovingKeyDown(event.nativeEvent);}} ref={root} className={cx('mf-toolbar',!legacy&&'mf-toolbar-modern',snapshot.collapsed&&'mf-toolbar-collapsed',className)} style={motionStyle} role={legacy?'toolbar':props.role} aria-label={legacy?accessibleLabel:props['aria-label']} aria-orientation={legacy?'horizontal':undefined} inert={!snapshot.visible||undefined} aria-hidden={!snapshot.visible||undefined} data-has-fab={!!fabContent||undefined} data-toolbar-variant={legacy?undefined:settings.variant} data-toolbar-color={snapshot.color} data-toolbar-orientation={settings.orientation} data-toolbar-placement={settings.placement} data-toolbar-arrangement={settings.arrangement} data-hidden={!snapshot.visible||undefined} data-collapsed={snapshot.collapsed||undefined} data-motion-off={motion!=='expressive'||reducedMotion||undefined}>
    {legacy?<><span ref={node=>{bar.current=node?.parentElement??null;}} style={{display:'contents'}}/>{body}</>:<>{fabContent&&settings.fabPosition==='start'&&<div className="mf-toolbar-fab">{fabContent}</div>}<div ref={bar as React.Ref<HTMLDivElement>} className="mf-toolbar-bar" role="toolbar" aria-label={accessibleLabel} aria-orientation={settings.orientation}>{body}</div>{fabContent&&settings.fabPosition==='end'&&<div className="mf-toolbar-fab">{fabContent}</div>}</>}
    {overflowContent}
  </div>;
});
