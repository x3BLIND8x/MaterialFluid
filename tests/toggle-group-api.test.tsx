import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { ToggleGroup, type ToggleGroupHandle } from "../src/kit/controls";
import { MaterialFluidProvider } from "../src/kit/provider";

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn() })));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
const options = [{ value: "a", label: "Alpha" }, { value: "b", label: "Beta", disabled: true }, { value: "c", label: "Gamma" }];
const wrap = (child: React.ReactNode) => <MaterialFluidProvider motion="expressive">{child}</MaterialFluidProvider>;

describe("ToggleGroup owner API", () => {
  it("keeps required selection and clears optional selection on repeat activation", () => {
    const change = vi.fn(), value = vi.fn();
    const { rerender } = render(wrap(<ToggleGroup label="View" options={options} defaultValue="a" onValueChange={value} onChange={change} />));
    fireEvent.click(screen.getByRole("button", { name: "Alpha" })); expect(change).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Gamma" })); expect(value).toHaveBeenCalledExactlyOnceWith("c"); expect(change).toHaveBeenCalledExactlyOnceWith({ value: "c", previousValue: "a" });
    fireEvent.click(screen.getByRole("button", { name: "Gamma" })); expect(change).toHaveBeenCalledTimes(1);
    rerender(wrap(<ToggleGroup label="View" options={options} defaultValue="a" required={false} onChange={change} />));
    fireEvent.click(screen.getByRole("button", { name: "Gamma" })); expect(change).toHaveBeenLastCalledWith({ value: "", previousValue: "c" });
  });
  it("uses roving keyboard focus, skips disabled options and respects vertical and RTL arrows", () => {
    const { rerender } = render(wrap(<ToggleGroup label="View" options={options} defaultValue="a" dir="rtl" />));
    fireEvent.keyDown(screen.getByRole("button", { name: "Alpha" }), { key: "ArrowLeft" });
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Gamma" }));
    expect(screen.getByRole("button", { name: "Gamma" }).getAttribute("aria-pressed")).toBe("true");
    rerender(wrap(<ToggleGroup label="View" options={options} defaultValue="a" orientation="vertical" />));
    fireEvent.keyDown(screen.getByRole("button", { name: "Gamma" }), { key: "ArrowDown" });
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Alpha" }));
    fireEvent.keyDown(document.activeElement!, { key: "End" }); expect(document.activeElement).toBe(screen.getByRole("button", { name: "Gamma" }));
  });
  it("offers quiet chainable methods, native refs, defensive options, and removable listeners", () => {
    const ref = createRef<ToggleGroupHandle>(), change = vi.fn(), callback = vi.fn();
    const { container } = render(wrap(<form><ToggleGroup ref={ref} label="View" options={options} name="view" defaultValue="a" onChange={change} /></form>));
    const api = ref.current!; expect(api.element).toBe(api); expect(api).toBeInstanceOf(HTMLDivElement);
    act(() => { expect(api.setValue("c").setRequired(false).disable()).toBe(api); });
    expect(api.getValue()).toBe("c"); expect(api.isRequired()).toBe(false); expect(api.isDisabled()).toBe(true); expect(change).not.toHaveBeenCalled();
    expect([...new FormData(container.querySelector("form")!)]).toEqual([]);
    act(() => { api.enable().setOptionDisabled("b", false).on("change", callback); });
    const copy = api.getOptions(); copy[0].label = "Changed"; expect(api.getOptions()[0].label).toBe("Alpha");
    fireEvent.click(screen.getByRole("button", { name: "Beta" })); expect(callback).toHaveBeenCalledExactlyOnceWith({ value: "b", previousValue: "c" });
    api.off("change", callback); fireEvent.click(screen.getByRole("button", { name: "Alpha" })); expect(callback).toHaveBeenCalledTimes(1);
    expect([...new FormData(container.querySelector("form")!)]).toEqual([["view", "a"]]);
    act(() => api.destroy()); expect(screen.queryByRole("group")).toBeNull();
  });
  it("keeps controlled values owned by the caller and labels icon-only options", () => {
    const change = vi.fn();
    render(wrap(<ToggleGroup label="View" options={[{ value: "a", label: "Alpha", icon: "check" }, { value: "c", label: "Gamma", icon: "close" }]} value="a" onValueChange={change} iconOnly />));
    fireEvent.click(screen.getByRole("button", { name: "Gamma" })); expect(change).toHaveBeenCalledExactlyOnceWith("c");
    expect(screen.getByRole("button", { name: "Alpha" }).getAttribute("aria-pressed")).toBe("true");
  });
  it("retains successful values with external forms and honors cancelled reset", async () => {
    const { container } = render(wrap(<><form id="external" /><ToggleGroup label="View" options={options} name="view" form="external" defaultValue="a" /></>));
    const form = container.querySelector("form")!;
    fireEvent.click(screen.getByRole("button", { name: "Gamma" })); expect(new FormData(form).get("view")).toBe("c");
    const cancel = (event: Event) => event.preventDefault(); form.addEventListener("reset", cancel);
    await act(async () => form.reset()); expect(new FormData(form).get("view")).toBe("c");
    form.removeEventListener("reset", cancel); await act(async () => form.reset()); expect(new FormData(form).get("view")).toBe("a");
  });
});
