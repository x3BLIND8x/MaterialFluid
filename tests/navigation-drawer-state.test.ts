import {describe,it,expect,vi} from 'vitest';
import {createElement} from 'react';
import {NavigationDrawerModel,nextDrawerDestination} from '../src/kit/navigation-drawer-state';
const items=[{type:'section' as const,label:'Mail'},{id:'inbox',label:'Inbox',active:true},{type:'divider' as const},{id:'off',label:'Disabled',disabled:true},{id:'saved',label:'Saved'}];
describe('Navigation Drawer source state',()=>{
  it('preserves React labels and emits their readable text',()=>{const label=createElement('span',null,'Mail ',createElement('strong',null,'Inbox')),model=new NavigationDrawerModel([{id:'inbox',label}]),selected=vi.fn();model.on('select',selected);model.select('inbox',new MouseEvent('click'));expect(model.getItems()[0].label).toBe(label);expect(selected.mock.calls[0][0].label).toBe('Mail Inbox');});
  it('selects by destination index, excluding sections and dividers',()=>{
    const model=new NavigationDrawerModel(items),selected=vi.fn();model.on('select',selected);
    const originalEvent=new MouseEvent('click');model.select('saved',originalEvent);
    expect(selected).toHaveBeenCalledExactlyOnceWith({id:'saved',value:'saved',label:'Saved',index:2,originalEvent});expect(model.getValue()).toBe('saved');
  });
  it('keeps setters quiet and ignores missing or disabled IDs',()=>{
    const model=new NavigationDrawerModel(items),selected=vi.fn();model.on('select',selected);
    expect(model.setActive('saved').setActive('off').setActive('missing')).toBe(model);expect(model.getActive()).toBe('saved');
    model.setActive('');expect(model.getActive()).toBeNull();expect(selected).not.toHaveBeenCalled();
  });
  it('opens and closes once per change and supports quiet synchronization',()=>{
    const model=new NavigationDrawerModel(),events:string[]=[];model.on('open',()=>events.push('open')).on('close',()=>events.push('close'));
    model.open().open().close().close().toggle();expect(events).toEqual(['open','close','open']);model.setOpen(false);expect(events).toHaveLength(3);
  });
  it('copies caller items, updates badges/headline, and validates replacement atomically',()=>{
    const model=new NavigationDrawerModel(items);model.getItems()[1].label='Changed';expect(model.getItems()[1].label).toBe('Inbox');
    model.setBadge('inbox','24').setHeadline('Folders');expect(model.getItems()[1].badge).toBe('24');expect(model.getHeadline()).toBe('Folders');
    expect(()=>model.setItems([{id:'same'},{id:'same'}])).toThrow();expect(model.getItems()).toHaveLength(5);
  });
  it('removes the actual registered callback and stops after destroy',()=>{
    const model=new NavigationDrawerModel(items),selected=vi.fn();model.on('select',selected).off('select',selected);model.select('saved',new MouseEvent('click'));expect(selected).not.toHaveBeenCalled();
    model.destroy();model.open().setHeadline('Changed').setActive('inbox');expect(model.isOpen()).toBe(false);expect(model.getActive()).toBe('saved');expect(model.getHeadline()).toBe('');
  });
  it('moves focus vertically past section labels, dividers and disabled items',()=>{
    expect(nextDrawerDestination(items,'inbox','ArrowDown')).toBe('saved');expect(nextDrawerDestination(items,'inbox','ArrowUp')).toBe('saved');expect(nextDrawerDestination(items,'saved','Home')).toBe('inbox');expect(nextDrawerDestination(items,'inbox','ArrowRight')).toBeNull();
  });
});
