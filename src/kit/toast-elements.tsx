import { SurfaceElement } from "./identity-disclosure-elements";
import { Toast, type ToastProps } from "./toast";
import type { NotificationAction } from "./notification-context";

/** Optional adapter. Each element owns its provider and notification history. */
export class MaterialFluidToastElement extends SurfaceElement {
  static observedAttributes = [
    "title",
    "description",
    "duration",
    "size",
    "dismissible",
    "close-label",
    "open",
    "theme",
    "locale",
    "dir",
    "position",
  ];
  private waiters = new Set<() => void>();
  override get updateComplete() {
    return super.updateComplete.then(() => {
      if (Boolean(this.handle) === this.open) return;
      return new Promise<void>((resolve) => this.waiters.add(resolve));
    });
  }
  private settle() {
    if (Boolean(this.handle) === this.open) {
      for (const resolve of this.waiters) resolve();
      this.waiters.clear();
    }
  }
  override disconnectedCallback() {
    super.disconnectedCallback();
    for (const resolve of this.waiters) resolve();
    this.waiters.clear();
  }
  private entries: NotificationAction[] = [];
  private thumbnail: ToastProps["image"];
  private reply: ToastProps["onReply"];
  get image() {
    return this.thumbnail;
  }
  set image(value: ToastProps["image"]) {
    this.thumbnail = value;
    this.schedule();
  }
  get onReply() {
    return this.reply;
  }
  set onReply(value: ToastProps["onReply"]) {
    this.reply = value;
    this.schedule();
  }
  get actions() {
    return [...this.entries];
  }
  set actions(value: NotificationAction[]) {
    this.entries = [...value];
    this.schedule();
  }
  get open() {
    return this.hasAttribute("open") && this.getAttribute("open") !== "false";
  }
  set open(value: boolean) {
    this.toggleAttribute("open", value);
  }
  protected content() {
    const duration = Number(this.getAttribute("duration") ?? 5000);
    return (
      <Toast
        position={(this.getAttribute('position') ?? 'bottom-right') as ToastProps['position']}
        ref={(node) => {
          this.handle = node;
          this.settle();
        }}
        title={this.getAttribute("title") ?? ""}
        description={this.getAttribute("description") ?? undefined}
        duration={Number.isFinite(duration) && duration >= 0 ? duration : 5000}
        size={(this.getAttribute("size") ?? "md") as ToastProps["size"]}
        dismissible={this.getAttribute("dismissible") !== "false"}
        closeLabel={this.getAttribute("close-label") ?? undefined}
        actions={this.entries}
        image={this.thumbnail}
        onReply={this.reply}
        open={this.open}
        onOpenChange={(open) => {
          this.open = open;
          this.dispatchEvent(
            new CustomEvent(open ? "open" : "close", {
              bubbles: true,
              composed: true,
            }),
          );
        }}
      />
    );
  }
  get element() {
    return this.handle as HTMLLIElement | null;
  }
  show() {
    const changed = !this.open;
    this.open = true;
    if (changed)
      this.dispatchEvent(
        new CustomEvent("open", { bubbles: true, composed: true }),
      );
    return this;
  }
  hide() {
    const changed = this.open;
    this.open = false;
    if (changed)
      this.dispatchEvent(
        new CustomEvent("close", { bubbles: true, composed: true }),
      );
    return this;
  }
  isOpen() {
    return this.open;
  }
  setTitle(value: string) {
    this.setAttribute("title", value);
    return this;
  }
  setDescription(value: string) {
    this.setAttribute("description", value);
    return this;
  }
  setDuration(value: number) {
    if (Number.isFinite(value) && value >= 0)
      this.setAttribute("duration", String(value));
    return this;
  }
  override destroy() {
    super.destroy();
    for (const resolve of this.waiters) resolve();
    this.waiters.clear();
  }
}
export function defineMaterialFluidToast(name = "mf-toast") {
  if (typeof customElements !== "undefined" && !customElements.get(name))
    customElements.define(
      name,
      name === "mf-toast"
        ? MaterialFluidToastElement
        : class extends MaterialFluidToastElement {},
    );
}
declare global {
  interface HTMLElementTagNameMap {
    "mf-toast": MaterialFluidToastElement;
  }
}
