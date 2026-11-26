import {act,cleanup,fireEvent,render,screen} from '@testing-library/react';
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {Tree} from '../src/kit/tree';
import {Checkbox} from '../src/kit/controls';
import {MaterialFluidProvider} from '../src/kit/provider';
beforeEach(()=>{vi.stubGlobal('ResizeObserver',class{observe(){}disconnect(){}});vi.stubGlobal('matchMedia',()=>({matches:false,addEventListener(){},removeEventListener(){}}));});
afterEach(()=>{cleanup();vi.unstubAllGlobals();});
it('keeps a Tree tab stop with disabled first item and restores focus after controlled collapse',()=>{
 const items=[{value:'disabled',label:'Disabled',disabled:true},{value:'parent',label:'Parent',children:[{value:'child',label:'Child'}]}];
 const view=render(<MaterialFluidProvider motion="expressive"><Tree label="Tree" items={items} expanded={['parent']} showExpandControls={false}/></MaterialFluidProvider>);
 expect(screen.getByRole('treeitem',{name:/^Parent/}).tabIndex).toBe(0);
 act(()=>screen.getByRole('treeitem',{name:'Child'}).focus());
 view.rerender(<MaterialFluidProvider motion="expressive"><Tree label="Tree" items={items} expanded={[]} showExpandControls={false}/></MaterialFluidProvider>);
 expect(screen.getByRole('treeitem',{name:/^Parent/}).tabIndex).toBe(0);
 expect(document.activeElement).toBe(screen.getByRole('treeitem',{name:/^Parent/}));
});
it('does not change Checkbox when a later form reset handler cancels the event',async()=>{
 const view=render(<MaterialFluidProvider motion="expressive"><form onReset={e=>e.preventDefault()}><Checkbox label="Choice" defaultChecked/></form></MaterialFluidProvider>);
 fireEvent.click(screen.getByRole('checkbox',{name:'Choice'}));
 await act(async()=>{view.container.querySelector('form')!.reset();await Promise.resolve();});
 expect(screen.getByRole('checkbox',{name:'Choice'}).getAttribute('aria-checked')).toBe('false');
});

