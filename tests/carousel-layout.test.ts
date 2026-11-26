import {describe,it,expect} from 'vitest';
import {createCarouselLayout,type CarouselVariant} from '../src/kit/carousel-layout';
describe('Carousel logical geometry',()=>{
 for(const variant of ['multi-browse','uncontained','hero','hero-center','full-screen'] as CarouselVariant[])it(`${variant} has finite ordered snap positions and bounded masks through the scroll range`,()=>{
 const layout=createCarouselLayout({variant,count:8,size:800,itemWidth:280});expect(layout.snaps).toHaveLength(8);expect(layout.position(-100)).toBe(layout.snaps[0]);expect(layout.position(100)).toBe(layout.snaps[7]);
 for(let index=0;index<8;index++){const position=layout.position(index);expect(Number.isFinite(position)).toBe(true);if(index)expect(position).toBeGreaterThanOrEqual(layout.snaps[index-1]);for(const item of layout.items(position)){expect(Number.isFinite(item.start)).toBe(true);expect(item.inset).toBeGreaterThanOrEqual(0);expect(item.inset).toBeLessThanOrEqual(item.size/2);expect(item.fade).toBeGreaterThanOrEqual(0);expect(item.fade).toBeLessThanOrEqual(1);}}
 expect(layout.snap).toBe(variant!=='uncontained');expect(layout.vertical).toBe(variant==='full-screen');expect(layout.trackSize).toBe(layout.size+layout.range);
 });
 it('handles unmeasured and empty collections without invalid geometry',()=>{for(const count of [0,1,6]){const layout=createCarouselLayout({count,size:0,gap:NaN,padding:-3,itemWidth:Infinity});expect(layout.items(0)).toHaveLength(count);expect(layout.position(NaN)).toBe(0);expect(layout.nearest(0)).toBe(0);}});
 it('reduced motion keeps slide widths stable while navigating',()=>{const layout=createCarouselLayout({variant:'hero',size:800,count:8,reducedMotion:true});expect(layout.items(0).map(item=>item.size)).toEqual(layout.items(layout.range).map(item=>item.size));expect(layout.items(0)[0].inset).toBeCloseTo(layout.items(layout.range)[7].inset,5);});
});
