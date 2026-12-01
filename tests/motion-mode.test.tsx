import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { MaterialFluidProvider } from "../src/kit/provider";


afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
function media(reduced: boolean) {
  vi.stubGlobal("matchMedia", vi.fn((query: string) => ({ matches: reduced && query === "(prefers-reduced-motion: reduce)", addEventListener() {}, removeEventListener() {} })));
}
describe("Fluid motion only", () => {
  it("normalizes removed runtime values from older JavaScript consumers", () => {
    media(false);
    const props = { motion: "minimal" } as unknown as React.ComponentProps<typeof MaterialFluidProvider>;
    const { container } = render(<MaterialFluidProvider {...props}>Content</MaterialFluidProvider>);
    expect(container.querySelector('.mf-root')?.getAttribute('data-motion')).toBe('expressive');
  });
  it("keeps system reduced-motion support", () => {
    media(true);
    const { container } = render(<MaterialFluidProvider>Content</MaterialFluidProvider>);
    expect(container.querySelector('.mf-root')?.getAttribute('data-motion')).toBe('reduced');
  });
});
