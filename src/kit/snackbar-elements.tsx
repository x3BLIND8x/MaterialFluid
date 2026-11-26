import {createRoot,type Root} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {Snackbar,type SnackbarHandle,type SnackbarDuration,type SnackbarPosition} from './snackbar';
import {MaterialFluidProvider} from './provider';
import {inheritedProviderTokens} from './provider-inheritance';

const ElementBase=(typeof HTMLElement==='undefined'?class{}:HTMLElement) as typeof HTMLElement;
function durationOf(value:string|null):SnackbarDuration|undefined {if(value===null||value==='')return undefined;const number=Number(value);return Number.isFinite(number)?number:value as SnackbarDuration;}
/** Optional Web Component adapter, using the same shared Snackbar and queue as React. */
export class MaterialFluidSnackbarElement extends ElementBase {
 static observedAttributes=['message','action','dismissible','close-label','duration','position','queue-behavior','focus-shortcut','open','theme','locale','dir','motion','color-preset','accent-seed'];
 private root?:Root;private handle:SnackbarHandle|null=null;private queued=false;private completion=Promise.resolve();private observer?:MutationObserver;private contentObserver?:MutationObserver;private mount?:HTMLSpanElement;private content?:HTMLSpanElement;private durationDirty=false;private outer:HTMLElement|null=null;private fallback='';private requested=false;private reflecting=false;private visibilityDirty=false;
 get updateComplete(){return Promise.resolve().then(()=>this.completion);}
 get element(){return this.handle?.element??null;}
 get open(){return this.visibilityDirty?this.requested:this.handle?this.handle.state!=='hidden':this.requested;}set open(value:boolean){if(value)this.show();else this.hide();}
 get message(){return this.getAttribute('message')??this.fallback;}set message(value:string){this.setAttribute('message',value);}
 connectedCallback(){this.style.display='contents';if(!this.content){this.content=document.createElement('span');this.content.hidden=true;this.content.append(...this.childNodes);this.mount=document.createElement('span');this.mount.style.display='contents';this.append(this.content,this.mount);}this.readContent();this.root??=createRoot(this.mount!);this.contentObserver=new MutationObserver(records=>{if(records.every(record=>this.mount!.contains(record.target)))return;this.readContent();});this.contentObserver.observe(this,{childList:true,characterData:true,subtree:true});this.requested=this.hasAttribute('open');this.visibilityDirty=true;this.schedule();}
 disconnectedCallback(){this.observer?.disconnect();this.contentObserver?.disconnect();this.outer=null;queueMicrotask(()=>{if(!this.isConnected){this.root?.unmount();this.root=undefined;this.handle=null;}});}
 private readContent(){if(!this.content||!this.mount)return;const unmanaged=[...this.childNodes].filter(node=>node!==this.content&&node!==this.mount);if(!this.contains(this.content))this.content.replaceChildren(...unmanaged);else if(unmanaged.length)this.content.append(...unmanaged);if(this.content.parentNode!==this)this.append(this.content);if(this.mount.parentNode!==this)this.append(this.mount);const value=(this.content.textContent??'').trim();if(value!==this.fallback){this.fallback=value;if(!this.hasAttribute('message'))this.schedule();}}
 attributeChangedCallback(name:string){if(name==='open'&&!this.reflecting){this.requested=this.hasAttribute('open');this.visibilityDirty=true;}if(name==='duration'&&this.handle)this.durationDirty=true;this.schedule();}
 show(){this.requested=true;this.visibilityDirty=true;this.reflect();this.schedule();return this;}
 hide(){this.requested=false;this.visibilityDirty=true;this.reflect();this.schedule();return this;}
 private reflect(){this.reflecting=true;this.toggleAttribute('open',this.requested);this.reflecting=false;}
 private emit(name:string,detail:unknown=null){this.dispatchEvent(new CustomEvent(name,{detail,bubbles:true,composed:true}));}
 private schedule(){if(this.queued||!this.root||!this.isConnected)return;this.queued=true;this.completion=new Promise(resolve=>queueMicrotask(()=>{
  this.queued=false;if(!this.root||!this.isConnected){resolve();return;}
  const outer=this.parentElement?.closest<HTMLElement>('.mf-root')??null;
  if(outer!==this.outer){this.observer?.disconnect();this.outer=outer;if(outer){this.observer=new MutationObserver(()=>this.schedule());this.observer.observe(outer,{attributes:true,attributeFilter:['style','data-theme','data-motion','dir','lang']});}}
  const theme=this.getAttribute('theme')??outer?.dataset.theme,ownPalette=['theme','color-preset','accent-seed'].some(name=>this.hasAttribute(name));
  const label=this.message,shortcut=this.getAttribute('focus-shortcut');
  flushSync(()=>this.root!.render(<MaterialFluidProvider theme={theme==='dark'?'dark':theme==='light'?'light':'system'} locale={(this.getAttribute('locale')??outer?.lang)==='fa'?'fa':'en'} dir={(this.getAttribute('dir')??outer?.dir)==='rtl'?'rtl':'ltr'}  colorPreset={this.getAttribute('color-preset')==='neutral'?'neutral':undefined} accentSeed={this.getAttribute('accent-seed')??undefined} style={{...(!ownPalette?inheritedProviderTokens(outer):{}),display:'contents',minHeight:0,background:'transparent'}}>
   <Snackbar ref={node=>{this.handle=node as SnackbarHandle|null;}} message={label||' '} action={this.getAttribute('action')??undefined} dismissible={this.hasAttribute('dismissible')&&this.getAttribute('dismissible')!=='false'} closeLabel={this.getAttribute('close-label')??undefined} duration={durationOf(this.getAttribute('duration'))} position={(this.getAttribute('position')??'center') as SnackbarPosition} queueBehavior={this.getAttribute('queue-behavior')==='replace'?'replace':'queue'} focusShortcut={shortcut===null?undefined:shortcut} layer="top" onOpen={()=>this.emit('open')} onAction={()=>this.emit('action')} onFocus={()=>this.emit('focus')} onClose={event=>{this.requested=false;this.reflect();this.emit('close',{reason:event.reason});}}/>
  </MaterialFluidProvider>));
  if(this.handle)flushSync(()=>{if(!label)this.handle!.setMessage('');if(this.durationDirty){this.durationDirty=false;this.handle!.setDuration(durationOf(this.getAttribute('duration'))??'short');}if(this.visibilityDirty){this.visibilityDirty=false;if(this.requested)this.handle!.show();else this.handle!.hide();}});
  resolve();
 }));}
 destroy(){this.observer?.disconnect();this.contentObserver?.disconnect();this.handle?.destroy();this.root?.unmount();this.root=undefined;this.handle=null;this.requested=false;this.reflect();}
}
export function defineMaterialFluidSnackbar(name='mf-snackbar'){if(typeof customElements==='undefined'||customElements.get(name))return;customElements.define(name,name==='mf-snackbar'?MaterialFluidSnackbarElement:class extends MaterialFluidSnackbarElement{});}
declare global {interface HTMLElementTagNameMap {'mf-snackbar':MaterialFluidSnackbarElement;}}
