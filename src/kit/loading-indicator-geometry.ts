/** Reference radial morph anatomy (floor/material MIT), using owned Material outlines. */
import {shapeSamples} from './foundations/shape-samples';
import type {MaterialShapeName} from './foundations/material-shapes';
import type {LoadingIndicatorFrame} from './loading-indicator-state';
export const loadingLoopShapes:readonly MaterialShapeName[]=['soft-burst','cookie-9','pentagon','pill','sunny','cookie-4','oval'];
const valueShapes:readonly MaterialShapeName[]=['circle','soft-burst'];
interface Profile {radii:number[];max:number;}
const profiles=new Map<MaterialShapeName,Profile>();
const cosine=Array.from({length:360},(_,i)=>Math.cos(i/360*Math.PI*2));
const sine=Array.from({length:360},(_,i)=>Math.sin(i/360*Math.PI*2));
const groups=new Map<boolean,{shapes:Profile[];maximum:number}>();
/** Ray/outline intersections retain radial correspondence through every morph. */
function profile(name:MaterialShapeName):Profile {
 const cached=profiles.get(name);if(cached)return cached;
 const points=shapeSamples[name],radii=Array.from({length:360},(_,index)=>{const angle=index/360*Math.PI*2,ux=Math.cos(angle),uy=Math.sin(angle);let radius=0;
 for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length],ax=a[0]-50,ay=a[1]-50,vx=b[0]-a[0],vy=b[1]-a[1],cross=ux*vy-uy*vx;if(Math.abs(cross)<1e-9)continue;const distance=(ax*vy-ay*vx)/cross,fraction=(ax*uy-ay*ux)/cross;if(distance>=0&&fraction>=-1e-7&&fraction<=1+1e-7)radius=Math.max(radius,distance);}return radius;});
 const result={radii,max:Math.max(...radii)};profiles.set(name,result);return result;
}
/** Coordinates in the size-pixel box; source active diameter is 38/48. */
export function loadingOutline(size:number,frame:LoadingIndicatorFrame,determinate=false):[number,number][] {
 const shapes=(determinate?valueShapes:loadingLoopShapes).map(profile),from=shapes[frame.index%shapes.length],to=shapes[(frame.index+1)%shapes.length],maximum=Math.max(...shapes.map(shape=>shape.max)),scale=size*38/48/2/maximum,rotation=frame.rotation*Math.PI/180,center=size/2;
 return from.radii.map((radius,index)=>{const r=Math.max(0,radius+(to.radii[index]-radius)*frame.progress)*scale,angle=index/360*Math.PI*2+rotation;return [center+Math.cos(angle)*r,center+Math.sin(angle)*r];});
}
export function drawLoadingIndicator(ctx:CanvasRenderingContext2D,size:number,frame:LoadingIndicatorFrame,determinate:boolean,color:string){
 let group=groups.get(determinate);if(!group){const shapes=(determinate?valueShapes:loadingLoopShapes).map(profile);group={shapes,maximum:Math.max(...shapes.map(shape=>shape.max))};groups.set(determinate,group);}
 const {shapes,maximum}=group,from=shapes[frame.index%shapes.length],to=shapes[(frame.index+1)%shapes.length],scale=size*38/48/2/maximum,rotation=frame.rotation*Math.PI/180,cos=Math.cos(rotation),sin=Math.sin(rotation),center=size/2;
 ctx.clearRect(0,0,size,size);ctx.fillStyle=color;ctx.beginPath();
 for(let i=0;i<360;i++){const radius=Math.max(0,from.radii[i]+(to.radii[i]-from.radii[i])*frame.progress)*scale,x=center+(cosine[i]*cos-sine[i]*sin)*radius,y=center+(sine[i]*cos+cosine[i]*sin)*radius;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
 ctx.closePath();ctx.fill();
}
