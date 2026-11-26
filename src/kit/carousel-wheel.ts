/** Source wheel gesture policy, independent of the owner's animation curve. */
export class CarouselWheelGesture {
 private last=-Infinity;private direction=0;private start=0;private delta=0;private target=0;
 reset(){this.last=-Infinity;this.direction=0;this.delta=0;}
 advance(options:{position:number;snaps:readonly number[];delta:number;time:number}):number|null {
 const {position,snaps,delta,time}=options,direction=Math.sign(delta),end=snaps[snaps.length-1]??0;
 if(!direction||!Number.isFinite(delta)||!snaps.length||(direction<0?position<=1:position>=end-1))return null;
 const fresh=time-this.last>=120||direction!==this.direction;
 if(fresh){this.start=position;this.delta=0;this.target=position;}this.last=time;this.direction=direction;this.delta+=delta;
 const destination=Math.max(0,Math.min(end,this.start+this.delta)),reach=fresh?1:0;
 let index=direction>0?snaps.length-1:0;
 for(let at=direction>0?0:snaps.length-1;at>=0&&at<snaps.length;at+=direction){if(direction*(snaps[at]-destination)>=-reach&&direction*(snaps[at]-this.start)>0){index=at;break;}}
 if(direction*(snaps[index]-this.target)<=0)return null;this.target=snaps[index];return index;
 }
}
