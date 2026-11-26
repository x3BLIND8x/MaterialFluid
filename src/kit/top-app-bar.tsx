import {Children,Fragment,forwardRef,isValidElement,useImperativeHandle,useLayoutEffect,useRef,useState,useSyncExternalStore,type CSSProperties,type HTMLAttributes,type ReactNode} from 'react';
import {flushSync} from 'react-dom';
import {motion as animation} from 'motion/react';
import {useAppearanceProps,useSizePolicy,type AppearanceProps} from './appearance';
import {useMaterialFluid} from './provider';
import {TopAppBarModel,type TopAppBarType} from './top-app-bar-state';
import {boundedMotionCurve,motionTransition} from './bounded-motion';
import {cx} from './utils';
import './top-app-bar.css';
export type {TopAppBarType} from './top-app-bar-state';
export interface TopAppBarHandle extends HTMLElement {
  readonly element:HTMLElement;
  setTitle(title:string):TopAppBarHandle;getTitle():string;
  setType(type:TopAppBarType):TopAppBarHandle;getType():TopAppBarType;
  setScrollState(scrolled:boolean):TopAppBarHandle;isScrolled():boolean;
  addLeadingElement(element:HTMLElement):TopAppBarHandle;addTrailingElement(element:HTMLElement):TopAppBarHandle;
  getHeadlineElement():HTMLElement;getLeadingContainer():HTMLElement;getTrailingContainer():HTMLElement;
  destroy():void;lifecycle:{destroy():void};
}
export interface TopAppBarProps extends Omit<HTMLAttributes<HTMLElement>,'title'|'onScroll'>,AppearanceProps {
  title?:ReactNode;headline?:ReactNode;leading?:ReactNode;actions?:ReactNode;trailing?:ReactNode;
  type?:TopAppBarType;titleAlignment?:'start'|'center';scrollable?:boolean;compressible?:boolean;scrollThreshold?:number;
  noScroll?:boolean;noCompress?:boolean;scrollTarget?:HTMLElement|string|null;
  onScroll?:(scrolled:boolean)=>void;tag?:'header'|'nav'|'div'|'section';headingLevel?:1|2|3|'div';
}
function slots(children:ReactNode){const leading:ReactNode[]=[],trailing:ReactNode[]=[],headline:ReactNode[]=[];const visit=(nodes:ReactNode)=>Children.forEach(nodes,node=>{if(isValidElement<{slot?:string;children?:ReactNode}>(node)&&node.type===Fragment){visit(node.props.children);return;}const slot=isValidElement<{slot?:string}>(node)?node.props.slot:undefined;(slot==='leading'?leading:slot==='trailing'?trailing:headline).push(node);});visit(children);return {leading,trailing,headline};}
const curve=boundedMotionCurve('resize');
const headlineElements={1:animation.h1,2:animation.h2,3:animation.h3,div:animation.div};
export const TopAppBar=forwardRef<HTMLElement|TopAppBarHandle,TopAppBarProps>(function TopAppBar(rawProps,ref){
  const {title,headline,leading,actions,trailing,type,titleAlignment,scrollable=true,compressible=true,scrollThreshold=4,noScroll=false,noCompress=false,scrollTarget,onScroll,tag:Tag='header',headingLevel,children,className,style,...props}=useAppearanceProps(useSizePolicy('top-app-bar',{...rawProps,variant:'ghost'}));
  const {locale,motion,reducedMotion}=useMaterialFluid(),latest=useRef(onScroll);latest.current=onScroll;
  const [model]=useState(()=>new TopAppBarModel({type,scrollable:scrollable&&!noScroll,compressible:compressible&&!noCompress,scrollThreshold,onScroll:value=>latest.current?.(value)}));
  const snapshot=useSyncExternalStore(model.subscribe,model.getSnapshot,model.getSnapshot);
  const dead=useRef(false),mounted=useRef(false),root=useRef<HTMLElement>(null),heading=useRef<HTMLElement>(null),start=useRef<HTMLDivElement>(null),end=useRef<HTMLDivElement>(null),startDOM=useRef<HTMLSpanElement>(null),endDOM=useRef<HTMLSpanElement>(null);
  const [override,setOverride]=useState<ReactNode>(),[destroyed,setDestroyed]=useState(false),[imperativeType,setImperativeType]=useState(false);
  useLayoutEffect(()=>{setOverride(undefined);},[title,headline,children]);
  const legacy=type===undefined&&headline===undefined&&children===undefined&&!imperativeType;
  useLayoutEffect(()=>{model.configure({type,scrollable:scrollable&&!noScroll,compressible:compressible&&!noCompress,scrollThreshold,onScroll:value=>latest.current?.(value)});},[model,type,scrollable,noScroll,compressible,noCompress,scrollThreshold]);
  useLayoutEffect(()=>{if(destroyed||noScroll||!scrollable)return;const document=root.current?.ownerDocument;if(!document)return;const win=document.defaultView!;
    const resolve=()=>typeof scrollTarget==='string'?document.getElementById(scrollTarget.replace(/^#/,'')):scrollTarget;
    const sample=()=>{if(scrollTarget){const target=resolve();if(target)model.setScrollState(target.scrollTop>scrollThreshold);}else model.trackScroll(win.scrollY);};
    const changed=(event:Event)=>{if(scrollTarget){if(event.composedPath().includes(resolve() as EventTarget))sample();}else if(event.target===document||event.target===win)sample();};
    sample();document.addEventListener('scroll',changed,{capture:true,passive:true});win.addEventListener('scroll',changed,{passive:true});
    return()=>{document.removeEventListener('scroll',changed,true);win.removeEventListener('scroll',changed);};
  },[model,destroyed,noScroll,scrollable,scrollTarget,scrollThreshold]);
  useImperativeHandle(ref,()=>{const element=root.current! as TopAppBarHandle;const chain=(action:()=>void)=>{if(!dead.current)flushSync(action);return element;};const destroy=()=>{if(dead.current)return;dead.current=true;model.destroy();setDestroyed(true);};Object.defineProperty(element,'element',{configurable:true,get:()=>element});return Object.assign(element,{
    setTitle:(value:string)=>chain(()=>setOverride(value)),getTitle:()=>heading.current?.textContent??'',
    setType:(value:TopAppBarType)=>chain(()=>{setImperativeType(true);model.setType(value);}),getType:()=>model.getSnapshot().type,
    setScrollState:(value:boolean)=>chain(()=>model.setScrollState(value)),isScrolled:()=>model.getSnapshot().scrolled,
    addLeadingElement:(node:HTMLElement)=>chain(()=>{startDOM.current?.append(node);}),addTrailingElement:(node:HTMLElement)=>chain(()=>{endDOM.current?.append(node);}),
    getHeadlineElement:()=>heading.current!,getLeadingContainer:()=>start.current!,getTrailingContainer:()=>end.current!,destroy,lifecycle:{destroy},
  });},[model,Tag]);
  useLayoutEffect(()=>{mounted.current=true;return()=>{mounted.current=false;queueMicrotask(()=>{if(!mounted.current){dead.current=true;model.destroy();}});};},[model]);
  const content=slots(children),Heading=headlineElements[headingLevel==='div'||legacy?'div':headingLevel??1];
  const motionStyle={'--mf-appbar-curve':curve.easing,'--mf-appbar-duration':`${curve.duration}ms`,...style} as CSSProperties;
  if(destroyed)return null;
  return <Tag {...props} ref={(node:HTMLElement|null)=>{root.current=node;}} role={props.role??(Tag==='nav'?'navigation':Tag==='section'?'region':'banner')} aria-label={props['aria-label']??(locale==='fa'?'نوار بالای برنامه':'Top app bar')} className={cx('mf-appbar',!legacy&&'mf-top-app-bar',className)} data-title-alignment={titleAlignment??(snapshot.type==='center'?'center':'start')} data-appbar-type={snapshot.type} data-scrolled={snapshot.scrolled||undefined} data-compressed={snapshot.compressed||undefined} data-motion-off={motion!=='expressive'||reducedMotion||undefined} style={motionStyle}>
    <div className="mf-top-app-bar-main"><div ref={start} className="mf-top-app-bar-leading">{leading}{content.leading}<span ref={startDOM} className="mf-appbar-dom-slot"/></div><Heading ref={(node:HTMLElement|null)=>{heading.current=node;}} layout={!legacy&&motion==='expressive'&&!reducedMotion?'position':false} transition={motion==='expressive'&&!reducedMotion?motionTransition('resize'):{duration:0}} className="mf-appbar-title mf-top-app-bar-headline">{override??(content.headline.some(node=>node!==null&&node!==undefined&&typeof node!=='boolean'&&(typeof node!=='string'||node.trim()))?content.headline:headline??title)}</Heading></div>
    <div ref={end} className="mf-top-app-bar-trailing">{trailing??actions}{content.trailing}<span ref={endDOM} className="mf-appbar-dom-slot"/></div>
  </Tag>;
});
