import {describe,it,expect} from 'vitest';
import {sliderTickValues} from '../src/kit/slider-ticks';
describe('responsive slider tick sampling',()=>{
 it('reduces marks with available length and keeps every mark on its step',()=>{const narrow=sliderTickValues(-50,50,1,100),wide=sliderTickValues(-50,50,1,500);expect(narrow.length).toBeLessThan(wide.length);for(const length of [48,100,240,500]){const values=sliderTickValues(3,103,2,length);for(const v of values){expect((v-3)%2).toBe(0);expect(v).toBeGreaterThan(3);expect(v).toBeLessThan(103);}for(let i=1;i<values.length;i++)expect((values[i]-values[i-1])/100*length).toBeGreaterThanOrEqual(24);}});
 it('omits unmeasured, tiny, invalid and continuous steps',()=>{for(const args of [[0,100,1,0],[0,100,1,30],[0,100,0,200],[0,0,1,200],[0,Infinity,1,200]])expect(sliderTickValues(...args as [number,number,number,number])).toEqual([]);});
});
