import {TooltipController,type TooltipAvatar,type TooltipImage,type TooltipAction} from './tooltip-controller';
import {tooltipPositions,type TooltipPosition} from './tooltip-position';

const ElementBase=(typeof HTMLElement==='undefined'?class{}:HTMLElement) as typeof HTMLElement;
/** Optional native adapter; Optional actions emit an application-owned action event. */
export class MaterialFluidTooltipElement extends ElementBase {
 static observedAttributes=['action-label','for','text','title','items','shortcut','avatar-name','avatar-src','image-src','image-alt','position','variant','show-delay','hide-delay','no-show-on-hover','no-show-on-focus'];
 private controller:TooltipController|undefined;
 private actionOptions:TooltipAction|undefined;
 get action():TooltipAction|undefined{const label=this.actionOptions?.label??this.getAttribute('action-label');return label?{label,onClick:this.actionOptions?.onClick??(()=>this.dispatchEvent(new CustomEvent('action',{bubbles:true,composed:true})))}:undefined;}
 set action(value:TooltipAction|undefined){this.actionOptions=value;this.schedule();}
 private explicit:HTMLElement|null|undefined;
 private observer:MutationObserver|undefined;
 private scheduled=false;
 private completion=Promise.resolve();
 get updateComplete(){return this.completion;}
 get element(){return this.controller?.element??null;}
 get target(){return this.explicit!==undefined?this.explicit:this.lookup();}
 set target(value:HTMLElement|null){this.explicit=value;this.schedule();}
 get text(){return this.getAttribute('text')??this.textContent??'';}
 set text(value:string){this.setAttribute('text',value);}
 get items():string[]{try{const value:unknown=JSON.parse(this.getAttribute('items')??'[]');return Array.isArray(value)?value.filter((item):item is string=>typeof item==='string'):[];}catch{return [];}}
 set items(value:readonly string[]){this.setAttribute('items',JSON.stringify(value));}
 get shortcut(){return this.getAttribute('shortcut')??'';}set shortcut(value:string){this.setAttribute('shortcut',value);}
 get avatar():TooltipAvatar|undefined{const name=this.getAttribute('avatar-name');return name!==null?{name,src:this.getAttribute('avatar-src')??undefined}:undefined;}
 set avatar(value:TooltipAvatar|undefined){if(value){this.setAttribute('avatar-name',value.name);if(value.src)this.setAttribute('avatar-src',value.src);else this.removeAttribute('avatar-src');}else{this.removeAttribute('avatar-name');this.removeAttribute('avatar-src');}}
 get image():TooltipImage|undefined{const src=this.getAttribute('image-src');return src?{src,alt:this.getAttribute('image-alt')??''}:undefined;}
 set image(value:TooltipImage|undefined){if(value){this.setAttribute('image-src',value.src);this.setAttribute('image-alt',value.alt);}else{this.removeAttribute('image-src');this.removeAttribute('image-alt');}}
 get position():TooltipPosition{const value=this.getAttribute('position');return tooltipPositions.includes(value as TooltipPosition)?value as TooltipPosition:'bottom';}
 set position(value:TooltipPosition){this.setAttribute('position',value);}
 private lookup(){const id=this.getAttribute('for');if(!id)return null;const tree=this.getRootNode() as Document|ShadowRoot;return tree.getElementById?.(id)??this.ownerDocument.getElementById(id);}
 connectedCallback(){
  this.style.display='none';this.setAttribute('aria-hidden','true');if(!this.id)this.id=`mf-tooltip-description-${++nextDescription}`;
  this.controller=new TooltipController(this.ownerDocument,{layer:'top'},this);
  this.observer=new MutationObserver(records=>{if(records.some(record=>this.contains(record.target))||this.controller?.target!==this.target)this.schedule();});
  this.observer.observe(this.getRootNode(),{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['id']});
  this.schedule();
 }
 disconnectedCallback(){this.observer?.disconnect();this.observer=undefined;this.controller?.destroy();this.controller=undefined;}
 attributeChangedCallback(){this.schedule();}
 private schedule(){
  if(this.scheduled||!this.isConnected||!this.controller)return;this.scheduled=true;
  this.completion=new Promise(resolve=>queueMicrotask(()=>{
   this.scheduled=false;const controller=this.controller;if(controller&&this.isConnected){
    const delay=(name:string)=>{const value=this.getAttribute(name);return value===null?undefined:Number(value);};
    const variant=this.getAttribute('variant');
    controller.configure({layer:'top',action:this.action,title:this.getAttribute('title')??'',avatar:this.avatar,image:this.image,items:this.items,shortcut:this.shortcut,variant:variant==='rich'?'rich':variant==='plain'?'plain':'default',showDelay:delay('show-delay'),hideDelay:delay('hide-delay'),showOnHover:!this.hasAttribute('no-show-on-hover'),showOnFocus:!this.hasAttribute('no-show-on-focus')}).setText(this.text).setPosition(this.position);this.setAttribute('aria-label',controller.getText());
    if(controller.target!==this.target)controller.setTarget(this.target);
   }resolve();
  }));
 }
 show(immediate=false){this.controller?.show(immediate);return this;}
 hide(immediate=false){this.controller?.hide(immediate);return this;}
 isVisible(){return this.controller?.isVisible()??false;}
 getText(){return this.controller?.getText()??this.text;}
 setText(value:string){this.text=value;return this;}
 setTitle(value:string){this.title=value;return this;}
 setItems(value:readonly string[]){this.items=value;return this;}
 setShortcut(value:string){this.shortcut=value;return this;}
 setAvatar(value:TooltipAvatar|undefined){this.avatar=value;return this;}
 setImage(value:TooltipImage|undefined){this.image=value;return this;}
 getPosition(){return this.position;}
 setPosition(value:TooltipPosition){this.position=value;return this;}
 setTarget(value:HTMLElement|null){this.target=value;return this;}
 updatePosition(){this.controller?.updatePosition();return this;}
 destroy(){this.disconnectedCallback();}
}
let nextDescription=0;
export function defineMaterialFluidTooltip(name='mf-tooltip'){
 if(typeof customElements==='undefined'||customElements.get(name))return;
 customElements.define(name,name==='mf-tooltip'?MaterialFluidTooltipElement:class extends MaterialFluidTooltipElement{});
}
declare global {interface HTMLElementTagNameMap {'mf-tooltip':MaterialFluidTooltipElement;}}
