import {useVirtualWindow} from './virtual-window';
import {AnimatePresence,motion as motionElement,useIsPresent} from 'motion/react';
import "./search.css";
import { Children, Fragment, forwardRef, isValidElement, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type InputHTMLAttributes, type ReactNode } from "react";
import { FormField, type FieldAppearanceProps } from "./forms";
import { Button, IconButton } from "./controls";
import { AnimatedIcon, type IconName } from "./icons";
import { useMaterialFluid } from "./provider";
import { useAppearanceProps } from "./appearance";
import { cx, setRef } from "./utils";
import { selectOptionText } from "./select-options";
import { SearchModel, searchGroupBreaks, searchMatch } from "./search-state";
import { Menu } from "./menu";
import { createSearchSurface } from "./search-surface";
import type { SearchModelConfig, SearchSuggestion as SearchSuggestionData, SearchSuggestionInput } from "./search-types";
export type * from "./search-types";
export type SearchSuggestion = SearchSuggestionData;
export interface SearchSuggestionProps extends Omit<SearchSuggestionData, "text"> { text?: string; label?: string; children?: ReactNode; }
export function SearchSuggestion(_props: SearchSuggestionProps) { return null; }
export function searchSuggestionsFromChildren(children: ReactNode): SearchSuggestionData[] {
  return Children.toArray(children).flatMap(child => {
    if (!isValidElement<SearchSuggestionProps>(child)) return [];
    if (child.type === Fragment) return searchSuggestionsFromChildren(child.props.children);
    if (child.type !== SearchSuggestion) return [];
    const { label, text, children: content, ...rest } = child.props;
    return [{ ...rest, text: label ?? text ?? selectOptionText(content).trim() }];
  });
}
export interface SearchProps extends SearchModelConfig, FieldAppearanceProps, Omit<InputHTMLAttributes<HTMLInputElement>, keyof SearchModelConfig | keyof FieldAppearanceProps | "children" | "defaultValue" | "type"> {
  virtualized?: boolean;
  label?: string;
  defaultValue?: string;
  children?: ReactNode;
  emptyContent?: ReactNode;
  onValueChange?: (value: string) => void;
}
const configurationKeys = new Set(["virtualized", "label", "labelPosition", "size", "className", "style", "children", "emptyContent", "defaultValue", "onValueChange", "ariaLabel", "value", "initialState", "viewMode", "variant", "fieldAppearance", "menuAppearance", "behavior", "modal", "leadingIcon", "trailingItems", "suggestions", "minCharacters", "maxResults", "showClearButton", "expandOnFocus", "collapseOnBlur", "minWidth", "maxWidth", "fullWidth", "on", "onInput", "onSubmit", "onClear", "onSuggestionSelect", "onExpand", "onCollapse", "type"]);
const sameSuggestions = (a: SearchSuggestionInput[], b: SearchSuggestionInput[]) => a.length === b.length && a.every((item, index) => {
  const other = b[index];
  if (typeof item === "string" || typeof other === "string") return item === other;
  return item.text === other.text && item.value === other.value && item.icon === other.icon && item.group === other.group && item.supportingText === other.supportingText && item.disabled === other.disabled;
});

const SearchResult=forwardRef<HTMLDivElement,{children:ReactNode;animated?:boolean}>(function SearchResult({children,animated=false},ref){
  const present=useIsPresent();
  return <motionElement.div ref={ref} layout={animated?'position':false} initial={{opacity:animated?0:1}} animate={{opacity:1}} exit={{opacity:0}} transition={{opacity:{duration:animated ? .18 : 0},layout:{duration:animated ? .32 : 0,ease:[.2,0,0,1]}}} inert={!present||undefined} aria-hidden={!present||undefined} className="mf-search-result">{children}</motionElement.div>;
});
function SearchResultsPresence({virtualized,children}:{virtualized?:boolean;children:ReactNode}){
  return virtualized?<>{children}</>:<AnimatePresence initial={false} mode="popLayout">{children}</AnimatePresence>;
}

