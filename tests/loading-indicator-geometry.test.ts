import {expect,it} from 'vitest';
import {drawLoadingIndicator,loadingOutline} from '../src/kit/loading-indicator-geometry';
it('optimized drawing preserves the authored outline at each morph stage',()=>{
 for(const determinate of [false,true])for(const size of [24,48,96])for(let index=0;index<(determinate?2:7);index++)for(const progress of [0,.35,1]){
  const points:number[][]=[];const context={clearRect(){},beginPath(){},moveTo(x:number,y:number){points.push([x,y]);},lineTo(x:number,y:number){points.push([x,y]);},closePath(){},fill(){},fillStyle:''} as unknown as CanvasRenderingContext2D;
  const frame={index,progress,rotation:index*37};drawLoadingIndicator(context,size,frame,determinate,'red');
  const expected=loadingOutline(size,frame,determinate);expect(points).toHaveLength(expected.length);
  for(let i=0;i<points.length;i++){expect(points[i][0]).toBeCloseTo(expected[i][0],8);expect(points[i][1]).toBeCloseTo(expected[i][1],8);}
 }
});
