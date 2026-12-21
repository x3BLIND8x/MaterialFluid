import {useLayoutEffect,useRef} from 'react';
import {createRoot,type Root} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {Card,type CardHandle,type CardActionsAlign,type CardVariant} from './card';
import {MaterialFluidProvider} from './provider';
import {inheritedProviderTokens} from './provider-inheritance';
const ElementBase=(typeof HTMLElement==='undefined'?class{}:HTMLElement) as typeof HTMLElement;
function RetainedNodes({nodes}:{nodes:Node[];slot?:string}){const host=useRef<HTMLSpanElement>(null);useLayoutEffect(()=>{host.current?.replaceChildren(...nodes);},[nodes]);return <span ref={host} style={{display:'contents'}}/>;}
const slots=['media','avatar','headline','subhead','header-action','actions'];
export class MaterialFluidCardElement extends ElementBase {
 static observedAttributes=['variant','headline','subhead','actions-align','clickable','interactive','promote-child-actions','full-width','disabled','draggable','aria-label','aria-busy','media-position','media-ratio','media-contain','actions-vertical','actions-full-bleed','theme','locale','motion','dir','color-preset','accent-seed'];
 private root?:Root;private mount?:HTMLDivElement;private handle:CardHandle|null=null;private nodes:Node[]=[];private observer?:MutationObserver;private paletteObserver?:MutationObserver;private paletteSource:HTMLElement|null=null;private queued=false;private dead=false;private completion=Promise.resolve();
 get updateComplete(){return this.completion;}
 private collect(){let changed=false;for(const node of Array.from(this.childNodes))if(node!==this.mount&&!this.nodes.includes(node)){this.nodes.push(node);changed=true;}return changed;}
 connectedCallback(){if(this.dead)return;this.collect();this.mount??=this.ownerDocument.createElement('div');this.mount.dataset.mfCardMount='';this.append(this.mount);this.root??=createRoot(this.mount);this.observer?.disconnect();this.observer=new MutationObserver(records=>{const slotted=records.some(record=>record.type==='attributes'&&this.nodes.includes(record.target));if(this.collect()||slotted||this.nodes.some(node=>!this.contains(node)))this.schedule();});this.observer.observe(this,{childList:true,subtree:true,attributes:true,attributeFilter:['slot']});this.schedule();}
 disconnectedCallback(){this.observer?.disconnect();this.paletteObserver?.disconnect();this.paletteSource=null;queueMicrotask(()=>{if(!this.isConnected){this.root?.unmount();this.append(...this.nodes);this.root=undefined;this.handle=null;}});}
 attributeChangedCallback(){this.schedule();}
 private flag(name:string){return this.hasAttribute(name)&&this.getAttribute(name)!=='false';}
 private schedule(){if(!this.root||!this.isConnected||this.queued||this.dead)return;this.queued=true;this.completion=new Promise(resolve=>queueMicrotask(()=>{this.queued=false;if(this.root&&this.isConnected&&!this.dead){
 this.nodes=this.nodes.filter(node=>this.contains(node));const groups:Record<string,Node[]>={};for(const node of this.nodes){if(node.nodeType===Node.TEXT_NODE&&!node.textContent?.trim())continue;const requested=node instanceof Element?node.getAttribute('slot'):null,key=requested&&slots.includes(requested)?requested:'content';(groups[key]??=[]).push(node);}
 const outer=this.parentElement?.closest<HTMLElement>('.mf-root')??null,theme=this.getAttribute('theme')??outer?.dataset.theme,ownPalette=['theme','color-preset','accent-seed'].some(name=>this.hasAttribute(name));if(outer!==this.paletteSource){this.paletteObserver?.disconnect();this.paletteSource=outer;if(outer){this.paletteObserver=new MutationObserver(()=>this.schedule());this.paletteObserver.observe(outer,{attributes:true,attributeFilter:['style','data-theme','data-motion','lang','dir']});}}
 flushSync(()=>this.root!.render(<MaterialFluidProvider theme={theme==='dark'?'dark':theme==='light'?'light':'system'} locale={(this.getAttribute('locale')??outer?.lang)==='fa'?'fa':'en'} dir={this.getAttribute('dir')==='rtl'?'rtl':this.getAttribute('dir')==='ltr'?'ltr':this.hasAttribute('locale')?undefined:outer?.dir==='rtl'?'rtl':undefined}  colorPreset={(this.getAttribute('color-preset')??outer?.dataset.colorPreset)==='standard'?'standard':'neutral'} accentSeed={this.getAttribute('accent-seed')??undefined} style={ownPalette?undefined:inheritedProviderTokens(outer)}>
 <Card ref={element=>{this.handle=element as CardHandle|null;}} variant={this.variant} headline={groups.headline?undefined:this.getAttribute('headline')??undefined} subhead={groups.subhead?undefined:this.getAttribute('subhead')??undefined} actionsAlign={this.actionsAlign} actions={groups.actions?{vertical:this.flag('actions-vertical'),fullBleed:this.flag('actions-full-bleed')}:undefined} media={groups.media?{position:this.getAttribute('media-position')==='bottom'?'bottom':'top',aspectRatio:this.getAttribute('media-ratio')??undefined,contain:this.flag('media-contain')}:undefined} clickable={this.clickable} interactive={this.interactive} promoteChildActions={this.promoteChildActions} fullWidth={this.fullWidth} disabled={this.disabled} draggable={this.flag('draggable')} aria-label={this.getAttribute('aria-label')??undefined} aria-busy={this.flag('aria-busy')||undefined}>
 {Object.entries(groups).map(([slot,nodes])=><RetainedNodes key={slot} slot={slot==='content'?undefined:slot} nodes={nodes}/>)}
 </Card></MaterialFluidProvider>));
 }resolve();}));}
 get element(){return this.handle?.element??null;}
 get variant():CardVariant{const value=this.getAttribute('variant');return value==='surface'||value==='filled'?value:'outlined';}set variant(value:CardVariant){this.setAttribute('variant',value);}
 get headline(){return this.getAttribute('headline')??'';}set headline(value:string){this.setAttribute('headline',value);}
 get subhead(){return this.getAttribute('subhead')??'';}set subhead(value:string){this.setAttribute('subhead',value);}
 get actionsAlign():CardActionsAlign{return (['start','center','space-between'].includes(this.getAttribute('actions-align')??'')?this.getAttribute('actions-align'):'end') as CardActionsAlign;}set actionsAlign(value:CardActionsAlign){this.setAttribute('actions-align',value);}
 get clickable(){return this.flag('clickable');}set clickable(value:boolean){this.toggleAttribute('clickable',value);}
 get interactive(){return this.flag('interactive');}set interactive(value:boolean){this.toggleAttribute('interactive',value);}
 get promoteChildActions(){return this.flag('promote-child-actions');}set promoteChildActions(value:boolean){this.toggleAttribute('promote-child-actions',value);}
 get fullWidth(){return this.flag('full-width');}set fullWidth(value:boolean){this.toggleAttribute('full-width',value);}
 get disabled(){return this.flag('disabled');}set disabled(value:boolean){this.toggleAttribute('disabled',value);}
 override focus(options?:FocusOptions){this.handle?.focus(options);}
 destroy(){if(this.dead)return;this.dead=true;this.observer?.disconnect();this.paletteObserver?.disconnect();this.root?.unmount();this.append(...this.nodes);this.root=undefined;this.handle=null;}
}
export function defineMaterialFluidCard(name='mf-card'){if(typeof customElements==='undefined'||customElements.get(name))return;customElements.define(name,name==='mf-card'?MaterialFluidCardElement:class extends MaterialFluidCardElement{});}
declare global {interface HTMLElementTagNameMap {'mf-card':MaterialFluidCardElement;}}