export const Search = forwardRef<HTMLInputElement, SearchProps>(function Search(props, forwardedRef) {
  const { locale, dir: providerDir, motion, reducedMotion } = useMaterialFluid();
  const fa = locale === "fa", t = (en: string, per: string) => fa ? per : en;
  const suggestions = useMemo(() => props.suggestions ?? searchSuggestionsFromChildren(props.children), [props.suggestions, props.children]);
  const resolved = { ...props, expandOnFocus: props.behavior === "filter" ? false : props.expandOnFocus, suggestions, placeholder: props.placeholder ?? t("Search", "جستجو"), ariaLabel: props.ariaLabel ?? props["aria-label"] ?? props.label };
  const [model] = useState(() => new SearchModel({ ...resolved, value: props.value ?? props.defaultValue ?? "" }));
  useSyncExternalStore(model.subscribe, model.getVersion, model.getVersion);
  const previous = useRef(resolved), latest = useRef(props); latest.current = props;
  const root = useRef<HTMLDivElement>(null), anchor = useRef<HTMLDivElement>(null), surface = useRef<HTMLDialogElement>(null), input = useRef<HTMLInputElement>(null);
  const publicRef = useRef(forwardedRef);
  const animateSurface = useRef(false); animateSurface.current = motion === "expressive" && !reducedMotion;
  const surfaceController = useRef<ReturnType<typeof createSearchSurface> | null>(null), surfaceReady = useRef(false);
  const generatedId = useId(), id = props.id ?? generatedId, listId = `${id}-suggestions`;
  const labels = useRef({ search: t("Search", "جستجو"), back: t("Go back", "بازگشت") }); labels.current = { search: t("Search", "جستجو"), back: t("Go back", "بازگشت") };
  const initial = useRef(props.defaultValue ?? props.value ?? "");
  const { className, size = "md" } = useAppearanceProps({ className: props.className, size: props.size, variant: "outline" }, { preserveSize: true });
  useLayoutEffect(() => {
    if (!root.current || !anchor.current || !surface.current || !input.current || model.destroyed) return;
    const controller = createSearchSurface(model, anchor.current, surface.current, input.current, () => animateSurface.current);
    surfaceController.current = controller;
    let active = true, ready = false;
    const api = model.bind(input.current, root.current, () => {}, () => {
      const disabled = model.isDisabled(); root.current?.setAttribute("aria-disabled", String(disabled));
      root.current?.querySelectorAll<HTMLButtonElement>("button[data-search-action]").forEach(button => {
        button.disabled = disabled; button.setAttribute("aria-disabled", String(disabled));
        const clear = button.dataset.searchAction === "clear";
        if (clear) button.hidden = !model.getValue();
        button.tabIndex = disabled || (clear && !model.getValue()) ? -1 : 0;
        if (button.dataset.searchAction === "leading") button.setAttribute("aria-label", model.isExpanded() ? labels.current.back : labels.current.search);
      });
      if (ready) controller.sync();
    }); setRef(publicRef.current, api);
    ready = true;
    queueMicrotask(() => { if (active) { surfaceReady.current = true; if (latest.current.autoFocus) model.focus({ preventScroll: true }); controller.sync(); } });
    return () => { active = false; surfaceReady.current = false; surfaceController.current = null; controller.destroy(); model.unbind(); setRef(publicRef.current, null); };
  }, [model, model.destroyed]);
  useLayoutEffect(() => {
    if (publicRef.current === forwardedRef) return;
    setRef(publicRef.current, null); publicRef.current = forwardedRef;
    setRef(forwardedRef, input.current);
  }, [forwardedRef]);
  useLayoutEffect(() => {
    model.updateCallbacks(resolved); model.config = { ...resolved };
    const before = previous.current;
    if (resolved.value !== before.value && resolved.value !== undefined) model.setValue(resolved.value);
    if (resolved.placeholder !== before.placeholder) model.setPlaceholder(resolved.placeholder);
    if (resolved.ariaLabel !== before.ariaLabel) model.setPlaceholder(model.getPlaceholder());
    if (resolved.variant !== before.variant) model.setVariant(resolved.variant ?? "contained");
    if (resolved.viewMode !== before.viewMode) model.setViewMode(resolved.viewMode ?? "docked");
    if (resolved.behavior === "filter" && resolved.behavior !== before.behavior) model.collapse();
    if (resolved.disabled !== before.disabled) { if (resolved.disabled) model.collapse().disable(); else model.enable(); }
    if (!sameSuggestions(resolved.suggestions, before.suggestions)) model.setSuggestions(resolved.suggestions);
    if (resolved.minCharacters !== before.minCharacters || resolved.maxResults !== before.maxResults) model.refreshResultLimits();
    if (resolved.leadingIcon !== before.leadingIcon) model.setLeadingIcon(resolved.leadingIcon ?? "search");
    if (resolved.trailingItems !== before.trailingItems) model.setTrailingItems(resolved.trailingItems ?? []);
    previous.current = resolved;
  });
  useLayoutEffect(() => { if (surfaceReady.current) surfaceController.current?.sync(); });
  useEffect(() => {
    const value = (event: { value: string }) => latest.current.onValueChange?.(event.value);
    model.on("input", value).on("suggestionSelect", value);
    return () => { model.off("input", value).off("suggestionSelect", value); };
  }, [model]);
  useEffect(() => {
    const control = input.current, owner = control?.form;
    const reset = (event: Event) => queueMicrotask(() => { if (!event.defaultPrevented && !model.destroyed) model.setValue(latest.current.defaultValue ?? initial.current); });
    const restore = () => { if (control) model.setValue(control.value); };
    owner?.addEventListener("reset", reset); window.addEventListener("pageshow", restore);
    return () => { owner?.removeEventListener("reset", reset); window.removeEventListener("pageshow", restore); };
  });
  const items=model.getFilteredSuggestions(),expanded=model.isExpanded();
  const belowMinimum=model.getValue().trim().length < Math.max(0, props.minCharacters ?? 0);
  const minimumMessage=fa ? `حداقل ${(props.minCharacters ?? 0).toLocaleString("fa-IR")} نویسه وارد کنید` : `Enter at least ${props.minCharacters} characters`;
  const resultKeys=useRef(new WeakMap<SearchSuggestionData,number>()),nextResultKey=useRef(0);
  const resultKey=(item:SearchSuggestionData)=>{let key=resultKeys.current.get(item);if(key===undefined){key=nextResultKey.current++;resultKeys.current.set(item,key);}return key;};
  const animateResults=motion==='expressive'&&!reducedMotion;
  const activeOptionId=model.activeIndex>=0&&items[model.activeIndex]?`${listId}-${resultKey(items[model.activeIndex])}`:undefined;
  const resultsRoot=useRef<HTMLDivElement>(null);
  const resultsHeight=useRef<number|null>(null),resultsResize=useRef<Animation|null>(null);
  useLayoutEffect(()=>{
    const node=resultsRoot.current;
    if(!node)return;
    const from=resultsResize.current?node.getBoundingClientRect().height:resultsHeight.current;
    resultsResize.current?.cancel();resultsResize.current=null;
    delete node.dataset.heightResizing;
    if(!expanded||surface.current?.dataset.presentation==="fullscreen"){resultsHeight.current=null;return;}
    const to=node.getBoundingClientRect().height;
    resultsHeight.current=to;
    if(from===null||Math.abs(from-to)<.5||motion!=="expressive"||reducedMotion||typeof node.animate!=="function")return;
    // A list that fits at its final height needs no temporary scrollbar while
    // expanding. Keep real scrolling when the final results exceed max-height.
    if(node.scrollHeight<=node.clientHeight+1)node.dataset.heightResizing='';
    const animation=node.animate([{height:`${from}px`},{height:`${to}px`}],{duration:320,easing:"cubic-bezier(.2,0,0,1)",fill:"both"});
    resultsResize.current=animation;
    animation.onfinish=()=>{if(resultsResize.current===animation){animation.cancel();resultsResize.current=null;delete node.dataset.heightResizing;}};
  },[items,expanded,motion,reducedMotion]);
  useEffect(()=>()=>{resultsResize.current?.cancel();},[]);
  const windowRoot=useRef<HTMLDivElement>(null);
  const windowKeys=useMemo(()=>items.map((_,i)=>String(i)),[items]);
  const windowing=useVirtualWindow(windowRoot,windowKeys,!!props.virtualized,56,0,model.activeIndex);
  useLayoutEffect(()=>{if(props.virtualized&&expanded)windowing.scrollToIndex(model.activeIndex);},[props.virtualized,expanded,model.activeIndex,windowing.scrollToIndex]);
  useEffect(() => {
    if(props.virtualized)return;
    const tree = input.current?.getRootNode();
    if (tree && "querySelector" in tree && activeOptionId && model.isExpanded()) (tree as Document | ShadowRoot).querySelector(`#${CSS.escape(activeOptionId)}`)?.scrollIntoView?.({ block: "nearest" });
  }, [model, model.activeIndex, activeOptionId,props.virtualized]);
  useEffect(() => () => { queueMicrotask(() => { if (!input.current?.isConnected) model.destroy(); }); }, [model]);
  if (model.destroyed) return null;
  const disabled=model.isDisabled(),breaks=searchGroupBreaks(items);
  const icon = (content: ReactNode) => typeof content === "string" ? <AnimatedIcon name={content as IconName} /> : content;
  const inputProps = Object.fromEntries(Object.entries(props).filter(([key]) => !configurationKeys.has(key))) as InputHTMLAttributes<HTMLInputElement>;
  const style = { ...props.style, "--mf-search-min-width": `${props.minWidth ?? 360}px`, "--mf-search-max-width": `${props.maxWidth ?? 720}px` } as CSSProperties;
  return <FormField ref={root} label={props.label ?? ""} labelPosition={props.label ? props.labelPosition ?? "top" : "none"} htmlFor={id} role="search" aria-label={model.getAccessibleName()} dir={props.dir ?? providerDir} className={cx("mf-search", className)} size={size} style={style}
    data-state={model.getState()} data-search-variant={model.getVariant()} data-search-appearance={props.fieldAppearance === "tonal" ? "surface" : props.fieldAppearance === "filled" ? "neutral" : props.fieldAppearance ?? "neutral"} data-menu-appearance={props.menuAppearance === "tonal" ? "surface" : props.menuAppearance === "filled" ? "neutral" : props.menuAppearance ?? "neutral"} data-full-width={props.fullWidth || undefined} data-animate={motion === "expressive" && !reducedMotion || undefined}
    onBlurCapture={() => model.scheduleBlurCollapse()}>
    <div ref={anchor} className="mf-search-anchor">
      <dialog ref={surface} aria-label={model.getAccessibleName()} className="mf-search-surface">
        <div className="mf-search-header mf-input-wrap">
          <IconButton data-search-action="leading" type="button" variant="ghost" size={size} disabled={disabled} tabIndex={disabled ? -1 : 0} aria-disabled={disabled || undefined} label={expanded ? t("Go back", "بازگشت") : t("Search", "جستجو")} onClick={() => expanded ? model.collapse() : model.config.expandOnFocus === false ? model.focus() : model.expand()}>{icon(expanded ? (props.dir ?? providerDir) === "rtl" ? "arrow-right" : "arrow-left" : model.getLeadingIcon())}</IconButton>
          <input {...inputProps} ref={input} id={id} type="search" role={props.behavior === "filter" ? "searchbox" : "combobox"} className="mf-input mf-search-input" defaultValue={props.defaultValue ?? initial.current} placeholder={model.getPlaceholder()} aria-label={model.getAccessibleName()} aria-expanded={props.behavior === "filter" ? undefined : expanded} aria-haspopup={props.behavior === "filter" ? undefined : "listbox"} aria-controls={props.behavior === "filter" ? undefined : listId} aria-activedescendant={expanded ? activeOptionId : undefined}
            name={props.name} form={props.form} disabled={disabled} required={props.required} readOnly={props.readOnly} autoComplete={props.autoComplete ?? "off"} autoFocus={false} maxLength={props.maxLength} inputMode={props.inputMode}
            onInput={event => { model.setValue(event.currentTarget.value, true, event.nativeEvent); if (model.config.expandOnFocus !== false && event.currentTarget.getRootNode() && event.currentTarget.matches(":focus")) model.expand(); }}
            onChange={props.onChange}
            onFocus={event => { props.onFocus?.(event); model.reportFocus(event.nativeEvent); }} onBlur={event => { props.onBlur?.(event); model.reportBlur(event.nativeEvent); }}
            onClick={event => { props.onClick?.(event); if (!event.defaultPrevented && model.config.expandOnFocus !== false) model.expand(); }}
            onKeyDown={event => {
              props.onKeyDown?.(event); if (event.defaultPrevented || disabled || event.nativeEvent.isComposing) return;
              if (event.key === "ArrowDown" || event.key === "ArrowUp") { if (expanded && items.length) { event.preventDefault(); model.navigate(event.key === "ArrowDown" ? 1 : -1); } }
              else if (event.key === "Enter") { event.preventDefault(); if (expanded && model.activeIndex >= 0) model.selectSuggestion(model.activeIndex, event.nativeEvent); else model.submit(event.nativeEvent); }
              else if (event.key === "Escape") { event.preventDefault(); if (model.getValue()) model.clearFromInteraction(event.nativeEvent); else model.collapse(); }
              else if (event.key === "Tab" && expanded && model.activeIndex >= 0) model.selectSuggestion(model.activeIndex, event.nativeEvent);
            }} />
          {props.showClearButton !== false && <IconButton data-search-action="clear" type="button" variant="ghost" size={size} disabled={disabled} hidden={!model.getValue()} tabIndex={disabled || !model.getValue() ? -1 : 0} aria-disabled={disabled || undefined} label={t("Clear search", "پاک کردن جستجو")} onClick={event => model.clearFromInteraction(event.nativeEvent)}><AnimatedIcon name="close" /></IconButton>}
          <div className="mf-search-trailing">{model.getTrailingItems().filter(item=>item.type==='icon').map((item, index) => <IconButton key={`${item.id}-${index}`} data-search-action="trailing" type="button" variant="ghost" size={size} disabled={disabled} label={item.ariaLabel ?? item.id} data-search-trailing-id={item.id} onClick={event => item.onClick?.(event.nativeEvent)}>{icon(item.content)}</IconButton>)}</div>
        </div>
        <div ref={resultsRoot} className="mf-search-results" hidden={!expanded} inert={!expanded} aria-hidden={!expanded || undefined}>
          <Menu dir={(props.dir??providerDir)==='rtl'?'rtl':'ltr'} menuAppearance={props.menuAppearance === "tonal" ? "surface" : props.menuAppearance === "filled" ? "neutral" : props.menuAppearance ?? "neutral"} embedded listbox open={expanded} content={<>
          <div ref={windowRoot} style={props.virtualized?{position:"relative",height:320,overflow:"auto"}:undefined} id={listId} role="listbox" aria-label={t("Search suggestions", "پیشنهادهای جستجو")} className="mf-search-suggestions">
            {props.virtualized&&<div role="presentation" aria-hidden="true" style={{height:windowing.total,pointerEvents:"none"}}/>}
            <SearchResultsPresence virtualized={props.virtualized}>
            {windowing.indices.map(index => { const item=items[index],match = searchMatch(item.text, model.getValue()),Wrapper=props.virtualized?Fragment:SearchResult; return <Wrapper key={resultKey(item)} {...(props.virtualized?{}:{animated:animateResults})}>
              {!props.virtualized && item.group && (index === 0 || breaks[index]) && <div className="mf-search-group-label">{item.group}</div>}
              <Button type="button" variant="ghost" disabled={item.disabled} data-mf-window-index={props.virtualized?index:undefined} style={props.virtualized?{...windowing.rowStyle(index),borderBlockStart:breaks[index]?"1px solid var(--mf-outline-variant)":undefined}:undefined} aria-posinset={props.virtualized?index+1:undefined} aria-setsize={props.virtualized?items.length:undefined} id={`${listId}-${resultKey(item)}`} role="option" aria-selected={model.activeIndex === index} className="mf-menu-item mf-select-item mf-search-option" onPointerDown={event => event.preventDefault()} onClick={event => model.selectSuggestion(index, event.nativeEvent)}>
                {item.icon && <span aria-hidden="true" className="mf-action-icon">{icon(item.icon)}</span>}
                <span className="mf-search-suggestion-label"><span>{match.before}{match.match && <strong>{match.match}</strong>}{match.after}</span>{item.supportingText && <span className="mf-search-supporting mf-menu-supporting">{item.supportingText}</span>}</span>
              </Button>
            </Wrapper>; })}
            </SearchResultsPresence>
          </div>
          {items.length === 0 && <div className="mf-search-empty">{belowMinimum ? minimumMessage : props.emptyContent ?? (model.getValue().trim() ? t("No results found", "نتیجه‌ای یافت نشد") : t("No items", "موردی وجود ندارد"))}</div>}
          </>} />
        </div>
        <span className="mf-search-status" role="status" aria-live="polite">{expanded && belowMinimum ? minimumMessage : expanded && items.length ? fa ? `${items.length.toLocaleString("fa-IR")} پیشنهاد` : `${items.length} suggestion${items.length === 1 ? "" : "s"}` : expanded && props.emptyContent == null ? (model.getValue().trim() ? t("No results found", "نتیجه‌ای یافت نشد") : t("No items", "موردی وجود ندارد")) : ""}</span>
      </dialog>
    </div>
  </FormField>;
});
