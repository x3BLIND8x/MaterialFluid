import {createRoot,type Root} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {Badge,type BadgeHandle,type BadgeProps} from './badge';
import {MaterialFluidProvider} from './provider';
import {inheritedProviderTokens} from './provider-inheritance';
const ElementBase=(typeof HTMLElement==='undefined'?class{}:HTMLElement) as typeof HTMLElement;
export class MaterialFluidBadgeElement extends ElementBase {
 static observedAttributes=['label','variant','color','max','visible','position','placement','offset-x','offset-y','theme','locale','dir','color-preset','accent-seed'];
 private actions:((handle:BadgeHandle)=>void)[]=[];private root?:Root;private mount?:HTMLSpanElement;private handle:BadgeHandle|null=null;private initial='';private queued=false;private completion=Promise.resolve();private observer?:MutationObserver;private outer:HTMLElement|null=null;private contentObserver?:MutationObserver;
 get updateComplete(){return Promise.resolve().then(()=>this.completion);}
 get element(){return this.handle;}
 get label(){return this.getAttribute('label')??this.initial;}
 set label(value:string|number){this.setAttribute('label',String(value));}
 get visible(){return this.handle?.isVisible()??this.getAttribute('visible')!=='false';}
 set visible(value:boolean){if(this.getAttribute('visible')===String(value)){this.actions.push(handle=>handle.toggle(value));this.schedule();}else this.setAttribute('visible',String(value));}
 connectedCallback(){if(!this.mount){this.initial=this.textContent??'';this.textContent='';this.mount=this.ownerDocument.createElement('span');this.append(this.mount);}this.root??=createRoot(this.mount);this.contentObserver?.disconnect();this.contentObserver=new MutationObserver(records=>{if(records.some(record=>record.target===this||!this.mount?.contains(record.target))){this.contentObserver?.disconnect();const nodes=Array.from(this.childNodes).filter(node=>node!==this.mount);this.initial=nodes.map(node=>node.textContent??'').join('').trim();for(const node of nodes)node.remove();if(this.mount&&!this.contains(this.mount))this.append(this.mount);this.contentObserver?.observe(this,{childList:true,subtree:true,characterData:true});this.schedule();}});this.contentObserver.observe(this,{childList:true,subtree:true,characterData:true});this.schedule();}
 disconnectedCallback(){this.contentObserver?.disconnect();this.observer?.disconnect();this.outer=null;queueMicrotask(()=>{if(!this.isConnected){this.root?.unmount();this.root=undefined;this.handle=null;}});}
 attributeChangedCallback(name:string,_old:string|null,value:string|null){if(this.root){if(name==='label')this.actions.push(handle=>handle.setLabel(value??this.initial));if(name==='max'&&value!==null)this.actions.push(handle=>handle.setMax(Number(value)));if(name==='visible')this.actions.push(handle=>handle.toggle(value!=='false'));}this.schedule();}
 private schedule(){if(this.queued||!this.root||!this.isConnected)return;this.queued=true;this.completion=new Promise(resolve=>queueMicrotask(()=>{this.queued=false;if(!this.root||!this.isConnected){resolve();return;}
 const outer=this.parentElement?.closest<HTMLElement>('.mf-root')??null;if(outer!==this.outer){this.observer?.disconnect();this.outer=outer;if(outer){this.observer=new MutationObserver(()=>this.schedule());this.observer.observe(outer,{attributes:true,attributeFilter:['style','data-theme','dir','lang']});}}
 const ownPalette=['theme','color-preset','accent-seed'].some(name=>this.hasAttribute(name)),theme=this.getAttribute('theme')??outer?.dataset.theme,max=this.getAttribute('max');
 flushSync(()=>this.root!.render(<MaterialFluidProvider theme={theme==='dark'?'dark':theme==='light'?'light':'system'} locale={(this.getAttribute('locale')??outer?.lang)==='fa'?'fa':'en'} dir={(this.getAttribute('dir')??outer?.dir)==='rtl'?'rtl':'ltr'} colorPreset={this.getAttribute('color-preset')==='neutral'?'neutral':undefined} accentSeed={this.getAttribute('accent-seed')??undefined} style={ownPalette?undefined:inheritedProviderTokens(outer)}><Badge position={(this.getAttribute('position')??'top-end') as BadgeProps['position']} placement={(this.getAttribute('placement')??'inside') as BadgeProps['placement']} offset={{x:Number(this.getAttribute('offset-x')??0),y:Number(this.getAttribute('offset-y')??0)}} ref={node=>{this.handle=node as BadgeHandle|null;}} label={this.label} variant={this.getAttribute('variant')==='small'?'small':'large'} color={(this.getAttribute('color')??'error') as BadgeProps['color']} max={max!==null&&Number.isFinite(Number(max))?Number(max):undefined} visible={this.getAttribute('visible')!=='false'}/></MaterialFluidProvider>));const actions=this.actions.splice(0);if(this.handle&&actions.length)flushSync(()=>{for(const action of actions)action(this.handle!);});resolve();}));}
 show(){this.visible=true;return this;}hide(){this.visible=false;return this;}toggle(value?:boolean){this.visible=value??!this.visible;return this;}
 setLabel(value:string|number){this.label=value;return this;}getLabel(){return this.handle?.getLabel()??'';}
 setContent(value:string|number){return this.setLabel(value);}getContent(){return this.getLabel();}
 setMax(value:number){this.setAttribute('max',String(value));return this;}
 destroy(){this.contentObserver?.disconnect();this.observer?.disconnect();this.root?.unmount();this.root=undefined;this.handle=null;}
}
export function defineMaterialFluidBadge(name='mf-badge'){if(typeof customElements==='undefined'||customElements.get(name))return;customElements.define(name,name==='mf-badge'?MaterialFluidBadgeElement:class extends MaterialFluidBadgeElement{});}
declare global {interface HTMLElementTagNameMap {'mf-badge':MaterialFluidBadgeElement;}}
