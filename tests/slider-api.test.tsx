import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createRef, StrictMode, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Slider, type SliderHandle, type SliderEvent } from "../src/kit/controls";
import { MaterialFluidProvider } from "../src/kit/provider";

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn() })));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("Slider public source API", () => {
  it("adds synchronous native-ref methods and silent setters with source event identity", () => {
    const ref = createRef<SliderHandle>(), change = vi.fn(), changed = vi.fn();
    render(<MaterialFluidProvider motion="expressive"><Slider ref={ref} label="Volume" defaultValue={40} step={5} onChange={change} onValueChange={changed} /></MaterialFluidProvider>);
    const handle = ref.current!;
    expect(handle).toBeInstanceOf(HTMLSpanElement);
    expect(handle.element.classList.contains("mf-slider-field")).toBe(true);
    act(() => { expect(handle.setValue(52)).toBe(handle); expect(handle.getValue()).toBe(50); });
    expect(change).not.toHaveBeenCalled(); expect(changed).toHaveBeenCalledExactlyOnceWith(50);
    expect(screen.getByRole("slider").getAttribute("aria-valuenow")).toBe("50");
    act(() => { handle.setValue(61, true); });
    expect(change).toHaveBeenCalledOnce();
    const event = change.mock.calls[0][0] as SliderEvent;
    expect(event.slider).toBe(handle);
    expect([event.value, event.secondValue, event.originalEvent, event.detail]).toEqual([60, null, null, { value: 60 }]);
  });
  it("connects range keyboard source rules, independent upper updates and event ordering", () => {
    const ref = createRef<SliderHandle>(), events: string[] = [], input = vi.fn();
    render(<MaterialFluidProvider motion="expressive"><Slider ref={ref} label="Budget" defaultValue={20} range secondValue={80} step={5}
      on={{ input: () => events.push("configured") }} onInput={event => { input(event); events.push("react"); }} onChange={() => events.push("change")} /></MaterialFluidProvider>);
    const handle = ref.current!; handle.on("input", () => events.push("listener"));
    const [low, high] = screen.getAllByRole("slider");
    fireEvent.keyDown(low, { key: "PageUp" });
    expect(handle.getValue()).toBe(30); expect(events).toEqual(["configured", "react", "listener", "change"]);
    expect(input.mock.calls[0][0].originalEvent).toBeInstanceOf(KeyboardEvent);
    expect(input.mock.calls[0][0].detail).toEqual({ value: 30, secondValue: 80 });
    fireEvent.keyDown(high, { key: "ArrowLeft", shiftKey: true });
    expect(handle.getSecondValue()).toBe(30);
    fireEvent.keyDown(low, { key: "End" }); expect(handle.getValue()).toBe(30);
  });
  it("retains controlled array behavior and supports source numeric input controllers", () => {
    const requested = vi.fn();
    const { rerender } = render(<MaterialFluidProvider motion="expressive"><Slider label="Fixed" value={[40]} step={5} onValueChange={requested} /></MaterialFluidProvider>);
    fireEvent.wheel(screen.getByRole("slider"), { deltaY: -100, cancelable: true });
    expect(requested).toHaveBeenCalledWith([45]); expect(screen.getByRole("slider").getAttribute("aria-valuenow")).toBe("40");
    function Numeric() { const [value, setValue] = useState(20); return <Slider label="Live" value={value} step={5} onInput={event => setValue(event.value)} />; }
    rerender(<MaterialFluidProvider motion="expressive"><Numeric /></MaterialFluidProvider>);
    fireEvent.keyDown(screen.getByRole("slider"), { key: "ArrowRight" });
    expect(screen.getByRole("slider").getAttribute("aria-valuenow")).toBe("25");
  });
  it("submits source range names and quietly restores defaults, respecting canceled reset", async () => {
    const ref = createRef<SliderHandle>(), input = vi.fn(), change = vi.fn();
    const { container } = render(<MaterialFluidProvider motion="expressive"><form><Slider ref={ref} label="Range" name="range" defaultValue={20} range defaultSecondValue={80} onInput={input} onChange={change} /></form></MaterialFluidProvider>);
    const form = container.querySelector("form")!;
    act(() => { ref.current!.setSecondValue(90).setValue(30); });
    expect([...new FormData(form)]).toEqual([["range", "30"], ["range-end", "90"]]);
    await act(async () => form.reset());
    expect(ref.current!.getValue()).toBe(20); expect(ref.current!.getSecondValue()).toBe(80);
    expect(input).not.toHaveBeenCalled(); expect(change).not.toHaveBeenCalled();
    act(() => { ref.current!.setValue(35); });
    form.addEventListener("reset", event => event.preventDefault(), { once: true });
    await act(async () => form.reset()); expect(ref.current!.getValue()).toBe(35);
  });
  it("updates content/appearance methods, handles dynamic range and keeps native focus callbacks", () => {
    const ref = createRef<SliderHandle>(), focus = vi.fn(), forwarded = vi.fn();
    const { rerender, container } = render(<MaterialFluidProvider motion="expressive"><Slider ref={ref} label="Volume" defaultValue={40} onFocus={focus} on={{ focus: forwarded }} /></MaterialFluidProvider>);
    fireEvent.focus(screen.getByRole("slider")); expect(focus).toHaveBeenCalledOnce(); expect(forwarded).toHaveBeenCalledOnce();
    act(() => { ref.current!.setSize("lg").setColor("secondary").setLabel("Loudness").setIcon("volume-up").showTicks(true).showCurrentValue(false).disable(); });
    expect(ref.current!.getSize()).toBe("lg"); expect(ref.current!.getLabel()).toBe("Loudness");
    expect(container.querySelector(".mf-slider-field")?.getAttribute("data-slider-color")).toBe("secondary");
    expect(container.querySelector("output")).toBeNull(); expect(screen.getByRole("slider").getAttribute("aria-disabled")).toBe("true");
    rerender(<MaterialFluidProvider motion="expressive"><Slider ref={ref} label="Volume" defaultValue={40} range secondValue={75} /></MaterialFluidProvider>);
    expect(screen.getAllByRole("slider")).toHaveLength(2); expect(ref.current!.getSecondValue()).toBe(75);
  });
  it("honors disabled fieldsets and their first-legend exception", async () => {
    const ref = createRef<SliderHandle>();
    const { container } = render(<MaterialFluidProvider motion="expressive"><fieldset disabled><legend><Slider label="Legend" defaultValue={40} /></legend><Slider ref={ref} label="Outside legend" defaultValue={40} /></fieldset></MaterialFluidProvider>);
    expect(ref.current!.isDisabled()).toBe(true);
    expect(screen.getByRole("slider", { name: "Outside legend" }).getAttribute("aria-disabled")).toBe("true");
    expect(screen.getByRole("slider", { name: "Legend" }).getAttribute("aria-disabled")).toBeNull();
    await act(async () => { container.querySelector("fieldset")!.disabled = false; await Promise.resolve(); });
    expect(ref.current!.isDisabled()).toBe(false);
  });
  it("normalizes controlled values outside new bounds without repeated updates", () => {
    const { rerender } = render(<MaterialFluidProvider motion="expressive"><Slider label="Clamped" value={[0]} min={10} max={100} /></MaterialFluidProvider>);
    expect(screen.getByRole("slider").getAttribute("aria-valuenow")).toBe("10");
    rerender(<MaterialFluidProvider motion="expressive"><Slider label="Clamped" value={[95]} min={10} max={50} /></MaterialFluidProvider>);
    expect(screen.getByRole("slider").getAttribute("aria-valuenow")).toBe("50");
  });
  it("survives StrictMode and makes destruction and retained listener handles inert", async () => {
    const ref = createRef<SliderHandle>(), change = vi.fn();
    const { container, unmount } = render(<StrictMode><MaterialFluidProvider motion="expressive"><Slider ref={ref} label="Volume" defaultValue={40} /></MaterialFluidProvider></StrictMode>);
    await act(async () => Promise.resolve());
    const handle = ref.current!, events: SliderEvent[] = [];
    handle.on("change", event => events.push(event)).on("change", change);
    act(() => handle.setValue(50, true)); expect(events).toHaveLength(1);
    act(() => handle.destroy()); expect(container.querySelector(".mf-slider-field")).toBeNull();
    act(() => handle.setValue(60, true)); expect(handle.getValue()).toBe(50); expect(change).toHaveBeenCalledOnce();
    expect(handle.element).toBeInstanceOf(HTMLElement); unmount();
  });
});
