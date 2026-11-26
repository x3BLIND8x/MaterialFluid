import { afterEach, describe, expect, it, vi } from "vitest";
import { ChipState, ChipsState } from "../src/kit/chips-state";
import type { ChipConfig, ChipsChangePayload } from "../src/kit/chips-types";

afterEach(() => document.body.replaceChildren());

function bind(chip: ChipState, parent = document.body) {
  const root = document.createElement("div");
  root.setAttribute("role", "gridcell");
  const button = document.createElement("button");
  root.append(button);
  chip.root = root; chip.button = button;
  if (chip.compound) {
    chip.secondary = document.createElement("button");
    root.append(chip.secondary);
  } else root.tabIndex = -1;
  parent.append(root);
  button.addEventListener("click", event => chip.activate(event));
  chip.secondary?.addEventListener("click", () => chip.activateTrailing());
  return chip;
}
function mount(configs: ChipConfig[], config: ConstructorParameters<typeof ChipsState>[0] = {}) {
  const set = new ChipsState(config);
  set.root = document.createElement("div");
  set.row = set.root;
  document.body.append(set.root);
  configs.forEach(item => set.addChip(item));
  set.items.forEach(item => bind(item, set.root!));
  set.mounted();
  return set;
}
const choices = [{ value: "a", label: "Alpha" }, { value: "b", label: "Beta" }, { value: "c", label: "Gamma" }];

