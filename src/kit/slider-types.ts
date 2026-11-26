import type { ReactNode } from "react";

export type SliderColor = "primary" | "secondary" | "tertiary" | "error";
/** Existing owner metrics remain authoritative; the source's geometry is not substituted. */
export type SliderSize = "md" | "lg" | "xl";
export const normalizeSliderSize=(size?:string):SliderSize=>size==='lg'||size==='xl'?size:'md';
export type SliderEventType = "input" | "change" | "focus" | "blur" | "start" | "end";
export interface SliderEvent {
  slider: SliderApi;
  value: number;
  secondValue: number | null;
  originalEvent: Event | null;
  /** React/Web event detail, alongside the factory-compatible direct fields. */
  detail: { value: number; secondValue?: number };
  preventDefault(): void;
  defaultPrevented: boolean;
}
export type SliderEventHandlers = Partial<Record<SliderEventType, (event: SliderEvent) => void>>;
export interface SliderApi {
  readonly element: HTMLElement;
  getValue(): number;
  setValue(value: number, triggerEvent?: boolean): SliderApi;
  getSecondValue(): number | null;
  setSecondValue(value: number, triggerEvent?: boolean): SliderApi;
  getMin(): number;
  setMin(value: number): SliderApi;
  getMax(): number;
  setMax(value: number): SliderApi;
  getStep(): number;
  setStep(value: number): SliderApi;
  enable(): SliderApi;
  disable(): SliderApi;
  isDisabled(): boolean;
  getColor(): SliderColor;
  setColor(color: SliderColor): SliderApi;
  getSize(): SliderSize;
  setSize(size: SliderSize): SliderApi;
  showTicks(show: boolean): SliderApi;
  showCurrentValue(show: boolean): SliderApi;
  getLabel(): string;
  setLabel(label: string): SliderApi;
  getIcon(): ReactNode;
  setIcon(icon: ReactNode): SliderApi;
  setInsetIcon(icon: ReactNode, atMin?: ReactNode): SliderApi;
  on(type: SliderEventType, handler: (event: SliderEvent) => void): SliderApi;
  off(type: SliderEventType, handler: (event: SliderEvent) => void): SliderApi;
  destroy(): void;
}
export type SliderHandle = HTMLSpanElement & SliderApi;
