import {describe, expect, it, vi} from 'vitest';
import {TopAppBarModel, normalizeTopAppBarType} from '../src/kit/top-app-bar-state';

describe('Top App Bar source scroll policy', () => {
  it('crosses the strict threshold once each way and compresses large bars', () => {
    const onScroll = vi.fn(), model = new TopAppBarModel({type:'large', onScroll});
    model.trackScroll(4); expect(onScroll).not.toHaveBeenCalled();
    model.trackScroll(5).trackScroll(120);
    expect(model.getSnapshot()).toEqual({type:'large',scrolled:true,compressed:true});
    model.trackScroll(4).trackScroll(0);
    expect(onScroll.mock.calls).toEqual([[true],[false]]);
  });
  it('keeps imperative state quiet and uses it as the next window baseline', () => {
    const onScroll = vi.fn(), model = new TopAppBarModel({type:'medium', onScroll});
    model.setScrollState(true); model.trackScroll(10);
    expect(onScroll).not.toHaveBeenCalled();
    model.trackScroll(0); expect(onScroll.mock.calls).toEqual([[false]]);
  });
  it('disables following independently of imperative state and compression', () => {
    const onScroll = vi.fn(), model = new TopAppBarModel({type:'medium',scrollable:false,compressible:false,onScroll});
    model.trackScroll(100); expect(model.getSnapshot().scrolled).toBe(false);
    model.setScrollState(true); expect(model.getSnapshot().compressed).toBe(false);
    model.configure({type:'medium',scrollable:false});
    expect(model.getSnapshot().compressed).toBe(true);
    expect(onScroll).not.toHaveBeenCalled();
  });
  it('preserves scroll state through type changes and only expands tall types', () => {
    const model = new TopAppBarModel(); model.setScrollState(true);
    for (const type of ['center','small','large','medium'] as const) {
      model.setType(type);expect(model.getSnapshot()).toEqual({type,scrolled:true,compressed:type==='large'||type==='medium'});
    }
    expect(normalizeTopAppBarType('unknown')).toBe('small');
  });
  it('keeps snapshots stable and stops subscriptions and callbacks after cleanup', () => {
    const listener = vi.fn(), onScroll = vi.fn(), model = new TopAppBarModel({onScroll});
    const snapshot = model.getSnapshot(), unsubscribe = model.subscribe(listener);
    model.trackScroll(0);expect(model.getSnapshot()).toBe(snapshot);
    model.trackScroll(8);expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();model.trackScroll(0);expect(listener).toHaveBeenCalledTimes(1);
    model.destroy();model.trackScroll(8).setType('large');expect(onScroll.mock.calls).toEqual([[true],[false]]);
    expect(model.getSnapshot().type).toBe('small');
  });
});
