import {
  Children, Fragment, forwardRef, isValidElement, useContext, useId,
  useImperativeHandle, useLayoutEffect, useReducer, useRef, useState,
  useSyncExternalStore, type CSSProperties, type HTMLAttributes, type ReactNode,
} from "react";
import { InlineReveal } from "./inline-reveal";
import { Button, type ChoiceOption } from "./controls";
import { Menu } from "./menu";
import { AnimatedIcon, type IconName } from "./icons";
import { useComponentAppearance, type AppearanceProps, type ComponentSize, type ComponentVariant } from "./appearance";
import { ButtonCompositionContext } from "./internal-motion";
import { useMaterialFluid } from "./provider";
import { cx } from "./utils";
import { miscColors } from "./misc-colors";
import { ChipState, ChipsState, type ChipSetConfig } from "./chips-state";
import { useChipSorting } from "./chips-drag";
import type { ChipConfig, ChipHandle, ChipsHandle, ChipsValue } from "./chips-types";
import "./compositions.css";

export type * from "./chips-types";

export interface ChipProps extends ChipConfig,
  Omit<HTMLAttributes<HTMLDivElement>, keyof ChipConfig | "onKeyDown" | "onFocus" | "onBlur" | "children"> {
  size?: ComponentSize;
  children?: ReactNode;
  onKeyDown?: (payload: import("./chips-types").ChipEvents["keydown"]) => void;
  onFocus?: (payload: import("./chips-types").ChipEvents["focus"]) => void;
  onBlur?: (payload: import("./chips-types").ChipEvents["blur"]) => void;
}

function iconArt(icon: ReactNode) {
  return typeof icon === "string" ? <AnimatedIcon name={icon as IconName} /> : icon;
}
function declarationLabel(children: ReactNode): string {
  return Children.toArray(children).map(child => typeof child === "string" || typeof child === "number"
    ? String(child) : isValidElement<{ children?: ReactNode }>(child) ? declarationLabel(child.props.children) : "").join("");
}
const chipConfigFields = new Set(["type", "color", "label", "ariaLabel", "value", "selected", "disabled", "leadingIcon", "icon", "trailingIcon", "avatar", "removeLabel", "trailingLabel", "trailingMenu", "menuItems", "autoFlip", "layer", "menuAppearance", "draggable", "className", "onClick", "onChange", "onSelect", "onRemove", "onTrailingClick"]);
function syncChip(chip: ChipState, config: ChipConfig) {
  const previous = chip.config;
  let changed = false;
  if (config.label !== previous.label) { chip.label = config.label ?? ""; changed = true; }
  if (config.value !== previous.value) { chip.setValue(config.value ?? ""); changed = true; }
  if (config.selected !== previous.selected) { chip.setSelected(!!config.selected); changed = true; }
  if (config.disabled !== previous.disabled) { chip.disabled = !!config.disabled; changed = true; }
  if (config.leadingIcon !== previous.leadingIcon || config.icon !== previous.icon) { chip.leading = config.leadingIcon ?? config.icon; changed = true; }
  if (config.trailingIcon !== previous.trailingIcon) { chip.trailing = config.trailingIcon; changed = true; }
  for (const key of ["type", "color", "ariaLabel", "avatar", "removeLabel", "trailingLabel", "trailingMenu", "draggable", "className", "menuItems", "autoFlip", "layer", "menuAppearance"] as const) {
    if (config[key] !== previous[key]) changed = true;
  }
  if (!!config.onTrailingClick !== !!previous.onTrailingClick) changed = true;
  chip.config = config;
  if (!chip.selectable) chip.selected = false;
  if (chip.getType() === "suggestion") chip.trailing = undefined;
  return changed;
}

