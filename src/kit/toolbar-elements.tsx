import {useLayoutEffect,useRef} from 'react';
import {createRoot,type Root} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {Toolbar,type ToolbarHandle,type ToolbarItem,type ToolbarEvent,type ToolbarEvents,type ToolbarVariant,type ToolbarColor,type ToolbarOrientation,type ToolbarPlacement,type ToolbarArrangement,type ToolbarFabPosition,type ToolbarScrollBehavior} from './toolbar';
import {MaterialFluidProvider} from './provider';
import {inheritedProviderTokens} from './provider-inheritance';
const ElementBase=(typeof HTMLElement==='undefined'?class{}:HTMLElement) as typeof HTMLElement;
function RetainedNodes({nodes}:{nodes:Node[]}){const host=useRef<HTMLSpanElement>(null);useLayoutEffect(()=>{host.current?.replaceChildren(...nodes);},[nodes]);return <span ref={host} style={{display:'contents'}}/>;}
type OverflowNode=HTMLElement&{anchor?:HTMLElement|string|null};
export class MaterialFluidToolbarElement extends ElementBase {
  static observedAttributes=['variant','color','orientation','placement','arrangement','fab-position','scroll-behavior','scroll-target','scroll-threshold','overflow-icon','overflow-label','aria-label','theme','locale','motion','dir','color-preset','accent-seed'];
  private root?:Root;private mount?:HTMLDivElement;private handle:ToolbarHandle|null=null;private nodes:Node[]=[];private configs:readonly ToolbarItem[]=[];private observer?:MutationObserver;private paletteObserver?:MutationObserver;private paletteSource:HTMLElement|null=null;
  private queued=false;private dead=false;private live=true;private restore=false;private quiet=false;private completion=Promise.resolve();
  private listeners=new Map<ToolbarEvent,Set<()=>void>>();
  private additions:{item:ToolbarItem;element:HTMLElement}[]=[];private replay=false;private configKeys=new WeakMap<object,string>();private nextKey=0;
  get updateComplete(){return this.completion;}
  private collect(){let changed=false;for(const node of Array.from(this.childNodes))if(node!==this.mount&&!this.nodes.includes(node)){this.nodes.push(node);changed=true;}return changed;}
  connectedCallback(){if(this.dead)return;this.collect();this.mount??=this.ownerDocument.createElement('div');this.mount.dataset.mfToolbarMount='';this.append(this.mount);this.root??=createRoot(this.mount);this.observer?.disconnect();this.observer=new MutationObserver(records=>{const slots=records.some(record=>record.type==='attributes'&&this.nodes.includes(record.target)),removed=this.nodes.some(node=>!this.contains(node));if(this.collect()||slots||removed)this.schedule();});this.observer.observe(this,{childList:true,subtree:true,attributes:true,attributeFilter:['slot']});this.schedule();}
  disconnectedCallback(){if(this.handle){this.live=this.handle.isVisible();this.restore=true;}this.observer?.disconnect();this.paletteObserver?.disconnect();this.paletteSource=null;queueMicrotask(()=>{if(!this.isConnected){this.root?.unmount();this.append(...this.nodes);this.root=undefined;this.handle=null;this.replay=true;}});}
  attributeChangedCallback(){this.schedule();}
  private emit=(event:ToolbarEvent)=>{this.live=this.handle?.isVisible()??this.live;if(this.quiet)return;this.dispatchEvent(new CustomEvent(event,{bubbles:true,composed:true}));for(const callback of this.listeners.get(event)??[])callback();};
  private events:ToolbarEvents={show:()=>this.emit('show'),hide:()=>this.emit('hide'),collapse:()=>this.emit('collapse'),expand:()=>this.emit('expand')};
  private overflowNodes:Node[]=[];
  private overflow=(opener:HTMLButtonElement)=>{for(const node of this.overflowNodes)if(node instanceof HTMLElement){const menu=node as OverflowNode;if('anchor' in menu)menu.anchor=opener;else menu.setAttribute('anchor',opener.id||(opener.id=`mf-toolbar-overflow-${++overflowId}`));}return undefined;};
  private schedule(){if(!this.root||!this.isConnected||this.queued||this.dead)return;this.queued=true;this.completion=new Promise(resolve=>queueMicrotask(()=>{this.queued=false;if(this.root&&this.isConnected&&!this.dead){
    this.nodes=this.nodes.filter(node=>this.contains(node));const actions:ToolbarItem[]=this.configs.map(item=>{if(item instanceof HTMLElement||'element' in item||'$$typeof' in item)return item;if(!this.configKeys.has(item))this.configKeys.set(item,`web-config-${++this.nextKey}`);return {...item,id:this.configKeys.get(item)};}),fabs:Node[]=[],overflow:Node[]=[];for(const node of this.nodes){const slot=node instanceof Element?node.getAttribute('slot'):null;if(slot==='fab')fabs.push(node);else if(slot==='overflow')overflow.push(node);else if(node instanceof HTMLElement)actions.push(node);}const overflowChanged=overflow.length!==this.overflowNodes.length||overflow.some((node,index)=>node!==this.overflowNodes[index]);this.overflowNodes=overflow;
    const outer=this.parentElement?.closest<HTMLElement>('.mf-root')??null,theme=this.getAttribute('theme')??outer?.dataset.theme,ownPalette=['theme','color-preset','accent-seed'].some(name=>this.hasAttribute(name));if(outer!==this.paletteSource){this.paletteObserver?.disconnect();this.paletteSource=outer;if(outer){this.paletteObserver=new MutationObserver(()=>this.schedule());this.paletteObserver.observe(outer,{attributes:true,attributeFilter:['style','data-theme','data-motion','lang','dir']});}}
    flushSync(()=>this.root!.render(<MaterialFluidProvider theme={theme==='dark'?'dark':theme==='light'?'light':'system'} locale={(this.getAttribute('locale')??outer?.lang)==='fa'?'fa':'en'} dir={this.getAttribute('dir')==='rtl'?'rtl':this.getAttribute('dir')==='ltr'?'ltr':this.hasAttribute('locale')?undefined:outer?.dir==='rtl'?'rtl':undefined}  colorPreset={(this.getAttribute('color-preset')??outer?.dataset.colorPreset)==='standard'?'standard':'neutral'} accentSeed={this.getAttribute('accent-seed')??undefined} style={ownPalette?undefined:inheritedProviderTokens(outer)}>
      <Toolbar ref={node=>{this.handle=node as ToolbarHandle|null;}} ariaLabel={this.getAttribute('aria-label')??undefined} variant={this.variant} color={this.color} orientation={this.orientation} placement={this.placement} arrangement={this.arrangement} items={actions} fab={fabs.length?<RetainedNodes nodes={fabs}/>:undefined} fabPosition={this.fabPosition} overflow={overflow.length?this.overflow:undefined} overflowIcon={this.getAttribute('overflow-icon')??undefined} overflowLabel={this.getAttribute('overflow-label')??undefined} scrollBehavior={this.scrollBehavior} scrollTarget={this.scrollTarget||undefined} scrollThreshold={this.scrollThreshold} on={this.events}/>
      <RetainedNodes nodes={overflow}/>
    </MaterialFluidProvider>));if(this.replay&&this.handle){this.replay=false;for(const entry of this.additions)entry.element=this.handle.add(entry.item);}if(overflowChanged&&this.handle?.overflowButton)this.overflow(this.handle.overflowButton);if(this.restore){this.restore=false;this.quiet=true;try{if(this.live)this.handle?.show();else this.handle?.hide();}finally{this.quiet=false;}}
  }resolve();}));}
  get element(){return this.handle?.element??null;}get bar(){return this.handle?.bar??null;}get overflowButton(){return this.handle?.overflowButton??null;}
  get items(){return this.configs;}set items(value:readonly ToolbarItem[]){this.configs=[...value];this.schedule();}
  get variant():ToolbarVariant{return this.getAttribute('variant')==='floating'?'floating':'docked';}set variant(value:ToolbarVariant){this.setAttribute('variant',value);}
  get color():ToolbarColor{return this.getAttribute('color')==='vibrant'?'vibrant':'standard';}set color(value:ToolbarColor){this.setAttribute('color',value);}
  get orientation():ToolbarOrientation{return this.getAttribute('orientation')==='vertical'?'vertical':'horizontal';}set orientation(value:ToolbarOrientation){this.setAttribute('orientation',value);}
  get placement():ToolbarPlacement{return (['bottom','top','start','end'].includes(this.getAttribute('placement')??'')?this.getAttribute('placement'):'none') as ToolbarPlacement;}set placement(value:ToolbarPlacement){this.setAttribute('placement',value);}
  get arrangement():ToolbarArrangement{return this.getAttribute('arrangement')==='center'?'center':this.getAttribute('arrangement')==='spread'?'spread':'start';}set arrangement(value:ToolbarArrangement){this.setAttribute('arrangement',value);}
  get fabPosition():ToolbarFabPosition{return this.getAttribute('fab-position')==='start'?'start':'end';}set fabPosition(value:ToolbarFabPosition){this.setAttribute('fab-position',value);}
  get scrollBehavior():ToolbarScrollBehavior{return (['exit','collapse'].includes(this.getAttribute('scroll-behavior')??'')?this.getAttribute('scroll-behavior'):'none') as ToolbarScrollBehavior;}set scrollBehavior(value:ToolbarScrollBehavior){this.setAttribute('scroll-behavior',value);}
  get scrollTarget(){return this.getAttribute('scroll-target')??'';}set scrollTarget(value:string){if(value)this.setAttribute('scroll-target',value);else this.removeAttribute('scroll-target');}
  get scrollThreshold(){const raw=this.getAttribute('scroll-threshold');return raw===null?40:Math.max(0,Number(raw)||0);}set scrollThreshold(value:number){this.setAttribute('scroll-threshold',String(value));}
  show(){if(this.handle)this.handle.show();else{this.live=true;this.restore=true;}return this;}
  hide(){if(this.handle)this.handle.hide();else{this.live=false;this.restore=true;}return this;}
  isVisible(){return this.handle?.isVisible()??this.live;}
  setColor(value:ToolbarColor){this.color=value;this.handle?.setColor(value);return this;}getColor(){return this.handle?.getColor()??this.color;}
  add(item:ToolbarItem){if(!this.handle)throw new Error('Await updateComplete before adding Toolbar items.');const element=this.handle.add(item);this.additions.push({item,element});return element;}
  removeItem(item:HTMLElement|{element:HTMLElement}){const element=item instanceof HTMLElement?item:item.element,index=this.getItems().indexOf(element);if(index>=0&&index<this.configs.length)this.configs=this.configs.filter((_,at)=>at!==index);this.additions=this.additions.filter(entry=>entry.element!==element);this.nodes=this.nodes.filter(node=>node!==element);this.handle?.remove(item);this.schedule();return this;}
  getItems(){return this.handle?.getItems()??[];}
  on(event:ToolbarEvent,callback:()=>void){if(!this.listeners.has(event))this.listeners.set(event,new Set());this.listeners.get(event)!.add(callback);return this;}
  off(event:ToolbarEvent,callback:()=>void){this.listeners.get(event)?.delete(callback);return this;}
  destroy(){if(this.dead)return;this.dead=true;this.observer?.disconnect();this.paletteObserver?.disconnect();this.root?.unmount();this.append(...this.nodes);this.root=undefined;this.handle=null;this.listeners.clear();}
}
let overflowId=0;
export function defineMaterialFluidToolbar(name='mf-toolbar'){if(typeof customElements==='undefined'||customElements.get(name))return;customElements.define(name,name==='mf-toolbar'?MaterialFluidToolbarElement:class extends MaterialFluidToolbarElement{});}
declare global {interface HTMLElementTagNameMap {'mf-toolbar':MaterialFluidToolbarElement;}}
