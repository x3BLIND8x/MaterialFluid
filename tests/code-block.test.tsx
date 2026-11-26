import {afterEach,beforeAll,expect,it,vi} from 'vitest';
import {act,cleanup,fireEvent,render,screen} from '@testing-library/react';
import {createRef} from 'react';
import {CodeBlock,codeLanguages,tokenizeCode,type CodeBlockHandle} from '../src/kit/code-block';
import {MaterialFluidProvider} from '../src/kit/provider';
import {applyCodeBlockPreset,codeBlockExampleCode,codeBlockPresets,codeBlockSamples} from '../src/showcase/code-block-playground-model';
afterEach(cleanup);
beforeAll(()=>Object.defineProperty(window,'matchMedia',{writable:true,value:vi.fn(()=>({matches:false,addEventListener:vi.fn(),removeEventListener:vi.fn()}))}));
it('preserves every source character across popular language coloring and custom literal rules',()=>{
 for(const language of codeLanguages){const source=codeBlockSamples[language]+'\n\n<script>alert("<&")</script>';expect(tokenizeCode(source,language).map(part=>part.text).join('')).toBe(source);}
 const parts=tokenizeCode('recipe greeting\n; note\nsay "hello" 42','custom',{keywords:['recipe','say'],commentPrefix:';'});expect(parts.filter(part=>part.token==='keyword').map(part=>part.text)).toEqual(['recipe','say']);expect(parts.find(part=>part.token==='comment')?.text).toBe('; note');expect(tokenizeCode('<script>','unknown')).toEqual([{text:'<script>'}]);
 expect(tokenizeCode('a.* literal','custom',{commentPrefix:'.*'}).find(part=>part.token==='comment')?.text).toBe('.* literal');
});
it('supports native refs, quiet setters, prop updates, icons, colors, safe source and original copying',async()=>{
 const ref=createRef<CodeBlockHandle>(),writeText=vi.fn().mockResolvedValue(undefined),onCopy=vi.fn();Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText}});
 const view=render(<MaterialFluidProvider><CodeBlock ref={ref} code={'const value = "<script>";'} language="typescript" colors={{keyword:'rebeccapurple'}} lineNumbers onCopy={onCopy}/></MaterialFluidProvider>);
 expect(ref.current?.element).toBeInstanceOf(HTMLDivElement);expect(view.container.querySelector('script')).toBeNull();expect(view.container.querySelector('svg')).toBeTruthy();expect(view.container.querySelector('[data-token="keyword"]')?.textContent).toBe('const');
 act(()=>{ref.current!.setCode('return 42;').setWrap(true).setLanguage('javascript');});expect(ref.current!.getCode()).toBe('return 42;');
 fireEvent.click(screen.getByRole('button',{name:'Copy code'}));expect(writeText).toHaveBeenCalledWith('return 42;');await screen.findByRole('button',{name:'Copied'});expect(onCopy).toHaveBeenCalledWith('return 42;');
 view.rerender(<MaterialFluidProvider><CodeBlock ref={ref} code="updated" language="text"/></MaterialFluidProvider>);expect(ref.current!.getCode()).toBe('updated');expect(view.container.querySelector('[data-token]')).toBeNull();
});
it('generates matching React and Web configuration for all presets and escapes script boundaries',()=>{
 for(const preset of codeBlockPresets){const value=applyCodeBlockPreset(preset);expect(codeBlockExampleCode(value,'react')).toContain('CodeBlock');expect(codeBlockExampleCode(value,'web')).toContain('defineMaterialFluidCodeBlock');}
 const value=applyCodeBlockPreset('custom');value.code='</script><script>alert(1)</script>';expect(codeBlockExampleCode(value,'web').match(/<\/script>/g)).toHaveLength(1);
});
