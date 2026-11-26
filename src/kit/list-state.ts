export type ListVariant='standard'|'segmented';
export type ListSelectionMode='none'|'single'|'multiple';
export interface ListEntryIdentity {id?:string|number;kind?:'item'|'divider'|'subheader';selected?:boolean;disabled?:boolean;}
export interface ListStateOptions {selection?:ListSelectionMode|'multi';trackSelection?:boolean;multiSelect?:boolean;initialSelection?:readonly (string|number)[];}
export interface ListSnapshot {readonly revision:number;readonly selected:readonly string[];}
export function listEntryId(item:ListEntryIdentity,index:number){return String(item.id??index);}
export function listDataEntry(item:ListEntryIdentity|null|undefined):item is ListEntryIdentity{return !!item&&(!item.kind||item.kind==='item');}
export function listSelectionMode(options:ListStateOptions={}):ListSelectionMode {return options.selection==='none'||options.trackSelection===false?'none':options.selection==='multiple'||options.selection==='multi'||options.selection===undefined&&options.multiSelect?'multiple':'single';}
function validate<T extends ListEntryIdentity>(items:readonly T[]){if(!Array.isArray(items))throw new TypeError('List items must be an array.');const indexById=new Map<string,T>();for(const [index,item]of items.entries())if(!item.kind||item.kind==='item'){const id=listEntryId(item,index);if(indexById.has(id))throw new Error(`Duplicate list item ID: ${id}`);indexById.set(id,item);}return indexById;}
/** Shared selection source of truth. Ordinary single mode limits user activation,
 * while explicit programmatic sets may contain several IDs, as in the source API. */
export class ListModel<T extends ListEntryIdentity> {
 private items:T[];private indexById:Map<string,T>;private mode:ListSelectionMode;private selected=new Set<string>();private dead=false;private observers=new Set<()=>void>();private snapshot:ListSnapshot=Object.freeze({revision:0,selected:Object.freeze([])});
 constructor(items:readonly T[]=[],options:ListStateOptions={}){this.indexById=validate(items);this.items=[...items];this.mode=listSelectionMode(options);if(this.mode!=='none'){for(const id of options.initialSelection??[])if(this.has(id))this.selected.add(String(id));for(const [index,item]of this.items.entries())if(listDataEntry(item)&&item.selected)this.selected.add(listEntryId(item,index));}this.snapshot=Object.freeze({revision:0,selected:Object.freeze([...this.selected])});}
 subscribe=(callback:()=>void)=>{if(!this.dead)this.observers.add(callback);return()=>{this.observers.delete(callback);};};
 getSnapshot=()=>this.snapshot;
 getMode(){return this.mode;}
 getAllItems(){return this.items;}
 getVisibleItems(){return this.items;}
 getSelectedItemIds(){return [...this.selected];}
 getSelectedItems(){return this.items.filter((item,index)=>listDataEntry(item)&&this.selected.has(listEntryId(item,index)));}
 isItemSelected(id:string|number){return this.selected.has(String(id));}
 has(id:string|number){return this.indexById.has(String(id));}
 item(id:string|number){return this.indexById.get(String(id));}
 private publish(force=false){if(this.dead)return;const next=[...this.selected],previous=this.snapshot.selected;if(!force&&next.length===previous.length&&next.every((id,index)=>id===previous[index]))return;this.snapshot=Object.freeze({revision:this.snapshot.revision+1,selected:Object.freeze(next)});for(const callback of [...this.observers]){if(this.dead)break;if(this.observers.has(callback))callback();}}
 configure(options:ListStateOptions){if(this.dead)return this;const next=listSelectionMode(options);if(next===this.mode)return this;this.mode=next;if(next==='none')this.selected.clear();this.publish(true);return this;}
 setItems(items:readonly T[]){if(this.dead)return this;const index=validate(items);this.items=[...items];this.indexById=index;return this.prune();}
 private prune(){for(const id of this.selected)if(!this.has(id))this.selected.delete(id);this.publish(true);return this;}
 refresh(){if(this.dead)return this;this.indexById=validate(this.items);return this.prune();}
 selectItem(id:string|number){if(!this.dead&&this.mode!=='none'&&this.has(id)){this.selected.add(String(id));this.publish();}return this;}
 deselectItem(id:string|number){if(!this.dead){this.selected.delete(String(id));this.publish();}return this;}
 clearSelection(){if(!this.dead){this.selected.clear();this.publish();}return this;}
 setSelection(ids:readonly (string|number)[]){if(this.dead)return this;this.selected.clear();if(this.mode!=='none')for(const id of ids)if(this.has(id))this.selected.add(String(id));this.publish();return this;}
 canActivate(id:string|number){const item=this.item(id);return !this.dead&&this.mode!=='none'&&!!item&&!item.disabled;}
 activate(id:string|number){if(!this.canActivate(id))return false;const wasSelected=this.isItemSelected(id);if(this.mode==='single')this.selected.clear();if(!wasSelected)this.selected.add(String(id));else this.selected.delete(String(id));this.publish();return true;}
 followControl(id:string|number,checked:boolean){if(this.dead||this.mode==='none'||!this.has(id)||checked===this.isItemSelected(id))return this;if(checked&&this.mode==='single')this.selected.clear();if(checked)this.selected.add(String(id));else this.selected.delete(String(id));this.publish();return this;}
 destroy(){if(this.dead)return;this.dead=true;this.observers.clear();this.selected.clear();this.snapshot=Object.freeze({revision:this.snapshot.revision+1,selected:Object.freeze([])});}
}
