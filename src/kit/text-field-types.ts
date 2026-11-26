import type { ReactNode } from "react";
export interface TextFieldValuePayload { value: string; isEmpty: boolean; isAutofilled: boolean; }
export interface TextFieldFocusPayload { isEmpty: boolean; }
export interface TextFieldTrailingPayload { value: string; event: MouseEvent; }
export interface TextFieldEvents {
  input: (payload: TextFieldValuePayload) => void;
  change: (payload: TextFieldValuePayload) => void;
  focus: (payload: TextFieldFocusPayload) => void;
  blur: (payload: TextFieldFocusPayload) => void;
  trailing: (payload: TextFieldTrailingPayload) => void;
}
export interface TextFieldApi {
  readonly element: HTMLElement;
  readonly field: HTMLElement;
  readonly input: HTMLInputElement | HTMLTextAreaElement;
  readonly leadingIcon: HTMLElement | null;
  readonly trailingIcon: HTMLElement | null;
  readonly supportingTextElement: HTMLElement | null;
  readonly prefixTextElement: HTMLElement | null;
  readonly suffixTextElement: HTMLElement | null;
  getValue(): string;
  setValue(value: string): TextFieldApi;
  setAttribute(name: string, value: string): TextFieldApi;
  getAttribute(name: string): string | null;
  removeAttribute(name: string): TextFieldApi;
  setVariant(variant: "outlined"): TextFieldApi;
  getVariant(): "outlined";
  setDensity(density: "default" | "compact"): TextFieldApi;
  getDensity(): "default" | "compact";
  setLabel(label: string): TextFieldApi;
  getLabel(): string;
  setLeadingIcon(icon: ReactNode): TextFieldApi;
  removeLeadingIcon(): TextFieldApi;
  setTrailingIcon(icon: ReactNode, label?: string): TextFieldApi;
  removeTrailingIcon(): TextFieldApi;
  setPrefixText(text: string): TextFieldApi;
  removePrefixText(): TextFieldApi;
  setSuffixText(text: string): TextFieldApi;
  removeSuffixText(): TextFieldApi;
  setSupportingText(text: string, isError?: boolean): TextFieldApi;
  removeSupportingText(): TextFieldApi;
  setError(error: boolean, message?: string): TextFieldApi;
  isError(): boolean;
  setRequired(required: boolean): TextFieldApi;
  isRequired(): boolean;
  enable(): TextFieldApi;
  disable(): TextFieldApi;
  isDisabled(): boolean;
  updatePositions(): TextFieldApi;
  on<K extends keyof TextFieldEvents>(event: K, handler: TextFieldEvents[K]): TextFieldApi;
  off<K extends keyof TextFieldEvents>(event: K, handler: TextFieldEvents[K]): TextFieldApi;
  destroy(): void;
}
export type TextFieldHandle = Omit<HTMLInputElement, "setAttribute" | "removeAttribute"> & TextFieldApi;
export type MultilineTextFieldHandle = Omit<HTMLTextAreaElement, "setAttribute" | "removeAttribute"> & TextFieldApi;
