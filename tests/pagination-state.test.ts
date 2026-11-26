import { describe, expect, it } from "vitest";
import { PaginationModel, paginationPages } from "../src/kit/pagination-state";
describe("Pagination", () => {
  it("clamps quiet setters and total changes without notifying user listeners", () => {
    const model = new PaginationModel(4, 10), events: number[] = []; model.on(event => events.push(event.page));
    model.setPage(999); expect(model.getPage()).toBe(10); model.setTotalPages(3); expect(model.getPage()).toBe(3);
    model.setPage(-2); expect(model.getPage()).toBe(1); expect(events).toEqual([]);
  });
  it("emits once for a changed user page, and honors disabled and disposal", () => {
    const model = new PaginationModel(1, 10), events: number[] = []; model.on(event => events.push(event.page));
    model.select(2, new Event("click")); model.select(2, new Event("click")); expect(events).toEqual([2]);
    model.setDisabled(true); model.select(3, new Event("click")); expect(model.getPage()).toBe(2);
    model.setPage(4); expect(model.getPage()).toBe(4); model.destroy(); model.setPage(5); expect(model.getPage()).toBe(4);
  });
  it("uses bounded page windows for large totals and fills single-page gaps", () => {
    expect(paginationPages(5, 10)).toEqual([1, "gap", 4, 5, 6, "gap", 10]);
    expect(paginationPages(4, 6)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(paginationPages(500_000_000, 1_000_000_000).length).toBeLessThan(10);
    expect(paginationPages(1, 1)).toEqual([1]);
  });
  it("normalizes non-finite inputs and allows removing boundaries and neighbors", () => {
    const model = new PaginationModel(NaN, Infinity); expect(model.getPage()).toBe(1); expect(model.getTotalPages()).toBe(1);
    expect(paginationPages(7, 10, 0, 0)).toEqual([7]);
  });
});
