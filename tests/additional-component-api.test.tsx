import { afterEach, beforeAll, describe, expect, it } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import * as kit from "../src/kit";
import { Combobox, MultiSelect, OTPInput } from "../src/kit/forms";
import { MaterialFluidProvider } from "../src/kit/provider";
import { catalogue, findEntry } from "../src/showcase/catalogue";

beforeAll(() => {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      addListener() {},
      removeListener() {},
      addEventListener() {},
      removeEventListener() {},
    }),
  });
});
afterEach(cleanup);
const options = [
  { value: "design", label: "Design" },
  { value: "development", label: "Development" },
];

describe("new catalogue and canonical public API", () => {
  it("retains password visibility on the canonical TextField", () => {
    render(
      <MaterialFluidProvider>
        <kit.TextField
          type="password"
          label="Password"
          defaultValue="retained"
        />
      </MaterialFluidProvider>,
    );
    const field = screen.getByLabelText("Password") as HTMLInputElement;
    expect(field.type).toBe("password");
    fireEvent.click(screen.getByRole("button", { name: "Show password" }));
    expect(field.type).toBe("text");
    expect(field.value).toBe("retained");
    fireEvent.click(screen.getByRole("button", { name: "Hide password" }));
    expect(field.type).toBe("password");
  });
  it("exposes all 68 menu entries and retires grouped compatibility names", () => {
    expect(catalogue).toHaveLength(68);
    expect(new Set(catalogue.map((item) => item.id)).size).toBe(68);
    for (const name of [
      "Toggle",
      "Textarea",
      "PasswordField",
      "NumberField",
      "Calendar",
      "DateRangePicker",
      "Spinner",
      "FormField",
      "EmptyState",
      "Link",
    ])
      expect(name in kit, name).toBe(false);
    for (const id of [
      "toggle",
      "textarea",
      "password-field",
      "number-field",
      "calendar",
      "date-range-picker",
      "form-field",
      "empty-state",
      "link",
    ])
      expect(findEntry(id), id).toBeUndefined();
    expect(kit.Loading).toBe(kit.LoadingIndicator);
    expect(findEntry("breadcrumbs")?.id).toBe("breadcrumb");
  });

  it("submits Combobox values instead of display labels and resets selection", async () => {
    const { container } = render(
      <MaterialFluidProvider>
        <form>
          <Combobox
            label="Discipline"
            name="discipline"
            options={options}
            defaultValue="design"
          />
        </form>
      </MaterialFluidProvider>,
    );
    const form = container.querySelector("form")!;
    expect(new FormData(form).get("discipline")).toBe("design");
    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: "Devel" },
    });
    fireEvent.keyDown(screen.getByRole("combobox"), { key: "Enter" });
    expect(new FormData(form).get("discipline")).toBe("development");
    await act(async () => form.reset());
    expect(new FormData(form).get("discipline")).toBe("design");
  });

  it("submits each MultiSelect choice and restores its initial selection on reset", async () => {
    const { container } = render(
      <MaterialFluidProvider>
        <form>
          <MultiSelect
            label="Disciplines"
            name="discipline"
            options={options}
            defaultValue={["design"]}
          />
        </form>
      </MaterialFluidProvider>,
    );
    const form = container.querySelector("form")!;
    expect(new FormData(form).getAll("discipline")).toEqual(["design"]);
    fireEvent.click(screen.getByRole("button", { name: "Remove Design" }));
    expect(new FormData(form).getAll("discipline")).toEqual([]);
    await act(async () => form.reset());
    expect(new FormData(form).getAll("discipline")).toEqual(["design"]);
  });

  it("submits pasted OTP as one value and resets all visible digits", async () => {
    const { container } = render(
      <MaterialFluidProvider>
        <form>
          <OTPInput label="Code" name="code" required length={4} />
        </form>
      </MaterialFluidProvider>,
    );
    const form = container.querySelector("form")!;
    fireEvent.paste(screen.getByRole("textbox", { name: "Code 1" }), {
      clipboardData: { getData: () => "1234" },
    });
    expect(new FormData(form).get("code")).toBe("1234");
    expect(form.checkValidity()).toBe(true);
    await act(async () => form.reset());
    expect(new FormData(form).get("code")).toBe("");
    expect(form.checkValidity()).toBe(false);
  });
});
