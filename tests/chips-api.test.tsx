import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createRef, Fragment, StrictMode, useState, type ReactNode } from "react";
import { Chip, Chips, type ChipHandle, type ChipsHandle } from "../src/kit/chips";
import { MaterialFluidProvider } from "../src/kit/provider";

beforeAll(() => Object.defineProperty(window, "matchMedia", { writable: true, value: vi.fn(() => ({
  matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn(),
})) }));
afterEach(cleanup);
const wrap = (children: ReactNode) => <MaterialFluidProvider motion="expressive">{children}</MaterialFluidProvider>;
const options = [{ value: "music", label: "Music" }, { value: "books", label: "Books" }];

describe("shared Chips React adaptation", () => {
  it("dispatches initial single-select additions after each insertion with coherent getters", () => {
    const ref = createRef<ChipsHandle>(), seen: unknown[] = [];
    render(wrap(<Chips ref={ref} chips={options.map(option => ({ ...option, selected: true }))} selection="single" on={{ add: event => {
      seen.push({ value: event.value, selected: event.chip.isSelected(), getter: ref.current!.getValue(), count: ref.current!.getChips().length,
        cells: ref.current!.querySelectorAll('[role="gridcell"]').length, connected: event.chip.element.isConnected });
    } }} />));
    expect(seen).toEqual([
      { value: "music", selected: true, getter: "music", count: 1, cells: 1, connected: true },
      { value: "books", selected: true, getter: "books", count: 2, cells: 2, connected: true },
    ]);
    expect(ref.current!.getValue()).toBe("books");
  });
  it("commits large observed initial sets without hitting React's nested-update limit", async () => {
    const ref = createRef<ChipsHandle>(), added = vi.fn();
    await act(async () => {
      render(wrap(<Chips ref={ref} chips={Array.from({ length: 64 }, (_, index) => ({ value: String(index), label: `Tag ${index}` }))} on={{ add: event => {
        expect(ref.current!.getChips().at(-1)).toBe(event.chip); added();
      } }} />));
    });
    expect(added).toHaveBeenCalledTimes(64); expect(ref.current!.getChips()).toHaveLength(64);
  },15000);
  it("requests controlled model changes through silent imperative setters", () => {
    const ref = createRef<ChipsHandle>(), change = vi.fn(), requested = vi.fn();
    function Controlled() {
      const [value, setValue] = useState<import("../src/kit/chips-types").ChipsValue>([]);
      return <Chips ref={ref} chips={options} value={value} onValueChange={next => { requested(next); setValue(next); }} onChange={change} />;
    }
    render(wrap(<Controlled />));
    act(() => { ref.current!.setValue("books"); });
    expect(ref.current!.getValue()).toEqual(["books"]);
    act(() => { ref.current!.getChips()[0].setSelected(true); });
    expect(ref.current!.getValue()).toEqual(["music", "books"]);
    act(() => { ref.current!.clearSelection(); });
    expect(ref.current!.getValue()).toEqual([]);
    expect(requested.mock.calls.map(call => call[0])).toEqual([["books"], ["music", "books"], []]);
    expect(change).not.toHaveBeenCalled();
  });
  it("does not repeat insertion events in StrictMode and hands focus on direct destruction", () => {
    const ref = createRef<ChipsHandle>(), added = vi.fn(), removed = vi.fn();
    render(wrap(<StrictMode><Chips ref={ref} chips={options} on={{ add: added, remove: removed }} /></StrictMode>));
    expect(added).toHaveBeenCalledTimes(2);
    act(() => { ref.current!.getChips()[0].focus(); ref.current!.getChips()[0].destroy(); });
    expect(document.activeElement).toBe(screen.getByRole("gridcell", { name: "Books" }));
    expect(removed).not.toHaveBeenCalled();
  });
  it("retains destroyed DOM handles without retaining their activation callbacks", () => {
    const ref = createRef<ChipsHandle>(), change = vi.fn();
    render(wrap(<Chips ref={ref} chips={options} onChange={change} />));
    const retained = ref.current!.getChips()[0], node = retained.element, button = retained.action;
    act(() => retained.destroy());
    expect(retained.element).toBe(node); expect(retained.action).toBe(button); expect(node.isConnected).toBe(false);
    act(() => retained.action.click()); expect(change).not.toHaveBeenCalled();
  });
  it("preserves legacy array selection and native button semantics", () => {
    function Legacy() {
      const [value, setValue] = useState<string[]>([]);
      return <Chips label="Interests" options={options} value={value} onValueChange={setValue} />;
    }
    render(wrap(<Legacy />));
    expect(screen.getByRole("group", { name: "Interests" })).toBeTruthy();
    const music = screen.getByRole("button", { name: "Music" });
    expect(music.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(music); expect(music.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(music); expect(music.getAttribute("aria-pressed")).toBe("false");
  });
  it("exposes grid cells, a visible group label, one tab stop and silent native-ref methods", () => {
    const ref = createRef<ChipsHandle>(), changed = vi.fn();
    render(wrap(<Chips ref={ref} label="Interests" chips={options} onChange={changed} />));
    const root = screen.getByRole("grid", { name: "Interests" });
    expect(ref.current).toBe(root); expect(ref.current!.element).toBe(root);
    const cells = screen.getAllByRole("gridcell");
    expect(cells.map(cell => cell.tabIndex)).toEqual([0, -1]);
    expect(screen.queryByRole("button", { name: "Music" })).toBeNull();
    expect(cells[0].querySelector("button")!.getAttribute("aria-hidden")).toBe("true");
    act(() => { expect(ref.current!.setValue("books")).toBe(root); });
    expect(cells[1].getAttribute("aria-selected")).toBe("true"); expect(changed).not.toHaveBeenCalled();
    expect(ref.current!.getValue()).toEqual(["books"]);
    fireEvent.click(cells[0]); expect(changed).toHaveBeenCalledOnce();
    expect(ref.current!.getValue()).toEqual(["music", "books"]);
  });
  it("uses sibling input actions and moves focus after keyboard removal", () => {
    const ref = createRef<ChipsHandle>(), removed = vi.fn();
    render(wrap(<Chips ref={ref} label="Recipients" chips={options.map(option => ({ ...option, type: "input" }))} on={{ remove: removed }} />));
    const first = screen.getByRole("checkbox", { name: "Music" });
    expect(first.parentElement!.querySelectorAll(":scope > button")).toHaveLength(2);
    expect(first.querySelector("button")).toBeNull();
    act(() => first.focus()); fireEvent.keyDown(first, { key: "Delete" });
    expect(screen.queryByRole("checkbox", { name: "Music" })).toBeNull();
    expect(removed).toHaveBeenCalledOnce();
    expect(document.activeElement).toBe(screen.getByRole("checkbox", { name: "Books" }));
    expect(ref.current!.getChips()).toHaveLength(1);
  });
  it("keeps a filter's trailing action independent from selection", () => {
    const ref = createRef<ChipsHandle>(), trailing = vi.fn(), change = vi.fn();
    render(wrap(<Chips ref={ref} chips={[{ label: "Music", trailingMenu: true, onTrailingClick: trailing }]} onChange={change} />));
    const menu = screen.getByRole("button", { name: "Music options" });
    expect(menu.getAttribute("aria-haspopup")).toBe("menu"); expect(menu.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(menu); expect(trailing).toHaveBeenCalledOnce(); expect(change).not.toHaveBeenCalled();
    expect(ref.current!.getValue()).toEqual([]);
    fireEvent.click(screen.getByRole("checkbox", { name: "Music" }));
    expect(ref.current!.getValue()).toEqual(["music"]); expect(change).toHaveBeenCalledOnce();
  });
  it("supports standalone types, selected state and live imperative labels/art", () => {
    const ref = createRef<ChipHandle>(), change = vi.fn();
    const view = render(wrap(<Chip ref={ref} label="Music" onChange={change} />));
    fireEvent.click(screen.getByRole("checkbox", { name: "Music" }));
    expect(ref.current!.isSelected()).toBe(true); expect(change).toHaveBeenCalledOnce();
    act(() => { ref.current!.setLabel("Audio").setIcon("music").addClass("personal-chip"); });
    expect(screen.getByRole("checkbox", { name: "Audio" })).toBeTruthy();
    expect(ref.current!.element.classList.contains("personal-chip")).toBe(true);
    expect(ref.current!.getValue()).toBe("music");
    view.rerender(wrap(<Chip ref={ref} type="suggestion" label="Try Music" trailingIcon="close" />));
    expect(screen.getByRole("button", { name: "Try Music" })).toBeTruthy();
    expect(ref.current!.isSelected()).toBe(false);
    act(() => ref.current!.destroy()); expect(screen.queryByRole("button")).toBeNull();
  });
  it("accepts declarations through fragments and preserves removals until explicitly re-added", () => {
    const ref = createRef<ChipsHandle>();
    const content = (extra = false) => wrap(<Chips ref={ref} label="Recipients"><Fragment>
      <Chip type="input" value="a">Alpha</Chip><Chip value="b">Beta</Chip>{extra && <Chip value="c">Gamma</Chip>}
    </Fragment></Chips>);
    const view = render(content());
    fireEvent.click(screen.getByRole("button", { name: "Remove Alpha" }));
    view.rerender(content(true));
    expect(screen.queryByRole("checkbox", { name: "Alpha" })).toBeNull();
    expect(ref.current!.getChips().map(item => item.getValue())).toEqual(["b", "c"]);
    act(() => ref.current!.addChip({ type: "assist", value: "d", label: "Delta" }));
    expect(ref.current!.getChips().map(item => item.getValue())).toEqual(["b", "c", "d"]);
  });
  it("clamps arrow focus without selecting and skips disabled cells", () => {
    render(wrap(<Chips chips={[...options.slice(0, 1), { value: "disabled", label: "Disabled", disabled: true }, options[1]]} />));
    const [music, disabled, books] = screen.getAllByRole("gridcell");
    expect(disabled.getAttribute("aria-disabled")).toBe("true");
    act(() => music.focus()); fireEvent.keyDown(music, { key: "ArrowRight" }); expect(document.activeElement).toBe(books);
    fireEvent.keyDown(books, { key: "ArrowRight" }); expect(document.activeElement).toBe(books);
    expect(books.getAttribute("aria-selected")).toBe("false");
    fireEvent.keyDown(books, { key: " " }); expect(books.getAttribute("aria-selected")).toBe("true");
  });
  it("submits selected tokens and resets to the declared default", async () => {
    const ref = createRef<ChipsHandle>();
    render(wrap(<form aria-label="Preferences"><Chips ref={ref} name="interest" chips={options} defaultValue={["books"]} /></form>));
    const form = screen.getByRole("form") as HTMLFormElement;
    expect(new FormData(form).getAll("interest")).toEqual(["books"]);
    fireEvent.click(screen.getByRole("gridcell", { name: "Music" }));
    expect(new FormData(form).getAll("interest")).toEqual(["music", "books"]);
    await act(async () => { form.reset(); await Promise.resolve(); }); expect(new FormData(form).getAll("interest")).toEqual(["books"]);
  });
  it("keeps shared-menu expanded state and portal actions separate from chip selection", () => {
    const change = vi.fn(), action = vi.fn();
    render(wrap(<Chips chips={[{ type: "filter", label: "Music", menuItems: [{ id: "clear", label: "Clear selection", onSelect: action }] }]} onChange={change} />));
    const trigger = screen.getByRole("button", { name: "Music options" });
    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(screen.getByRole("menuitem", { name: "Clear selection" }));
    expect(action).toHaveBeenCalledOnce(); expect(change).not.toHaveBeenCalled();
    expect(screen.getByRole("checkbox", { name: "Music" }).getAttribute("aria-checked")).toBe("false");
  });
  it("lets explicit null controlled value override default selection", () => {
    const ref = createRef<ChipsHandle>();
    render(wrap(<Chips ref={ref} chips={options} value={null} defaultValue={["books"]} />));
    expect(ref.current!.getValue()).toEqual([]);
  });
  it("forwards native attributes and gives an explicit label precedence over declaration text", () => {
    const entered = vi.fn();
    render(wrap(<Chip label="Explicit" title="Details" data-probe="chip" onMouseEnter={entered}>Fallback</Chip>));
    expect(screen.getByRole("checkbox", { name: "Explicit" }).textContent).toContain("Explicit");
    const root = screen.getByTitle("Details"); expect(root.getAttribute("data-probe")).toBe("chip");
    fireEvent.mouseEnter(root); expect(entered).toHaveBeenCalledOnce();
  });
  it("uses updated defaults, external native form ownership, and canceled reset", async () => {
    const ref = createRef<ChipsHandle>();
    const content = (defaultValue: string[], cancel = false) => wrap(<>
      <form id="outside" aria-label="Outside" onReset={event => { if (cancel) event.preventDefault(); }} />
      <Chips ref={ref} chips={options} name="interest" form="outside" defaultValue={defaultValue} />
    </>);
    const view = render(content(["books"]));
    const form = screen.getByRole("form") as HTMLFormElement;
    act(() => ref.current!.setValue("music"));
    expect(new FormData(form).getAll("interest")).toEqual(["music"]);
    view.rerender(content(["music"], true));
    act(() => ref.current!.clearSelection());
    await act(async () => { form.reset(); await Promise.resolve(); });
    expect(ref.current!.getValue()).toEqual([]);
    view.rerender(content(["music"]));
    await act(async () => { form.reset(); await Promise.resolve(); });
    expect(ref.current!.getValue()).toEqual(["music"]);
  });
  it("resets selected declarations with derived values and emits dynamic add after insertion", async () => {
    const ref = createRef<ChipsHandle>(), added: unknown[] = [];
    const content = (extra: boolean) => wrap(<form aria-label="Tags"><Chips ref={ref} name="tag" chips={[
      { label: "Blue Theme", selected: true }, ...(extra ? [{ label: "Green Theme" }] : []),
    ]} on={{ add: event => added.push([event.chip.getValue(), event.chip.element.isConnected]) }} /></form>);
    const view = render(content(false));
    act(() => ref.current!.clearSelection());
    await act(async () => { (screen.getByRole("form") as HTMLFormElement).reset(); await Promise.resolve(); });
    expect(ref.current!.getValue()).toEqual(["blue"]);
    view.rerender(content(true));
    expect(added).toEqual([["blue", true], ["green", true]]);
  });
});
