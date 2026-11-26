import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { TextField, Textarea, type TextFieldHandle, type MultilineTextFieldHandle } from "../src/kit/forms";
import { MaterialFluidProvider } from "../src/kit/provider";

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn() })));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
const wrap = (children: React.ReactNode) => <MaterialFluidProvider motion="expressive">{children}</MaterialFluidProvider>;

describe("Text Field native-compatible public API", () => {
  it("preserves page-owned description ids set through the native API while helpers come and go", () => {
    const ref = createRef<TextFieldHandle>();
    render(wrap(<><p id="page-hint">Page hint</p><TextField ref={ref} label="Name" /></>));
    const api = ref.current!;
    act(() => api.setAttribute("aria-describedby", "page-hint").setSupportingText("Field help"));
    expect(api.getAttribute("aria-describedby")).toContain("page-hint");
    expect(api.getAttribute("aria-describedby")).toContain(api.supportingTextElement!.id);
    act(() => api.removeSupportingText()); expect(api.getAttribute("aria-describedby")).toBe("page-hint");
    act(() => api.removeAttribute("aria-describedby").setSupportingText("New help"));
    expect(api.getAttribute("aria-describedby")).not.toContain("page-hint");
    expect(api.getAttribute("aria-describedby")).toContain(api.supportingTextElement!.id);
  });

  it("deduplicates callback props with subscriptions and lets off remove the configured listener", () => {
    const ref = createRef<TextFieldHandle>(), trailing = vi.fn(), committed = vi.fn();
    render(wrap(<TextField ref={ref} label="Name" defaultValue="Alex" trailingIcon="close" trailingIconLabel="Clear" onTrailingClick={trailing} onCommit={committed} />));
    const api = ref.current!; api.on("trailing", trailing).on("change", committed);
    fireEvent.click(screen.getByRole("button", { name: /^Clear$/ })); expect(trailing).toHaveBeenCalledOnce();
    fireEvent.change(api); expect(committed).toHaveBeenCalledOnce();
    api.off("trailing", trailing).off("change", committed);
    fireEvent.click(screen.getByRole("button", { name: /^Clear$/ })); fireEvent.change(api);
    expect(trailing).toHaveBeenCalledTimes(1); expect(committed).toHaveBeenCalledTimes(1);
  });

  it("shares quiet methods, event payloads and content slots with a real multiline textarea", () => {
    const ref = createRef<MultilineTextFieldHandle>(), input = vi.fn();
    const { container } = render(wrap(<form><Textarea ref={ref} label="Notes" name="notes" defaultValue={"Line one\nLine two"} maxLength={100} prefixText=">" supportingText="Multiple lines" /></form>));
    const api = ref.current!; expect(api).toBeInstanceOf(HTMLTextAreaElement); expect(api.input).toBe(api);
    expect(api.field).toBe(container.querySelector(".mf-textarea-wrap")); expect(api.prefixTextElement?.textContent).toBe(">");
    api.on("input", input);
    act(() => api.setValue("New\nNote").setSuffixText("END").setTrailingIcon("close", "Clear notes"));
    expect(new FormData(container.querySelector("form")!).get("notes")).toBe("New\nNote"); expect(api.suffixTextElement?.textContent).toBe("END"); expect(api.trailingIcon?.tagName).toBe("BUTTON");
    expect(input).not.toHaveBeenCalled(); expect(screen.getByLabelText("8 of 100 characters")).toBeTruthy();
    fireEvent.input(api, { target: { value: "Typed" } }); expect(input).toHaveBeenCalledExactlyOnceWith({ value: "Typed", isEmpty: false, isAutofilled: false });
  });

  it("keeps native refs, quiet chainable value changes, current counters and successful form values", () => {
    const ref = createRef<TextFieldHandle>(), input = vi.fn(), commit = vi.fn();
    const { container } = render(wrap(<form><TextField ref={ref} label="Name" name="name" defaultValue="Alex" maxLength={10} onCommit={commit} /></form>));
    const api = ref.current!; expect(api).toBeInstanceOf(HTMLInputElement); expect(api.input).toBe(api);
    expect(api.element).toBe(container.querySelector(".mf-field")); expect(api.field).toBe(container.querySelector(".mf-input-wrap"));
    api.on("input", input);
    act(() => { expect(api.setValue("Ada")).toBe(api); });
    expect(api.getValue()).toBe("Ada"); expect(screen.getByLabelText("3 of 10 characters")).toBeTruthy();
    expect(new FormData(container.querySelector("form")!).get("name")).toBe("Ada"); expect(input).not.toHaveBeenCalled(); expect(commit).not.toHaveBeenCalled();
  });
  it("registers exact value/focus payloads once, removes listeners and preserves native keyboard listeners", () => {
    const ref = createRef<TextFieldHandle>(), input = vi.fn(), change = vi.fn(), focus = vi.fn(), blur = vi.fn(), key = vi.fn(), commit = vi.fn();
    render(wrap(<TextField ref={ref} label="Name" onCommit={commit} />)); const api = ref.current!;
    api.on("input", input).on("input", input).on("change", change).on("focus", focus).on("blur", blur); api.addEventListener("keydown", key);
    fireEvent.input(api, { target: { value: "A" } }); expect(input).toHaveBeenCalledExactlyOnceWith({ value: "A", isEmpty: false, isAutofilled: false });
    fireEvent.change(api); expect(change).toHaveBeenCalledExactlyOnceWith({ value: "A", isEmpty: false, isAutofilled: false }); expect(commit).toHaveBeenCalledOnce();
    fireEvent.focus(api); fireEvent.blur(api); expect(focus).toHaveBeenCalledExactlyOnceWith({ isEmpty: false }); expect(blur).toHaveBeenCalledExactlyOnceWith({ isEmpty: false });
    fireEvent.keyDown(api, { key: "Enter" }); expect(key).toHaveBeenCalledOnce();
    api.off("input", input); fireEvent.input(api, { target: { value: "" } }); expect(input).toHaveBeenCalledTimes(1);
  });
  it("updates native attributes and helper relationships, restores normal support and reflects live slots", async () => {
    const ref = createRef<TextFieldHandle>();
    render(wrap(<TextField ref={ref} label="Name" defaultValue="Ada" supportingText="Normal help" aria-describedby="external-help" />)); const api = ref.current!;
    await act(async () => { api.setAttribute("maxlength", "6").setAttribute("required", ""); });
    expect(api.isRequired()).toBe(true); expect(screen.getByLabelText("3 of 6 characters")).toBeTruthy(); expect(api.getAttribute("aria-describedby")).toContain("external-help");
    act(() => { api.setLabel("Account").setPrefixText("@").setSuffixText(".com").setLeadingIcon("person").setTrailingIcon("close", "Clear").setError(true, "Try again"); });
    expect(api.getLabel()).toBe("Account"); expect(api.prefixTextElement?.textContent).toBe("@"); expect(api.suffixTextElement?.textContent).toBe(".com"); expect(api.leadingIcon).toBeTruthy(); expect(api.trailingIcon?.tagName).toBe("BUTTON"); expect(screen.getByRole("alert").textContent).toBe("Try again");
    act(() => api.setError(false)); expect(api.supportingTextElement?.textContent).toBe("Normal help");
    act(() => api.disable()); expect(screen.getByRole("button", { name: "Clear" }).hasAttribute("disabled")).toBe(true);
    await act(async () => { api.enable().removeAttribute("maxlength").setRequired(false).removeLeadingIcon().removeTrailingIcon().removePrefixText().removeSuffixText(); });
    expect(screen.queryByLabelText("3 of 6 characters")).toBeNull(); expect(api.getAttribute("aria-describedby")).not.toContain("-count"); expect(api.isRequired()).toBe(false);
    expect([api.leadingIcon,api.trailingIcon,api.prefixTextElement,api.suffixTextElement]).toEqual([null,null,null,null]);
  });
  it("supports owner density aliases, controlled updates and native form reset without commit events", async () => {
    const ref = createRef<TextFieldHandle>(), commit = vi.fn();
    const { rerender, container } = render(wrap(<><form id="outside" /><TextField ref={ref} label="Name" name="name" form="outside" defaultValue="Initial" onCommit={commit} /></>));
    const api = ref.current!; act(() => api.setValue("Changed").setDensity("compact")); expect(api.getDensity()).toBe("compact"); expect(api.element.classList.contains("mf-scale--sm")).toBe(true);
    const form = container.querySelector("form")!, cancel = (event: Event) => event.preventDefault(); form.addEventListener("reset", cancel);
    await act(async () => form.reset()); expect(api.getValue()).toBe("Changed");
    form.removeEventListener("reset", cancel); await act(async () => form.reset()); expect(api.getValue()).toBe("Initial"); expect(commit).not.toHaveBeenCalled();
    rerender(wrap(<TextField ref={ref} label="Name" value="Owned" onChange={() => {}} />));
    act(() => ref.current!.setValue("Quiet")); expect(ref.current!.getValue()).toBe("Quiet");
    rerender(wrap(<TextField ref={ref} label="Name" value="Next" onChange={() => {}} />)); expect(ref.current!.getValue()).toBe("Next");
  });
  it("hides the complete presentation while retaining hidden successful values, and tears down", () => {
    const ref = createRef<TextFieldHandle>(), input = vi.fn();
    const { container } = render(wrap(<form><TextField ref={ref} label="Secret" type="hidden" name="secret" defaultValue="token" supportingText="Hidden help" /></form>));
    const api = ref.current!; expect(api.element.hidden).toBe(true); expect(new FormData(container.querySelector("form")!).get("secret")).toBe("token");
    act(() => api.setValue("updated").setSupportingText("Changed hidden help"));
    expect(new FormData(container.querySelector("form")!).get("secret")).toBe("updated");
    api.on("input", input); act(() => api.destroy()); expect(container.querySelector(".mf-field")).toBeNull();
    fireEvent.input(api); expect(input).not.toHaveBeenCalled(); expect(api.setValue("dead").getValue()).toBe("updated");
  });
});
