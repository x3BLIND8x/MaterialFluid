import { describe, expect, it, vi } from "vitest";
import { SliderModel } from "../src/kit/slider-state";
import type { SliderEvent } from "../src/kit/slider-types";

describe("Slider source model contracts", () => {
  it("retains the owner default and supplies max for an unspecified range end", () => {
    expect(new SliderModel().getValue()).toBe(40);
    const slider = new SliderModel({ value: 20, range: true, min: 10, max: 90 });
    expect(slider.getValue()).toBe(20); expect(slider.getSecondValue()).toBe(90);
    expect(new SliderModel({ value: [10, 30, 70] }).values).toEqual([10, 30, 70]);
  });
  it("clamps, rounds from min and keeps range handles from crossing", () => {
    const slider = new SliderModel({ value: 25, secondValue: 75, range: true, min: 5, max: 95, step: 10 });
    expect(slider.setValue(41).getValue()).toBe(45);
    slider.setValue(1000); expect(slider.getValue()).toBe(75);
    slider.setSecondValue(-100); expect(slider.getSecondValue()).toBe(75);
    slider.setValue(-100).setSecondValue(1000); expect(slider.values).toEqual([5, 95]);
  });
  it("keeps setters silent and explicit change payloads coherent and chainable", () => {
    const change = vi.fn(), model = vi.fn();
    const slider = new SliderModel({ value: 20, range: true, secondValue: 80, on: { change }, onModelChange: model });
    expect(slider.setValue(30)).toBe(slider); expect(change).not.toHaveBeenCalled();
    slider.setSecondValue(70, true);
    expect(change).toHaveBeenCalledOnce();
    const event: SliderEvent = change.mock.calls[0][0];
    expect(event).toMatchObject({ slider, value: 30, secondValue: 70, originalEvent: null, defaultPrevented: false });
    event.preventDefault(); expect(event.defaultPrevented).toBe(true);
    expect(model.mock.calls.map(call => call[0])).toEqual([[30, 80], [30, 70]]);
  });
  it("clamps both values on bound changes without rounding them when step changes", () => {
    const change = vi.fn(), slider = new SliderModel({ value: [10, 90], on: { change } });
    slider.setMin(20).setMax(80).setStep(7);
    expect(slider.values).toEqual([20, 80]); expect(slider.getStep()).toBe(7);
    expect(change).not.toHaveBeenCalled();
    slider.setMin(100); expect(slider.values).toEqual([100, 100]); expect(slider.getMax()).toBe(100);
  });
  it("ignores non-finite setters and supports continuous values with step zero", () => {
    const slider = new SliderModel({ value: 12.5, step: 0 });
    slider.setValue(12.34567); expect(slider.getValue()).toBe(12.34567);
    slider.setValue(NaN).setMin(-Infinity).setMax(Infinity).setStep(NaN);
    expect(slider.getValue()).toBe(12.34567); expect(slider.getMin()).toBe(0); expect(slider.getMax()).toBe(100);
  });
  it("keeps secondary setters inert for single handles", () => {
    const change = vi.fn(), slider = new SliderModel({ on: { change } });
    slider.setSecondValue(70, true); expect(slider.getSecondValue()).toBeNull(); expect(change).not.toHaveBeenCalled();
  });
  it("separates input and explicit change while preserving native event identity", () => {
    const inputs: SliderEvent[] = [], changes: SliderEvent[] = [], event = new Event("pointermove");
    const slider = new SliderModel({ on: { input: payload => inputs.push(payload), change: payload => changes.push(payload) } });
    slider.receive([45.25], event); expect(inputs).toHaveLength(1); expect(changes).toHaveLength(0);
    expect(inputs[0].originalEvent).toBe(event); expect(inputs[0].value).toBe(45.25);
    slider.emit("change", event); expect(changes[0].value).toBe(45.25);
  });
  it("does not confuse removing the same callback from two event types", () => {
    const shared = vi.fn(), slider = new SliderModel({ on: { input: shared, change: shared } });
    slider.off("change", shared).receive([50]); expect(shared).toHaveBeenCalledOnce();
    slider.emit("change"); expect(shared).toHaveBeenCalledOnce();
    slider.on("change", shared).emit("change"); expect(shared).toHaveBeenCalledTimes(2);
  });
  it("calls configured handlers before later listeners and stops synchronously on destroy", () => {
    const later = vi.fn(), order: string[] = [];
    const slider = new SliderModel({ on: { change: () => order.push("config") } });
    slider.on("change", () => { order.push("listener"); slider.destroy(); }).on("change", later);
    slider.setValue(55, true); expect(order).toEqual(["config", "listener"]); expect(later).not.toHaveBeenCalled();
    slider.setValue(60, true); expect(slider.getValue()).toBe(55);
  });
  it("keeps framework synchronization silent while retaining model updates for methods", () => {
    const changed = vi.fn(), slider = new SliderModel({ onModelChange: changed });
    slider.synchronize(() => slider.setValue(10).setSecondValue(50).setMin(5));
    expect(changed).not.toHaveBeenCalled(); slider.setValue(20); expect(changed).toHaveBeenCalledWith([20]);
  });
  it("exposes source appearance/content methods without changing values", () => {
    const slider = new SliderModel();
    slider.disable().enable().setSize("lg").setColor("tertiary").showTicks(true).showCurrentValue(false).setLabel("Volume").setIcon("volume").setInsetIcon("volume", "mute");
    expect(slider.isDisabled()).toBe(false); expect(slider.getSize()).toBe("lg"); expect(slider.getColor()).toBe("tertiary");
    expect(slider.ticks).toBe(true); expect(slider.showValue).toBe(false); expect(slider.getLabel()).toBe("Volume");
    expect(slider.getIcon()).toBe("volume"); expect(slider.insetIconAtMin).toBe("mute"); expect(slider.getValue()).toBe(40);
  });
  it.each([
    ["horizontal", false, false, "ArrowRight", 41], ["horizontal", false, true, "ArrowRight", 39],
    ["horizontal", false, true, "ArrowUp", 41], ["vertical", false, false, "ArrowUp", 41],
    ["vertical", true, false, "ArrowUp", 39], ["vertical", true, false, "ArrowRight", 41],
  ] as const)("follows %s track direction, top-to-bottom %s, RTL %s for %s", (orientation, topToBottom, rtl, key, expected) => {
    const slider = new SliderModel({ orientation, topToBottom });
    const event = new KeyboardEvent("keydown", { key, cancelable: true });
    expect(slider.key(key, 0, rtl, false, event)).toBe(true); expect(slider.getValue()).toBe(expected); expect(event.defaultPrevented).toBe(true);
  });
  it("implements shift/page/home/end with other-handle limits and leaves Tab alone", () => {
    const slider = new SliderModel({ value: [20, 80], step: 5 });
    const key = (key: string, index = 0, shift = false) => slider.key(key, index, false, shift, new KeyboardEvent("keydown", { key }));
    key("ArrowRight", 0, true); expect(slider.getValue()).toBe(70);
    key("PageUp"); expect(slider.getValue()).toBe(80);
    key("Home", 1); expect(slider.getSecondValue()).toBe(80);
    key("Home"); expect(slider.getValue()).toBe(0);
    key("End", 1); expect(slider.getSecondValue()).toBe(100);
    expect(key("Tab")).toBe(false); slider.disable(); expect(key("End")).toBe(false);
  });
});
