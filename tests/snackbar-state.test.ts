import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {SnackbarCountdown,SnackbarModel,snackbarDuration,snackbarPosition,snackbarShortcut} from '../src/kit/snackbar-state';
import {createSnackbarQueue} from '../src/kit/snackbar-queue';

describe('Snackbar source lifecycle and queue',()=>{
 beforeEach(()=>vi.useFakeTimers());
 afterEach(()=>vi.useRealTimers());
 function setup(){const queue=createSnackbarQueue(200);return {queue,make:(message:string,extra:Partial<ConstructorParameters<typeof SnackbarModel>[0]>={})=>new SnackbarModel({message,duration:0,...extra},queue)};}
 it('publishes synchronous state and ordered events, with idempotent activation',()=>{
  const {make}=setup(),model=make('Saved'),events:string[]=[];
  for(const type of ['open','close','dismiss'] as const)model.on(type,event=>events.push(`${type}:${model.getSnapshot().state}:${event.reason??''}`));
  model.show().show();expect(model.getSnapshot().state).toBe('visible');
  model.close().close();expect(events).toEqual(['open:visible:','close:hidden:api','dismiss:hidden:api']);
 });
 it('queues FIFO with a 200ms gap and silently cancels waiting entries',()=>{
  const {make,queue}=setup(),a=make('a'),b=make('b'),c=make('c'),closed=vi.fn();
  b.on('close',closed).on('dismiss',closed);a.show();b.show();c.show();
  expect(b.getSnapshot().state).toBe('queued');b.close();expect(closed).not.toHaveBeenCalled();
  a.close();vi.advanceTimersByTime(199);expect(c.getSnapshot().state).toBe('queued');
  vi.advanceTimersByTime(1);expect(c.getSnapshot().state).toBe('visible');expect(queue.getLength()).toBe(1);
  b.show();expect(b.getSnapshot().state).toBe('queued');c.close();vi.advanceTimersByTime(200);expect(b.getSnapshot().state).toBe('visible');
 });
 it('replace and clear evict the active item but silently release pending items',()=>{
  const {make,queue}=setup(),a=make('a'),b=make('b'),c=make('c',{queueBehavior:'replace'}),events:string[]=[];
  a.on('close',e=>events.push(`a:${e.reason}`));b.on('close',()=>events.push('b'));c.on('close',e=>events.push(`c:${e.reason}`));
  a.show();b.show();c.show();expect(events).toEqual(['a:queue']);expect(b.getSnapshot().state).toBe('hidden');expect(c.getSnapshot().state).toBe('visible');
  b.show();queue.clear();expect(events).toEqual(['a:queue','c:queue']);expect(b.getSnapshot().state).toBe('hidden');expect(queue.getLength()).toBe(0);
 });
 it('destroy emits no close events and releases the next item',()=>{
  const {make}=setup(),a=make('a'),b=make('b'),closed=vi.fn();a.on('close',closed).on('dismiss',closed);
  a.show();b.show();a.destroy();a.show();vi.advanceTimersByTime(200);
  expect(closed).not.toHaveBeenCalled();expect(a.getSnapshot().destroyed).toBe(true);expect(b.getSnapshot().state).toBe('visible');
 });
 it('a detached active surface cannot block new messages',()=>{
  const {make}=setup(),a=make('a'),b=make('b');a.bindElement(document.createElement('div'));a.show();b.show();expect(b.getSnapshot().state).toBe('visible');
 });
 it('restarting from an action callback does not close the fresh lifecycle',()=>{
  const {make,queue}=setup(),a=make('a',{action:'Undo'});let opened=0;a.on('open',()=>opened++);
  a.on('action',()=>{a.close();a.show();});a.show();a.action();
  expect(opened).toBe(2);expect(a.getSnapshot().state).toBe('visible');expect(queue.getLength()).toBe(1);
 });
 it('resets the full visible countdown when setDuration is called',()=>{
  const {make}=setup(),a=make('a',{duration:1000}),closed=vi.fn();a.on('close',closed);a.show();vi.advanceTimersByTime(900);a.setDuration(1000);
  vi.advanceTimersByTime(999);expect(closed).not.toHaveBeenCalled();vi.advanceTimersByTime(1);expect(closed).toHaveBeenCalledWith({reason:'timeout',originalEvent:null});
 });
 it('expires waiting messages from assignment without ever opening them',()=>{
  const {make,queue}=setup(),a=make('a'),b=make('b',{duration:1000}),opened=vi.fn();b.on('open',opened);
  a.show();b.show();vi.advanceTimersByTime(1000);expect(b.getSnapshot().state).toBe('hidden');expect(opened).not.toHaveBeenCalled();expect(queue.getLength()).toBe(1);
  a.close();vi.advanceTimersByTime(200);expect(b.getSnapshot().state).toBe('hidden');
 });
 it('shows one and promotes FIFO with only the remaining assigned lifetime',()=>{
  const queue=createSnackbarQueue(),models=Array.from({length:3},(_,index)=>new SnackbarModel({message:String(index),duration:index===1?2000:0},queue));
  models.forEach(model=>model.show());expect(models.map(model=>model.getSnapshot().state)).toEqual(['visible','queued','queued']);
  vi.advanceTimersByTime(800);models[0].close();vi.advanceTimersByTime(200);expect(models[1].getSnapshot().state).toBe('visible');
  vi.advanceTimersByTime(999);expect(models[1].getSnapshot().state).toBe('visible');vi.advanceTimersByTime(1);expect(models[1].getSnapshot().state).toBe('hidden');
  vi.advanceTimersByTime(200);expect(models[2].getSnapshot().state).toBe('visible');queue.clear();
 });
 it('keeps explicit durations while reactive action changes resolve automatic durations',()=>{
  const queue=createSnackbarQueue(),a=new SnackbarModel({message:'Saved'},queue);
  expect(a.getSnapshot().duration).toBe(4000);a.sync({action:'Undo'},['action']);expect(a.getSnapshot().duration).toBe(0);
  a.sync({action:''},['action']);expect(a.getSnapshot().duration).toBe(4000);a.setDuration(8000);a.sync({action:'Undo'},['action']);expect(a.getSnapshot().duration).toBe(8000);
  a.sync({duration:undefined},['duration']);expect(a.getSnapshot().duration).toBe(0);a.setAction('');expect(a.getSnapshot().duration).toBe(0);
 });
 it('emits action before close and dismiss with the originating DOM event',()=>{
  const {make}=setup(),a=make('Saved',{action:'Undo'}),event=new Event('click'),events:string[]=[];
  for(const type of ['action','close','dismiss'] as const)a.on(type,payload=>{expect(payload.originalEvent).toBe(event);events.push(type);});
  a.show().action(event);expect(events).toEqual(['action','close','dismiss']);expect(a.getSnapshot().state).toBe('hidden');
 });
 it('keeps pointer and focus holds independent while preserving elapsed time',()=>{
  const expired=vi.fn(),timer=new SnackbarCountdown(1000,expired);timer.start();vi.advanceTimersByTime(300);timer.hold('pointer',true);timer.hold('focus',true);
  vi.advanceTimersByTime(5000);timer.hold('pointer',false);vi.advanceTimersByTime(5000);expect(expired).not.toHaveBeenCalled();timer.hold('focus',false);
  vi.advanceTimersByTime(699);expect(expired).not.toHaveBeenCalled();vi.advanceTimersByTime(1);expect(expired).toHaveBeenCalledTimes(1);
  timer.start();timer.destroy();vi.advanceTimersByTime(5000);expect(expired).toHaveBeenCalledTimes(1);
 });
 it('normalizes duration, logical positions and non-character focus shortcuts',()=>{
  expect(snackbarDuration(undefined,false)).toBe(4000);expect(snackbarDuration(undefined,true)).toBe(0);expect(snackbarDuration('long',false)).toBe(10000);
  for(const value of [0,-1,NaN,Infinity])expect(snackbarDuration(value,false)).toBe(0);
  expect(snackbarPosition('start')).toBe('start');expect(snackbarPosition()).toBe('center');expect(snackbarShortcut()).toBe('F8');
  for(const value of [false,'off','false','','x'] as const)expect(snackbarShortcut(value)).toBe('');
  expect(snackbarShortcut(' F9 ')).toBe('F9');expect(()=>new SnackbarModel({message:''})).toThrow('message is required');
 });
});
