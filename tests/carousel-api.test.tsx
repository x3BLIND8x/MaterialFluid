import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {createRef} from 'react';
import {Carousel,CarouselItem,type CarouselProps} from '../src/kit/carousel';
import type {CarouselHandle} from '../src/kit/carousel-types';
describe('Carousel shared renderer API',()=>{
 it('renders structured source data and literal content with named slide groups',()=>{const ref=createRef<CarouselHandle>();const html=renderToStaticMarkup(<Carousel ref={ref} ariaLabel="Places" variant="hero" slides={[{title:'First',image:'first.png',alt:'Landscape',width:640,height:360},{title:'Literal',content:'<safe>'}]}/>);expect(html).toContain('aria-roledescription="carousel"');expect(html).toContain('aria-label="Places"');expect(html).toContain('aria-roledescription="slide"');expect(html).toContain('width="640"');expect(html).toContain('loading="eager"');expect(html).toContain('&lt;safe&gt;');});
 it('supports declarations, explicit custom markup and rejects executable action/media URLs',()=>{const html=renderToStaticMarkup(<Carousel ariaLabel="Declared"><CarouselItem label="Named" src="javascript:alert(1)" buttonText="Open" buttonUrl="javascript:alert(1)"/><CarouselItem html="<strong>Explicit</strong>"/></Carousel>);expect(html).toContain('aria-label="Named"');expect(html).not.toContain('javascript:');expect(html).toContain('<strong>Explicit</strong>');});
 it('keeps legacy node arrays and default controls',()=>{const html=renderToStaticMarkup(<Carousel label="Legacy" slides={[<p key="a">First</p>,<p key="b">Second</p>]}/>);expect(html).toContain('mf-pattern-carousel');expect(html).toContain('Previous slide');expect(html).toContain('Next slide');});
});
// @ts-expect-error Elevated is excluded.
const _elevated:CarouselProps={variant:'elevated'};
// @ts-expect-error Public animation timing is excluded.
const _timing:CarouselProps={motionDuration:300};
