import type { SearchState, SearchVariant, SearchViewMode } from "../../../src/kit/search-types";

export interface SearchExampleSuggestion { text: string; value: string; icon: string; supportingText: string; group: string; }
export interface SearchExample {
  preset: string; size: "sm" | "md" | "lg"; variant: SearchVariant; state: SearchState; viewMode: SearchViewMode;
  placeholder: string; query: string; name: string; leadingIcon: string; trailingIcon: string; trailingLabel: string;
  suggestions: SearchExampleSuggestion[];
  fullWidth: boolean; showClearButton: boolean; expandOnFocus: boolean; collapseOnBlur: boolean; disabled: boolean;
}
const places: SearchExampleSuggestion[] = [
  { text: "Central Library", value: "library", icon: "search", supportingText: "Books, study spaces and events", group: "Places" },
  { text: "City Museum", value: "museum", icon: "search", supportingText: "Art and local history", group: "Places" },
  { text: "Saved searches", value: "saved", icon: "star", supportingText: "Your recent discoveries", group: "Recent" },
];
export const searchDefaults: SearchExample = {
  preset: "standard", size: "md", variant: "contained", state: "bar", viewMode: "docked", placeholder: "Search places", query: "", name: "query",
  leadingIcon: "search", trailingIcon: "", trailingLabel: "Filters",
  suggestions: places, fullWidth: false, showClearButton: true, expandOnFocus: true, collapseOnBlur: true, disabled: false,
};
export const searchPresets = ["standard", "fullscreen", "grouped", "actions", "empty", "disabled", "form"] as const;
export function applySearchPreset(preset: string): SearchExample {
  const patches: Record<string, Partial<SearchExample>> = {
    fullscreen: { viewMode: "fullscreen" },
    grouped: { query: "City" }, actions: { trailingIcon: "sliders" },
    empty: { suggestions: [] }, disabled: { disabled: true, query: "Unavailable" }, form: { query: "Library", name: "destination" },
  };
  const result = { ...searchDefaults, ...patches[preset], preset };
  return { ...result, suggestions: result.suggestions.map(item => ({ ...item })) };
}
export function localizeSearch(v: SearchExample, fa: boolean): SearchExample {
  if (!fa) return {...v,variant:"contained"};
  const words: Record<string, string> = { "Search places": "جستجوی مکان‌ها", "Filters": "فیلترها", "Account": "حساب", "Central Library": "کتابخانه مرکزی", "City Museum": "موزه شهر", "Saved searches": "جستجوهای ذخیره‌شده", "Books, study spaces and events": "کتاب، فضای مطالعه و رویدادها", "Art and local history": "هنر و تاریخ محلی", "Your recent discoveries": "یافته‌های اخیر شما", "Places": "مکان‌ها", "Recent": "اخیر", "Unavailable": "در دسترس نیست", "City": "شهر", "Library": "کتابخانه" };
  const word = (text: string) => words[text] ?? text;
  return { ...v, variant: "contained", placeholder: word(v.placeholder), query: word(v.query), trailingLabel: word(v.trailingLabel), suggestions: v.suggestions.map(item => ({ ...item, text: word(item.text), supportingText: word(item.supportingText), group: word(item.group) })) };
}
const html = (text: string) => text.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
export function searchExampleCode(v: SearchExample, framework: "react" | "web", fa = false): string {
  const icons = !!(v.leadingIcon || v.trailingIcon || v.suggestions.some(item => item.icon));
  const iconSetup = icons ? 'import { materialIcons } from "materialfluid/icons";\nregisterMaterialIcons(materialIcons);\n' : "";
  if (framework === "web") {
    const attrs = [["placeholder", v.placeholder], ["aria-label", v.placeholder || (fa ? "جستجو" : "Search")], ["name", v.name], ["value", v.query], ["size", v.size], ["variant", v.variant], ["view-mode", v.viewMode], ["leading-icon", v.leadingIcon], ["trailing-icon", v.trailingIcon], ["trailing-label", v.trailingLabel]].filter(([, value]) => value).map(([key, value]) => `${key}="${html(value)}"`).join("\n  ");
    const flags = [[v.state === "view", "open"], [v.fullWidth, "full-width"], [!v.showClearButton, "no-clear-button"], [!v.expandOnFocus, "no-expand-on-focus"], [!v.collapseOnBlur, "no-collapse-on-blur"], [v.disabled, "disabled"]].filter(([enabled]) => enabled).map(([, name]) => ` ${name}`).join("");
    const suggestions = v.suggestions.map(item => `  <mf-search-suggestion label="${html(item.text)}" value="${html(item.value)}"${item.icon ? ` icon="${html(item.icon)}"` : ""}${item.supportingText ? ` supporting-text="${html(item.supportingText)}"` : ""}${item.group ? ` group="${html(item.group)}"` : ""}></mf-search-suggestion>`).join("\n");
    return `<script type="module">\nimport { defineMaterialFluidSearch } from "materialfluid/elements";\n${icons ? 'import { registerMaterialIcons } from "materialfluid";\n' : ""}import "materialfluid/styles.css";\n${iconSetup}defineMaterialFluidSearch();\n</script>\n<form id="search-form">\n<mf-search id="example-search"\n  ${attrs}${fa ? ' locale="fa"' : ""}${flags}>\n${suggestions}\n</mf-search>\n<output id="search-result" aria-live="polite"></output>\n</form>\n<script type="module">\nconst search = document.querySelector("#example-search");\nconst result = document.querySelector("#search-result");\nsearch.addEventListener("change", event => { result.textContent = event.detail.value; });\nsearch.addEventListener("select", event => { result.textContent = event.detail.value; });\nsearch.addEventListener("action", event => { result.textContent = event.detail.value; });\ndocument.querySelector("#search-form").addEventListener("submit", event => event.preventDefault());\n</script>`;
  }
  const trailing = [v.trailingIcon ? `{ id: "filters", type: "icon", content: ${JSON.stringify(v.trailingIcon)}, ariaLabel: ${JSON.stringify(v.trailingLabel || "Filters")}, onClick: () => setStatus("filters") }` : ""].filter(Boolean).join(",\n        ");
  return `import { useState } from "react";\nimport { MaterialFluidProvider, Search${icons ? ", registerMaterialIcons" : ""} } from "materialfluid";\nimport "materialfluid/styles.css";\n${iconSetup}\nexport default function Example() {\n  const [query, setQuery] = useState(${JSON.stringify(v.query)});\n  const [status, setStatus] = useState("");\n  return <MaterialFluidProvider${fa ? ' locale="fa"' : ""}>\n    <form onSubmit={event => event.preventDefault()}>\n      <Search name={${JSON.stringify(v.name)}} ariaLabel={${JSON.stringify(v.placeholder || (fa ? "جستجو" : "Search"))}} placeholder={${JSON.stringify(v.placeholder)}}\n        size="${v.size}" variant="${v.variant}" initialState="${v.state}" viewMode="${v.viewMode}"\n        value={query} onValueChange={setQuery}\n        suggestions={${JSON.stringify(v.suggestions)}}${v.leadingIcon ? `\n        leadingIcon={${JSON.stringify(v.leadingIcon)}}` : ""}${trailing ? `\n        trailingItems={[${trailing}]}` : ""}\n        fullWidth={${v.fullWidth}} showClearButton={${v.showClearButton}} expandOnFocus={${v.expandOnFocus}} collapseOnBlur={${v.collapseOnBlur}} disabled={${v.disabled}}\n        onSubmit={event => setStatus(event.value)} onSuggestionSelect={event => setStatus(event.value)} />\n      <output aria-live="polite">{status}</output>\n    </form>\n  </MaterialFluidProvider>;\n}`;
}
