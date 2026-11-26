import {createRoot,type Root} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {List,type ListHandle,type ListItemData,type ListSelectEvent,type ListVariant,type ListSelectionMode,type ListSlot} from './list';
import {listDataEntry,listEntryId} from './list-state';
import {MaterialFluidProvider} from './provider';
import {inheritedProviderTokens} from './provider-inheritance';
const ElementBase=(typeof HTMLElement==='undefined'?class{}:HTMLElement) as typeof HTMLElement;
const fields=['value','headline','overline','supporting-text','leading-icon','leading-avatar','leading-image','leading-video','trailing-icon','trailing-text','kind','inset','lines','disabled','selected'];
function valuesOf(value:unknown):string[]{return value===null||value===undefined||value===''?[]:Array.isArray(value)?value.map(String):[String(value)];}
function sameValues(first:readonly string[],second:readonly string[]){return JSON.stringify(first)===JSON.stringify(second);}
export class MaterialFluidListItemElement extends ElementBase {
 static observedAttributes=fields;
 attributeChangedCallback(){if(this.parentElement instanceof MaterialFluidListElement)void this.parentElement.refresh();}
 connectedCallback(){this.hidden=true;}
 get value(){return this.getAttribute('value')??this.headline;}set value(value:string){this.setAttribute('value',value);}
 get headline(){return this.getAttribute('headline')??this.textContent?.trim()??'';}set headline(value:string){this.setAttribute('headline',value);}
 get supportingText(){return this.getAttribute('supporting-text')??'';}set supportingText(value:string){this.setAttribute('supporting-text',value);}
 get overline(){return this.getAttribute('overline')??'';}set overline(value:string){this.setAttribute('overline',value);}
 get selected(){return this.hasAttribute('selected');}set selected(value:boolean){this.toggleAttribute('selected',value);}
 get disabled(){return this.hasAttribute('disabled');}set disabled(value:boolean){this.toggleAttribute('disabled',value);}
 get kind(){return this.getAttribute('kind')??'item';}set kind(value:string){this.setAttribute('kind',value);}
 get inset(){return this.hasAttribute('inset');}set inset(value:boolean){this.toggleAttribute('inset',value);}
 get lines(){return Number(this.getAttribute('lines'))||undefined;}set lines(value:number|undefined){if(value===undefined)this.removeAttribute('lines');else this.setAttribute('lines',String(value));}
 get leadingIcon(){return this.getAttribute('leading-icon')??'';}set leadingIcon(value:string){this.setAttribute('leading-icon',value);}
 get leadingAvatar(){return this.getAttribute('leading-avatar')??'';}set leadingAvatar(value:string){this.setAttribute('leading-avatar',value);}
 get leadingImage(){return this.getAttribute('leading-image')??'';}set leadingImage(value:string){this.setAttribute('leading-image',value);}
 get trailingIcon(){return this.getAttribute('trailing-icon')??'';}set trailingIcon(value:string){this.setAttribute('trailing-icon',value);}
 get trailingText(){return this.getAttribute('trailing-text')??'';}set trailingText(value:string){this.setAttribute('trailing-text',value);}
}
interface Activation {value:string;before:string[];reported:boolean;}
export class MaterialFluidListElement extends ElementBase {
 static observedAttributes=['variant','selection','value','disabled','aria-label','theme','locale','motion','dir','color-preset','accent-seed'];
 private root?:Root;private mount?:HTMLDivElement;private handle:ListHandle|null=null;private configs:readonly ListItemData[]|undefined;private observer?:MutationObserver;private paletteObserver?:MutationObserver;private paletteSource:HTMLElement|null=null;
 private queued=false;private dead=false;private dirty=false;private quiet=false;private chosen:string[]=[];private lastValues:string[]=[];private activation:Activation|null=null;private completion=Promise.resolve();
 private stopControlEvent=(event:Event)=>event.stopPropagation();
 get updateComplete(){return Promise.resolve().then(()=>this.completion);}
 connectedCallback(){if(this.dead)return;this.mount??=this.ownerDocument.createElement('div');this.mount.dataset.mfListMount='';this.append(this.mount);this.root??=createRoot(this.mount);this.mount.addEventListener('change',this.stopControlEvent);this.mount.addEventListener('input',this.stopControlEvent);this.observer?.disconnect();this.observer=new MutationObserver(records=>{if(records.some(record=>record.target===this&&record.type==='childList'||!this.mount?.contains(record.target)&&record.target!==this))this.schedule();});this.observer.observe(this,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:fields});this.schedule();}
 disconnectedCallback(){if(this.handle){const live=this.readValues();if(!sameValues(live,this.lastValues))this.dirty=true;this.chosen=live;}this.observer?.disconnect();this.paletteObserver?.disconnect();this.paletteSource=null;this.activation=null;queueMicrotask(()=>{if(!this.isConnected){this.root?.unmount();this.root=undefined;this.handle=null;}});}
 attributeChangedCallback(){this.schedule();}
 private readSlot(child:Element,position:'leading'|'trailing'):ListSlot|undefined {const icon=child.getAttribute(`${position}-icon`);if(icon!==null)return {type:'icon',content:icon};if(position==='trailing'){const text=child.getAttribute('trailing-text');return text===null?undefined:{type:'text',content:text};}for(const type of ['avatar','image','video'] as const){const value=child.getAttribute(`leading-${type}`);if(value!==null)return {type,content:value};}return undefined;}
 private readItems():ListItemData[]{if(this.configs)return [...this.configs];const tag=`${this.localName}-item`,seen=new Set<string>(),items:ListItemData[]=[];for(const child of Array.from(this.children)){if(child.localName!==tag)continue;const headline=child.getAttribute('headline')??child.textContent?.trim()??'',kind=child.getAttribute('kind');if(kind==='divider'||kind==='subheader'){items.push({kind,headline,inset:child.hasAttribute('inset')});continue;}const id=child.getAttribute('value')??headline;if(seen.has(id))continue;seen.add(id);const lines=Number(child.getAttribute('lines'));items.push({id,headline,supportingText:child.getAttribute('supporting-text')??undefined,overline:child.getAttribute('overline')??undefined,lines:lines===1||lines===2||lines===3?lines:undefined,leading:this.readSlot(child,'leading'),trailing:this.readSlot(child,'trailing'),disabled:child.hasAttribute('disabled'),selected:child.hasAttribute('selected')});}return items;}
 private normalizeValues(values:readonly string[]){return this.selection==='none'?[]:this.selection==='single'?values.slice(0,1):[...values];}
 private defaults(items:readonly ListItemData[]){const selected=items.flatMap((item,index)=>listDataEntry(item)&&item.selected?[listEntryId(item,index)]:[]),value=this.getAttribute('value');return this.normalizeValues(value===null?selected:this.selection==='multiple'?[...selected,...valuesOf(value)]:valuesOf(value));}
 private readValues(){const handle=this.handle;return handle?handle.getSelectedItems().map(item=>String(item.id??handle.getAllItems().indexOf(item))):[...this.chosen];}
 private dispatch(type:'activate'|'change',detail:unknown){this.dispatchEvent(new CustomEvent(type,{detail,bubbles:true,composed:true}));}
 private selected=(event:ListSelectEvent<ListItemData,ListHandle>)=>{if(this.quiet)return;const activation:Activation={value:event.value,before:this.readValues(),reported:false};this.activation=activation;queueMicrotask(()=>queueMicrotask(()=>{if(activation.reported||this.dead||this.quiet||!this.isConnected)return;activation.reported=true;if(this.activation===activation)this.activation=null;this.dispatch('activate',{value:activation.value});const values=this.readValues();this.chosen=values;this.dirty=true;if(!sameValues(activation.before,values))this.dispatch('change',{value:values[0]??null,values});this.lastValues=values;}));};
 private changed=()=>{if(this.quiet||this.dead)return;const activation=this.activation,before=activation?.before??this.lastValues;this.activation=null;this.chosen=this.readValues();this.dirty=true;if(activation&&!activation.reported){activation.reported=true;this.dispatch('activate',{value:activation.value});}const values=this.readValues();this.chosen=values;if(!sameValues(before,values))this.dispatch('change',{value:values[0]??null,values});this.lastValues=values;};
 private schedule(){if(!this.root||!this.isConnected||this.queued||this.dead)return;this.queued=true;this.completion=new Promise(resolve=>queueMicrotask(()=>{this.queued=false;if(this.root&&this.isConnected&&!this.dead){
 if(this.handle){const live=this.readValues();if(!sameValues(live,this.lastValues)){this.dirty=true;this.chosen=live;}}
 const declared=this.readItems(),selected=this.dirty?this.normalizeValues(this.chosen):this.defaults(declared),items=declared.map(item=>({...item,selected:undefined,disabled:this.disabled||item.disabled}));
 const outer=this.parentElement?.closest<HTMLElement>('.mf-root')??null,theme=this.getAttribute('theme')??outer?.dataset.theme,ownPalette=['theme','color-preset','accent-seed'].some(name=>this.hasAttribute(name));if(outer!==this.paletteSource){this.paletteObserver?.disconnect();this.paletteSource=outer;if(outer){this.paletteObserver=new MutationObserver(()=>this.schedule());this.paletteObserver.observe(outer,{attributes:true,attributeFilter:['style','data-theme','data-motion','lang','dir']});}}
 this.quiet=true;try{flushSync(()=>this.root!.render(<MaterialFluidProvider theme={theme==='dark'?'dark':theme==='light'?'light':'system'} locale={(this.getAttribute('locale')??outer?.lang)==='fa'?'fa':'en'} dir={this.getAttribute('dir')==='rtl'?'rtl':this.getAttribute('dir')==='ltr'?'ltr':this.hasAttribute('locale')?undefined:outer?.dir==='rtl'?'rtl':undefined}  colorPreset={(this.getAttribute('color-preset')??outer?.dataset.colorPreset)==='standard'?'standard':'neutral'} accentSeed={this.getAttribute('accent-seed')??undefined} style={ownPalette?undefined:inheritedProviderTokens(outer)}>
 <List ref={element=>{this.handle=element as ListHandle|null;}} items={items} variant={this.variant} selection={this.selection} initialSelection={selected} ariaLabel={this.getAttribute('aria-label')??undefined} on={{select:this.selected}} onSelectionChange={this.changed}/>
 </MaterialFluidProvider>));this.handle?.setSelection(selected);this.chosen=this.readValues();this.lastValues=this.chosen;}finally{this.quiet=false;}
 }resolve();}));}
 get element(){return this.handle;}
 get items(){return this.configs??this.readItems();}set items(value:readonly ListItemData[]){if(!Array.isArray(value))throw new TypeError('List items must be an array.');const ids=new Set<string>();for(const [index,item]of value.entries())if(listDataEntry(item)){const id=listEntryId(item,index);if(ids.has(id))throw new Error(`Duplicate list item ID: ${id}`);ids.add(id);}this.configs=[...value];this.schedule();}
 get variant():ListVariant{return this.getAttribute('variant')==='segmented'?'segmented':'standard';}set variant(value:ListVariant){this.setAttribute('variant',value);}
 get selection():ListSelectionMode {const value=this.getAttribute('selection');return value==='none'?'none':value==='multiple'||value==='multi'?'multiple':'single';}set selection(value:ListSelectionMode){this.setAttribute('selection',value);}
 get disabled(){return this.hasAttribute('disabled');}set disabled(value:boolean){this.toggleAttribute('disabled',value);}
 get value():string|null{return this.readValues()[0]??null;}set value(value:string|number|null){this.setValues(valuesOf(value));}
 get values():string[]{return this.readValues();}set values(value:readonly(string|number)[]){this.setValues(valuesOf(value));}
 // Pending item updates commit controls and selection together; never drive old controlled artwork.
 private setValues(values:string[]){this.dirty=true;this.chosen=this.normalizeValues(values);if(this.handle&&!this.queued){this.quiet=true;try{this.handle.setSelection(this.chosen);this.chosen=this.readValues();this.lastValues=this.chosen;}finally{this.quiet=false;}}}
 async refresh(){this.schedule();await this.updateComplete;return this;}
 override focus(options?:FocusOptions){const target=this.handle?.querySelector<HTMLElement>('[data-list-primary]:not(:disabled)');target?.focus(options);}
 destroy(){if(this.dead)return;this.dead=true;this.observer?.disconnect();this.paletteObserver?.disconnect();this.activation=null;this.mount?.removeEventListener('change',this.stopControlEvent);this.mount?.removeEventListener('input',this.stopControlEvent);this.root?.unmount();this.root=undefined;this.handle=null;}
}
export function defineMaterialFluidList(name='mf-list'){if(typeof customElements==='undefined')return;const itemName=`${name}-item`;if(!customElements.get(itemName))customElements.define(itemName,itemName==='mf-list-item'?MaterialFluidListItemElement:class extends MaterialFluidListItemElement{});if(!customElements.get(name))customElements.define(name,name==='mf-list'?MaterialFluidListElement:class extends MaterialFluidListElement{});}
declare global {interface HTMLElementTagNameMap {'mf-list':MaterialFluidListElement;'mf-list-item':MaterialFluidListItemElement;}}
