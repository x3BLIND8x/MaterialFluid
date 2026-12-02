import { afterEach, it, expect } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import App from "../src/showcase/App";

Object.defineProperty(window, "matchMedia", { configurable: true, value: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) });

afterEach(() => { cleanup(); localStorage.clear(); });

it("renders the new component workbench with its reusable layout selector", async () => {
  window.history.replaceState({}, "", "/#/components/sidebar");
  render(<App />);
  await screen.findByRole("heading", { name: "Sidebar", level: 1 });
  expect(screen.getByRole("tab", { name: "Configuration" })).not.toBeNull();
  expect(screen.getByRole("tab", { name: "Documentation" })).not.toBeNull();
  expect(screen.getByRole("combobox", { name: "Layout" })).not.toBeNull();
  expect(screen.getByRole("button", { name: "Change appearance" })).not.toBeNull();
});
