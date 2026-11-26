import {describe,it,expect,vi} from 'vitest';
import {ToolbarModel,resolveToolbarLayout} from '../src/kit/toolbar-state';

describe('Toolbar source layout and scroll contracts',()=>{
  it('settles layout choices supported by each presentation without exposing elevation',()=>{
    expect(resolveToolbarLayout({orientation:'vertical',placement:'start'})).toMatchObject({variant:'docked',orientation:'horizontal',placement:'bottom',arrangement:'start',color:'standard',scrollThreshold:40});
    expect(resolveToolbarLayout({variant:'floating',orientation:'vertical',placement:'top',fabPosition:'start'})).toMatchObject({orientation:'vertical',placement:'end',fabPosition:'start'});
    expect(resolveToolbarLayout({variant:'floating',placement:'end'}).placement).toBe('bottom');
    expect(resolveToolbarLayout({variant:'floating',orientation:'vertical',placement:'none'}).placement).toBe('none');
    expect(resolveToolbarLayout({})).not.toHaveProperty('elevated');
  });
  it('exits only after accumulated threshold movement, follows reversal anchors and restores at top',()=>{
    const model=new ToolbarModel({scrollBehavior:'exit'}),seen:string[]=[];model.on('hide',()=>seen.push('hide')).on('show',()=>seen.push('show'));
    model.trackScroll(10).trackScroll(39);expect(model.getSnapshot().visible).toBe(true);
    model.trackScroll(40).trackScroll(200);expect(model.getSnapshot().visible).toBe(false);
    model.trackScroll(170);expect(model.getSnapshot().visible).toBe(false);
    model.trackScroll(160);expect(model.getSnapshot().visible).toBe(true);
    model.trackScroll(200).trackScroll(0);expect(model.getSnapshot().visible).toBe(true);expect(seen).toEqual(['hide','show','hide','show']);
  });
  it('collapses docked bars while retaining visibility, with one collapse/expand event per transition',()=>{
    const model=new ToolbarModel({scrollBehavior:'collapse'}),seen:string[]=[];for(const event of ['show','hide','collapse','expand'] as const)model.on(event,()=>seen.push(event));
    model.trackScroll(39);expect(model.getSnapshot().collapsed).toBe(false);
    model.trackScroll(45).trackScroll(46).trackScroll(49);expect(model.getSnapshot()).toMatchObject({visible:true,collapsed:true});
    model.trackScroll(200).trackScroll(120);expect(model.getSnapshot().collapsed).toBe(false);
    model.trackScroll(160).trackScroll(0).trackScroll(0);expect(seen).toEqual(['collapse','expand','collapse','expand']);
  });
  it('leaves floating collapse and none behavior inactive',()=>{
    const floating=new ToolbarModel({variant:'floating',scrollBehavior:'collapse'}),normal=new ToolbarModel();
    const callback=vi.fn();floating.on('collapse',callback);floating.trackScroll(500).trackScroll(0);normal.trackScroll(500);
    expect(floating.getSnapshot()).toEqual({visible:true,collapsed:false,color:'standard'});expect(normal.getSnapshot().visible).toBe(true);expect(callback).not.toHaveBeenCalled();
  });
  it('emits settled manual visibility once and retains the last reentrant request',()=>{
    const model=new ToolbarModel(),seen:string[]=[];model.on('hide',()=>{expect(model.getSnapshot().visible).toBe(false);seen.push('hide');model.show();}).on('show',()=>seen.push('show'));
    model.hide().show();expect(model.getSnapshot().visible).toBe(true);expect(seen).toEqual(['hide','show']);
  });
  it('normalizes color quietly and clears unsupported collapse on reconfiguration',()=>{
    const model=new ToolbarModel({scrollBehavior:'collapse'}),callback=vi.fn();model.on('expand',callback);model.trackScroll(40).setColor('vibrant');expect(model.getSnapshot().color).toBe('vibrant');
    model.configure({variant:'floating',color:'vibrant',scrollBehavior:'collapse'});expect(model.getSnapshot()).toEqual({visible:true,collapsed:false,color:'vibrant'});expect(callback).not.toHaveBeenCalled();model.setColor('invalid');expect(model.getSnapshot().color).toBe('standard');
  });
  it('handles zero threshold without duplicate-event flashes and ignores invalid samples',()=>{
    const model=new ToolbarModel({scrollBehavior:'exit',scrollThreshold:0});model.trackScroll(1).trackScroll(1);expect(model.getSnapshot().visible).toBe(false);model.trackScroll(NaN).trackScroll(Infinity).trackScroll(0);expect(model.getSnapshot().visible).toBe(true);
  });
  it('supports a current-scroll baseline and configurable threshold',()=>{
    const model=new ToolbarModel({scrollBehavior:'exit',scrollThreshold:100},200);model.trackScroll(299);expect(model.getSnapshot().visible).toBe(true);model.trackScroll(300);expect(model.getSnapshot().visible).toBe(false);model.resetScroll(600).trackScroll(501);expect(model.getSnapshot().visible).toBe(false);model.trackScroll(500);expect(model.getSnapshot().visible).toBe(true);
  });
  it('keeps snapshots stable, supports off/unsubscribe and suppresses all activity after destroy',()=>{
    const model=new ToolbarModel({scrollBehavior:'exit'}),observer=vi.fn(),event=vi.fn(),snapshot=model.getSnapshot();const stop=model.subscribe(observer);model.on('hide',event).off('hide',event);model.show().setColor('standard');expect(model.getSnapshot()).toBe(snapshot);model.hide();expect(observer).toHaveBeenCalledTimes(1);expect(event).not.toHaveBeenCalled();stop();model.show();model.destroy();model.hide().trackScroll(100).setColor('vibrant');expect(model.getSnapshot()).toEqual({visible:true,collapsed:false,color:'standard'});expect(observer).toHaveBeenCalledTimes(1);
  });
});
