import {createRef,StrictMode} from 'react';
import {act,cleanup,fireEvent,render,screen} from '@testing-library/react';
import {afterEach,beforeAll,describe,expect,it,vi} from 'vitest';
import {MaterialFluidProvider,Snackbar,clearSnackbars,type SnackbarHandle} from '../src/kit/index';

beforeAll(()=>{Object.defineProperty(window,'matchMedia',{configurable:true,value:vi.fn(()=>({matches:false,addEventListener:vi.fn(),removeEventListener:vi.fn()}))});});
afterEach(async()=>{cleanup();clearSnackbars();await Promise.resolve();});
describe('Snackbar shared React/native boundary',()=>{
 it('exposes a native element and chainable API, with source events and action controls',()=>{
  const ref=createRef<SnackbarHandle>(),events:string[]=[];
  render(<MaterialFluidProvider motion="expressive"><Snackbar ref={ref} message="Saved" action="Undo" dismissible onOpen={()=>events.push('open')} onAction={()=>events.push('action')} onClose={event=>events.push(`close:${event.reason}`)}/></MaterialFluidProvider>);
  const handle=ref.current!;expect(handle).toBeInstanceOf(HTMLDivElement);expect(handle.element).toBe(handle);expect(handle.state).toBe('hidden');
  act(()=>{expect(handle.show()).toBe(handle);});expect(handle.isOpen()).toBe(true);expect(screen.getByRole('status').textContent).toContain('Saved');
  act(()=>{handle.setMessage('Updated').setAction('Revert').setPosition('end').setDuration('indefinite');});expect(handle.getMessage()).toBe('Updated');expect(handle.getAction()).toBe('Revert');expect(handle.getPosition()).toBe('end');expect(handle.getDuration()).toBe(0);
  fireEvent.click(handle.actionButton!);expect(events).toEqual(['open','action','close:action']);expect(handle.isOpen()).toBe(false);
 });
 it('keeps strict-mode mounting usable and updates only changed configuration',()=>{
  const ref=createRef<SnackbarHandle>();const tree=(message:string)=><StrictMode><MaterialFluidProvider motion="expressive"><Snackbar ref={ref} message={message} action="Undo"/></MaterialFluidProvider></StrictMode>;
  const view=render(tree('First'));act(()=>{ref.current!.setPosition('start').show();});view.rerender(tree('Second'));
  expect(ref.current!.getMessage()).toBe('Second');expect(ref.current!.getPosition()).toBe('start');expect(ref.current!.state).toBe('visible');
 });
 it('supports controlled visibility, close buttons, subscriptions and destruction',()=>{
  const ref=createRef<SnackbarHandle>(),close=vi.fn(),changed=vi.fn();
  render(<MaterialFluidProvider motion="expressive"><Snackbar ref={ref} message="Saved" open dismissible onOpenChange={changed}/></MaterialFluidProvider>);
  const handle=ref.current!;act(()=>{handle.on('close',close);});fireEvent.click(handle.closeButton!);expect(close).toHaveBeenCalledWith(expect.objectContaining({snackbar:handle,reason:'close-button'}));expect(changed).toHaveBeenLastCalledWith(false);
  act(()=>{handle.off('close',close).show().destroy();});expect(handle.state).toBe('hidden');expect(handle.isConnected).toBe(false);act(()=>{handle.show();});expect(handle.isOpen()).toBe(false);
 });
 it('retains title-based notification usage and native list-item refs',()=>{
  const ref=createRef<HTMLLIElement>();render(<MaterialFluidProvider motion="expressive"><Snackbar ref={ref} title="Legacy notification" duration={0}/></MaterialFluidProvider>);
  expect(screen.getByText('Legacy notification')).toBeTruthy();expect(ref.current).toBeInstanceOf(HTMLLIElement);
 });
});
