import {createRoot,type Root} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {Menu,syncMenuOpen,type MenuHandle,type MenuContent,type MenuPosition,type MenuVariant,type MenuSurfaceAppearance,type MenuColor,type MenuEvents} from './menu';
import {copyMenuContent,menuPositions} from './menu-state';
import {MaterialFluidProvider} from './provider';
import {MaterialFluidMenuItemElement} from './menu-declaration';
import {inheritedProviderTokens} from './provider-inheritance';
import {resolveMenuOpener} from './menu-state';
const ElementBase=(typeof HTMLElement==='undefined'?class{}:HTMLElement) as typeof HTMLElement;
export class MaterialFluidMenuElement extends ElementBase {
  static observedAttributes=['modal','open','anchor','position','offset','variant','surface-appearance','color','size','dense','width','max-height','aria-label','no-close-on-select','close-on-select','close-on-click-outside','close-on-escape','close-on-resize','open-submenu-on-hover','manual-open','auto-flip','layer','theme','locale','motion','dir','color-preset','accent-seed'];
  private root?:Root;private mount?:HTMLDivElement;private handle:MenuHandle|null=null;private observer?:MutationObserver;private pendingAnchor?:MutationObserver;
  private configs:readonly MenuContent[]=[];private entries?:readonly MenuContent[];private anchorValue?:HTMLElement|string|null;private positionElement?:HTMLElement|null;
  private queued=false;private dead=false;private live=false;private reflecting=false;private quietOpen=false;private chosen:string|null=null;private restoreSelection=true;private completion=Promise.resolve();
  private listeners=new Map<keyof MenuEvents<MenuHandle>,Set<(event:never)=>void>>();
  private paletteSource:HTMLElement|null=null;private paletteObserver?:MutationObserver;
  get updateComplete(){return this.completion;}
  private readItems(parent:Element=this):MenuContent[]{const tag=`${this.localName}-item`;return Array.from(parent.children).filter(child=>child.localName===tag).map(child=>{
    if(child.hasAttribute('divider'))return {type:'divider'};if(child.hasAttribute('gap'))return {type:'gap'};
    const item=child as MaterialFluidMenuItemElement,submenu=this.readItems(child),text=item.label;return {id:child.getAttribute('value')??text,text,icon:child.getAttribute('icon')??undefined,shortcut:child.getAttribute('shortcut')??undefined,supportingText:child.getAttribute('supporting-text')??undefined,disabled:item.disabled,destructive:child.hasAttribute('destructive'),kind:['label','checkbox','radio'].includes(child.getAttribute('kind')??'')?child.getAttribute('kind') as 'label'|'checkbox'|'radio':undefined,defaultChecked:child.hasAttribute('checked')&&child.getAttribute('checked')!=='false',group:child.getAttribute('group')??undefined,onCheckedChange:(checked:boolean)=>{child.toggleAttribute('checked',checked);child.dispatchEvent(new CustomEvent('change',{detail:{checked},bubbles:true}));},submenu:submenu.length?submenu:undefined,hasSubmenu:submenu.length>0};
  });}
  private resolveAnchor(){const anchor=this.anchorValue===undefined?this.getAttribute('anchor'):this.anchorValue;if(anchor instanceof HTMLElement)return anchor;if(!anchor)return null;const root=this.getRootNode() as Document|ShadowRoot;const byId=root.getElementById?.(anchor)??this.ownerDocument.getElementById(anchor);if(byId||this.anchorValue===undefined)return byId;try{return root.querySelector<HTMLElement>(anchor)??this.ownerDocument.querySelector<HTMLElement>(anchor);}catch{return null;}}
  connectedCallback(){if(this.dead)return;this.live=this.hasAttribute('open');this.configs=this.entries??this.readItems();this.mount??=this.ownerDocument.createElement('div');this.mount.dataset.mfMenuMount='';this.append(this.mount);this.root??=createRoot(this.mount);
    this.observer?.disconnect();this.observer=new MutationObserver(records=>{if(records.some(record=>record.target!==this&&record.target!==this.mount&&!this.mount?.contains(record.target)&&!(record.type==='attributes'&&record.attributeName==='hidden')||record.target===this&&record.type==='childList')){this.configs=this.entries??this.readItems();this.schedule();}});this.observer.observe(this,{subtree:true,childList:true,attributes:true,characterData:true});
    this.watchAnchor();this.quietOpen=true;this.restoreSelection=true;this.schedule();
  }
  disconnectedCallback(){if(this.handle)this.chosen=this.handle.getSelected();this.observer?.disconnect();this.pendingAnchor?.disconnect();this.paletteObserver?.disconnect();this.paletteSource=null;queueMicrotask(()=>{if(!this.isConnected){this.root?.unmount();this.root=undefined;this.handle=null;}});}
  attributeChangedCallback(name:string){if(this.reflecting)return;if(name==='open'){this.live=this.hasAttribute('open');this.quietOpen=true;if(this.handle){syncMenuOpen(this.handle,this.live);this.quietOpen=false;}}if(name==='anchor')this.watchAnchor();this.schedule();}
  private watchAnchor(){this.pendingAnchor?.disconnect();if(this.resolveAnchor()||!this.isConnected)return;this.pendingAnchor=new MutationObserver(()=>{if(this.resolveAnchor()){this.pendingAnchor?.disconnect();this.schedule();}});this.pendingAnchor.observe(this.ownerDocument.documentElement,{childList:true,subtree:true});const root=this.getRootNode();if(root instanceof ShadowRoot)this.pendingAnchor.observe(root,{childList:true,subtree:true});}
  private reflect(open:boolean){this.live=open;this.reflecting=true;this.toggleAttribute('open',open);this.reflecting=false;}
  private attach=(node:HTMLDivElement|null)=>{this.handle=node as MenuHandle|null;if(this.handle)for(const [name,callbacks]of this.listeners)for(const callback of callbacks)this.handle.on(name,callback as (event:MenuEvents<MenuHandle>[typeof name])=>void);};
  private opened=()=>{this.reflect(this.handle?.isOpen()??true);this.dispatchEvent(new CustomEvent('open',{detail:{},bubbles:true,composed:true}));};
  private closed=()=>{this.reflect(this.handle?.isOpen()??false);this.dispatchEvent(new CustomEvent('close',{detail:{},bubbles:true,composed:true}));};
  private selected=(event:MenuEvents<MenuHandle>['select'])=>{if(!this.dispatchEvent(new CustomEvent('select',{detail:{value:event.itemId},bubbles:true,composed:true,cancelable:true})))event.preventDefault();};
  private flag(name:string,fallback=false){return this.hasAttribute(name)?this.getAttribute(name)!=='false':fallback;}
  private schedule(){if(!this.root||!this.isConnected||this.queued||this.dead)return;this.queued=true;this.completion=new Promise(resolve=>queueMicrotask(()=>{this.queued=false;if(this.root&&this.isConnected&&!this.dead){const outer=resolveMenuOpener(this.resolveAnchor(),this.ownerDocument)?.closest<HTMLElement>('.mf-root')??this.parentElement?.closest<HTMLElement>('.mf-root')??null,theme=this.getAttribute('theme')??outer?.dataset.theme,ownPalette=['theme','color-preset','accent-seed'].some(name=>this.hasAttribute(name));if(outer!==this.paletteSource){this.paletteObserver?.disconnect();this.paletteSource=outer;if(outer){this.paletteObserver=new MutationObserver(()=>this.schedule());this.paletteObserver.observe(outer,{attributes:true,attributeFilter:['style','data-theme','data-color-preset','data-motion','lang','dir']});}}flushSync(()=>this.root!.render(
    <MaterialFluidProvider theme={theme==='dark'?'dark':theme==='light'?'light':'system'} locale={(this.getAttribute('locale')??outer?.dataset.locale??outer?.lang)==='fa'?'fa':'en'} dir={this.getAttribute('dir')==='rtl'?'rtl':this.getAttribute('dir')==='ltr'?'ltr':this.hasAttribute('locale')?undefined:outer?.dir==='rtl'?'rtl':outer?.dir==='ltr'?'ltr':undefined}  colorPreset={(this.getAttribute('color-preset')??outer?.dataset.colorPreset)==='standard'?'standard':'neutral'} accentSeed={this.getAttribute('accent-seed')??undefined} style={ownPalette?undefined:inheritedProviderTokens(outer)}>
      <Menu modal={this.flag('modal')} ref={this.attach} items={this.configs} opener={this.resolveAnchor()??undefined} positionTarget={this.positionElement} defaultOpen={this.live} variant={this.variant} surfaceAppearance={this.surfaceAppearance} color={this.color} size={this.size} dense={this.dense} width={this.width||undefined} maxHeight={this.maxHeight||undefined} ariaLabel={this.getAttribute('aria-label')??undefined} position={this.position} offset={this.offset} layer={this.getAttribute('layer')==='default'?undefined:'top'} manualOpen={this.manualOpen} closeOnSelect={this.closeOnSelect} closeOnClickOutside={this.closeOnClickOutside} closeOnEscape={this.closeOnEscape} closeOnResize={this.closeOnResize} openSubmenuOnHover={this.openSubmenuOnHover} autoFlip={this.autoFlip} onOpen={this.opened} onClose={this.closed} onSelect={this.selected}/>
    </MaterialFluidProvider>));if(this.handle){if(this.quietOpen){this.quietOpen=false;syncMenuOpen(this.handle,this.live);}if(this.restoreSelection){this.restoreSelection=false;if(this.handle.getSelected()!==this.chosen)this.handle.setSelected(this.chosen);}}}
    resolve();}));}
  get element(){return this.handle?.element??null;}
  get open(){return this.handle?.isOpen()??this.live;}set open(value:boolean){this.toggleAttribute('open',value);if(this.handle&&this.handle.isOpen()!==value){this.live=value;syncMenuOpen(this.handle,value);}}
  get anchor(){return this.anchorValue===undefined?this.getAttribute('anchor'):this.anchorValue;}set anchor(value:HTMLElement|string|null){this.anchorValue=value;this.watchAnchor();this.schedule();}
  get positionTarget(){return this.positionElement??null;}set positionTarget(value:HTMLElement|null){this.positionElement=value;this.schedule();}
  get variant():MenuVariant{return this.getAttribute('variant')==='baseline'?'baseline':'vertical';}set variant(value:MenuVariant){this.setAttribute('variant',value);}
  get surfaceAppearance():MenuSurfaceAppearance{return ['surface','tonal'].includes(this.getAttribute('surface-appearance')??'')?'surface':'neutral';}set surfaceAppearance(value:MenuSurfaceAppearance){this.setAttribute('surface-appearance',value);}
  get color():MenuColor{return this.getAttribute('color')==='vibrant'?'vibrant':'standard';}set color(value:MenuColor){this.setAttribute('color',value);}
  get size():'sm'|'md'|'lg'{const value=this.getAttribute('size');return value==='sm'||value==='lg'?value:'md';}set size(value:'sm'|'md'|'lg'){this.setAttribute('size',value);}
  get dense(){return this.flag('dense');}set dense(value:boolean){this.toggleAttribute('dense',value);}
  get width(){return this.getAttribute('width')??'';}set width(value:string){if(value)this.setAttribute('width',value);else this.removeAttribute('width');}
  get maxHeight(){return this.getAttribute('max-height')??'';}set maxHeight(value:string){if(value)this.setAttribute('max-height',value);else this.removeAttribute('max-height');}
  get position():MenuPosition {const value=this.getAttribute('position');return menuPositions.includes(value as MenuPosition)?value as MenuPosition:'bottom-start';}set position(value:MenuPosition){this.setAttribute('position',value);}
  get offset(){const value=Number(this.getAttribute('offset'));return Number.isFinite(value)?value:0;}set offset(value:number){this.setAttribute('offset',String(value));}
  get manualOpen(){return this.flag('manual-open');}set manualOpen(value:boolean){this.toggleAttribute('manual-open',value);}
  get closeOnSelect(){return !this.flag('no-close-on-select')&&this.flag('close-on-select',true);}set closeOnSelect(value:boolean){this.toggleAttribute('no-close-on-select',!value);this.setAttribute('close-on-select',String(value));}
  get closeOnClickOutside(){return this.flag('close-on-click-outside',true);}set closeOnClickOutside(value:boolean){this.setAttribute('close-on-click-outside',String(value));}
  get closeOnEscape(){return this.flag('close-on-escape',true);}set closeOnEscape(value:boolean){this.setAttribute('close-on-escape',String(value));}
  get closeOnResize(){return this.flag('close-on-resize');}set closeOnResize(value:boolean){this.toggleAttribute('close-on-resize',value);}
  get openSubmenuOnHover(){return this.flag('open-submenu-on-hover',true);}set openSubmenuOnHover(value:boolean){this.setAttribute('open-submenu-on-hover',String(value));}
  get autoFlip(){return this.flag('auto-flip',true);}set autoFlip(value:boolean){this.setAttribute('auto-flip',String(value));}
  isOpen(){return this.open;}
  show(event?:Event,interaction?:'mouse'|'keyboard'){if(this.handle)this.handle.open(event,interaction);else{this.reflect(true);this.quietOpen=true;this.schedule();}return this;}
  hide(event?:Event,restoreFocus=true,skipAnimation=false){if(this.handle)this.handle.close(event,restoreFocus,skipAnimation);else{this.reflect(false);this.quietOpen=true;this.schedule();}return this;}
  close(event?:Event,restoreFocus=true,skipAnimation=false){return this.hide(event,restoreFocus,skipAnimation);}
  toggle(event?:Event){return this.isOpen()?this.hide(event):this.show(event);}
  getItems(){return this.handle?.getItems()??copyMenuContent(this.configs);}
  setItems(items:readonly MenuContent[]){this.entries=copyMenuContent(items);this.configs=this.entries;this.handle?.setItems(this.entries);this.schedule();return this;}
  getSelected(){return this.handle?this.handle.getSelected():this.chosen;}
  setSelected(id:string|null){this.chosen=id;this.handle?.setSelected(id);return this;}
  getOpener(){return this.handle?.getOpener()??this.resolveAnchor();}
  setOpener(opener:HTMLElement|string){this.anchor=opener;this.handle?.setOpener(this.resolveAnchor()??opener);return this;}
  getPosition(){return this.handle?.getPosition()??this.position;}
  setPosition(position:MenuPosition){this.position=position;this.handle?.setPosition(position);return this;}
  getClass(part:string){return this.handle?.getClass(part)??(part==='menu'?'mf-menu':`mf-menu-${part.replace(/^menu__/, '')}`);}
  on<K extends keyof MenuEvents<MenuHandle>>(name:K,callback:(event:MenuEvents<MenuHandle>[K])=>void){const callbacks=this.listeners.get(name)??new Set();callbacks.add(callback as (event:never)=>void);this.listeners.set(name,callbacks);this.handle?.on(name,callback);return this;}
  off<K extends keyof MenuEvents<MenuHandle>>(name:K,callback:(event:MenuEvents<MenuHandle>[K])=>void){this.listeners.get(name)?.delete(callback as (event:never)=>void);this.handle?.off(name,callback);return this;}
  get lifecycle(){return {destroy:()=>this.destroy()};}
  destroy(){if(this.dead)return;this.dead=true;this.observer?.disconnect();this.pendingAnchor?.disconnect();this.paletteObserver?.disconnect();this.root?.unmount();this.root=undefined;this.handle=null;this.listeners.clear();this.reflect(false);}
}
export function defineMaterialFluidMenu(tag='mf-menu',registry:CustomElementRegistry|undefined=typeof customElements==='undefined'?undefined:customElements){if(!registry)return;const itemTag=`${tag}-item`;if(!registry.get(itemTag))registry.define(itemTag,itemTag==='mf-menu-item'?MaterialFluidMenuItemElement:class extends MaterialFluidMenuItemElement{});if(!registry.get(tag))registry.define(tag,class extends MaterialFluidMenuElement{});}
declare global {interface HTMLElementTagNameMap {'mf-menu':MaterialFluidMenuElement;}}
