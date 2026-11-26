import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CheckboxGroup } from "../src/kit/checkbox-group";
import { MaterialFluidProvider } from "../src/kit/provider";

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
const items = [{ id: "email", label: "Email", checked: true }, { id: "sms", label: "SMS" }];

describe("collapsible CheckboxGroup", () => {
  it("resets all default selections atomically and respects cancellation", async () => {
    let cancel = false;
    const {container} = render(<MaterialFluidProvider motion="expressive"><form onReset={event => {if(cancel)event.preventDefault();}}><CheckboxGroup label="Group" name="channels" defaultValue={["email","sms"]} items={items} /></form></MaterialFluidProvider>);
    const form=container.querySelector('form')!;
    fireEvent.click(screen.getByRole('checkbox',{name:'Group'}));
    await act(async()=>{form.reset();await Promise.resolve();});
    expect(new FormData(form).getAll('channels')).toEqual(['email','sms']);
    fireEvent.click(screen.getByRole('checkbox',{name:'Group'}));cancel=true;
    await act(async()=>{form.reset();await Promise.resolve();});
    expect(new FormData(form).getAll('channels')).toEqual([]);
  });
  it("keeps selection and successful form entries while collapsed, independently of the parent", () => {
    const { container } = render(<MaterialFluidProvider motion="expressive"><form><CheckboxGroup label="Notifications" name="channels" items={items} collapsible /></form></MaterialFluidProvider>);
    const values = () => new FormData(container.querySelector("form")!).getAll("channels");
    expect(values()).toEqual(["email"]);
    fireEvent.click(screen.getByRole("button", { name: "Collapse Notifications" }));
    expect(screen.getAllByRole("checkbox")).toHaveLength(1);
    expect(values()).toEqual(["email"]);
    const parent = screen.getByRole("checkbox", { name: "Notifications" });
    fireEvent.click(parent); expect(values()).toEqual(["email", "sms"]);
    fireEvent.click(parent); expect(values()).toEqual([]);
    fireEvent.click(screen.getByRole("button", { name: "Expand Notifications" }));
    expect(screen.getAllByRole("checkbox")).toHaveLength(3);
  });
  it("supports controlled expansion, defaults open and retains disabled child selections", () => {
    const expanded = vi.fn(), selected = vi.fn();
    render(<MaterialFluidProvider motion="expressive"><CheckboxGroup label="Options" items={[{ id: "fixed", label: "Fixed", checked: true, disabled: true }, { id: "choice", label: "Choice" }]} collapsible expanded={false} onExpandedChange={expanded} onValueChange={selected} /></MaterialFluidProvider>);
    fireEvent.click(screen.getByRole("button", { name: "Expand Options" }));
    expect(expanded).toHaveBeenCalledExactlyOnceWith(true);
    expect(screen.getByRole("button", { name: "Expand Options" }).getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(screen.getByRole("checkbox", { name: "Options" }));
    expect(selected).toHaveBeenCalledWith(["fixed", "choice"]);
  });
});