/** Shared Button surfaces keep the owner press, radius, color-fade and live ripple behavior. */
function ChipView({ chip, size, variant, grid = false, legacy = false, content, ...dom }:
  { chip: ChipState; size?: ComponentSize; variant?: ComponentVariant; grid?: boolean; legacy?: boolean; content?: ReactNode } & Omit<HTMLAttributes<HTMLDivElement>, "content">) {
  const color = miscColors.find(color => color === chip.config.color);
  const colorStyle = color ? {
    "--mf-chip-fill": `var(--mf-misc-${color})`,
    "--mf-chip-ink": `var(--mf-on-misc-${color})`,
    "--mf-chip-active": `var(--mf-on-misc-${color})`,
    "--mf-chip-on-active": `var(--mf-misc-${color})`,
  } as CSSProperties : undefined;
  const composition = useContext(ButtonCompositionContext);
  const { locale } = useMaterialFluid();
  const [dragged, setDragged] = useState(false);
  const disabled = chip.isDisabled(), compound = chip.compound;
  const cellFocus = grid && !compound;
  const avatar = chip.config.avatar;
  const leading = avatar || (chip.selected && chip.selectable && !legacy ? <AnimatedIcon name="check" /> : iconArt(chip.leading));
  const removeLabel = locale === "fa" ? `حذف ${chip.label}` : `Remove ${chip.label}`;
  const optionsLabel = locale === "fa" ? `گزینه‌های ${chip.label}` : `${chip.label} options`;
  const trailingLabel = chip.getType() === "input" ? chip.config.removeLabel ?? removeLabel
    : chip.config.trailingLabel ?? (chip.config.trailingMenu || chip.config.menuItems ? optionsLabel : removeLabel);
  const menuItems = chip.getType() === "filter" ? chip.config.menuItems : undefined;
  const secondary = <Button ref={node => { chip.secondary = node; }} size={size} variant={chip.selected ? "primary" : variant ?? "outline"} toggle={false}
    type="button" disabled={disabled} className="mf-chip-secondary" aria-label={trailingLabel}
    tabIndex={grid ? -1 : undefined}
    aria-haspopup={chip.getType() === "filter" && (chip.config.trailingMenu || menuItems) ? "menu" : undefined}
    {...(chip.getType() === "filter" && chip.config.trailingMenu && !menuItems ? { "aria-expanded": false } : {})}
    onClick={event => { event.stopPropagation(); chip.activateTrailing(); }}>
    <span className="mf-chip-art" aria-hidden="true">{iconArt(chip.trailing || (chip.getType() === "filter" && (chip.config.trailingMenu || menuItems) ? "chevron-down" : "close"))}</span>
  </Button>;
  const primary = <Button ref={node => { chip.button = node; }} size={size} variant={chip.selected ? "primary" : variant ?? "outline"}
    toggle={false} disabled={disabled} type="button"
    aria-label={cellFocus ? undefined : chip.config.ariaLabel ?? (content ? declarationLabel(content) : chip.label)}
    role={!cellFocus && !legacy && chip.selectable ? "checkbox" : undefined}
    aria-checked={!cellFocus && !legacy && chip.selectable ? chip.selected : undefined}
    aria-pressed={legacy && chip.selectable ? chip.selected : undefined}
    aria-hidden={cellFocus ? true : undefined} tabIndex={grid ? -1 : undefined}
    className={cx("mf-chip-primary", legacy && "mf-toggle")}
    onMouseDown={event => {
      if (cellFocus && !disabled) {
        // Canceling mousedown also cancels the browser's native drag gesture.
        if (!chip.config.draggable) event.preventDefault();
        chip.root?.focus();
      }
    }}
    leading={<InlineReveal className="mf-chip-leading-slot" visible={!!leading}><span className={cx("mf-chip-art", avatar && "mf-chip-avatar")} aria-hidden="true" inert>{leading}</span></InlineReveal>}
    trailing={!compound && chip.getType() !== "suggestion" && chip.trailing ? <span className="mf-chip-art" aria-hidden="true">{iconArt(chip.trailing)}</span> : undefined}
  >{content ?? chip.label}</Button>;
  return <div {...dom} ref={node => { chip.root = node; }}
    role={grid ? "gridcell" : compound ? "group" : undefined}
    tabIndex={cellFocus ? -1 : undefined}
    aria-label={cellFocus ? chip.config.ariaLabel ?? chip.label : dom["aria-label"]}
    aria-selected={cellFocus && chip.selectable ? chip.selected : undefined}
    aria-disabled={cellFocus ? disabled : undefined}
    data-chip-type={chip.getType()} data-chip-color={chip.config.color} data-size={size ?? "md"} data-selected={chip.selected ? "" : undefined}
    data-compound={compound || undefined}
    data-dragged={dragged ? "" : undefined} data-value={chip.getValue() ?? undefined}
    draggable={false}
    style={{ ...colorStyle, ...dom.style, touchAction: chip.config.draggable && !disabled ? "none" : dom.style?.touchAction }}
    className={cx("mf-chip-control", chip.config.className, [...chip.classes].join(" "), dom.className)}
    onClick={event => {
      if (!event.currentTarget.contains(event.target as Node)) return;
      dom.onClick?.(event); if (!event.defaultPrevented) chip.activate(event.nativeEvent);
    }}
    onFocus={event => { chip.forward("focus", event.nativeEvent); dom.onFocus?.(event); }}
    onBlur={event => { chip.forward("blur", event.nativeEvent); dom.onBlur?.(event); }}
    onDragStart={event => { dom.onDragStart?.(event); if (!event.defaultPrevented) setDragged(true); }}
    onDragEnd={event => { setDragged(false); dom.onDragEnd?.(event); }}
    onKeyDown={event => {
      if (!event.currentTarget.contains(event.target as Node)) return;
      chip.forward("keydown", event.nativeEvent);
      dom.onKeyDown?.(event);
      if (event.defaultPrevented || disabled || !chip.alive) return;
      if (chip.getType() === "input" && (event.key === "Backspace" || event.key === "Delete")) {
        event.preventDefault(); event.stopPropagation(); chip.requestRemove(); return;
      }
      if (cellFocus && event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault(); if (!event.repeat) chip.button?.click();
      }
    }}>
    {compound ? <>
      <ButtonCompositionContext.Provider value={{ ...composition, corners: { first: true, last: false, vertical: false, inner: 0 } }}>{primary}</ButtonCompositionContext.Provider>
      <ButtonCompositionContext.Provider value={{ ...composition, corners: { first: false, last: true, vertical: false, inner: 0 } }}>
        {menuItems ? <Menu autoFlip={chip.config.autoFlip} layer={chip.config.layer} menuAppearance={chip.config.menuAppearance} trigger={secondary} items={menuItems} label={trailingLabel} /> : secondary}
      </ButtonCompositionContext.Provider>
    </> : primary}
  </div>;
}

