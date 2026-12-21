import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import { createElement, type ComponentProps, type ReactNode } from "react";
import { Combobox, MultiSelect, OTPInput, FileInput } from "./forms";
import { parseInputFieldAppearance, parseMenuAppearance } from "./input-appearance";
import { CardGroup } from "./surfaces";
import { Skeleton } from "./feedback";
import { Stepper, TableOfContents } from "./navigation";
import { Drawer } from "./overlays";
import { Tree } from "./tree";
import { AnimatedIcon } from "./icons";
import { Button } from "./controls";
import { MaterialFluidProvider } from "./provider";
import { inheritedProviderTokens } from "./provider-inheritance";

const additionalComponents = {
  Combobox,
  MultiSelect,
  OTPInput,
  FileInput,
  CardGroup,
  Skeleton,
  Stepper,
  TableOfContents,
  Drawer,
  Tree,
  AnimatedIcon,
};
export type AdditionalComponentName = keyof typeof additionalComponents;
export type AdditionalComponentProps = {
  [K in AdditionalComponentName]: ComponentProps<
    (typeof additionalComponents)[K]
  >;
};
export type AdditionalNativeElement<K extends AdditionalComponentName> =
  K extends "Combobox" | "FileInput"
    ? HTMLInputElement
    : K extends "MultiSelect"
      ? HTMLButtonElement
      : K extends "CardGroup"
        ? HTMLFieldSetElement
        : K extends "Stepper"
          ? HTMLOListElement
          : K extends "AnimatedIcon"
            ? HTMLSpanElement
            : HTMLElement;

const NativeElement = (
  typeof HTMLElement === "undefined" ? class {} : HTMLElement
) as typeof HTMLElement;

/** Optional light-DOM bridge. Properties retain the React component's typed API. */
export class MaterialFluidAdditionalElement<
  K extends AdditionalComponentName = AdditionalComponentName,
