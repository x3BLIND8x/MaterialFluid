import type { SearchModel } from "./search-state";

/** One resident surface: top-layer changes never reparent the input or detach its form. */
export function createSearchSurface(model: SearchModel, anchor: HTMLElement, surface: HTMLDialogElement, input: HTMLInputElement, animated: () => boolean = () => false) {
  const document = surface.ownerDocument, window = document.defaultView!;
  surface.dataset.presentation = "bar";
  let mode: "bar" | "docked" | "modal" | "fullscreen" = "bar", focusFrame = 0;
  let originalField: HTMLElement | null = null;
  let motionFrame = 0, animation: Animation | null = null, expandedBox: DOMRect | null = null;
  const cancelMotion = () => {
    window.cancelAnimationFrame(motionFrame); motionFrame = 0;
    if (animation) { animation.onfinish = null; animation.cancel(); animation = null; }
    delete surface.dataset.surfaceMotion; surface.style.removeProperty("overflow");
  };
  const morph = (_from: DOMRect, _to: DOMRect, finish?: () => void) => {
    cancelMotion();
    if (!animated() || typeof surface.animate !== "function") { finish?.(); return; }
    surface.dataset.surfaceMotion = "true";
    if (surface.dataset.presentation === "docked") {
      const results = surface.querySelector<HTMLElement>(".mf-search-results");
      if (!results) { cancelMotion(); finish?.(); return; }
      const closing = !model.isExpanded();
      animation = results.animate(closing
        ? [{ opacity:1, transform:"translateY(0)" }, { opacity:0, transform:"translateY(-8px)" }]
        : [{ opacity:0, transform:"translateY(-8px)" }, { opacity:1, transform:"translateY(0)" }],
        { duration:220, easing:"cubic-bezier(.2,0,0,1)", fill:"both" });
      animation.onfinish = () => { cancelMotion(); finish?.(); };
      return;
    }
    const closing = !model.isExpanded();
    animation = surface.animate(closing ? [{opacity:1},{opacity:0}] : [{opacity:0},{opacity:1}], {duration:120,easing:"ease-out",fill:"both"});
    animation.onfinish = () => { cancelMotion(); finish?.(); };
  };
  const compact = window.matchMedia("(max-width: 599px)");
  const place = () => {
    const box = anchor.getBoundingClientRect();
    surface.style.setProperty("--mf-search-top", `${box.top}px`);
    surface.style.setProperty("--mf-search-left", `${box.left}px`);
    surface.style.setProperty("--mf-search-width", `${box.width}px`);
  };
  const closeNative = () => model.withFocusRestore(() => {
    window.cancelAnimationFrame(focusFrame); focusFrame = 0;
    if (surface.matches(":popover-open")) surface.hidePopover();
    if (surface.open) surface.close();
    originalField?.remove(); originalField = null;
    surface.removeAttribute("popover"); surface.removeAttribute("aria-modal"); surface.setAttribute("aria-label", model.getAccessibleName());
  });
  const sync = () => {
    const next = model.isExpanded() && !model.destroyed ? (model.getViewMode() === "fullscreen" || model.getViewMode() === "adaptive" && compact.matches ? "fullscreen" : model.config.modal ? "modal" : "docked") : "bar";
    const shown = next === "docked" ? surface.matches(":popover-open") : next === "fullscreen" || next === "modal" ? surface.matches(":modal") : true;
    if (next === mode && shown) {
      if (animation && !animated()) animation.finish();
      return;
    }
    const from = animation ? surface.getBoundingClientRect() : expandedBox ?? anchor.getBoundingClientRect();
    cancelMotion(); place();
    if (next === "bar" && mode !== "bar" && surface.isConnected) {
      mode = next;
      morph(from, anchor.getBoundingClientRect(), () => { closeNative(); surface.dataset.presentation = "bar"; expandedBox = null; });
      return;
    }
    closeNative();
    if (next === "fullscreen" || next === "modal") {
      const header = surface.querySelector<HTMLElement>(".mf-search-header");
      if (header) {
        originalField = header.cloneNode(true) as HTMLElement;
        originalField.classList.add("mf-search-original-field");
        originalField.inert = true; originalField.setAttribute("aria-hidden", "true");
        for (const node of [originalField, ...originalField.querySelectorAll<HTMLElement>("*")]) {
          for (const attribute of ["id", "name", "form", "autofocus", "aria-controls", "aria-activedescendant"]) node.removeAttribute(attribute);
        }
        anchor.append(originalField);
      }
    }
    mode = next;
    surface.dataset.presentation = next;
    surface.setAttribute("aria-label", model.getAccessibleName());
    if (next === "bar" || !surface.isConnected) return;
    model.withFocusRestore(() => {
      if (next === "fullscreen" || next === "modal") {
        surface.removeAttribute("role"); surface.setAttribute("aria-label", model.getAccessibleName()); surface.setAttribute("aria-modal", "true");
        input.setAttribute("autofocus", ""); surface.showModal(); input.removeAttribute("autofocus");
      } else { surface.setAttribute("popover", "manual"); surface.showPopover(); }
    });
    focusFrame = window.requestAnimationFrame(() => {
      focusFrame = 0;
      if (model.isExpanded() && !model.destroyed && input.isConnected) model.focus({ preventScroll: true });
    });
    if (next === "fullscreen") { morph(from, surface.getBoundingClientRect()); return; }
    // React updates the resident results before this frame; animate actual bounds
    // without scaling the input, text or actions and without replacing their nodes.
    motionFrame = window.requestAnimationFrame(() => {
      motionFrame = 0;
      if (mode === "bar" || !surface.isConnected) return;
      expandedBox = surface.getBoundingClientRect();
      morph(from, expandedBox);
    });
  };
  const outside = (event: PointerEvent) => {
    if(model.config.collapseOnBlur===false)return;
    if (mode === "docked" && !event.composedPath().includes(surface)) model.collapse();
    else if ((mode === "fullscreen" || mode === "modal") && event.target === surface) {
      const box = surface.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) model.collapse();
    }
  };
  const cancel = (event: Event) => { event.preventDefault(); model.collapse(); };
  document.addEventListener("pointerdown", outside, true); surface.addEventListener("cancel", cancel);
  window.addEventListener("resize", sync); window.addEventListener("scroll", place, true); compact.addEventListener("change", sync);
  const resize = new ResizeObserver(place); resize.observe(anchor);
  return { sync, destroy() {
    cancelMotion();
    closeNative(); mode = "bar"; resize.disconnect();
    document.removeEventListener("pointerdown", outside, true); surface.removeEventListener("cancel", cancel);
    window.removeEventListener("resize", sync); window.removeEventListener("scroll", place, true); compact.removeEventListener("change", sync);
  } };
}
