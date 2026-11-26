import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { MaterialFluidProvider } from "../src/kit/provider";
import { loadPreferences } from "../src/showcase/preferences";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
function media(reduced: boolean) {
  vi.stubGlobal("matchMedia", vi.fn((query: string) => ({ matches: reduced && query === "(prefers-reduced-motion: reduce)", addEventListener() {}, removeEventListener() {} })));
}
describe("Fluid motion only", () => {
  it("normalizes legacy persisted motion without losing other preferences", () => {
    const prefs = loadPreferences({ getItem: () => JSON.stringify({ motion: "minimal", locale: "fa", theme: "dark" }) });
    expect(prefs.motion).toBe("expressive"); expect(prefs.locale).toBe("fa"); expect(prefs.theme).toBe("dark");
  });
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