export const Chip = forwardRef<ChipHandle, ChipProps>(function Chip(props, ref) {
  const { children, size, onKeyDown, onFocus, onBlur, ...config } = props;
  const dom = Object.fromEntries(Object.entries(config).filter(([key]) => !chipConfigFields.has(key))) as HTMLAttributes<HTMLDivElement>;
  const defaults = useComponentAppearance();
  const [, update] = useReducer(value => value + 1, 0);
  const [chip] = useState(() => new ChipState({ ...config, label: config.label ?? declarationLabel(children) }, update));
  const handlers = useRef({ onKeyDown, onFocus, onBlur }); handlers.current = { onKeyDown, onFocus, onBlur };
  useImperativeHandle(ref, () => chip, [chip]);
  useLayoutEffect(() => {
    const next = { ...config, label: config.label ?? declarationLabel(children) };
    if (syncChip(chip, next)) update();
  });
  useLayoutEffect(() => {
    chip.alive = true;
    const key = (event: import("./chips-types").ChipEvents["keydown"]) => handlers.current.onKeyDown?.(event);
    const focus = (event: import("./chips-types").ChipEvents["focus"]) => handlers.current.onFocus?.(event);
    const blur = (event: import("./chips-types").ChipEvents["blur"]) => handlers.current.onBlur?.(event);
    chip.on("keydown", key).on("focus", focus).on("blur", blur);
    return () => { chip.alive = false; chip.off("keydown", key).off("focus", focus).off("blur", blur); };
  }, [chip]);
  return chip.alive ? <ChipView {...dom} chip={chip} size={size ?? defaults.size} content={props.label === undefined ? children : undefined} /> : null;
});

interface ChipsCommonProps extends Omit<HTMLAttributes<HTMLDivElement>, "defaultValue" | "onChange" | "children">,
  Omit<AppearanceProps, "labelPosition">, Omit<ChipSetConfig, "onValueChange"> {
  children?: ReactNode;
  selection?: "single" | "multiple";
  name?: string;
  form?: string;
  onReorder?: (chips: ChipHandle[]) => void;
}
interface ChipsLegacyProps extends ChipsCommonProps {
  options: ChoiceOption[];
  chips?: never;
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
}
interface ChipsModernProps extends ChipsCommonProps {
  options?: undefined;
  chips?: ChipConfig[];
  value?: ChipsValue;
  defaultValue?: ChipsValue;
  onValueChange?: (value: ChipsValue) => void;
}
export type ChipsProps = ChipsLegacyProps | ChipsModernProps;

function chipDeclarations(children: ReactNode): ChipConfig[] {
  return Children.toArray(children).flatMap(child => {
    if (!isValidElement<ChipProps>(child)) return [];
    if (child.type === Fragment) return chipDeclarations(child.props.children);
    if (child.type !== Chip) return [];
    return [{ ...child.props, label: child.props.label ?? declarationLabel(child.props.children) }];
  });
}

