import { describe, expect, it } from "vitest";
import { findSelectOption, matchSelectTypeahead, moveSelectActive, selectLeaves, selectOptionEntries, type SelectOption } from "../src/kit/select-options";

describe("Select source option model", () => {
  const options: SelectOption[] = [
    { id: "a", text: "Apple", data: { key: 1 } },
    { id: "disabled", text: "Apricot", disabled: true },
    { id: "b", text: "Banana" },
    { id: "c", text: "Cherry" },
  ];
  it("preserves source data identity and existing rich ChoiceOption labels", () => {
    const label = <strong>Old <em>option</em></strong>;
    const entries = selectOptionEntries([...options, { value: "old", label }]);
    expect(entries[0].option).toBe(options[0]);
    expect(entries[0].option.data).toBe(options[0].data);
    expect(entries.at(-1)).toMatchObject({ option: { id: "old", text: "Old option" }, label });
  });
  it("skips disabled branches, exposes leaves and never selects a submenu heading", () => {
    const entries = selectOptionEntries([
      { id: "parent", text: "Fruit", hasSubmenu: true, submenu: options },
      { id: "blocked", text: "Blocked", hasSubmenu: true, disabled: true, submenu: [{ id: "hidden", text: "Hidden" }] },
    ]);
    expect(selectLeaves(entries).map(entry => entry.option.id)).toEqual(["a", "b", "c"]);
    expect(findSelectOption(entries, "parent")).toBeUndefined();
    expect(findSelectOption(entries, "b")?.option).toBe(options[2]);
    expect(findSelectOption(entries, "")).toBeUndefined();
    expect(findSelectOption(entries, "missing")).toBeUndefined();
  });
  it("clamps arrows and page movement while skipping disabled options", () => {
    const entries = selectOptionEntries(options);
    expect(moveSelectActive(entries, "a", -1)).toBe("a");
    expect(moveSelectActive(entries, "a", 1)).toBe("b");
    expect(moveSelectActive(entries, "a", 10)).toBe("c");
    expect(moveSelectActive(entries, "c", 1)).toBe("c");
    expect(moveSelectActive(entries, null, -1)).toBe("c");
    expect(moveSelectActive([], null, 1)).toBeNull();
  });
  it("cycles matching labels without selecting disabled entries", () => {
    const entries = selectOptionEntries([...options, { id: "another", text: "APPLE pie" }]);
    expect(matchSelectTypeahead(entries, "a", "ap", "en")).toBe("another");
    expect(matchSelectTypeahead(entries, "another", "AP", "en")).toBe("a");
    expect(matchSelectTypeahead(entries, "a", "unknown")).toBe("a");
    expect(matchSelectTypeahead([], null, "a")).toBeNull();
  });
});
