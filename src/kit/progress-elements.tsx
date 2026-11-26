import {createRoot,type Root} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {Progress,type ProgressHandle} from './progress';
import {MaterialFluidProvider} from './provider';
import {inheritedProviderTokens} from './provider-inheritance';
const ElementBase=(typeof HTMLElement==='undefined'?class{}:HTMLElement) as typeof HTMLElement;
/** Optional light-DOM adapter sharing the React renderer and native API. */
export class MaterialFluidProgressElement extends ElementBase {
 static observedAttributes=['variant','value','max','buffer','indeterminate','disabled','shape','thickness','size','show-label','show-stop-indicator','aria-label','theme','locale','dir','motion','color-preset','accent-seed'];
 private root?:Root;private handle:ProgressHandle|null=null;private queued=false;private completion=Promise.resolve();private observer?:MutationObserver;private outer:HTMLElement|null=null;
 get updateComplete(){return Promise.resolve().then(()=>this.completion);}
 get element(){return this.handle;}
 get value(){return this.handle?.getValue()??this.number('value',0);}
 set value(value:number){this.setAttribute('value',String(value));}
 get indeterminate(){return this.flag('indeterminate');}
 set indeterminate(value:boolean){this.toggleAttribute('indeterminate',value);}
 private flag(name:string){return this.hasAttribute(name)&&this.getAttribute(name)!=='false';}
 private number(name:string,fallback:number){const raw=this.getAttribute(name);return raw!==null&&Number.isFinite(Number(raw))?Number(raw):fallback;}
 connectedCallback(){this.root??=createRoot(this);this.schedule();}
 disconnectedCallback(){this.observer?.disconnect();this.outer=null;queueMicrotask(()=>{if(!this.isConnected){this.root?.unmount();this.root=undefined;this.handle=null;}});}
 attributeChangedCallback(){this.schedule();}
 private schedule(){if(this.queued||!this.root||!this.isConnected)return;this.queued=true;this.completion=new Promise(resolve=>queueMicrotask(()=>{this.queued=false;if(!this.root||!this.isConnected){resolve();return;}
 const outer=this.parentElement?.closest<HTMLElement>('.mf-root')??null;if(outer!==this.outer){this.observer?.disconnect();this.outer=outer;if(outer){this.observer=new MutationObserver(()=>this.schedule());this.observer.observe(outer,{attributes:true,attributeFilter:['style','data-theme','data-motion','dir','lang']});}}
 const ownPalette=['theme','color-preset','accent-seed'].some(name=>this.hasAttribute(name)),theme=this.getAttribute('theme')??outer?.dataset.theme,thickness=this.getAttribute('thickness');
 flushSync(()=>this.root!.render(<MaterialFluidProvider theme={theme==='dark'?'dark':theme==='light'?'light':'system'} locale={(this.getAttribute('locale')??outer?.lang)==='fa'?'fa':'en'} dir={(this.getAttribute('dir')??outer?.dir)==='rtl'?'rtl':'ltr'}  colorPreset={this.getAttribute('color-preset')==='neutral'?'neutral':undefined} accentSeed={this.getAttribute('accent-seed')??undefined} style={ownPalette?undefined:inheritedProviderTokens(outer)}><Progress ref={node=>{this.handle=node as ProgressHandle|null;}} variant={this.getAttribute('variant')==='circular'?'circular':'linear'} shape={this.getAttribute('shape')==='wavy'?'wavy':'flat'} thickness={thickness==='thick'?'thick':thickness==='thin'||thickness===null?'thin':this.number('thickness',4)} size={this.hasAttribute('size')?this.number('size',40):undefined} value={this.number('value',0)} max={this.number('max',100)} buffer={this.number('buffer',0)} indeterminate={this.indeterminate} disabled={this.flag('disabled')} showLabel={this.flag('show-label')} showStopIndicator={this.getAttribute('show-stop-indicator')!=='false'} ariaLabel={this.getAttribute('aria-label')??undefined}/></MaterialFluidProvider>));resolve();}));}
 destroy(){this.observer?.disconnect();this.root?.unmount();this.root=undefined;this.handle=null;}
}
export function defineMaterialFluidProgress(name='mf-progress'){if(typeof customElements==='undefined'||customElements.get(name))return;customElements.define(name,name==='mf-progress'?MaterialFluidProgressElement:class extends MaterialFluidProgressElement{});}
declare global {interface HTMLElementTagNameMap {'mf-progress':MaterialFluidProgressElement;}}
