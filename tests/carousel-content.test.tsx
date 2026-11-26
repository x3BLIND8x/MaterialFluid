import {describe,it,expect} from 'vitest';
import {normalizeCarouselSlides,isCarouselSlide} from '../src/kit/carousel-types';
describe('Carousel legacy and structured content',()=>{
 it('preserves legacy React nodes and literal strings beside source slide data',()=>{const element=<p>Legacy</p>,structured={image:'photo.png',title:'Photo'},slides=normalizeCarouselSlides([element,'<literal>',42,null,structured]);expect(slides[0].content).toBe(element);expect(slides[1].content).toBe('<literal>');expect(slides[2].content).toBe(42);expect(slides[3].content).toBeNull();expect(slides[4]).toBe(structured);});
 it('does not mistake native nodes or React elements for configuration objects',()=>{const native=document.createElement('div');native.title='Native';expect(isCarouselSlide(native)).toBe(false);expect(isCarouselSlide(<div title="React"/>)).toBe(false);expect(isCarouselSlide({content:'Custom'})).toBe(true);expect(isCarouselSlide({alt:''})).toBe(true);});
});
