import {beforeAll,afterEach,expect,it,vi} from 'vitest';
import {render,cleanup,screen,act,fireEvent} from '@testing-library/react';
import {createRef} from 'react';
import {MaterialFluidProvider} from '../src/kit/provider';
import {Table,type TableHandle} from '../src/kit/table';
const rows=[{id:'a',name:'Ava',priority:2},{id:'b',name:'Noel',priority:1},{id:'c',name:'Mia',priority:3}],columns=[{accessorKey:'name',header:'Name'}];
beforeAll(()=>Object.defineProperty(window,'matchMedia',{configurable:true,value:vi.fn(()=>({matches:false,addEventListener:vi.fn(),removeEventListener:vi.fn()}))}));afterEach(cleanup);
it('sorts by custom comparator without changing manual data and keeps quiet API updates quiet',()=>{
 const ref=createRef<TableHandle<typeof rows[number]>>(),onReorder=vi.fn(),onSortingChange=vi.fn();const view=render(<MaterialFluidProvider><Table ref={ref} caption="Team" data={rows} columns={columns} getRowId={row=>row.id} draggable autoSize={false} sortOptions={[{id:'priority',label:'Priority',compare:(a,b)=>a.priority-b.priority}]} onReorder={onReorder} onSortingChange={onSortingChange}/></MaterialFluidProvider>);
 const names=()=>[...view.container.querySelectorAll('tbody tr[data-row-id]')].map(row=>row.getAttribute('data-row-id'));
 act(()=>{ref.current!.setSelection(['b']).setSorting([{id:'priority',desc:false}]);});expect(names()).toEqual(['b','a','c']);expect(ref.current!.getData().map(row=>row.id)).toEqual(['a','b','c']);expect(ref.current!.getSelectedRows().map(row=>row.id)).toEqual(['b']);expect(screen.getByRole('button',{name:'Move row 1'}).hasAttribute('disabled')).toBe(true);
 act(()=>{ref.current!.setSorting([]).reorderRows(['c','a','b']);});expect(names()).toEqual(['c','a','b']);expect(onReorder).not.toHaveBeenCalled();expect(onSortingChange).not.toHaveBeenCalled();expect(()=>act(()=>ref.current!.reorderRows(['a','a','b']))).toThrow(/each current row ID/);
});
it('keyboard reordering moves only filtered slots and commits once',()=>{
 const ref=createRef<TableHandle<typeof rows[number]>>(),onReorder=vi.fn();const view=render(<MaterialFluidProvider><Table ref={ref} caption="Team" data={rows} columns={columns} getRowId={row=>row.id} draggable autoSize={false} onReorder={onReorder}/></MaterialFluidProvider>);
 act(()=>{ref.current!.setFilter('a');ref.current!.setSelection(['a']);});const first=view.container.querySelector<HTMLButtonElement>('[data-row-id="a"] [data-table-drag]')!;fireEvent.keyDown(first,{key:'End'});
 expect(ref.current!.getData().map(row=>row.id)).toEqual(['c','b','a']);expect(onReorder).toHaveBeenCalledTimes(1);expect(onReorder.mock.calls[0][0]).toMatchObject({fromIndex:0,toIndex:2,row:{id:'a'}});expect(ref.current!.getSelectedRows().map(row=>row.id)).toEqual(['a']);
});