> extends NativeElement {
  static observedAttributes = [
    "label",
    "disabled",
    "field-appearance",
    "menu-appearance",
    "chip-color",
    "chip-overflow",
    "chip-max-height",
    "open",
    "locale",
    "theme",
    "motion",
    "accent-seed",
    "dir",
  ];
  protected componentName!: K;
  private root?: Root;
  private mount?: HTMLDivElement;
  private configuration: Partial<AdditionalComponentProps[K]> = {};
  private contentValue = "";
  private pending = false;
  private completion = Promise.resolve();
  private disposed = false;
  private native: HTMLElement | null = null;
  private observer?: MutationObserver;
  private stopNativeChange = (event: Event) => {
    if (
      [
        "Combobox",
        "MultiSelect",
        "OTPInput",
        "CardGroup",
        "Stepper",
        "Tree",
        "TableOfContents",
      ].includes(this.componentName)
    )
      event.stopPropagation();
  };
  get updateComplete() {
    return this.completion;
  }
  get props() {
    return { ...this.configuration };
  }
  set props(value: Partial<AdditionalComponentProps[K]>) {
    this.configuration = { ...value };
    this.schedule();
  }
  get content() {
    return this.contentValue;
  }
  set content(value: string) {
    this.contentValue = value;
    this.schedule();
  }
  get element(): AdditionalNativeElement<K> | null {
    return this.native as AdditionalNativeElement<K> | null;
  }
  configure(value: Partial<AdditionalComponentProps[K]>) {
    this.props = { ...this.configuration, ...value };
    return this;
  }
  on(name: "change" | "openchange", callback: EventListener) {
    this.addEventListener(name, callback);
    return this;
  }
  off(name: "change" | "openchange", callback: EventListener) {
    this.removeEventListener(name, callback);
    return this;
  }
  connectedCallback() {
    this.disposed = false;
    if (!this.mount) {
      this.contentValue ||= this.textContent?.trim() ?? "";
      this.replaceChildren();
      this.mount = this.ownerDocument.createElement("div");
      this.append(this.mount);
    }
    this.style.display ||= "block";
    this.root ??= createRoot(this.mount);
    this.mount.addEventListener("change", this.stopNativeChange);
    const outer = this.parentElement?.closest<HTMLElement>(".mf-root");
    if (outer) {
      this.observer?.disconnect();
      this.observer = new MutationObserver(() => this.schedule());
      this.observer.observe(outer, {
        attributes: true,
        attributeFilter: ["style", "data-theme", "lang", "dir", "data-motion"],
      });
    }
    this.schedule();
  }
  disconnectedCallback() {
    this.observer?.disconnect();
    this.mount?.removeEventListener("change", this.stopNativeChange);
    queueMicrotask(() => {
      if (!this.isConnected) {
        this.root?.unmount();
        this.root = undefined;
      }
    });
  }
  attributeChangedCallback() {
    this.schedule();
  }
  private schedule() {
    if (!this.root || !this.isConnected || this.pending || this.disposed)
      return;
    this.pending = true;
    this.completion = new Promise((resolve) =>
      queueMicrotask(() => {
        this.pending = false;
        if (this.root && this.isConnected && !this.disposed)
          this.renderComponent();
        resolve();
      }),
    );
  }
  private renderComponent() {
    const props: Record<string, unknown> = {
      ...(["Combobox", "MultiSelect", "CardGroup"].includes(this.componentName)
        ? { label: "", options: [] }
        : {}),
      ...(["Tree", "Stepper", "TableOfContents"].includes(this.componentName)
        ? { label: "", items: [] }
        : {}),
      ...(["OTPInput", "FileInput"].includes(this.componentName)
        ? { label: "" }
        : {}),
      ...this.configuration,
    };
    if (this.hasAttribute("label")) props.label = this.getAttribute("label");
    if (this.hasAttribute("disabled"))
      props.disabled = this.getAttribute("disabled") !== "false";
    if (["Combobox", "MultiSelect", "OTPInput"].includes(this.componentName) && this.hasAttribute("field-appearance"))
      props.fieldAppearance = parseInputFieldAppearance(this.getAttribute("field-appearance"));
    if (["Combobox", "MultiSelect"].includes(this.componentName) && this.hasAttribute("menu-appearance"))
      props.menuAppearance = parseMenuAppearance(this.getAttribute("menu-appearance"));
    if (this.componentName === "MultiSelect" && this.hasAttribute("chip-max-height"))
      props.chipMaxHeight = Number(this.getAttribute("chip-max-height"));
    if (this.componentName === "MultiSelect" && this.hasAttribute("chip-overflow"))
      props.chipOverflow = this.getAttribute("chip-overflow") === "wrap" ? "wrap" : "scroll";
    if (this.componentName === "MultiSelect" && this.hasAttribute("chip-color"))
      props.chipColor = this.getAttribute("chip-color");
    if (this.hasAttribute("open"))
      props.open = this.getAttribute("open") !== "false";
    const emit = (name: string, detail: unknown) =>
      this.dispatchEvent(
        new CustomEvent(name, { detail, bubbles: true, composed: true }),
      );
    if (
      [
        "Combobox",
        "MultiSelect",
        "OTPInput",
        "CardGroup",
        "Stepper",
        "Tree",
        "TableOfContents",
      ].includes(this.componentName)
    ) {
      const changed = props.onValueChange;
      props.onValueChange = (value: unknown) => {
        this.configuration = { ...this.configuration, value };
        this.schedule();
        if (typeof changed === "function") changed(value);
        emit("change", { value });
      };
    }
    if (this.componentName === "Tree")
      props.onExpandedChange = (expanded: string[]) => {
        const changed = this.configuration as {
          onExpandedChange?: (value: string[]) => void;
        };
        this.configuration = { ...this.configuration, expanded };
        this.schedule();
        changed.onExpandedChange?.(expanded);
      };
    let children: ReactNode = this.contentValue || undefined;
    if (this.componentName === "Drawer") {
      props.trigger ??= (
        <Button>{String(props.label ?? props.title ?? "Open")}</Button>
      );
      const changed = props.onOpenChange;
      props.onOpenChange = (open: boolean) => {
        this.configuration = { ...this.configuration, open };
        if (this.hasAttribute("open")) this.setAttribute("open", String(open));
        this.schedule();
        if (typeof changed === "function") changed(open);
        emit("openchange", { open });
      };
    }
    if (!["Drawer"].includes(this.componentName))
      children = undefined;
    const suppliedRef = props.ref;
    props.ref = (element: HTMLElement | null) => {
      this.native = element;
      if (typeof suppliedRef === "function") suppliedRef(element);
      else if (
        suppliedRef &&
        typeof suppliedRef === "object" &&
        "current" in suppliedRef
      )
        suppliedRef.current = element;
    };
    const outer = this.parentElement?.closest<HTMLElement>(".mf-root");
    const Component = additionalComponents[this.componentName];
    flushSync(() =>
      this.root!.render(
        <MaterialFluidProvider
          locale={
            (this.getAttribute("locale") ?? outer?.lang) === "fa" ? "fa" : "en"
          }
          theme={
            (this.getAttribute("theme") ?? outer?.dataset.theme) === "dark"
              ? "dark"
              : "light"
          }
          motion="expressive"
          dir={
            (this.getAttribute("dir") ?? outer?.dir) === "rtl" ? "rtl" : "ltr"
          }
          style={inheritedProviderTokens(
            this.hasAttribute("accent-seed") ? null : (outer ?? null),
          )}
          accentSeed={this.getAttribute("accent-seed") ?? "#eedd96"}
        >
          {createElement(
            Component as unknown as (
              props: Record<string, unknown>,
            ) => ReactNode,
            props,
            children,
          )}
        </MaterialFluidProvider>,
      ),
    );
  }
  override focus(options?: FocusOptions) {
    const target = this.element;
    (target?.matches("input,button,a,textarea")
      ? target
      : target?.querySelector<HTMLElement>("input,button,a,textarea,[tabindex]")
    )?.focus(options);
  }
  destroy() {
    this.disposed = true;
    this.observer?.disconnect();
    this.root?.unmount();
    this.root = undefined;
    this.native = null;
    this.remove();
  }
}

