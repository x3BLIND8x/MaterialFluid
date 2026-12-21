import {describeTooltip} from './tooltip-description';
import {TooltipVisibility} from './tooltip-visibility';

export interface TooltipTriggers {showOnHover:boolean;showOnFocus:boolean;interactive?:boolean;}
/** MaterialFluid's light-DOM adapters expose a real control inside the host. */
export function tooltipAnchor(target:HTMLElement):HTMLElement {
 if(!target.localName.includes('-'))return target;
 const element=(target as HTMLElement&{element?:unknown}).element;
 const Constructor=target.ownerDocument.defaultView?.HTMLElement;
 if(Constructor&&element instanceof Constructor&&element!==target)return element;
 return target.querySelector<HTMLElement>('button,input:not([type="hidden"]),select,textarea,a[href],[tabindex]')??target.shadowRoot?.querySelector<HTMLElement>('button,input:not([type="hidden"]),select,textarea,a[href],[tabindex]')??target;
}

/** Native event wiring shared by React, imperative targets and optional Web adapters. */
export class TooltipTarget {
 private requested:HTMLElement|null=null;
 private anchor:HTMLElement|null=null;
 private releaseDescription:(()=>void)|undefined;
 private observer:MutationObserver|undefined;
 private pressed=false;
 private hovered=false;
 private focused=false;
 private surfaceHovered=false;
 private surfaceFocused=false;
 private dead=false;
 private listening=false;
 private document:Document;
 constructor(private surface:HTMLElement,private state:TooltipVisibility,private triggers:()=>TooltipTriggers,private description:()=>{element:HTMLElement;text:string},private beforeBind:(target:HTMLElement,anchor:HTMLElement)=>void=()=>{},private position:()=>void=()=>{}){
  this.document=surface.ownerDocument;
  surface.addEventListener('mouseenter',this.enterSurface);surface.addEventListener('mouseleave',this.leaveSurface);surface.addEventListener('focusin',this.focusSurface);surface.addEventListener('focusout',this.blurSurface);
  this.document.addEventListener('pointerup',this.release,true);this.document.addEventListener('pointercancel',this.release,true);
 }
 getTarget(){return this.requested;}
 getAnchor(){return this.anchor;}
 menuOpen(){return !!(this.requested?.matches('[aria-expanded="true"]')||this.requested?.querySelector('[aria-expanded="true"]')||this.anchor?.matches('[aria-expanded="true"]'));}
 canShow(){return !this.dead&&!!this.requested?.isConnected&&!!this.anchor?.isConnected&&!this.menuOpen();}
 private hideIfInactive=()=>{const triggers=this.triggers();if(this.pressed&&this.anchor?.getAttribute('role')==='slider')return;if(!(triggers.showOnHover&&this.hovered)&&!(triggers.showOnFocus&&this.focused)&&!this.surfaceHovered&&!this.surfaceFocused)this.state.hide();};
 private enter=()=>{this.hovered=true;if(this.triggers().showOnHover)this.state.show();};
 private leave=()=>{this.hovered=false;if(this.triggers().showOnHover)this.hideIfInactive();};
 private focus=()=>{this.focused=true;if(this.triggers().showOnFocus&&!this.pressed)this.state.show();};
 private blur=(event:FocusEvent)=>{this.focused=false;if(this.surface.contains(event.relatedTarget as Node))return;if(this.triggers().showOnFocus)this.hideIfInactive();};
 private press=()=>{this.pressed=true;if(this.anchor?.getAttribute('role')==='slider')this.state.show(true);else this.state.hide(true);};
 private release=()=>{const slider=this.pressed&&this.anchor?.getAttribute('role')==='slider';this.pressed=false;if(slider)this.state.hide(true);};
 private click=()=>{if(this.anchor?.getAttribute('role')!=='slider')this.state.hide(true);};
 private key=(event:KeyboardEvent)=>{if(event.key==='Tab'&&!event.shiftKey&&this.triggers().interactive&&this.state.isVisible()){const button=this.surface.querySelector<HTMLButtonElement>('button');if(button){event.preventDefault();button.focus();return;}}if(event.key==='Enter'||event.key===' ')this.state.hide(true);};
 private escape=(event:KeyboardEvent)=>{if(event.key==='Escape'&&this.state.isVisible()){event.preventDefault();event.stopPropagation();if(this.surface.contains(this.document.activeElement))this.anchor?.focus({preventScroll:true});this.state.hide(true);}};
 private focusSurface=()=>{this.surfaceFocused=true;this.state.enterSurface();};
 private blurSurface=(event:FocusEvent)=>{if(this.surface.contains(event.relatedTarget as Node))return;this.surfaceFocused=false;this.hideIfInactive();};
 private enterSurface=()=>{this.surfaceHovered=true;this.state.enterSurface();};
 private leaveSurface=()=>{this.surfaceHovered=false;this.hideIfInactive();};
 visibilityChanged(visible:boolean){if(this.dead)return;if(visible&&!this.listening){this.document.addEventListener('keydown',this.escape);this.listening=true;}else if(!visible&&this.listening){this.document.removeEventListener('keydown',this.escape);this.listening=false;}}
 refreshDescription(){if(this.dead)return;this.releaseDescription?.();this.releaseDescription=undefined;if(this.anchor){const {element,text}=this.description();this.releaseDescription=describeTooltip(this.anchor,element,text);}}
 private unbind(){
  this.hovered=false;this.focused=false;this.surfaceHovered=false;this.surfaceFocused=false;this.pressed=false;
  this.observer?.disconnect();this.observer=undefined;this.releaseDescription?.();this.releaseDescription=undefined;
  const node=this.anchor;if(!node)return;
  node.removeEventListener('mouseenter',this.enter);node.removeEventListener('mouseleave',this.leave);node.removeEventListener('focus',this.focus);node.removeEventListener('blur',this.blur);node.removeEventListener('pointerdown',this.press);node.removeEventListener('click',this.click);node.removeEventListener('keydown',this.key);
 }
 setTarget(target:HTMLElement|null){
  if(target===this.requested&&(!target||tooltipAnchor(target)===this.anchor))return;
  if(this.dead)return;this.unbind();this.requested=target;this.anchor=target?tooltipAnchor(target):null;
  const node=this.anchor;if(!target||!node){this.state.hide(true);return;}
  this.beforeBind(target,node);this.refreshDescription();
  node.addEventListener('mouseenter',this.enter);node.addEventListener('mouseleave',this.leave);node.addEventListener('focus',this.focus);node.addEventListener('blur',this.blur);node.addEventListener('pointerdown',this.press);node.addEventListener('click',this.click);node.addEventListener('keydown',this.key);
  this.observer=new MutationObserver(records=>{
   if(this.dead||!this.requested)return;
   if(records.every(record=>this.surface.contains(record.target)||(record.target instanceof Element?record.target:record.target.parentElement)?.closest('[data-mf-tooltip-scope]')))return;
   if(tooltipAnchor(this.requested)!==this.anchor){this.setTarget(this.requested);return;}
   if(this.menuOpen()||!this.anchor?.isConnected)this.state.hide(true);else if(this.state.isVisible())this.position();
  });
  this.observer.observe(target,{attributes:true,attributeFilter:['aria-expanded'],subtree:true,childList:target.localName.includes('-')});
  if(this.menuOpen())this.state.hide(true);else if(this.state.isVisible())this.position();
 }
 destroy(){
  if(this.dead)return;this.state.hide(true);this.unbind();this.dead=true;this.requested=null;this.anchor=null;
  this.document.removeEventListener('keydown',this.escape);this.listening=false;this.document.removeEventListener('pointerup',this.release,true);this.document.removeEventListener('pointercancel',this.release,true);this.surface.removeEventListener('mouseenter',this.enterSurface);this.surface.removeEventListener('mouseleave',this.leaveSurface);this.surface.removeEventListener('focusin',this.focusSurface);this.surface.removeEventListener('focusout',this.blurSurface);
 }
}
