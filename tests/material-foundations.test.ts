import { describe, expect, it } from "vitest";
import { materialSpacing, materialBreakpointFor } from "../src/kit/foundations";
import { foundationVariables } from "../src/kit/foundations/owner-tokens";

describe("Material layout foundations", () => {
  it("exposes the published spacing scale without changing the existing semantic aliases", () => {
    const variables = foundationVariables();
    expect(materialSpacing).toEqual({0:0,25:2,50:4,75:6,100:8,125:10,150:12,175:14,200:16,250:20,300:24,400:32,450:36,500:40,600:48,700:56,800:64,900:72});
    for (const [name, value] of Object.entries(materialSpacing)) expect(variables[`--mf-space-${name}`]).toBe(`${value}px`);
    expect(variables["--mf-space-md"]).toBe("16px");
    expect(variables["--mf-target-touch"]).toBe("48px");
  });
  it.each([[0,"compact"],[599,"compact"],[600,"medium"],[839,"medium"],[840,"expanded"],[1199,"expanded"],[1200,"large"],[1599,"large"],[1600,"extraLarge"]] as const)("classifies %i as %s", (width, expected) => {
    expect(materialBreakpointFor(width)).toBe(expected);
  });
  it("rejects invalid window widths", () => {
    for(const value of [-1, Number.NaN, Number.POSITIVE_INFINITY]) expect(() => materialBreakpointFor(value)).toThrow(RangeError);
  });
});
