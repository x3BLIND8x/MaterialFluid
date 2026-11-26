import {act,cleanup,fireEvent} from '@testing-library/react';
import {afterEach,beforeAll,describe,expect,it,vi} from 'vitest';
import {defineMaterialFluidSnackbar,type MaterialFluidSnackbarElement} from '../src/kit/snackbar-elements';
import {clearSnackbars} from '../src/kit/snackbar-state';
import type {SnackbarHandle} from '../src/kit/snackbar-types';
beforeAll(()=>{Object.defineProperty(window,'matchMedia',{configurable:true,value:vi.fn(()=>({matches:false,addEventListener:vi.fn(),removeEventListener:vi.fn()}))});defineMaterialFluidSnackbar();});
const hosts:MaterialFluidSnackbarElement[]=[];
afterEach(async()=>{await act(async()=>{hosts.splice(0).forEach(host=>host.destroy());cleanup();clearSnackbars();document.body.replaceChildren();await Promise.resolve();});});
async function make(message:string){const host=document.createElement('mf-snackbar');host.message=message;host.setAttribute('motion','expressive');hosts.push(host);await act(async()=>{document.body.append(host);await host.updateComplete;});return host;}
describe('Snackbar optional Web Component',()=>{
 it('shares controls and emits source action and close events',async()=>{
  const host=await make('Saved'),opened=vi.fn(),closed=vi.fn(),action=vi.fn();host.addEventListener('open',opened);host.addEventListener('close',closed);host.addEventListener('action',action);
  await act(async()=>{host.setAttribute('action','Undo');host.setAttribute('dismissible','');host.show();await host.updateComplete;});
  expect(host.open).toBe(true);expect(opened).toHaveBeenCalledTimes(1);expect(host.element?.textContent).toContain('Saved');fireEvent.click(host.element!.querySelector<HTMLButtonElement>('.mf-snackbar-action')!);
  expect(action).toHaveBeenCalledTimes(1);expect(closed).toHaveBeenCalledWith(expect.objectContaining({detail:{reason:'action'}}));expect(host.open).toBe(false);
 });
 it('queues alongside other instances and supports silent queued cancellation',async()=>{
  const first=await make('First'),second=await make('Second'),opened=vi.fn(),closed=vi.fn();second.addEventListener('open',opened);second.addEventListener('close',closed);
  await act(async()=>{first.setAttribute('duration','indefinite');first.show();await first.updateComplete;second.show();await second.updateComplete;});
  expect(second.open).toBe(true);expect(second.element?.hidden).toBe(true);expect(opened).not.toHaveBeenCalled();
  await act(async()=>{second.hide();await second.updateComplete;});expect(second.open).toBe(false);expect(closed).not.toHaveBeenCalled();
 });
 it('retains and updates text fallback across reconnects, and resets removed duration to short',async()=>{
  const host=document.createElement('mf-snackbar');host.textContent='Original';host.setAttribute('motion','expressive');host.setAttribute('action','Undo');hosts.push(host);
  await act(async()=>{document.body.append(host);await host.updateComplete;});expect(host.message).toBe('Original');
  await act(async()=>{host.textContent='Updated';await Promise.resolve();await host.updateComplete;});expect(host.message).toBe('Updated');expect(host.element?.textContent).toContain('Updated');
  await act(async()=>{host.setAttribute('duration','indefinite');await host.updateComplete;host.removeAttribute('duration');await host.updateComplete;});expect((host.element as SnackbarHandle).timer.getDuration()).toBe(4000);
  await act(async()=>{host.remove();await Promise.resolve();document.body.append(host);await host.updateComplete;});expect(host.message).toBe('Updated');
 });
});
