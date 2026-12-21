import type { ReactNode } from "react";

export type SearchState = "bar" | "view";
export type SearchViewMode = "adaptive" | "docked" | "fullscreen";
export type SearchVariant = "contained" | "divided";
export type SearchFieldAppearance = "neutral" | "surface" | "filled" | "tonal" | "outlined";
export interface SearchSuggestion { text: string; value?: string; icon?: ReactNode; supportingText?: string; group?: string; disabled?: boolean; }
export type SearchSuggestionInput = string | SearchSuggestion;
export interface SearchTrailingItem { id: string; type: "icon"; content: ReactNode; ariaLabel?: string; onClick?: (event: MouseEvent) => void; }
export interface SearchEvent {
  component: SearchHandle;
  value: string;
  originalEvent: Event | null;
  suggestion?: SearchSuggestion;
  preventDefault(): void;
  defaultPrevented: boolean;
}
export interface SearchStateEvent { component: SearchHandle; state: SearchState; viewMode: SearchViewMode; }
export interface SearchEvents {
  input: (event: SearchEvent) => void;
  submit: (event: SearchEvent) => void;
  clear: (event: SearchEvent) => void;
  suggestionSelect: (event: SearchEvent) => void;
  focus: (event: SearchEvent) => void;
  blur: (event: SearchEvent) => void;
  expand: (event: SearchStateEvent) => void;
  collapse: (event: SearchStateEvent) => void;
}
export interface SearchModelConfig {
  value?: string;
  placeholder?: string;
  ariaLabel?: string;
  name?: string;
  initialState?: SearchState;
  viewMode?: SearchViewMode;
  variant?: SearchVariant;
  fieldAppearance?: SearchFieldAppearance;
  menuAppearance?: "neutral" | "surface" | "filled" | "tonal";
  behavior?: "suggestions" | "filter";
  modal?: boolean;
  disabled?: boolean;
  leadingIcon?: ReactNode;
  trailingItems?: SearchTrailingItem[];
  suggestions?: SearchSuggestionInput[];
  minCharacters?: number;
  maxResults?: number;
  showClearButton?: boolean;
  expandOnFocus?: boolean;
  collapseOnBlur?: boolean;
  minWidth?: number;
  maxWidth?: number;
  fullWidth?: boolean;
  on?: Partial<SearchEvents>;
  onInput?: SearchEvents["input"];
  onSubmit?: SearchEvents["submit"];
  onClear?: SearchEvents["clear"];
  onSuggestionSelect?: SearchEvents["suggestionSelect"];
  onExpand?: SearchEvents["expand"];
  onCollapse?: SearchEvents["collapse"];
}
export interface SearchApi {
  readonly element: HTMLElement;
  readonly input: HTMLInputElement;
  getValue(): string;
  setValue(value: string, triggerEvent?: boolean): SearchHandle;
  getPlaceholder(): string;
  setPlaceholder(value: string): SearchHandle;
  expand(): SearchHandle;
  collapse(): SearchHandle;
  isExpanded(): boolean;
  getState(): SearchState;
  setViewMode(mode: SearchViewMode): SearchHandle;
  getViewMode(): SearchViewMode;
  setVariant(variant: SearchVariant): SearchHandle;
  getVariant(): SearchVariant;
  setSuggestions(suggestions: SearchSuggestionInput[]): SearchHandle;
  getSuggestions(): SearchSuggestion[];
  clearSuggestions(): SearchHandle;
  setLeadingIcon(icon: ReactNode): SearchHandle;
  setTrailingItems(items: SearchTrailingItem[]): SearchHandle;
  addTrailingItem(item: SearchTrailingItem): SearchHandle;
  removeTrailingItem(id: string): SearchHandle;
  focus(options?: FocusOptions): SearchHandle;
  blur(): SearchHandle;
  clear(): SearchHandle;
  submit(): SearchHandle;
  enable(): SearchHandle;
  disable(): SearchHandle;
  isDisabled(): boolean;
  on<K extends keyof SearchEvents>(event: K, handler: SearchEvents[K]): SearchHandle;
  off<K extends keyof SearchEvents>(event: K, handler: SearchEvents[K]): SearchHandle;
  destroy(): void;
}
export type SearchHandle = Omit<HTMLInputElement, "focus" | "blur"> & SearchApi;
