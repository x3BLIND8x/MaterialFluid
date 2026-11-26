import type {CarouselVariant} from './carousel-layout';
export interface CarouselSnapshot {readonly revision:number;readonly collectionRevision:number;readonly value:number;readonly variant:CarouselVariant;readonly wheel:boolean;}
export interface CarouselModelOptions {initialSlide?:number;variant?:CarouselVariant;wheel?:boolean;}
const variants:CarouselVariant[]=['multi-browse','uncontained','hero','hero-center','full-screen'];
export function carouselVariant(value:unknown):CarouselVariant{return variants.includes(value as CarouselVariant)?value as CarouselVariant:'multi-browse';}
const integer=(value:number)=>Number.isFinite(value)?Math.trunc(value):0;
/** Shared static slide collection and current model value; DOM/motion stay in the renderer. */
export class CarouselModel<T> {
 private data:T[];private keys:number[];private serial=0;private snapshot:CarouselSnapshot;private dead=false;
 private observers=new Set<()=>void>();private changes=new Set<(payload:{value:number})=>void>();
 constructor(slides:readonly T[]=[],options:CarouselModelOptions={}){if(!Array.isArray(slides))throw new TypeError('Carousel slides must be an array.');this.data=[...slides];this.keys=this.data.map(()=>this.serial++);this.snapshot=Object.freeze({revision:0,collectionRevision:0,value:this.bound(options.initialSlide??0),variant:carouselVariant(options.variant),wheel:options.wheel??false});}
 private bound(value:number){return Math.max(0,Math.min(Math.max(0,this.data.length-1),integer(value)));}
 getSnapshot=()=>this.snapshot;
 subscribe=(callback:()=>void)=>{if(!this.dead)this.observers.add(callback);return()=>{this.observers.delete(callback);};};
 private commit(patch:Partial<CarouselSnapshot>,change=false){if(this.dead)return;const previous=this.snapshot;this.snapshot=Object.freeze({...previous,...patch,revision:previous.revision+1});for(const callback of [...this.observers])if(!this.dead&&this.observers.has(callback))callback();if(change&&!this.dead&&this.snapshot.value===patch.value&&previous.value!==patch.value)for(const callback of [...this.changes]){if(this.dead||this.snapshot.value!==patch.value)break;if(this.changes.has(callback))callback({value:this.snapshot.value});}}
 onChange(callback:(payload:{value:number})=>void){if(!this.dead)this.changes.add(callback);return this;}
 offChange(callback:(payload:{value:number})=>void){this.changes.delete(callback);return this;}
 getValue(){return this.snapshot.value;}
 getVariant(){return this.snapshot.variant;}
 configure(options:Omit<CarouselModelOptions,'initialSlide'>){const variant=carouselVariant(options.variant),wheel=options.wheel??false;if(variant!==this.snapshot.variant||wheel!==this.snapshot.wheel)this.commit({variant,wheel});return this;}
 setWheel(wheel:boolean){if(wheel!==this.snapshot.wheel)this.commit({wheel});return this;}
 goTo(value:number,emit=true){if(!this.data.length||this.dead)return this;const next=this.bound(value);if(next!==this.snapshot.value)this.commit({value:next},emit);return this;}
 next(){return this.goTo(this.snapshot.value+1);}
 prev(){return this.goTo(this.snapshot.value-1);}
 getCount(){return this.data.length;}
 getKey(index:number){return this.keys[index];}
 getSlide(index:number){return Number.isInteger(index)?this.data[index]??null:null;}
 getSlides():readonly T[]{return [...this.data];}
 /** Source insertion preserves the numeric focal position; a changed collection is quiet. */
 addSlide(slide:T,index?:number){if(this.dead)return this;const at=index!==undefined&&Number.isInteger(index)&&index>=0&&index<=this.data.length?index:this.data.length;this.data.splice(at,0,slide);this.keys.splice(at,0,this.serial++);this.commit({collectionRevision:this.snapshot.collectionRevision+1});return this;}
 removeSlide(index:number){if(this.dead||!Number.isInteger(index)||index<0||index>=this.data.length)return this;this.data.splice(index,1);this.keys.splice(index,1);this.commit({value:this.bound(this.snapshot.value),collectionRevision:this.snapshot.collectionRevision+1});return this;}
 updateSlide(index:number,slide:T){if(this.dead||!Number.isInteger(index)||index<0||index>=this.data.length)return this;this.data[index]=slide;this.commit({collectionRevision:this.snapshot.collectionRevision+1});return this;}
 replaceSlides(slides:readonly T[]){if(!Array.isArray(slides))throw new TypeError('Carousel slides must be an array.');if(this.dead)return this;this.data=[...slides];this.keys=this.data.map((_,index)=>this.keys[index]??this.serial++);this.commit({value:this.bound(this.snapshot.value),collectionRevision:this.snapshot.collectionRevision+1});return this;}
 destroy(){if(this.dead)return;this.dead=true;this.observers.clear();this.changes.clear();}
}
