import {describe,expect,it} from 'vitest';
import {tooltipPlacement,type TooltipPosition,type TooltipRect} from '../src/kit/tooltip-position';
const rect=(left:number,top:number,width=40,height=20):TooltipRect=>({left,top,width,height,right:left+width,bottom:top+height});
const size={width:80,height:30},viewport={width:500,height:400};
describe('Tooltip source geometry',()=>{
 const cases:[TooltipPosition,number,number,string][]=[
  ['top',62,80,'bottom'],['right',95,148,'left'],['bottom',128,80,'top'],['left',95,12,'right'],
  ['top-start',62,100,'bottom-start'],['top-end',62,60,'bottom-end'],['right-start',100,148,'left-start'],['right-end',90,148,'left-end'],
  ['bottom-start',128,100,'top-start'],['bottom-end',128,60,'top-end'],['left-start',100,12,'right-start'],['left-end',90,12,'right-end']
 ];
 it.each(cases)('places %s with one eight-pixel gap', (position,top,left,arrowPosition)=>{
  expect(tooltipPlacement(position,rect(100,100),size,viewport)).toEqual({top,left,arrowPosition});
 });
 it('flips the vertical placement when the requested side does not fit',()=>{
  expect(tooltipPlacement('top',rect(100,5),size,viewport)).toEqual({top:33,left:80,arrowPosition:'top'});
  expect(tooltipPlacement('bottom',rect(100,380),size,viewport)).toEqual({top:342,left:80,arrowPosition:'bottom'});
 });
 it('reanchors the arrow after a cross-axis clamp',()=>{
  expect(tooltipPlacement('bottom',rect(3,100,10),size,viewport)).toEqual({top:128,left:0,arrowPosition:'top-start'});
  const end=tooltipPlacement('bottom',rect(487,100,10),size,viewport);expect(end.left).toBe(420);expect(end.arrowPosition).toBe('top-end');
 });
 it('retains fractional layout dimensions rather than rounding the far edge',()=>{
  const result=tooltipPlacement('left',rect(100.375,100.25),{width:80.125,height:30.5},viewport);
  expect(result.left).toBe(12.25);expect(result.top).toBe(95);expect(100.375-(result.left+80.125)).toBe(8);
 });
 it('uses the source bottom fallback for an unknown side',()=>{
  expect(tooltipPlacement('unknown',rect(100,100),size,viewport)).toEqual(tooltipPlacement('bottom',rect(100,100),size,viewport));
 });
});
