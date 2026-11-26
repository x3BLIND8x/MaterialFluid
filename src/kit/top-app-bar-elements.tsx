import {useLayoutEffect,useRef} from 'react';
import {createRoot,type Root} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {TopAppBar,type TopAppBarHandle,type TopAppBarType} from './top-app-bar';
import {normalizeTopAppBarType} from './top-app-bar-state';
import {MaterialFluidProvider} from './provider';
import {inheritedProviderTokens} from './provider-inheritance';
const ElementBase=(typeof HTMLElement==='undefined'?class{}:HTMLElement) as typeof HTMLElement;
function RetainedSlot({nodes}:{nodes:Node[]}){const element=useRef<HTMLSpanElement>(null);useLayoutEffect(()=>{element.current?.append(...nodes);},[nodes]);return <span ref={element} className="mf-appbar-dom-slot"/>;}
export class MaterialFluidTopAppBarElement extends ElementBase {
  static observedAttributes=['title-alignment','type','headline','no-scroll','no-compress','scroll-threshold','scroll-target','aria-label','theme','locale','motion','dir','color-preset','accent-seed'];
  private root?:Root;private mount?:HTMLDivElement;private handle:TopAppBarHandle|null=null;private nodes:Node[]=[];private observer?:MutationObserver;private paletteObserver?:MutationObserver;private paletteSource:HTMLElement|null=null;
  private queued=false;private dead=false;private completion=Promise.resolve();private scrolled=false;private restoreScroll=false;
  get updateComplete(){return this.completion;}
  private collect(){let changed=false;for(const node of Array.from(this.childNodes)){if(node!==this.mount&&!this.nodes.includes(node)){this.nodes.push(node);changed=true;}}return changed;}
  connectedCallback(){if(this.dead)return;this.collect();this.mount??=this.ownerDocument.createElement('div');this.mount.dataset.mfTopAppBarMount='';this.append(this.mount);this.root??=createRoot(this.mount);this.observer?.disconnect();this.observer=new MutationObserver(records=>{const slots=records.some(record=>record.type==='attributes'&&record.attributeName==='slot'&&this.nodes.includes(record.target));if(this.collect()||slots)this.schedule();});this.observer.observe(this,{childList:true,subtree:true,attributes:true,attributeFilter:['slot']});this.schedule();}
  disconnectedCallback(){if(this.handle){this.scrolled=this.handle.isScrolled();this.restoreScroll=true;}this.observer?.disconnect();this.paletteObserver?.disconnect();this.paletteSource=null;queueMicrotask(()=>{if(!this.isConnected){this.append(...this.nodes);this.root?.unmount();this.root=undefined;this.handle=null;}});}
  attributeChangedCallback(){this.schedule();}
  private schedule(){if(!this.root||!this.isConnected||this.queued||this.dead)return;this.queued=true;this.completion=new Promise(resolve=>queueMicrotask(()=>{this.queued=false;if(this.root&&this.isConnected&&!this.dead){
    this.nodes=this.nodes.filter(node=>this.contains(node));const leading:Node[]=[],trailing:Node[]=[],headline:Node[]=[];for(const node of this.nodes){const slot=node instanceof Element?node.getAttribute('slot'):null;(slot==='leading'?leading:slot==='trailing'?trailing:headline).push(node);}const hasHeadline=headline.some(node=>node.nodeType===Node.ELEMENT_NODE||!!node.textContent?.trim());
    const outer=this.parentElement?.closest<HTMLElement>('.mf-root')??null,theme=this.getAttribute('theme')??outer?.dataset.theme,locale=this.getAttribute('locale')??outer?.lang??'en',ownPalette=['theme','color-preset','accent-seed'].some(name=>this.hasAttribute(name));
    if(outer!==this.paletteSource){this.paletteObserver?.disconnect();this.paletteSource=outer;if(outer){this.paletteObserver=new MutationObserver(()=>this.schedule());this.paletteObserver.observe(outer,{attributes:true,attributeFilter:['style','data-theme','data-motion','lang','dir']});}}
    flushSync(()=>this.root!.render(<MaterialFluidProvider theme={theme==='dark'?'dark':theme==='light'?'light':'system'} locale={locale==='fa'?'fa':'en'} dir={this.getAttribute('dir')==='rtl'?'rtl':this.getAttribute('dir')==='ltr'?'ltr':this.hasAttribute('locale')?undefined:outer?.dir==='rtl'?'rtl':undefined}  colorPreset={(this.getAttribute('color-preset')??outer?.dataset.colorPreset)==='standard'?'standard':'neutral'} accentSeed={this.getAttribute('accent-seed')??undefined} style={ownPalette?undefined:inheritedProviderTokens(outer)}>
      <TopAppBar ref={node=>{this.handle=node as TopAppBarHandle|null;}} type={this.type} titleAlignment={this.getAttribute('title-alignment')==='center'?'center':this.getAttribute('title-alignment')==='start'?'start':undefined} headline={hasHeadline?<RetainedSlot nodes={headline}/>:this.headline} leading={<RetainedSlot nodes={leading}/>} trailing={<RetainedSlot nodes={trailing}/>} noScroll={this.noScroll} noCompress={this.noCompress} scrollThreshold={this.scrollThreshold} scrollTarget={this.scrollTarget||undefined} aria-label={this.getAttribute('aria-label')??undefined}/>
    </MaterialFluidProvider>));if(this.restoreScroll){this.restoreScroll=false;this.handle?.setScrollState(this.scrolled);}
  }resolve();}));}
  get element(){return this.handle?.element??null;}
  get type():TopAppBarType{return normalizeTopAppBarType(this.getAttribute('type'));}set type(value:TopAppBarType){this.setAttribute('type',value);}
  get headline(){return this.getAttribute('headline')??'';}set headline(value:string){this.setAttribute('headline',value);}
  get noScroll(){return this.hasAttribute('no-scroll');}set noScroll(value:boolean){this.toggleAttribute('no-scroll',value);}
  get noCompress(){return this.hasAttribute('no-compress');}set noCompress(value:boolean){this.toggleAttribute('no-compress',value);}
  get scrollThreshold(){const value=Number(this.getAttribute('scroll-threshold')??4);return Number.isFinite(value)?value:4;}set scrollThreshold(value:number){this.setAttribute('scroll-threshold',String(value));}
  get scrollTarget(){return this.getAttribute('scroll-target')??'';}set scrollTarget(value:string){if(value)this.setAttribute('scroll-target',value);else this.removeAttribute('scroll-target');}
  setScrollState(value:boolean){this.scrolled=value;if(!this.handle)this.restoreScroll=true;this.handle?.setScrollState(value);return this;}
  isScrolled(){return this.handle?.isScrolled()??this.scrolled;}
  setType(value:TopAppBarType){this.type=value;this.handle?.setType(value);return this;}
  setTitle(value:string){this.headline=value;return this;}
  getTitle(){return this.handle?.getTitle()??this.headline;}
  getHeadlineElement(){return this.handle?.getHeadlineElement()??null;}
  getLeadingContainer(){return this.handle?.getLeadingContainer()??null;}
  getTrailingContainer(){return this.handle?.getTrailingContainer()??null;}
  addLeadingElement(node:HTMLElement){node.slot='leading';if(!this.nodes.includes(node))this.nodes.push(node);this.append(node);this.schedule();return this;}
  addTrailingElement(node:HTMLElement){node.slot='trailing';if(!this.nodes.includes(node))this.nodes.push(node);this.append(node);this.schedule();return this;}
  destroy(){if(this.dead)return;this.dead=true;this.observer?.disconnect();this.paletteObserver?.disconnect();this.append(...this.nodes);this.root?.unmount();this.root=undefined;this.handle=null;}
}
export function defineMaterialFluidTopAppBar(name='mf-top-app-bar'){if(typeof customElements==='undefined'||customElements.get(name))return;customElements.define(name,name==='mf-top-app-bar'?MaterialFluidTopAppBarElement:class extends MaterialFluidTopAppBarElement{});}
declare global {interface HTMLElementTagNameMap {'mf-top-app-bar':MaterialFluidTopAppBarElement;}}
