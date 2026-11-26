import { act, cleanup, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Select, type SelectHandle } from "../src/kit/forms";
import { MaterialFluidProvider } from "../src/kit/provider";
import { SelectOption, selectOptionsFromChildren } from "../src/kit/select";

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn() })));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
const options = [{ id: "a", text: "Alpha" }, { id: "b", text: "Beta", disabled: true }, { id: "c", text: "Charlie" }];
const wrap = (children: React.ReactNode) => <MaterialFluidProvider motion="expressive">{children}</MaterialFluidProvider>;
describe("Select shared source API", () => {
  it("reads declarative labels, rich text, fragments and missing-value fallback", () => {
    const options = selectOptionsFromChildren(<><SelectOption><strong>Rich</strong> option</SelectOption><SelectOption value="group" label="Group"><SelectOption value="a" label="Alpha">Other text</SelectOption></SelectOption></>);
    expect(options[0]).toMatchObject({ id: "Rich option", text: "Rich option" });
    expect(options[1]).toMatchObject({ id: "group", text: "Group", hasSubmenu: true, submenu: [{ id: "a", text: "Alpha" }] });
  });
  it("keeps the native button ref and quiet synchronous value/options methods", () => {
    const ref = createRef<SelectHandle>(), change = vi.fn();
    render(wrap(<Select ref={ref} options={options} defaultValue="a" autoComplete="off" dir="rtl" on={{ change }} />));
    const api = ref.current!;
    expect(api).toBeInstanceOf(HTMLButtonElement);
    expect(screen.getByRole("combobox", { name: "Select" })).toBe(api);
    expect(api.textField.input).toBe(api);
    expect(api.textField.element).toBe(api.element);
    expect(api.element.getAttribute("dir")).toBe("rtl");
    expect(api.element.querySelector("select")?.getAttribute("autocomplete")).toBe("off");
    expect(api.getSelectedOption()).toBe(options[0]);
    act(() => { expect(api.setValue("c").getValue()).toBe("c"); });
    expect(screen.getByRole("combobox").textContent).toContain("Charlie");
    act(() => api.setOptions([{ id: "c", text: "Updated" }]));
    expect(api.getText()).toBe("Updated");
    act(() => api.setOptions(options.slice(0, 1)));
    expect(api.getValue()).toBeNull();
    act(() => api.textField.setLabel("Updated choice").setSupportingText("Normal help").setError(true, "Error help"));
    expect(screen.getByRole("combobox", { name: "Updated choice" })).toBe(api);
    expect(screen.getByText("Error help")).toBeTruthy();
    act(() => api.clearError()); expect(screen.getByText("Normal help")).toBeTruthy();
    expect(change).not.toHaveBeenCalled();
  });
});