describe("chip source state and event contracts", () => {
  it("keeps assist/suggestion selection inert and suggestion trailing art absent", () => {
    for (const type of ["assist", "suggestion"] as const) {
      const change = vi.fn(), click = vi.fn();
      const chip = bind(new ChipState({ type, label: "Action", selected: true, onClick: click, onChange: change }, () => {}));
      chip.setSelected(true).toggleSelected();
      chip.action.click();
      expect(chip.isSelected()).toBe(false);
      expect(click).toHaveBeenCalledOnce(); expect(change).not.toHaveBeenCalled();
      if (type === "suggestion") { chip.setTrailingIcon("close"); expect(chip.trailing).toBeUndefined(); }
    }
  });
  it("derives and caches labels while retaining explicit empty values", () => {
    const chip = new ChipState({ label: "Dark Blue Theme" }, () => {});
    expect(chip.getValue()).toBe("dark-blue");
    chip.setText("Other"); expect(chip.getText()).toBe("Other"); expect(chip.getValue()).toBe("dark-blue");
    expect(chip.setValue("").getValue()).toBe("");
    expect(new ChipState({}, () => {}).getValue()).toBeNull();
  });
  it("emits click before standalone change with a shared event payload", () => {
    const order: string[] = [];
    const chip = bind(new ChipState({ label: "Music", onClick: () => order.push(`config click ${chip.isSelected()}`),
      onChange: event => order.push(`config change ${event.selected} ${event.value}`), onSelect: () => order.push("select") }, () => {}));
    chip.on("click", event => { expect(event.originalEvent).toBe(event.event); expect(event.element).toBe(chip.root); expect(chip.isSelected()).toBe(false); order.push("click"); });
    chip.on("change", () => order.push("change"));
    chip.action.click();
    expect(order).toEqual(["config click false", "click", "config change true music", "change", "select"]);
  });
  it("preserves managed callback order and one notification per user activation", () => {
    const order: string[] = [];
    const set = mount([{ label: "Music", onClick: () => order.push("item click"), onSelect: () => order.push("select"), onChange: () => order.push("item change") }],
      { onChange: () => order.push("set config"), on: { change: () => order.push("set map") } });
    set.on("change", () => order.push("set listener"));
    const chip = set.items[0];
    chip.on("click", () => order.push("chip click")); chip.on("change", () => order.push("chip change"));
    chip.action.click();
    expect(order).toEqual(["item click", "set config", "set map", "set listener", "select", "chip click", "item change", "chip change"]);
    expect(set.getValue()).toEqual(["music"]);
  });
  it("refuses the last required deselection without change or onSelect", () => {
    for (const multiSelect of [true, false]) {
      const change = vi.fn(), select = vi.fn(), click = vi.fn();
      const set = mount([{ value: "a", selected: true, onSelect: select, onChange: change, onClick: click }], { multiSelect, selectionRequired: true, onChange: change });
      set.items[0].action.click();
      expect(click).toHaveBeenCalledOnce(); expect(select).not.toHaveBeenCalled(); expect(change).not.toHaveBeenCalled();
      expect(set.getSelectedValues()).toEqual(["a"]);
      set.clearSelection(); expect(set.getSelectedValues()).toEqual([]);
    }
  });
  it("maintains silent single selection for initial configs, setters, additions and chip-order matching", () => {
    const change = vi.fn();
    const set = mount(choices.map(item => ({ ...item, selected: true })), { multiSelect: false, onChange: change });
    expect(set.getValue()).toBe("c");
    set.items[0].setSelected(true); expect(set.getValue()).toBe("a");
    set.items[1].toggleSelected(); expect(set.getValue()).toBe("b");
    set.selectByValue(["c", "a"]); expect(set.getValue()).toBe("c");
    set.setValue(["b", "a"]); expect(set.getValue()).toBe("b");
    set.addChip({ value: "d", selected: true }); expect(set.getValue()).toBe("d");
    set.setValue("unknown"); expect(set.getValue()).toBeNull();
    expect(change).not.toHaveBeenCalled();
  });
  it("adds multi selections, replaces with setValue and emits triggered changes only when changed", () => {
    const events: ChipsChangePayload[] = [];
    const set = mount(choices, { onChange: event => events.push(event) });
    set.selectByValue("a").selectByValue("b", true).selectByValue("b", true);
    expect(set.getValue()).toEqual(["a", "b"]);
    expect(events).toEqual([{ value: ["a", "b"], selected: ["a", "b"], changed: null }]);
    set.setValue("c"); expect(set.getValue()).toEqual(["c"]);
    set.setValue(null); expect(set.getValue()).toEqual([]);
    expect(events).toHaveLength(1);
  });
  it("retains null values in selected metadata while getter filters them", () => {
    const set = mount([{ selected: true }, { value: "", selected: true }, { value: "a", selected: true }]);
    expect(set.getSelectedValues()).toEqual([null, "", "a"]);
    expect(set.getValue()).toEqual(["", "a"]);
    const copy = set.getChips(); copy.pop(); expect(set.getChips()).toHaveLength(3);
  });
  it("runs input remove listeners before unlisting, then reports remaining selection", () => {
    const order: string[] = [];
    const set = mount([{ type: "input", value: "a", selected: true, onRemove: chip => {
      expect(set.getChips()).toContain(chip); expect(chip.element.isConnected).toBe(true); order.push("config");
    } }, { value: "b", selected: true }]);
    const chip = set.items[0];
    chip.on("remove", () => { expect(set.items).toContain(chip); order.push("chip"); });
    set.on("remove", event => { expect(event.chip).toBe(chip); expect(event.chipValue).toBe("a"); expect(event.value).toEqual(["b"]); order.push("set"); });
    chip.secondary!.click();
    expect(order).toEqual(["config", "chip", "set"]); expect(chip.alive).toBe(false);
    expect(set.getSelectedValues()).toEqual(["b"]);
  });
  it("keeps filter trailing clicks independent and direct destruction silent", () => {
    const trailing = vi.fn(), change = vi.fn(), remove = vi.fn();
    const set = mount([{ label: "Music", trailingMenu: true, onTrailingClick: trailing }], { onChange: change, on: { remove } });
    const chip = set.items[0];
    expect(chip.trailingAction).toBe(chip.secondary);
    chip.secondary!.click(); expect(trailing).toHaveBeenCalledWith(chip); expect(chip.isSelected()).toBe(false);
    chip.destroy(); expect(set.getChips()).toHaveLength(0); expect(remove).not.toHaveBeenCalled(); expect(change).not.toHaveBeenCalled();
  });
  it("supports removing config listeners and stops dispatch immediately on destruction", () => {
    const change = vi.fn(), map = vi.fn(), late = vi.fn();
    const set = mount(choices, { onChange: change, on: { change: map } });
    set.off("change", change).off("change", map);
    set.items[0].action.click(); expect(change).not.toHaveBeenCalled(); expect(map).not.toHaveBeenCalled();
    set.on("change", () => set.destroy()).on("change", late);
    const chip = set.items[1]; chip.on("change", late); chip.on("click", late);
    chip.action.click(); expect(late).not.toHaveBeenCalled(); expect(set.alive).toBe(false);
  });
  it("preserves per-item disabled flags across group disable/enable", () => {
    const set = mount([{ value: "a", disabled: true }, { value: "b" }], { disabled: true });
    set.items[1].action.click(); expect(set.getValue()).toEqual([]);
    set.config = { disabled: false };
    expect(set.items.map(item => item.isDisabled())).toEqual([true, false]);
    set.items[1].action.click(); expect(set.getValue()).toEqual(["b"]);
    set.items[0].enable().setSelected(true); expect(set.getValue()).toEqual(["a", "b"]);
  });
  it("uses one roving stop across cells and sibling actions, clamps arrows and respects RTL/direction", () => {
    const set = mount([{ value: "a" }, { value: "b", disabled: true }, { type: "input", value: "c" }]);
    const [first, last] = [set.items[0], set.items[2]];
    expect(first.root!.tabIndex).toBe(0); expect(last.button!.tabIndex).toBe(-1);
    const navigate = (target: HTMLElement, key: string, rtl = false) => {
      const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
      target.addEventListener("keydown", event => set.navigate(event, rtl), { once: true }); target.dispatchEvent(event);
    };
    navigate(first.root!, "ArrowRight"); expect(document.activeElement).toBe(last.button);
    navigate(last.button!, "End"); expect(document.activeElement).toBe(last.secondary);
    navigate(last.secondary!, "ArrowRight"); expect(document.activeElement).toBe(last.secondary);
    navigate(last.secondary!, "Home"); expect(document.activeElement).toBe(first.root);
    navigate(first.root!, "ArrowLeft", true); expect(document.activeElement).toBe(last.button);
    set.setVertical(true); navigate(last.button!, "ArrowDown"); expect(document.activeElement).toBe(last.secondary);
    set.keyboard.disable(); navigate(last.secondary!, "Home"); expect(document.activeElement).toBe(last.secondary);
    set.enableKeyboardNavigation(); navigate(last.secondary!, "Home"); expect(document.activeElement).toBe(first.root);
    expect(set.getValue()).toEqual([]);
  });
  it("hands focused removal to an enabled neighbor and centers scroll from current viewport geometry", () => {
    const set = mount(choices, { scrollable: true });
    set.items[1].root!.focus(); set.removeChip(1); set.syncTabStop();
    expect(document.activeElement).toBe(set.items[1].root);
    set.row!.scrollLeft = -20;
    set.row!.getBoundingClientRect = () => ({ left: 100, top: 50, width: 200, height: 100 }) as DOMRect;
    set.items[0].root!.getBoundingClientRect = () => ({ left: 140, top: 80, width: 60, height: 30 }) as DOMRect;
    const scroll = vi.fn(); set.row!.scrollTo = scroll;
    set.scrollToChip(0); expect(scroll).toHaveBeenLastCalledWith({ left: -50 });
    set.setVertical(true); set.row!.scrollTop = 10;
    set.scrollToChip(set.items[0]); expect(scroll).toHaveBeenLastCalledWith({ top: 5 });
  });
});
