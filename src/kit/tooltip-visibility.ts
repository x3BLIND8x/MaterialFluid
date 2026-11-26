/** Delayed, event-free visibility contract from floor/material Tooltip (MIT). */
export interface TooltipTiming {showDelay?:number;hideDelay?:number;}
const delay=(value:number|undefined,fallback:number)=>value==null?fallback:Number.isFinite(value)?Math.max(0,value):0;

export class TooltipVisibility {
 private showTimer:ReturnType<typeof setTimeout>|undefined;
 private hideTimer:ReturnType<typeof setTimeout>|undefined;
 private visible=false;
 private dead=false;
 private showDelay:number;
 private hideDelay:number;
 constructor(options:TooltipTiming,private canShow:()=>boolean,private changed:(visible:boolean)=>void,private reposition:()=>void=()=>{},private blocked:()=>boolean=()=>false){
  this.showDelay=delay(options.showDelay,300);this.hideDelay=delay(options.hideDelay,100);
 }
 isVisible(){return this.visible;}
 hasPendingHide(){return this.hideTimer!==undefined;}
 private clear(){if(this.showTimer!==undefined)clearTimeout(this.showTimer);if(this.hideTimer!==undefined)clearTimeout(this.hideTimer);this.showTimer=undefined;this.hideTimer=undefined;}
 configure(options:TooltipTiming){if(this.dead)return;const show=delay(options.showDelay,300),hide=delay(options.hideDelay,100);if(show!==this.showDelay||hide!==this.hideDelay)this.clear();this.showDelay=show;this.hideDelay=hide;}
 show(immediate=false){
  if(this.dead||this.blocked())return this;
  this.clear();
  const perform=()=>{this.showTimer=undefined;if(this.dead||!this.canShow())return;const was=this.visible;this.visible=true;if(!was)this.changed(true);this.reposition();};
  if(immediate)perform();else this.showTimer=setTimeout(perform,this.showDelay);
  return this;
 }
 hide(immediate=false){
  if(this.dead)return this;this.clear();
  const perform=()=>{this.hideTimer=undefined;if(this.dead)return;const was=this.visible;this.visible=false;if(was)this.changed(false);};
  if(immediate)perform();else this.hideTimer=setTimeout(perform,this.hideDelay);
  return this;
 }
 enterSurface(){if(this.visible&&this.hasPendingHide())this.show(true);}
 leaveSurface(){if(this.visible)this.hide();}
 escape(){if(this.visible)this.hide(true);}
 destroy(){if(this.dead)return;this.clear();this.dead=true;this.visible=false;}
}