function register<K extends AdditionalComponentName>(
  name: K,
  tag: string,
  registry: CustomElementRegistry,
) {
  if (!registry)
    throw new Error(
      "MaterialFluid elements require a browser CustomElementRegistry.",
    );
  if (!registry.get(tag))
    registry.define(
      tag,
      class extends MaterialFluidAdditionalElement<K> {
        protected componentName = name;
      },
    );
  return tag;
}
export const defineMaterialFluidCombobox = (
  tag = "mf-combobox",
  registry = globalThis.customElements,
) => register("Combobox", tag, registry);
export const defineMaterialFluidMultiSelect = (
  tag = "mf-multi-select",
  registry = globalThis.customElements,
) => register("MultiSelect", tag, registry);
export const defineMaterialFluidOTPInput = (
  tag = "mf-otp-input",
  registry = globalThis.customElements,
) => register("OTPInput", tag, registry);
export const defineMaterialFluidFileInput = (
  tag = "mf-file-input",
  registry = globalThis.customElements,
) => register("FileInput", tag, registry);
export const defineMaterialFluidCardGroup = (
  tag = "mf-card-group",
  registry = globalThis.customElements,
) => register("CardGroup", tag, registry);
export const defineMaterialFluidSkeleton = (
  tag = "mf-skeleton",
  registry = globalThis.customElements,
) => register("Skeleton", tag, registry);
export const defineMaterialFluidStepper = (
  tag = "mf-stepper",
  registry = globalThis.customElements,
) => register("Stepper", tag, registry);
export const defineMaterialFluidTableOfContents = (
  tag = "mf-table-of-contents",
  registry = globalThis.customElements,
) => register("TableOfContents", tag, registry);
export const defineMaterialFluidDrawer = (
  tag = "mf-drawer",
  registry = globalThis.customElements,
) => register("Drawer", tag, registry);
export const defineMaterialFluidTree = (
  tag = "mf-tree",
  registry = globalThis.customElements,
) => register("Tree", tag, registry);
export const defineMaterialFluidAnimatedIcon = (
  tag = "mf-animated-icon",
  registry = globalThis.customElements,
) => register("AnimatedIcon", tag, registry);

declare global {
  interface HTMLElementTagNameMap {
    "mf-combobox": MaterialFluidAdditionalElement<"Combobox">;
    "mf-multi-select": MaterialFluidAdditionalElement<"MultiSelect">;
    "mf-otp-input": MaterialFluidAdditionalElement<"OTPInput">;
    "mf-file-input": MaterialFluidAdditionalElement<"FileInput">;
    "mf-card-group": MaterialFluidAdditionalElement<"CardGroup">;
    "mf-skeleton": MaterialFluidAdditionalElement<"Skeleton">;
    "mf-stepper": MaterialFluidAdditionalElement<"Stepper">;
    "mf-table-of-contents": MaterialFluidAdditionalElement<"TableOfContents">;
    "mf-drawer": MaterialFluidAdditionalElement<"Drawer">;
    "mf-tree": MaterialFluidAdditionalElement<"Tree">;
    "mf-animated-icon": MaterialFluidAdditionalElement<"AnimatedIcon">;
  }
}
