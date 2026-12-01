import {forwardRef,useState,useRef,useImperativeHandle,type HTMLAttributes,type ReactNode} from 'react';
import {flushSync} from 'react-dom';
import * as AccordionPrimitive from '@radix-ui/react-accordion';
import {AccordionReveal} from './accordion-reveal';
import {useAppearanceProps,useComponentAppearance,type AppearanceProps} from './appearance';
import {useMaterialFluid} from './provider';
import {useControllable,cx} from './utils';
import {AnimatedIcon} from './icons';
export interface AccordionHandle extends HTMLDivElement {
 readonly element:HTMLDivElement;getValue():string|string[];setValue(value:string|string[]):AccordionHandle;open(value:string):AccordionHandle;close(value:string):AccordionHandle;toggle(value:string):AccordionHandle;expandAll():AccordionHandle;collapseAll():AccordionHandle;destroy():void;
}
interface AccordionBaseProps extends Omit<HTMLAttributes<HTMLDivElement>,"dir">, AppearanceProps {
 dir?:"ltr"|"rtl";
 items:{value:string;title:ReactNode;content:ReactNode;disabled?:boolean}[];
}
export type AccordionProps = AccordionBaseProps & (
 {type?:"single";value?:string;defaultValue?:string;onValueChange?:(value:string)=>void}
 | {type:"multiple";value?:string[];defaultValue?:string[];onValueChange?:(value:string[])=>void}
);
export const Accordion = forwardRef<HTMLDivElement|AccordionHandle, AccordionProps>(
  function Accordion(rawProps, ref) {
    const root=useRef<HTMLDivElement>(null),[destroyed,setDestroyed]=useState(false),dead=useRef(false);
    const appearance=useComponentAppearance();
    const {items,className,value,defaultValue,onValueChange:_onValueChange,type="single",...props}=useAppearanceProps({...rawProps,variant:rawProps.variant??appearance.variant??"outline"});
    const [selected,setSelected]=useControllable<string|string[]>(value,defaultValue??(type==="multiple"?[]:""),next=>{
      if(rawProps.type==="multiple")rawProps.onValueChange?.(Array.isArray(next)?next:[]);
      else rawProps.onValueChange?.(typeof next==="string"?next:"");
    });
    const {dir}=useMaterialFluid();
    const current=useRef({selected,setSelected,items,type});current.current={selected,setSelected,items,type};
    useImperativeHandle(ref,()=>{const element=root.current! as AccordionHandle;const values=()=>{const value=current.current.selected;return Array.isArray(value)?value:[value].filter(Boolean);};const set=(values:string[])=>{if(!dead.current)flushSync(()=>{const state=current.current,valid=values.filter((value,index)=>values.indexOf(value)===index&&state.items.some(item=>item.value===value&&!item.disabled));state.setSelected(state.type==='multiple'?valid:valid[0]??'');});return element;};Object.defineProperty(element,'element',{configurable:true,get:()=>element});return Object.assign(element,{getValue:()=>{const value=current.current.selected;return Array.isArray(value)?[...value]:value;},setValue:(value:string|string[])=>set(Array.isArray(value)?value:[value]),open:(value:string)=>set(current.current.type==='multiple'?[...values(),value]:[value]),close:(value:string)=>set(values().filter(item=>item!==value)),toggle:(value:string)=>values().includes(value)?element.close(value):element.open(value),expandAll:()=>set(current.current.items.filter(item=>!item.disabled).map(item=>item.value)),collapseAll:()=>set([]),destroy:()=>{dead.current=true;setDestroyed(true);}});},[]);
    if(destroyed)return null;
    const children=items.map(item=><AccordionItem key={item.value} item={item} open={Array.isArray(selected)?selected.includes(item.value):selected===item.value}/>);
    const shared={...props,dir:props.dir??dir,ref:root,className:cx("mf-accordion",className)};
    return type==="multiple"?<AccordionPrimitive.Root {...shared} type="multiple" value={Array.isArray(selected)?selected:[]} onValueChange={setSelected}>{children}</AccordionPrimitive.Root>
      :<AccordionPrimitive.Root {...shared} type="single" collapsible value={typeof selected==="string"?selected:""} onValueChange={setSelected}>{children}</AccordionPrimitive.Root>;
  },
);

function AccordionItem({ item, open }: { item: AccordionProps["items"][number]; open: boolean }) {
  return (
    <AccordionPrimitive.Item value={item.value} disabled={item.disabled} className="mf-accordion-item">
      <AccordionPrimitive.Header>
        <AccordionPrimitive.Trigger asChild className="mf-accordion-trigger">
          <button>
            {item.title}<AnimatedIcon name="chevron-down" size={18} />
          </button>
        </AccordionPrimitive.Trigger>
      </AccordionPrimitive.Header>
      <AccordionPrimitive.Content forceMount asChild className="mf-accordion-content" aria-hidden={!open} inert={!open}>
        <AccordionReveal open={open}>{item.content}</AccordionReveal>
      </AccordionPrimitive.Content>
    </AccordionPrimitive.Item>
  );
}
