import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createRef } from "react";
import { Slider } from "../src/kit/controls";
import { MaterialFluidProvider } from "../src/kit/provider";

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(240);
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn() })));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("Slider surface compatibility and source additions", () => {
  it("retains native span refs, array callbacks, form fields and debounced wheel commits", async () => {
    const changed = vi.fn(), committed = vi.fn(), ref = createRef<HTMLSpanElement>();
    const { container } = render(<MaterialFluidProvider motion="expressive"><form><Slider ref={ref} label="Volume" name="volume" defaultValue={[40]} onValueChange={changed} onValueCommit={committed} /></form></MaterialFluidProvider>);
    const thumb = screen.getByRole("slider", { name: "Volume" });
    fireEvent.wheel(thumb, { deltaY: -100, cancelable: true });
    expect(changed).toHaveBeenLastCalledWith([45]);
    expect(committed).not.toHaveBeenCalled();
    await waitFor(()=>expect(committed).toHaveBeenLastCalledWith([45]));
    expect(new FormData(container.querySelector("form")!).get("volume")).toBe("45");
    expect(ref.current?.classList.contains("mf-slider")).toBe(true);
    expect(thumb.getAttribute("aria-valuenow")).toBe("45");
  });
  it("formats heading and accessible values while constraining each range handle", () => {
    const { rerender, container } = render(<MaterialFluidProvider motion="expressive"><Slider label="Budget" value={[20, 80]} valueFormatter={value => `$${value}`} /></MaterialFluidProvider>);
    const thumbs = screen.getAllByRole("slider");
    expect(thumbs[0].getAttribute("aria-valuemax")).toBe("80");
    expect(thumbs[1].getAttribute("aria-valuemin")).toBe("20");
    expect(thumbs[0].getAttribute("aria-valuetext")).toBe("$20");
    expect(container.querySelector("output")?.textContent).toBe("$20 – $80");
    rerender(<MaterialFluidProvider motion="expressive"><Slider label="Budget" value={[20, 80]} showValue={false} valueFormatter={value => `$${value}`} /></MaterialFluidProvider>);
    expect(container.querySelector("output")).toBeNull();
    expect(screen.getAllByRole("slider")[1].getAttribute("aria-valuetext")).toBe("$80");
  });
  it("centers the active span on either side of an asymmetric range midpoint", () => {
    const { rerender, container } = render(<MaterialFluidProvider motion="expressive"><Slider label="Balance" min={10} max={30} value={[14]} centered /></MaterialFluidProvider>);
    const active = () => container.querySelector<HTMLElement>(".mf-slider-range");
    expect(active()?.style.insetInlineStart).toBe("20%");
    expect(active()?.style.width).toBe("30%");
    rerender(<MaterialFluidProvider motion="expressive"><Slider label="Balance" min={10} max={30} value={[26]} centered /></MaterialFluidProvider>);
    expect(active()?.style.insetInlineStart).toBe("50%");
    expect(active()?.style.width).toBe("30%");
    rerender(<MaterialFluidProvider motion="expressive"><Slider label="Balance" min={10} max={30} value={[20]} centered /></MaterialFluidProvider>);
    expect(active()).toBeNull();
  });
  it("uses custom tick labels at offset values and bounds dense ranges", () => {
    const { container, rerender } = render(<MaterialFluidProvider motion="expressive"><Slider label="Steps" min={10} max={30} step={5} ticks tickLabels={{ 10: "Low", 20: "Mid", 30: "High" }} /></MaterialFluidProvider>);
    expect(container.querySelectorAll(".mf-slider-tick")).toHaveLength(3);
    const marks = container.querySelectorAll(".mf-slider-tick");
    expect(marks[0].getAttribute("style")).toContain("25%");
    expect(marks[marks.length - 1].getAttribute("style")).toContain("75%");
    expect(container.querySelectorAll(".mf-slider-tick-label").length).toBe(1);
    expect(container.querySelector(".mf-slider-tick-label")?.textContent).toBe("Mid");
    rerender(<MaterialFluidProvider motion="expressive"><Slider label="Steps" min={0} max={100000} step={0.01} ticks /></MaterialFluidProvider>);
    expect(container.querySelectorAll(".mf-slider-tick").length).toBeLessThanOrEqual(101);
    expect(container.querySelectorAll(".mf-slider-tick").length).toBeGreaterThan(0);
    expect(container.querySelectorAll(".mf-slider-tick")[0].getAttribute("style")).toContain("10%");
  });
  it("inherits Persian direction from the shared provider", () => {
    const { container } = render(<MaterialFluidProvider locale="fa" motion="expressive"><Slider label="صدا" defaultValue={[40]} /></MaterialFluidProvider>);
    expect(container.querySelector(".mf-slider")?.getAttribute("dir")).toBe("rtl");
  });
  it("suppresses ticks and their label spacing in continuous mode, restoring them in stepped mode", () => {
    const { container, rerender } = render(<MaterialFluidProvider motion="expressive"><Slider label="Steps" mode="continuous" step={10} ticks tickLabels={{ 0: "Low", 100: "High" }} /></MaterialFluidProvider>);
    expect(container.querySelectorAll(".mf-slider-tick")).toHaveLength(0);
    expect(container.querySelector("[data-tick-labels]")).toBeNull();
    rerender(<MaterialFluidProvider motion="expressive"><Slider label="Steps" mode="stepped" step={10} ticks tickLabels={{ 10: "Low", 90: "High" }} /></MaterialFluidProvider>);
    expect(container.querySelectorAll(".mf-slider-tick")).toHaveLength(9);
    expect(container.querySelectorAll(".mf-slider-tick-label")).toHaveLength(2);
  });
  it("adapts vertical direction, below-track heading and at-min inset content without leaking props", () => {
    const { container } = render(<MaterialFluidProvider motion="expressive"><Slider label="Volume" defaultValue={[0]} orientation="vertical" topToBottom color="secondary" labelPosition="end" icon={<svg data-testid="external" />} insetIcon={<span>volume</span>} insetIconAtMin={<span>muted</span>} /></MaterialFluidProvider>);
    expect(screen.getByRole("slider").getAttribute("aria-orientation")).toBe("vertical");
    expect(container.querySelector(".mf-slider-field")?.getAttribute("data-label-end")).toBe("true");
    expect(container.querySelector(".mf-slider-field")?.getAttribute("data-slider-color")).toBe("secondary");
    expect(container.querySelector(".mf-slider-inset-icon")?.textContent).toBe("muted");
    expect(container.querySelector(".mf-slider")?.hasAttribute("topToBottom")).toBe(false);
    expect(screen.getByTestId("external")).toBeTruthy();
  });
});
