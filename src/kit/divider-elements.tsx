import {createRoot,type Root} from 'react-dom/client';import {flushSync} from 'react-dom';
import {Divider,resolveDivider,type DividerHandle,type DividerOrientation,type DividerVariant} from './divider';
import {MaterialFluidProvider} from './provider';import {inheritedProviderTokens} from './provider-inheritance';
const ElementBase=(typeof HTMLElement==='undefined'?class{}:HTMLElement) as typeof HTMLElement;
export class MaterialFluidDividerElement extends ElementBase {
 static observedAttributes=['orientation','variant','inset-start','inset-end','thickness','color','decorative','aria-label','theme','locale','motion','dir','color-preset','accent-seed'];
 private root?:Root;private mount?:HTMLDivElement;private handle:DividerHandle|null=null;private observer?:MutationObserver;private paletteSource:HTMLElement|null=null;private queued=false;private dead=false;private completion=Promise.resolve();
 get updateComplete(){return Promise.resolve().then(()=>this.completion);}
 connectedCallback(){if(this.dead)return;this.classList.add('mf-divider-host');this.mount??=this.ownerDocument.createElement('div');this.mount.style.cssText='width:100%;height:100%';this.append(this.mount);this.root??=createRoot(this.mount);this.schedule();}
 disconnectedCallback(){this.observer?.disconnect();this.paletteSource=null;queueMicrotask(()=>{if(!this.isConnected){this.root?.unmount();this.root=undefined;this.handle=null;}});}
 attributeChangedCallback(){this.schedule();}
 private number(name:string){const value=this.getAttribute(name);return value!==null&&Number.isFinite(Number(value))?Number(value):undefined;}
 private schedule(){if(this.queued||this.dead||!this.root||!this.isConnected)return;this.queued=true;this.completion=new Promise(resolve=>queueMicrotask(()=>{this.queued=false;if(!this.root||this.dead||!this.isConnected){resolve();return;}const config={orientation:this.orientation,variant:this.variant,insetStart:this.number('inset-start'),insetEnd:this.number('inset-end'),thickness:this.number('thickness'),color:this.getAttribute('color')??undefined},resolved=resolveDivider(config);this.dataset.orientation=config.orientation;this.style.setProperty('--mf-divider-host-thickness',`${resolved.thickness}px`);
 const outer=this.parentElement?.closest<HTMLElement>('.mf-root')??null,theme=this.getAttribute('theme')??outer?.dataset.theme,ownPalette=['theme','color-preset','accent-seed'].some(name=>this.hasAttribute(name));if(outer!==this.paletteSource){this.observer?.disconnect();this.paletteSource=outer;if(outer){this.observer=new MutationObserver(()=>this.schedule());this.observer.observe(outer,{attributes:true,attributeFilter:['style','data-theme','data-motion','dir','lang']});}}
 flushSync(()=>this.root!.render(<MaterialFluidProvider theme={theme==='dark'?'dark':theme==='light'?'light':'system'} locale={(this.getAttribute('locale')??outer?.lang)==='fa'?'fa':'en'} dir={this.getAttribute('dir')==='rtl'?'rtl':this.getAttribute('dir')==='ltr'?'ltr':outer?.dir==='rtl'?'rtl':undefined}  colorPreset={(this.getAttribute('color-preset')??outer?.dataset.colorPreset)==='standard'?'standard':'neutral'} accentSeed={this.getAttribute('accent-seed')??undefined} style={{height:'100%',width:'100%',...(ownPalette?{}:inheritedProviderTokens(outer))}}><Divider {...config} decorative={this.decorative} aria-label={this.getAttribute('aria-label')??undefined} ref={node=>{this.handle=node as DividerHandle|null;}}/></MaterialFluidProvider>));resolve();}));}
 get element(){return this.handle;}
 get orientation():DividerOrientation{return this.getAttribute('orientation')==='vertical'?'vertical':'horizontal';}set orientation(value:DividerOrientation){this.setAttribute('orientation',value);}
 get variant():DividerVariant{const value=this.getAttribute('variant');return value==='inset'||value==='middle-inset'?value:'full-width';}set variant(value:DividerVariant){this.setAttribute('variant',value);}
 get insetStart(){return this.number('inset-start');}set insetStart(value:number|undefined){if(value===undefined)this.removeAttribute('inset-start');else this.setAttribute('inset-start',String(value));}
 get insetEnd(){return this.number('inset-end');}set insetEnd(value:number|undefined){if(value===undefined)this.removeAttribute('inset-end');else this.setAttribute('inset-end',String(value));}
 get thickness(){return this.number('thickness')??1;}set thickness(value:number){this.setAttribute('thickness',String(value));}
 get color(){return this.getAttribute('color')??'';}set color(value:string){if(value)this.setAttribute('color',value);else this.removeAttribute('color');}
 get decorative(){return this.hasAttribute('decorative')&&this.getAttribute('decorative')!=='false';}set decorative(value:boolean){this.toggleAttribute('decorative',value);}
 async refresh(){this.schedule();await this.updateComplete;return this;}
 destroy(){if(this.dead)return;this.dead=true;this.observer?.disconnect();this.root?.unmount();this.root=undefined;this.handle=null;}
}
export function defineMaterialFluidDivider(name='mf-divider'){if(typeof customElements==='undefined'||customElements.get(name))return;customElements.define(name,name==='mf-divider'?MaterialFluidDividerElement:class extends MaterialFluidDividerElement{});}
declare global {interface HTMLElementTagNameMap {'mf-divider':MaterialFluidDividerElement;}}
