import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TextField } from "../src/kit/forms";
import { MaterialFluidProvider } from "../src/kit/provider";

beforeEach(() => {
  if (typeof PointerEvent === "undefined") vi.stubGlobal("PointerEvent", class extends MouseEvent {
    readonly pointerId: number; readonly pointerType: string; readonly isPrimary: boolean;
    constructor(type: string, init: PointerEventInit = {}) { super(type, init); this.pointerId = init.pointerId ?? 1; this.pointerType = init.pointerType ?? "mouse"; this.isPrimary = init.isPrimary ?? true; }
  });
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn() })));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("Text Field reference content additions", () => {
  it("keeps affixes out of native successful values and preserves passive required labels", () => {
    const { container } = render(<MaterialFluidProvider motion="expressive"><form><TextField label="Amount" name="amount" defaultValue="12" prefixText="$" suffixText="USD" supportingText="Enter an amount" required noAsterisk /></form></MaterialFluidProvider>);
    const input = screen.getByRole("textbox", { name: "Amount" }) as HTMLInputElement;
    expect([...new FormData(container.querySelector("form")!)]).toEqual([["amount", "12"]]);
    expect(container.querySelector("[data-field-prefix]")?.textContent).toBe("$");
    expect(container.querySelector("[data-field-suffix]")?.textContent).toBe("USD");
    expect(input.required).toBe(true); expect(container.querySelector("label")?.textContent).toBe("Amount");
    expect(input.getAttribute("aria-describedby")).toContain("-help");
    fireEvent.click(container.querySelector("label")!); expect(document.activeElement).not.toBe(input);
  });
  it("makes labeled trailing art a keyboard action with the current value and native event", async () => {
    const trailing = vi.fn(), submitted = vi.fn(event => event.preventDefault()), user = userEvent.setup();
    const { rerender } = render(<MaterialFluidProvider motion="expressive"><form onSubmit={submitted}><TextField label="Name" defaultValue="Alex" leadingIcon="person" trailingIcon="close" trailingIconLabel="Clear text" onTrailingClick={trailing} /></form></MaterialFluidProvider>);
    const button = screen.getByRole("button", { name: "Clear text" }); button.focus(); await user.keyboard("{Enter}");
    expect(trailing).toHaveBeenCalledOnce(); expect(trailing.mock.calls[0][0].value).toBe("Alex"); expect(trailing.mock.calls[0][0].event).toBeInstanceOf(MouseEvent); expect(submitted).not.toHaveBeenCalled();
    rerender(<MaterialFluidProvider motion="expressive"><TextField label="Name" defaultValue="Alex" disabled trailingIcon="close" trailingIconLabel="Clear text" onTrailingClick={trailing} /></MaterialFluidProvider>);
    await user.click(screen.getByRole("button", { name: "Clear text" })); expect(trailing).toHaveBeenCalledOnce();
  });
  it("uses boolean error for helper semantics without losing counters or native aliases", () => {
    const { container, rerender } = render(<MaterialFluidProvider motion="expressive"><TextField label="Name" defaultValue="Al" supportingText="Try another name" error maxLength={10} readonly autocomplete="name" ariaLabel="Account name" /></MaterialFluidProvider>);
    const input = screen.getByRole("textbox", { name: "Account name" }) as HTMLInputElement;
    expect(input.readOnly).toBe(true); expect(input.autocomplete).toBe("name"); expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByRole("alert").textContent).toBe("Try another name");
    expect(screen.getByLabelText("2 of 10 characters")).toBeTruthy();
    rerender(<MaterialFluidProvider motion="expressive"><TextField label="Name" defaultValue="Al" supportingText="Try another name" error={false} maxLength={10} /></MaterialFluidProvider>);
    expect(screen.queryByRole("alert")).toBeNull(); expect(container.querySelector(".mf-field-hint")?.textContent).toBe("Try another name");
    expect(screen.getByRole("textbox").hasAttribute("readonly")).toBe(false);
  });
});
