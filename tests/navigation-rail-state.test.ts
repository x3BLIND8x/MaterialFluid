import { describe, it, expect, vi } from "vitest";
import { NavigationRailModel, copyRailItems, nextRailDestination, railBadge, railExpandedWidth } from "../src/kit/navigation-rail-state";
const items = () => [{ id: "home", label: "Home", icon: "home", active: true }, { id: "disabled", label: "Disabled", disabled: true }, { id: "mail", label: "Mail", icon: "mail", href: "/mail" }];
describe("Navigation Rail source contracts", () => {
  it("copies callers, normalizes enabled selection and rejects duplicate IDs atomically", () => {
    const input = items(), model = new NavigationRailModel(input); input[0].label = "Changed";
    const copy = model.getItems(); copy[0].label = "Again";
    expect(model.getItems()[0].label).toBe("Home");
    expect(() => model.setItems([{ id: "x", label: "X" }, { id: "x", label: "Y" }])).toThrow();
    expect(model.getActive()).toBe("home");
    model.setItems([{ id: "disabled", label: "D", disabled: true, active: true }, { id: "a", label: "A", active: true }, { id: "b", label: "B", active: true }]);
    expect(model.getItems().filter(item => item.active).map(item => item.id)).toEqual(["a"]);
    expect(copyRailItems([{ id: 'a"b', label: "Safe" }])[0].id).toBe('a"b');
  });
  it("quiet setters ignore missing and disabled IDs, permit explicit clearing", () => {
    const model = new NavigationRailModel(items()), listener = vi.fn(); model.on("select", listener);
    expect(model.setActive("missing").setActive("disabled").getActive()).toBe("home");
    expect(model.setActive("mail").getValue()).toBe("mail");
    model.setActive(null); expect(model.getValue()).toBeNull(); expect(listener).not.toHaveBeenCalled();
  });
  it("reports user selection after updating getters and lets routers prevent navigation", () => {
    const model = new NavigationRailModel(items()), event = new MouseEvent("click", { cancelable: true }), log: unknown[] = [];
    model.on("select", detail => { log.push([detail.id, detail.value, detail.index, model.getActive(), detail.originalEvent]); detail.originalEvent.preventDefault(); });
    model.select("mail", event); expect(log).toEqual([["mail", "mail", 2, "mail", event]]); expect(event.defaultPrevented).toBe(true);
  });
  it("modified links neither change selection nor emit, while disabled activation is cancelled", () => {
    const model = new NavigationRailModel(items()), listener = vi.fn(); model.on("select", listener);
    for (const init of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }]) model.select("mail", new MouseEvent("click", init));
    const disabled = new MouseEvent("click", { cancelable: true }); model.select("disabled", disabled);
    const prevented = new MouseEvent("click", { cancelable: true }); prevented.preventDefault(); model.select("mail", prevented);
    expect(model.getActive()).toBe("home"); expect(listener).not.toHaveBeenCalled(); expect(disabled.defaultPrevented).toBe(true);
  });
  it("expansion emits once per change, is independent from the model and has quiet synchronization", () => {
    const model = new NavigationRailModel(items()), log: unknown[] = [];
    model.on("expand", event => log.push([event, model.isExpanded(), model.getValue()])).on("collapse", event => log.push([event, model.isExpanded(), model.getValue()]));
    model.expand().expand().collapse().collapse(); model.setExpanded(true).setExpanded(false);
    expect(log).toEqual([[{ expanded: true }, true, "home"], [{ expanded: false }, false, "home"]]);
  });
  it("updates badges quietly without mutating selection, and formats matching visible/accessibility text", () => {
    const model = new NavigationRailModel(items()), listener = vi.fn(); model.on("select", listener);
    model.setBadge("home", 24, "24 unread"); expect(model.getItems()[0]).toMatchObject({ badge: 24, badgeLabel: "24 unread", active: true });
    model.setBadge("home", true); expect(model.getItems()[0].badgeLabel).toBeUndefined(); expect(listener).not.toHaveBeenCalled();
    expect(railBadge(1000)).toEqual({ visible: true, dot: false, text: "1000" }); expect(railBadge(10000).text).toBe("999+"); expect(railBadge("abcdef").text).toBe("abcd");
    for (const value of [0, "0", "", false, undefined]) expect(railBadge(value).visible).toBe(false);
    expect(railBadge(true)).toEqual({ visible: true, dot: true, text: "" });
  });
  it("focus wraps, skips disabled items and does not select them", () => {
    const list = items(); expect(nextRailDestination(list, "home", "ArrowDown")).toBe("mail"); expect(nextRailDestination(list, "mail", "ArrowDown")).toBe("home");
    expect(nextRailDestination(list, "home", "ArrowUp")).toBe("mail"); expect(nextRailDestination(list, "mail", "Home")).toBe("home"); expect(nextRailDestination(list, "home", "End")).toBe("mail"); expect(nextRailDestination(list, "home", "ArrowRight")).toBeNull(); expect(list[0].active).toBe(true);
  });
  it("clamps expansion width and stops interaction after repeated destruction", () => {
    expect([undefined, NaN, Infinity, 100, 320, 900].map(railExpandedWidth)).toEqual([280, 280, 280, 220, 320, 360]);
    const model = new NavigationRailModel(items()), observer = vi.fn(), listener = vi.fn(); model.subscribe(observer); model.on("select", listener);
    model.destroy(); model.destroy(); model.expand().setActive("mail").setBadge("home", 5).select("mail", new MouseEvent("click")).setItems([]);
    expect(model.isExpanded()).toBe(false); expect(model.getActive()).toBe("home"); expect(observer).not.toHaveBeenCalled(); expect(listener).not.toHaveBeenCalled();
  });
});