/** Add methods to the actual native ref without replacing its existing DOM API. */
function nativeHandle(state: ChipsState): ChipsHandle {
  const node = state.element;
  for (const key of ["addChip", "removeChip", "getChips", "getSelectedChips", "getSelectedValues", "getValue", "setValue", "selectByValue", "clearSelection", "setScrollable", "setVertical", "setAlign", "setLabel", "getLabel", "setLabelPosition", "getLabelPosition", "scrollToChip", "enableKeyboardNavigation", "on", "off", "destroy"] as const) {
    Object.defineProperty(node, key, { configurable: true, value: (...args: unknown[]) => {
      const method = state[key] as (...args: unknown[]) => unknown;
      const result = method.apply(state, args);
      return result === state ? node : result;
    } });
  }
  Object.defineProperties(node, {
    element: { configurable: true, get: () => node },
    keyboard: { configurable: true, get: () => state.keyboard },
  });
  return node as ChipsHandle;
}

export const Chips = forwardRef<HTMLDivElement, ChipsProps>(function Chips(props, ref) {
  const { options, chips, children, label = "", labelPosition = "start", multiSelect, selection, selectionRequired, disabled,
    vertical, align = "left", scrollable, value, defaultValue, onValueChange, onChange, on, name, form, size, variant,
    className, onKeyDown, onFocus, onReorder, ...dom } = props;
  const defaults = useComponentAppearance(), { dir, motion, reducedMotion } = useMaterialFluid(), labelId = useId();
  const effectiveVariant = variant ?? defaults.variant;
  const legacy = options !== undefined;
  const configs: ChipConfig[] = options?.map(option => ({ ...option, label: typeof option.label === "string" ? option.label : declarationLabel(option.label) }))
    ?? chips ?? chipDeclarations(children);
  const keys = new Map<string, number>();
  const keyed = configs.map(config => {
    const base = config.value ?? config.label ?? "";
    const occurrence = keys.get(base) ?? 0; keys.set(base, occurrence + 1);
    return { key: `${base}\u0000${occurrence}`, config };
  });
  const resetDefault = useRef(defaultValue);
  const setConfig: ChipSetConfig = {
    label, labelPosition, multiSelect: selection ? selection === "multiple" : multiSelect,
    selectionRequired, disabled, vertical, align, scrollable, onChange, on,
    onValueChange: next => {
      if (legacy) (onValueChange as ChipsLegacyProps["onValueChange"])?.(Array.isArray(next) ? next : next === null ? [] : [next]);
      else (onValueChange as ChipsModernProps["onValueChange"])?.(next);
    },
  };
  const [{state, source}] = useState(() => {
    const model = new ChipsState(setConfig), source = {current:new Map<string, ChipState>()};
    model.synchronize(() => {
      for (const item of keyed) { model.addChip(item.config); source.current.set(item.key, model.items.at(-1)!); }
      if (value !== undefined || defaultValue !== undefined) model.setValue(value !== undefined ? value : defaultValue);
    });
    return {state:model,source};
  });
  const initialized = useRef(false);
  const previous = useRef(setConfig);
  const previousDeclaration = useRef(keyed.map(item => item.key));
  useChipSorting(state, motion === "expressive" && !reducedMotion, onReorder);
  useSyncExternalStore(state.subscribe, state.snapshot, state.snapshot);
  useImperativeHandle(ref, () => nativeHandle(state), [state]);
  useLayoutEffect(() => {
    state.alive = true;
    return () => { state.alive = false; };
  }, [state]);
  useLayoutEffect(() => {
    state.config = setConfig;
    resetDefault.current = defaultValue;
    if (!initialized.current) {
      initialized.current = true;
      if (state.beginInitialAdds(value !== undefined ? value : defaultValue)) return;
    }
    if (state.initializing) {
      if (!state.mounted(!legacy) || state.advanceInitialAdds()) return;
    }
    state.synchronize(() => {
    let changed = false;
    const before = previous.current;
    if (label !== before.label) { state.label = label; changed = true; }
    if (labelPosition !== before.labelPosition) { state.position = labelPosition; changed = true; }
    if (vertical !== before.vertical) { state.vertical = !!vertical; changed = true; }
    if (align !== before.align) { state.align = align; changed = true; }
    if (scrollable !== before.scrollable) { state.scrollable = !!scrollable; changed = true; }
    if (disabled !== before.disabled || setConfig.multiSelect !== before.multiSelect) changed = true;
    previous.current = setConfig;
    const liveKeys = new Set(keyed.map(item => item.key));
    for (const [key, model] of source.current) {
      if (!liveKeys.has(key)) { model.destroy(); source.current.delete(key); changed = true; }
    }
    const declared: ChipState[] = [];
    for (const { key, config } of keyed) {
      let model = source.current.get(key);
      if (!model) { state.addChip(config); model = state.items.at(-1)!; source.current.set(key, model); changed = true; }
      else if (model.alive && syncChip(model, config)) changed = true;
      if (model.alive) declared.push(model);
    }
    const original = new Set(source.current.values());
    const declaration = keyed.map(item => item.key);
    const declarationChanged = declaration.length !== previousDeclaration.current.length || declaration.some((key, index) => key !== previousDeclaration.current[index]);
    previousDeclaration.current = declaration;
    const ordered = declarationChanged
      ? [...declared, ...state.items.filter(item => !original.has(item))]
      : [...state.items.filter(item => item.alive), ...declared.filter(item => !state.items.includes(item))];
    if (ordered.some((item, index) => item !== state.items[index])) { state.items = ordered; changed = true; }
    if (!state.multiSelect) {
      const selected = state.items.filter(item => item.selected);
      if (selected.length > 1) { state.select(selected.at(-1)!); changed = true; }
    }
    if (value !== undefined) {
      const requested = new ChipsState({ multiSelect: state.multiSelect });
      state.items.forEach(item => requested.addChip({ type: item.getType(), value: item.getValue() ?? undefined }));
      requested.setValue(value);
      if (state.items.some((item, index) => item.selected !== requested.items[index].selected)) { state.setValue(value); changed = true; }
    }
    if (changed) state.changed();
    });
    state.mounted(!legacy);
  });
  useLayoutEffect(() => {
    if (!name || !state.root) return;
    const probe = document.createElement("input");
    if (form) probe.setAttribute("form", form);
    state.root.append(probe);
    const owner = probe.form; probe.remove();
    const reset = (event: Event) => queueMicrotask(() => {
      if (event.defaultPrevented || !state.alive) return;
      state.mutate(() => {
        if (resetDefault.current !== undefined) state.setValue(resetDefault.current);
        else {
          state.clearSelection();
          state.items.forEach(item => { if (item.config.selected) item.setSelected(true); });
        }
      });
    });
    owner?.addEventListener("reset", reset);
    return () => owner?.removeEventListener("reset", reset);
  }, [state, form, name]);
  const inputValues = state.getValue();
  const fields = name ? (Array.isArray(inputValues) ? inputValues : inputValues === null ? [] : [inputValues]).map((token, index) =>
    <input key={`${token}-${index}`} type="hidden" name={name} form={form} value={token} disabled={disabled} />) : null;
  return state.alive ? <div {...dom} ref={node => { state.root = node; }}
    role={legacy ? "group" : "grid"}
    aria-label={dom["aria-label"] ?? (!state.label || legacy ? state.label || undefined : undefined)}
    aria-labelledby={dom["aria-labelledby"] ?? (!legacy && state.label ? labelId : undefined)}
    aria-multiselectable={legacy ? undefined : state.multiSelect}
    className={cx("mf-chips", !legacy && "mf-chip-set", className)}
    data-align={state.align} data-vertical={state.vertical ? "" : undefined} data-scrollable={state.scrollable ? "" : undefined}
    data-label-position={state.position}
    onFocus={event => {
      if (!event.currentTarget.contains(event.target as Node)) return;
      onFocus?.(event); if (!legacy) { state.current = event.target as HTMLElement; state.syncTabStop(); }
    }}
    onKeyDown={event => { onKeyDown?.(event); if (!legacy) state.navigate(event.nativeEvent, (dom.dir ?? dir) === "rtl"); }}>
    {!legacy && state.label && <span id={labelId} className="mf-chip-set-label">{state.label}</span>}
    <div ref={node => { state.row = node; }} role={legacy ? undefined : "row"} className="mf-chip-row">
      {state.items.map(model => <ChipView key={model.key}
        chip={model} size={size ?? defaults.size} variant={effectiveVariant} grid={!legacy} legacy={legacy} content={legacy ? options?.find(option => option.value === model.getValue())?.label : undefined} />)}
    </div>{fields}
  </div> : null;
});
