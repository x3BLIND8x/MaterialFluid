import {createRoot,type Root} from 'react-dom/client';import {flushSync} from 'react-dom';
import {LoadingIndicator,type LoadingIndicatorHandle} from './loading-indicator';import {loadingSize,loadingValue} from './loading-indicator-state';
import {MaterialFluidProvider} from './provider';import {inheritedProviderTokens} from './provider-inheritance';
const ElementBase=(typeof HTMLElement==='undefined'?class{}:HTMLElement) as typeof HTMLElement;
export class MaterialFluidLoadingIndicatorElement extends ElementBase {
 static observedAttributes=['size','contained','value','aria-label','theme','locale','dir','motion','color-preset','accent-seed'];
 private root?:Root;private handle:LoadingIndicatorHandle|null=null;private queued=false;private completion=Promise.resolve();private observer?:MutationObserver;private outer:HTMLElement|null=null;private actions:((handle:LoadingIndicatorHandle)=>void)[]=[];
 get updateComplete(){return Promise.resolve().then(()=>this.completion);}get element(){return this.handle;}get canvas(){return this.handle?.canvas??null;}
 get value(){return this.handle?this.handle.getValue():loadingValue(this.hasAttribute('value')?Number(this.getAttribute('value')):null);}set value(value:number|null){if(value===null)this.removeAttribute('value');else this.setAttribute('value',String(value));}
 get size(){return this.handle?.getSize()??loadingSize(this.hasAttribute('size')?Number(this.getAttribute('size')):undefined);}set size(value:number){this.setAttribute('size',String(value));}
 connectedCallback(){this.classList.add('mf-loading-indicator-host');this.root??=createRoot(this);this.schedule();}attributeChangedCallback(){this.schedule();}
 disconnectedCallback(){this.observer?.disconnect();this.outer=null;queueMicrotask(()=>{if(!this.isConnected){this.root?.unmount();this.root=undefined;this.handle=null;}});}
 start(){this.actions.push(handle=>handle.start());this.schedule();return this;}stop(){this.actions.push(handle=>handle.stop());this.schedule();return this;}
 private schedule(){if(this.queued||!this.root||!this.isConnected)return;this.queued=true;this.completion=new Promise(resolve=>queueMicrotask(()=>{this.queued=false;if(!this.root||!this.isConnected){resolve();return;}
 const outer=this.parentElement?.closest<HTMLElement>('.mf-root')??null;if(outer!==this.outer){this.observer?.disconnect();this.outer=outer;if(outer){this.observer=new MutationObserver(()=>this.schedule());this.observer.observe(outer,{attributes:true,attributeFilter:['style','data-theme','data-motion','dir','lang']});}}
 const theme=this.getAttribute('theme')??outer?.dataset.theme,ownPalette=['theme','color-preset','accent-seed'].some(name=>this.hasAttribute(name)),rawSize=this.getAttribute('size'),rawValue=this.getAttribute('value');
 flushSync(()=>this.root!.render(<MaterialFluidProvider theme={theme==='dark'?'dark':theme==='light'?'light':'system'} locale={(this.getAttribute('locale')??outer?.lang)==='fa'?'fa':'en'} dir={(this.getAttribute('dir')??outer?.dir)==='rtl'?'rtl':'ltr'}  colorPreset={this.getAttribute('color-preset')==='neutral'?'neutral':undefined} accentSeed={this.getAttribute('accent-seed')??undefined} style={ownPalette?undefined:inheritedProviderTokens(outer)}><LoadingIndicator ref={node=>{this.handle=node as LoadingIndicatorHandle|null;}} size={rawSize===null?undefined:Number(rawSize)} contained={this.hasAttribute('contained')&&this.getAttribute('contained')!=='false'} value={rawValue===null?null:Number(rawValue)} ariaLabel={this.getAttribute('aria-label')??undefined}/></MaterialFluidProvider>));
 const actions=this.actions.splice(0);if(this.handle&&actions.length)flushSync(()=>{for(const action of actions)action(this.handle!);});resolve();}));}
 destroy(){this.observer?.disconnect();this.root?.unmount();this.root=undefined;this.handle=null;this.actions=[];}
}
export function defineMaterialFluidLoadingIndicator(name='mf-loading-indicator'){if(typeof customElements==='undefined'||customElements.get(name))return;customElements.define(name,name==='mf-loading-indicator'?MaterialFluidLoadingIndicatorElement:class extends MaterialFluidLoadingIndicatorElement{});}
declare global {interface HTMLElementTagNameMap {'mf-loading-indicator':MaterialFluidLoadingIndicatorElement;}}
