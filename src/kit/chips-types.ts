import type { MiscColor } from "./misc-colors";
import type { ReactNode } from "react";
import type { MenuItem } from "./overlays";
import type { MenuPlacementProps } from "./menu";

export type ChipType = "assist" | "filter" | "input" | "suggestion";
export type ChipsValue = string | string[] | null;
export interface ChipNativeEvent<E extends Event> {
  event: E;
  originalEvent: E;
  element: HTMLElement;
}
export interface ChipChangePayload {
  selected: boolean;
  value: string | null;
  chip: ChipHandle;
}
export interface ChipEvents {
  click: ChipNativeEvent<MouseEvent>;
  keydown: ChipNativeEvent<KeyboardEvent>;
  focus: ChipNativeEvent<FocusEvent>;
  blur: ChipNativeEvent<FocusEvent>;
  change: ChipChangePayload;
  remove: ChipHandle;
  trailing: ChipHandle;
}
export type ChipColor = "outline" | "neutral" | "surface" | "primary" | "tonal" | "error" | MiscColor;

export interface ChipConfig extends MenuPlacementProps {
  color?: ChipColor;
  type?: ChipType;
  label?: string;
  ariaLabel?: string;
  value?: string;
  selected?: boolean;
  disabled?: boolean;
  /** Catalogue name or React artwork; markup strings are never parsed as HTML. */
  leadingIcon?: ReactNode;
  icon?: ReactNode;
  trailingIcon?: ReactNode;
  /** Decorative avatar content; the label supplies the accessible name. */
  avatar?: ReactNode;
  removeLabel?: string;
  trailingLabel?: string;
  trailingMenu?: boolean;
  /** Optional shared Menu content for a filter's trailing action. */
  menuItems?: MenuItem[];
  draggable?: boolean;
  className?: string;
  onClick?: (event: ChipEvents["click"]) => void;
  onChange?: (event: ChipChangePayload) => void;
  onSelect?: (chip: ChipHandle) => void;
  onRemove?: (chip: ChipHandle) => void;
  onTrailingClick?: (chip: ChipHandle) => void;
}
export interface ChipHandle {
  readonly element: HTMLElement;
  readonly action: HTMLButtonElement;
  readonly trailingAction: HTMLButtonElement | undefined;
  getType(): ChipType;
  getValue(): string | null;
  setValue(value: string): ChipHandle;
  enable(): ChipHandle;
  disable(): ChipHandle;
  isDisabled(): boolean;
  getLabel(): string;
  setLabel(label: string): ChipHandle;
  getText(): string;
  setText(label: string): ChipHandle;
  getIcon(): ReactNode;
  setIcon(icon: ReactNode): ChipHandle;
  setLeadingIcon(icon: ReactNode): ChipHandle;
  setTrailingIcon(icon: ReactNode): ChipHandle;
  isSelected(): boolean;
  setSelected(selected: boolean): ChipHandle;
  toggleSelected(): ChipHandle;
  focus(): ChipHandle;
  addClass(...classes: string[]): ChipHandle;
  destroy(): void;
  on<K extends keyof ChipEvents>(event: K, handler: (payload: ChipEvents[K]) => void): ChipHandle;
  off<K extends keyof ChipEvents>(event: K, handler: (payload: ChipEvents[K]) => void): ChipHandle;
}
export interface ChipsChangePayload {
  value: ChipsValue;
  selected: (string | null)[];
  changed: string | null;
}
export interface ChipsAddPayload { value: ChipsValue; chip: ChipHandle }
export interface ChipsRemovePayload extends ChipsAddPayload { chipValue: string | null }
export interface ChipsEvents {
  change: ChipsChangePayload;
  add: ChipsAddPayload;
  remove: ChipsRemovePayload;
}
export type ChipsEventHandlers = { [K in keyof ChipsEvents]?: (payload: ChipsEvents[K]) => void };
export interface ChipsApi {
  readonly element: HTMLDivElement;
  addChip(config: ChipConfig): ChipsApi;
  removeChip(chipOrIndex: ChipHandle | number): ChipsApi;
  getChips(): ChipHandle[];
  getSelectedChips(): ChipHandle[];
  getSelectedValues(): (string | null)[];
  getValue(): ChipsValue;
  setValue(value: ChipsValue | undefined): ChipsApi;
  selectByValue(value: string | string[], triggerEvent?: boolean): ChipsApi;
  clearSelection(): ChipsApi;
  setScrollable(scrollable: boolean): ChipsApi;
  setVertical(vertical: boolean): ChipsApi;
  setAlign(align: "left" | "center" | "right"): ChipsApi;
  setLabel(label: string): ChipsApi;
  getLabel(): string;
  setLabelPosition(position: "start" | "end"): ChipsApi;
  getLabelPosition(): "start" | "end";
  scrollToChip(chipOrIndex: ChipHandle | number): ChipsApi;
  enableKeyboardNavigation(): ChipsApi;
  readonly keyboard: { enable(): void; disable(): void };
  on<K extends keyof ChipsEvents>(event: K, handler: (payload: ChipsEvents[K]) => void): ChipsApi;
  off<K extends keyof ChipsEvents>(event: K, handler: (payload: ChipsEvents[K]) => void): ChipsApi;
  destroy(): void;
}
/** Existing native div refs remain usable; the source API is additive. */
export type ChipsHandle = HTMLDivElement & Omit<ChipsApi, "remove" | "focus">;
