import {afterEach,describe,it,expect} from 'vitest';
import {cleanup,render,screen,fireEvent,act} from '@testing-library/react';
import {createRef} from 'react';
import {List,type ListHandle} from '../src/kit/list';
import {Tree} from '../src/kit/tree';

afterEach(cleanup);
describe('optional collection windowing',()=>{
 it('bounds List rows and retains full-data imperative selection and scrolling',()=>{
  const ref=createRef<ListHandle>();
  render(<List ref={ref} virtualized ariaLabel="Large list" items={Array.from({length:10000},(_,i)=>({id:String(i),headline:`Item ${i}`}))}/>);
  expect(document.querySelectorAll('[data-list-id]').length).toBeLessThan(30);
  expect(ref.current!.getAllItems()).toHaveLength(10000);
  act(()=>{ref.current!.selectItem('9999');ref.current!.scrollToItem('9999');});
  expect(ref.current!.isItemSelected('9999')).toBe(true);
  expect(screen.getByText('Item 9999')).toBeTruthy();
  expect(document.querySelectorAll('[data-list-id]').length).toBeLessThan(35);
 });
 it('navigates a virtual Tree to the last item without mounting intervening rows',()=>{
  render(<Tree virtualized label="Large tree" showExpandControls={false} items={Array.from({length:10000},(_,i)=>({value:String(i),label:`Node ${i}`}))}/>);
  const first=screen.getByRole('treeitem',{name:'Node 0'});first.focus();
  fireEvent.keyDown(first,{key:'End'});
  expect(document.activeElement?.textContent).toContain('Node 9999');
  expect(document.activeElement?.getAttribute('aria-posinset')).toBe('10000');
  expect(document.activeElement?.getAttribute('aria-setsize')).toBe('10000');
  expect(screen.getAllByRole('treeitem').length).toBeLessThan(35);
 });
 it('keeps nested virtual Tree semantics and restores focus when a branch closes',()=>{
  render(<Tree virtualized label="Nested" showExpandControls={false} defaultExpanded={['parent']} items={[{value:'parent',label:'Parent',children:[{value:'child',label:'Child'}]}]}/>);
  const parent=screen.getByRole('treeitem',{name:/Parent/});parent.focus();
  fireEvent.keyDown(parent,{key:'ArrowDown'});
  expect(document.activeElement?.getAttribute('aria-level')).toBe('2');
  fireEvent.keyDown(document.activeElement!,{key:'ArrowLeft'});
  expect(document.activeElement).toBe(parent);
  fireEvent.keyDown(parent,{key:'ArrowLeft'});
  expect(screen.queryByRole('treeitem',{name:'Child'})).toBeNull();
 });
});
