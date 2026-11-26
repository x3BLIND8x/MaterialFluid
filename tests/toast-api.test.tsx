import { createRef } from "react";
import { afterEach, beforeAll, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { Toast, type ToastHandle } from "../src/kit/toast";
import { MaterialFluidProvider } from "../src/kit/provider";
afterEach(cleanup);
beforeAll(() => {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: vi.fn(() => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  });
});
it("keeps a hidden controller, forwards native refs and scale, and accepts live updates", async () => {
  const api = createRef<ToastHandle>(),
    native = createRef<HTMLLIElement>();
  const view = render(
    <MaterialFluidProvider>
      <Toast
        apiRef={api}
        ref={native}
        defaultOpen={false}
        title="Saved"
        size="lg"
        duration={0}
      />
    </MaterialFluidProvider>,
  );
  expect(api.current?.element).toBeNull();
  act(() => api.current?.show());
  await screen.findByText("Saved");
  expect(native.current?.tagName).toBe("LI");
  expect(native.current?.classList.contains("mf-scale--lg")).toBe(true);
  expect(api.current?.element).toBe(native.current);
  act(() => {
    api.current?.setTitle("Updated");
    api.current?.setDescription("Details");
  });
  await screen.findByText("Updated");
  expect(screen.getByText("Details")).toBeTruthy();
  view.rerender(
    <MaterialFluidProvider>
      <Toast
        apiRef={api}
        ref={native}
        defaultOpen={false}
        title="New title"
        size="sm"
        duration={0}
      />
    </MaterialFluidProvider>,
  );
  await screen.findByText("New title");
  expect(native.current?.classList.contains("mf-scale--sm")).toBe(true);
  act(() => api.current?.hide());
  await waitFor(() => expect(api.current?.element).toBeNull());
  expect(api.current?.isOpen()).toBe(false);
  act(() => api.current?.show());
  await screen.findByText("New title");
});
it("honors the controlled dismissal callback and custom close label", async () => {
  const changed = vi.fn();
  render(
    <MaterialFluidProvider>
      <Toast
        open
        title="Controlled"
        onOpenChange={changed}
        closeLabel="Close saved message"
        duration={0}
      />
    </MaterialFluidProvider>,
  );
  fireEvent.click(
    await screen.findByRole("button", { name: "Close saved message" }),
  );
  expect(changed).toHaveBeenCalledExactlyOnceWith(false);
});
it("allows dismissal to be disabled without removing title announcements", async () => {
  render(
    <MaterialFluidProvider>
      <Toast title="Persistent" dismissible={false} duration={0} />
    </MaterialFluidProvider>,
  );
  await screen.findByText("Persistent");
  expect(document.querySelector(".mf-toast button")).toBeNull();
});
