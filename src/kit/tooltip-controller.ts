import {TooltipVisibility,type TooltipTiming} from './tooltip-visibility';
import {TooltipTarget,type TooltipTriggers} from './tooltip-target';
import {tooltipPlacement,type TooltipPosition} from './tooltip-position';
import {animate} from 'motion';
import {tooltipMotionDefaults} from './motion-engine';
import './tooltip.css';
import {avatarInitials} from './avatar-content';
import {identityColor,miscColorStyle} from './misc-colors';
import {mountTooltipAction} from './tooltip-action';
export interface TooltipAvatar {name:string;src?:string;}
export interface TooltipImage {src:string;alt:string;}
export interface TooltipAction {label:string;onClick?:()=>void;}

export interface TooltipControllerOptions extends TooltipTiming {
 text?:string;
 title?:string;
 items?:readonly string[];
 shortcut?:string;
 avatar?:TooltipAvatar;
 image?:TooltipImage;
 action?:TooltipAction;
 target?:HTMLElement|null;
 position?:TooltipPosition;
 variant?:'default'|'plain'|'rich';
 showOnHover?:boolean;
 showOnFocus?:boolean;
 className?:string;
 visible?:boolean;
 zIndex?:number;
 layer?:'top';
}
let nextTooltip=0;
/** DOM ownership keeps literal text safe when native consumers replace the contents. */
export class TooltipController {
 readonly element:HTMLDivElement;
 readonly lifecycle={destroy:()=>this.destroy()};
 private state:TooltipVisibility;
 private binding:TooltipTarget;
 private position:TooltipPosition;
 private triggers:TooltipTriggers;
 private dead=false;
 private observer:ResizeObserver|undefined;
 private frame:HTMLDivElement;
 private content:HTMLDivElement;
 private bodyText="";
 private rich:{title:string;items:readonly string[];shortcut:string;avatar?:TooltipAvatar;image?:TooltipImage}={title:"",items:[],shortcut:""};
 private failedMedia=new Set<string>();
 private contentKey="";
 private contentMarkup="";
 private action:TooltipAction|undefined;
 private releaseAction:(()=>void)|undefined;
 private arrow:HTMLSpanElement;
 private scope:HTMLDivElement;
 private themeObserver:MutationObserver|undefined;
 private animations:{stop:()=>void}[]=[];
 private exitTimer:ReturnType<typeof setTimeout>|undefined;
 private layer:'top'|undefined;
 private styleRoot:Node|undefined;
 private styleCopies:Node[]=[];
 constructor(document:Document,options:TooltipControllerOptions={},description?:HTMLElement){
  this.element=document.createElement('div');
  this.element.id=`mf-tooltip-native-${++nextTooltip}`;
  this.element.className=['mf-tooltip-native',options.className].filter(Boolean).join(' ');
  this.scope=document.createElement('div');this.scope.dataset.mfTooltipScope='';this.scope.style.display='contents';
  this.frame=document.createElement('div');this.frame.className='mf-tooltip mf-tooltip-native-surface';
  this.content=document.createElement('div');this.content.className='mf-tooltip-content';
  this.arrow=document.createElement('span');this.arrow.className='mf-tooltip-arrow';this.arrow.setAttribute('aria-hidden','true');
  this.frame.append(this.content);this.element.append(this.frame,this.arrow);this.scope.append(this.element);
  this.element.setAttribute('role','tooltip');
  this.element.setAttribute('aria-hidden','true');
  this.layer=options.layer;if(this.topLayer())this.element.setAttribute('popover','manual');
  if(options.zIndex!==undefined)this.element.style.zIndex=String(options.zIndex);
  this.element.dataset.variant=options.variant??'default';
  Object.assign(this.element.style,{position:'fixed',inset:'auto',margin:'0',display:'none'});
  this.position=options.position??'bottom';this.action=options.action;
  this.rich={title:options.title??'',items:[...(options.items??[])],shortcut:options.shortcut??'',avatar:options.avatar?{...options.avatar}:undefined,image:options.image?{...options.image}:undefined};
  this.triggers={showOnHover:options.showOnHover!==false,showOnFocus:options.showOnFocus!==false,interactive:options.variant==='rich'&&!!options.action?.label};
  this.state=new TooltipVisibility(options,()=>this.binding.canShow(),visible=>{
   this.binding.visibilityChanged(visible);
   this.element.setAttribute('aria-hidden',String(!visible));
   this.element.classList.toggle('mf-tooltip--visible',visible);
   if(visible){
    clearTimeout(this.exitTimer);this.animations.splice(0).forEach(animation=>animation.stop());
    this.element.style.display='flex';
    try{this.element.showPopover?.();}catch{/* Detached or unsupported top layer uses fixed positioning. */}
    this.updatePosition();
    if(this.animated()){
     this.element.style.opacity='0';
     this.animations.push(
      animate(this.element,{scale:[tooltipMotionDefaults.initialScale,1]},{duration:tooltipMotionDefaults.duration,ease:tooltipMotionDefaults.ease}),
      animate(this.element,{opacity:[0,1]},{duration:tooltipMotionDefaults.fadeDuration})
     );
    }else{this.element.style.transform='none';this.element.style.opacity='1';}
   }else{
    this.animations.splice(0).forEach(animation=>animation.stop());
    const finish=()=>{try{this.element.hidePopover?.();}catch{/* The popover may already be closed. */}this.element.style.display='none';};
    if(this.animated()){this.animations.push(animate(this.element,{opacity:0},{duration:tooltipMotionDefaults.fadeDuration}));this.exitTimer=setTimeout(finish,tooltipMotionDefaults.fadeDuration*1000);}else finish();
   }
  },()=>this.updatePosition(),()=>this.binding.menuOpen());
  this.binding=new TooltipTarget(this.element,this.state,()=>this.triggers,()=>({element:description??this.element,text:this.getText()}),(target,anchor)=>{
   if(this.topLayer()){if(!this.scope.isConnected||this.scope.getRootNode()!==target.getRootNode())target.after(this.scope);}else if(this.scope.parentNode!==document.body)document.body.append(this.scope);
   const root=this.scope.getRootNode();
   if(root!==this.styleRoot){this.styleCopies.splice(0).forEach(copy=>copy.parentNode?.removeChild(copy));this.styleRoot=root;if(root instanceof ShadowRoot){for(const style of document.querySelectorAll('style,link[rel="stylesheet"]')){const copy=style.cloneNode(true);this.styleCopies.push(copy);this.scope.append(copy);}for(const sheet of document.adoptedStyleSheets??[]){try{const copy=document.createElement('style');copy.textContent=[...sheet.cssRules].map(rule=>rule.cssText).join('\n');this.styleCopies.push(copy);this.scope.append(copy);}catch{/* Cross-origin CSS remains governed by browser access rules. */}}}}
   this.themeObserver?.disconnect();
   const targetRoot=anchor.getRootNode(),closest=anchor.closest<HTMLElement>('.mf-root')??target.closest<HTMLElement>('.mf-root')??(targetRoot instanceof ShadowRoot?targetRoot.host.closest<HTMLElement>('.mf-root'):null),source=closest===this.scope?this.scope.parentElement?.closest<HTMLElement>('.mf-root')??null:closest;
   const sync=()=>{for(const attribute of Array.from(this.scope.attributes))if(attribute.name!=='data-mf-tooltip-scope')this.scope.removeAttribute(attribute.name);if(source)for(const attribute of Array.from(source.attributes))if(attribute.name!=='id')this.scope.setAttribute(attribute.name,attribute.value);this.scope.classList.add('mf-root');this.scope.style.display='contents';};
   sync();if(source){this.themeObserver=new MutationObserver(sync);this.themeObserver.observe(source,{attributes:true});}
  },()=>this.updatePosition());
  this.setText(options.text??'');
  this.setTarget(options.target??null);
  document.defaultView?.addEventListener('resize',this.reposition);
  document.addEventListener('scroll',this.reposition,true);
  if(typeof ResizeObserver!=='undefined'){
   this.observer=new ResizeObserver(this.reposition);this.observer.observe(this.content);
  }
  if(options.visible)this.show(true);
 }
 get target(){return this.binding.getTarget();}
 getClass(name:string){return name?`mf-tooltip-${name}`:'mf-tooltip';}
 getText(){const clone=this.element.cloneNode(true) as HTMLElement;clone.querySelector('.mf-tooltip-arrow')?.remove();for(const media of clone.querySelectorAll('.mf-tooltip-avatar,.mf-tooltip-image')){const label=media.getAttribute('aria-label')??'';media.replaceWith(label===this.rich.title?'':label+'\n');}return clone.textContent??'';}
 setText(text:string){if(!this.dead)this.renderContent(text);return this;}
 setTitle(title:string){if(!this.dead){this.rich={...this.rich,title};this.renderContent(this.bodyText);}return this;}
 setItems(items:readonly string[]){if(!this.dead){this.rich={...this.rich,items:[...items]};this.renderContent(this.bodyText);}return this;}
 setShortcut(shortcut:string){if(!this.dead){this.rich={...this.rich,shortcut};this.renderContent(this.bodyText);}return this;}
 setAvatar(avatar:TooltipAvatar|undefined){if(!this.dead){this.rich={...this.rich,avatar:avatar?{...avatar}:undefined};this.renderContent(this.bodyText);}return this;}
 setImage(image:TooltipImage|undefined){if(!this.dead){this.rich={...this.rich,image:image?{...image}:undefined};this.renderContent(this.bodyText);}return this;}
 private media(kind:'avatar'|'image',name:string,src?:string){
  const document=this.element.ownerDocument,host=document.createElement('span');host.className=kind==='avatar'?'mf-avatar mf-avatar--md mf-tooltip-avatar':'mf-tooltip-image';host.setAttribute('role','img');host.setAttribute('aria-label',name);
  host.textContent=kind==='avatar'?avatarInitials(name):name;
  if(kind==='avatar')Object.assign(host.style,miscColorStyle(identityColor(name)));
  if(src&&!this.failedMedia.has(src)){const image=document.createElement('img');image.src=src;image.alt='';image.draggable=false;image.decoding='async';image.addEventListener('error',()=>{if(this.dead||!this.content.contains(image))return;this.failedMedia.add(src);image.remove();this.contentMarkup=this.content.innerHTML;this.updatePosition();},{once:true});host.append(image);}
  return host;
 }
 private renderContent(text:string){
  this.bodyText=text;
  const rich=this.element.dataset.variant==='rich',key=JSON.stringify([rich,text,this.rich,this.action?.label]);
  const clone=this.content.cloneNode(true) as HTMLElement;clone.querySelector('.mf-tooltip-actions')?.replaceChildren();
  const canonical=this.element.firstChild===this.frame&&this.frame.parentNode===this.element&&this.frame.childNodes.length===1&&this.frame.firstChild===this.content&&clone.innerHTML===this.contentMarkup;
  if(key===this.contentKey&&canonical)return;
  const document=this.element.ownerDocument,nodes:Node[]=[];
  const add=(tag:string,className:string,value:string)=>{if(!value)return;const node=document.createElement(tag);node.className=className;node.textContent=value;if(nodes.length)nodes.push(document.createTextNode('\n'));nodes.push(node);};
  if(rich&&this.rich.image)nodes.push(this.media('image',this.rich.image.alt,this.rich.image.src));
  if(rich&&this.rich.avatar){
   const profile=document.createElement('span');profile.className='mf-tooltip-profile';profile.append(this.media('avatar',this.rich.avatar.name,this.rich.avatar.src));
   if(this.rich.title){const title=document.createElement('strong');title.className='mf-tooltip-title';title.textContent=this.rich.title;profile.append(title);}nodes.push(profile);
  }else if(rich)add('strong','mf-tooltip-title',this.rich.title);
  if(rich){add('span','mf-tooltip-body',text);if(this.rich.items.length){const list=document.createElement('ul');list.className='mf-tooltip-items';for(const text of this.rich.items){const item=document.createElement('li');item.textContent=text;if(list.childNodes.length)list.append(document.createTextNode("\n"));list.append(item);}if(nodes.length)nodes.push(document.createTextNode('\n'));nodes.push(list);}add('kbd','mf-tooltip-shortcut',this.rich.shortcut);}
  else nodes.push(document.createTextNode(text));
  this.releaseAction?.();this.releaseAction=undefined;
  this.element.setAttribute('role',rich&&this.action?.label?'dialog':'tooltip');
  if(rich&&this.action?.label){
   this.element.setAttribute('aria-label',this.rich.title||text);
   const actions=document.createElement('div');actions.className='mf-tooltip-actions';nodes.push(actions);
   this.releaseAction=mountTooltipAction(actions,this.action.label,()=>{this.action?.onClick?.();this.binding.getAnchor()?.focus({preventScroll:true});this.hide(true);});
  }else this.element.removeAttribute('aria-label');
  const keepArrow=this.element.contains(this.arrow);
  this.content.replaceChildren(...nodes);this.frame.replaceChildren(this.content);this.element.replaceChildren(this.frame,...(keepArrow?[this.arrow]:[]));
  this.contentKey=key;this.contentMarkup=this.content.innerHTML;this.binding?.refreshDescription();this.updatePosition();
 }
 configure(options:TooltipControllerOptions){if(this.dead)return this;this.state.configure(options);this.action=options.action;this.triggers={showOnHover:options.showOnHover!==false,showOnFocus:options.showOnFocus!==false,interactive:options.variant==='rich'&&!!options.action?.label};this.element.dataset.variant=options.variant??'default';this.rich={title:options.title??'',items:[...(options.items??[])],shortcut:options.shortcut??'',avatar:options.avatar?{...options.avatar}:undefined,image:options.image?{...options.image}:undefined};this.renderContent(options.text??this.bodyText);this.element.className=['mf-tooltip-native',this.isVisible()?'mf-tooltip--visible':'',options.className].filter(Boolean).join(' ');this.element.style.zIndex=options.zIndex===undefined?'':String(options.zIndex);if(options.layer!==this.layer){const shown=this.isVisible();this.hide(true);this.layer=options.layer;this.element.toggleAttribute('popover',this.topLayer());if(this.topLayer())this.element.setAttribute('popover','manual');this.binding.setTarget(this.target);if(shown)this.show(true);}return this;}
 getPosition(){return this.position;}
 setPosition(position:TooltipPosition){if(!this.dead){this.position=position;this.updatePosition();}return this;}
 setTarget(target:HTMLElement|null){if(!this.dead)this.binding.setTarget(target);return this;}
 show(immediate=false){this.state.show(immediate);return this;}
 hide(immediate=false){this.state.hide(immediate);return this;}
 isVisible(){return this.state.isVisible();}
 private reposition=()=>{if(this.state.isVisible())this.updatePosition();};
 private topLayer(){return this.layer==='top'&&typeof this.element.showPopover==='function';}
 private animated(){const view=this.element.ownerDocument.defaultView;return !!view?.matchMedia&&this.scope.dataset.motion !== 'reduced'&&!view.matchMedia('(prefers-reduced-motion: reduce)').matches;}
 updatePosition(){
  if(this.dead||!this.state?.isVisible())return this;
  const anchor=this.binding.getAnchor(),view=this.element.ownerDocument.defaultView;
  if(!anchor||!view)return this;
  const size={width:this.content.offsetWidth,height:this.content.offsetHeight};this.element.style.width=`${size.width}px`;this.element.style.height=`${size.height}px`;
  this.frame.style.width=`${size.width}px`;
  const placement=tooltipPlacement(this.position,anchor.getBoundingClientRect(),size,{width:view.innerWidth,height:view.innerHeight});
  // Reserve room for the spring overshoot at viewport edges.
  placement.left=Math.max(8,Math.min(view.innerWidth-size.width-8,placement.left));
  placement.top=Math.max(8,Math.min(view.innerHeight-size.height-8,placement.top));
  this.element.style.left=`${placement.left}px`;this.element.style.top=`${placement.top}px`;
  this.element.dataset.arrowPosition=placement.arrowPosition;
  const side=placement.arrowPosition.split('-')[0],rect=anchor.getBoundingClientRect();
  const x=side==='left'?0:side==='right'?size.width:Math.max(0,Math.min(size.width,rect.left+rect.width/2-placement.left));
  const y=side==='top'?0:side==='bottom'?size.height:Math.max(0,Math.min(size.height,rect.top+rect.height/2-placement.top));
  this.element.style.transformOrigin=`${x}px ${y}px`;
  return this;
 }
 destroy(){
  if(this.dead)return;
  this.state.destroy();this.binding.destroy();this.dead=true;this.observer?.disconnect();this.themeObserver?.disconnect();clearTimeout(this.exitTimer);this.animations.splice(0).forEach(animation=>animation.stop());
  this.element.ownerDocument.defaultView?.removeEventListener('resize',this.reposition);
  this.element.ownerDocument.removeEventListener('scroll',this.reposition,true);
  this.releaseAction?.();this.scope.remove();this.element.remove();
 }
}
