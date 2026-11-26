import { afterEach, describe, expect, it, vi } from "vitest";
import { SearchModel, normalizeSearchSuggestions, searchGroupBreaks, searchMatch } from "../src/kit/search-state";
import type { SearchEvent, SearchModelConfig } from "../src/kit/search-types";

afterEach(() => { document.body.replaceChildren(); vi.useRealTimers(); });
function setup(config: SearchModelConfig = {}) {
  const form = document.createElement("form"), root = document.createElement("div"), input = document.createElement("input");
  root.append(input); form.append(root); document.body.append(form);
  const model = new SearchModel({ expandOnFocus: false, ...config }), api = model.bind(input, root);
  input.addEventListener("focus", event => model.reportFocus(event)); input.addEventListener("blur", event => model.reportBlur(event));
  return { model, api, input, root, form };
}
describe("Search source state and native API contracts", () => {
  it("keeps quiet setters and native form values coherent with chainable real input refs", () => {
    const input = vi.fn(), clear = vi.fn();
    const { api, form } = setup({ value: "Invoices", name: "query", on: { input, clear } });
    expect(api).toBeInstanceOf(HTMLInputElement); expect(api.input).toBe(api);
    expect(new FormData(form).get("query")).toBe("Invoices");
    expect(api.setValue("Quiet").clear()).toBe(api); expect(api.value).toBe("");
    expect(input).not.toHaveBeenCalled(); expect(clear).not.toHaveBeenCalled();
    api.setValue("Reported", true); expect(input).toHaveBeenCalledOnce();
    expect(input.mock.calls[0][0]).toMatchObject({ component: api, value: "Reported", originalEvent: null });
  });
  it("deduplicates configured callbacks and removes them through off", () => {
    const submit = vi.fn(); const { api } = setup({ value: "Hello", onSubmit: submit, on: { submit } });
    api.on("submit", submit).submit(); expect(submit).toHaveBeenCalledOnce();
    api.off("submit", submit).submit(); expect(submit).toHaveBeenCalledOnce();
    api.setValue("").on("submit", submit).submit(); expect(submit).toHaveBeenCalledOnce();
  });
  it("updates configured callbacks without readding a removed stable callback or dropping subscribers", () => {
    const first = vi.fn(), next = vi.fn(), subscribed = vi.fn();
    const { model, api } = setup({ value: "Hello", onSubmit: first });
    api.on("submit", subscribed).off("submit", first); model.updateCallbacks({ onSubmit: first });
    api.submit(); expect(first).not.toHaveBeenCalled(); expect(subscribed).toHaveBeenCalledOnce();
    model.updateCallbacks({ onSubmit: next }); api.submit();
    expect(next).toHaveBeenCalledOnce(); expect(subscribed).toHaveBeenCalledTimes(2); expect(first).not.toHaveBeenCalled();
  });
  it("reports input before clear and gives every listener the same preventable payload", () => {
    const order: string[] = [], events: SearchEvent[] = [];
    const { model, api } = setup({ value: "Typed", on: { input: event => { order.push("input"); event.preventDefault(); events.push(event); }, clear: () => order.push("clear") } });
    api.on("input", event => { expect(event).toBe(events[0]); expect(event.defaultPrevented).toBe(true); });
    const click = new MouseEvent("click"); model.clearFromInteraction(click);
    expect(order).toEqual(["input", "clear"]); expect(events[0].originalEvent).toBe(click); expect(api.getValue()).toBe("");
  });
  it("emits synchronous idempotent state snapshots and switches mode/variant without value events", () => {
    const expanded = vi.fn(), collapsed = vi.fn(); const { api } = setup({ onExpand: expanded, onCollapse: collapsed });
    api.expand().expand(); expect(api.isExpanded()).toBe(true); expect(api.getAttribute("aria-expanded")).toBe("true");
    expect(expanded).toHaveBeenCalledOnce(); expect(expanded.mock.calls[0][0]).toEqual({ component: api, state: "view", viewMode: "docked" });
    api.setViewMode("fullscreen").setVariant("contained"); expect(api.getViewMode()).toBe("fullscreen"); expect(api.getVariant()).toBe("contained");
    api.collapse().collapse(); expect(collapsed).toHaveBeenCalledOnce();
    expect(collapsed.mock.calls[0][0]).toEqual({ component: api, state: "bar", viewMode: "fullscreen" });
    api.disable().expand(); expect(api.isDisabled()).toBe(true); expect(api.isExpanded()).toBe(false);
  });
  it("cycles arrows through suggestions and no selection, resets new data and chooses without submitting", () => {
    const select = vi.fn(), submit = vi.fn(), input = vi.fn();
    const { model, api } = setup({ suggestions: ["Apple", { text: "Tokyo", value: "TYO", supportingText: "Japan", group: "places" }], onSuggestionSelect: select, onSubmit: submit, onInput: input });
    api.expand(); model.navigate(-1); expect(model.activeIndex).toBe(1);
    model.navigate(1); expect(model.activeIndex).toBe(-1);
    model.navigate(1).navigate(1); const selected = api.getSuggestions()[1];
    model.selectSuggestion(model.activeIndex);
    expect(api.getValue()).toBe("TYO"); expect(api.isExpanded()).toBe(false);
    expect(select.mock.calls[0][0].suggestion).toBe(selected); expect(submit).not.toHaveBeenCalled(); expect(input).not.toHaveBeenCalled();
    api.expand(); model.navigate(1); api.setSuggestions(["New"]); expect(model.activeIndex).toBe(-1);
    const copy = api.getSuggestions(); copy.pop(); expect(api.getSuggestions()).toHaveLength(1);
  });
  it("retains explicit names through placeholder edits and supports content updates without dropping actions", () => {
    const { model, api } = setup({ ariaLabel: "Find messages", placeholder: "Search", trailingItems: [{ id: "a", type: "icon", content: "tune" }] });
    api.setPlaceholder("New hint").setLeadingIcon("travel_explore").addTrailingItem({ id: "b", type: "icon", content: "star" });
    expect(api.getAttribute("aria-label")).toBe("Find messages"); expect(api.getPlaceholder()).toBe("New hint");
    expect(model.getLeadingIcon()).toBe("travel_explore"); expect(model.getTrailingItems()).toHaveLength(2);
    api.removeTrailingItem("a"); expect(model.getTrailingItems().map(item => item.id)).toEqual(["b"]);
  });
  it("does not recursively wrap focus on rebind and cancels deferred blur when destroyed", () => {
    vi.useFakeTimers(); const { model, api, input, root } = setup({ expandOnFocus: true });
    model.bind(input, root).focus(); expect(document.activeElement).toBe(input); expect(api.isExpanded()).toBe(true);
    api.blur(); expect(api.isExpanded()).toBe(true); api.destroy(); vi.runAllTimers();
    expect(root.isConnected).toBe(false); expect(model.destroyed).toBe(true); expect(api.isExpanded()).toBe(false);
    api.setValue("Late").expand(); expect(api.getValue()).toBe(""); expect(api.isExpanded()).toBe(false);
  });
  it("normalizes values, groups suggestions and highlights query text literally", () => {
    const items = normalizeSearchSuggestions(["Apple", { text: "An <a> tag", group: "recent" }, { text: "Banana", group: "other" }]);
    expect(items[0]).toEqual({ text: "Apple", value: "Apple" }); expect(searchGroupBreaks(items)).toEqual([false, false, true]);
    expect(searchMatch("An <a> tag", "<a>")).toEqual({ before: "An ", match: "<a>", after: " tag" });
    expect(searchMatch("Apple", "no match")).toEqual({ before: "Apple", match: "", after: "" });
  });
  it("keeps internal focus moves open but suppresses reopening during a surface's focus restoration", () => {
    vi.useFakeTimers(); const { api, root, model } = setup({ expandOnFocus: true });
    const inside = document.createElement("button"), outside = document.createElement("button"); root.append(inside); document.body.append(outside);
    api.focus(); inside.focus(); vi.advanceTimersByTime(160); expect(api.isExpanded()).toBe(true);
    outside.focus(); model.scheduleBlurCollapse(); vi.advanceTimersByTime(160); expect(api.isExpanded()).toBe(false);
    model.withFocusRestore(() => api.focus()); expect(api.isExpanded()).toBe(false);
    api.blur().focus(); expect(api.isExpanded()).toBe(true); api.destroy();
  });
});
