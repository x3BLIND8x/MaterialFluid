import {createRef} from 'react';
import {beforeAll,afterEach,it,expect,vi} from 'vitest';
import {act,render,cleanup,screen,fireEvent} from '@testing-library/react';
import {Avatar,type AvatarHandle} from '../src/kit/avatar';
import {MaterialFluidProvider} from '../src/kit/provider';
beforeAll(()=>{Object.defineProperty(window,'matchMedia',{configurable:true,value:vi.fn(()=>({matches:false,addEventListener:vi.fn(),removeEventListener:vi.fn()}))});});
afterEach(cleanup);
it('allows Avatar name hints to be disabled without leaking tooltip props to the DOM',()=>{
 render(<MaterialFluidProvider><Avatar name="Nora Chen" tooltip={false}/></MaterialFluidProvider>);
 const avatar=screen.getByRole('img',{name:'Nora Chen'});expect(avatar.textContent).toBe('NC');expect(avatar.hasAttribute('tooltip')).toBe(false);expect(avatar.hasAttribute('aria-describedby')).toBe(false);expect(document.querySelector('[role="tooltip"]')).toBeNull();
});
it('supports rich profile options and keeps the native ref current when tooltip mode changes',()=>{
 const ref=createRef<AvatarHandle>();render(<MaterialFluidProvider><Avatar ref={ref} name="Nora Chen" tooltip={false}/></MaterialFluidProvider>);
 act(()=>ref.current?.setTooltip({variant:'rich',title:'Nora Chen',text:'Product designer',avatar:{name:'Nora Chen'},visible:true}));
 expect(document.querySelector('.mf-tooltip-title')?.textContent).toBe('Nora Chen');expect(document.querySelector('.mf-tooltip-avatar')?.textContent).toBe('NC');expect(ref.current).toBe(document.querySelector('.mf-avatar:not(.mf-tooltip-avatar)'));
 act(()=>ref.current?.setTooltip(false));expect(document.querySelector('[role="tooltip"]')).toBeNull();expect(ref.current?.isConnected).toBe(true);
});
it('offers a profile tooltip shorthand with optional descriptive text',()=>{
 render(<MaterialFluidProvider><Avatar name="Ava Reed" tooltip="profile" tooltipText="Design lead"/></MaterialFluidProvider>);
 fireEvent.focus(screen.getByRole('img',{name:'Ava Reed'}));
 expect(document.querySelector('.mf-tooltip-title')?.textContent).toBe('Ava Reed');expect(document.querySelector('.mf-tooltip-avatar')?.textContent).toBe('AR');expect(document.querySelector('.mf-tooltip')?.textContent).toContain('Design lead');
});
