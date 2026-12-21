import { memo, useId, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as Flags from "country-flag-icons/react/3x2";
import * as SquareFlags from "country-flag-icons/react/1x1";
import { getCountries, getCountryCallingCode, type CountryCode } from "libphonenumber-js/max";
import { Button, IconButton } from "./controls";
import { Menu } from "./menu";
import { Search } from "./search";
import { useMaterialFluid } from "./provider";
import "./phone-countries.css";

function LazyFlag({ Flag }: { Flag: (typeof Flags)[keyof typeof Flags] }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") { setVisible(true); return; }
    const observer = new IntersectionObserver(entries => { if (entries.some(entry => entry.isIntersecting)) { setVisible(true); observer.disconnect(); } }, { rootMargin: "80px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return <span ref={ref} className="mf-action-icon" aria-hidden="true">{visible && <Flag className="mf-country-flag" />}</span>;
}

export const PhoneCountrySelect = memo(function PhoneCountrySelect({ country, countries, onChange, disabled, menuAppearance, square, appearance }: { appearance?: "neutral" | "surface" | "outlined"; country: CountryCode; countries?: readonly CountryCode[]; square?: boolean; onChange: (country: CountryCode) => void; disabled?: boolean; size?: "sm" | "md" | "lg"; menuAppearance?: "neutral" | "surface" | "filled" | "tonal" }) {
  const { locale } = useMaterialFluid();
  const id = useId(), input = useRef<HTMLInputElement>(null), anchor = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false), [query, setQuery] = useState(""), [index, setIndex] = useState(0);
  const [filtering, setFiltering] = useState(false), [limit, setLimit] = useState(30);
  const keyboardNavigation = useRef(true);
  const options = useMemo(() => {
    const names = new Intl.DisplayNames([locale], { type: "region" });
    const english = new Intl.DisplayNames(["en"], { type: "region" });
    return getCountries().filter(code => !countries || countries.includes(code)).map(code => {
      const Flag = Flags[code as keyof typeof Flags], callingCode = `+${getCountryCallingCode(code)}`;
      const name = names.of(code) ?? code;
      return { code, label: `${name} ${callingCode}`, search: `${name} ${english.of(code)} ${code} ${callingCode}`.toLocaleLowerCase(locale), Flag };
    }).sort((a, b) => a.label.localeCompare(b.label, locale));
  }, [locale, countries]);
  const results = useMemo(() => options.filter(option => !filtering || option.search.includes(query.trim().toLocaleLowerCase(locale))), [options, filtering, query, locale]);
  const active = Math.min(index, results.length - 1), Flag = SquareFlags[country as keyof typeof SquareFlags];
  const label = locale === "fa" ? "کد کشور" : "Country calling code";
  const changeOpen = (next: boolean) => { setOpen(next && !disabled); if (!next) setQuery(""); };
  const show = () => { if (!disabled) { setQuery(""); setFiltering(false); setLimit(30); keyboardNavigation.current = true; setIndex(0); setOpen(true); requestAnimationFrame(() => input.current?.focus()); } };
  const choose = (code: CountryCode) => { onChange(code); changeOpen(false); anchor.current?.querySelector<HTMLButtonElement>("button")?.focus(); };
  useLayoutEffect(() => {
    if (open && keyboardNavigation.current && active >= 0) document.getElementById(`${id}-${results[active].code}`)?.scrollIntoView({block:"nearest"});
  }, [open, active, id, results]);
  return <>
    <div ref={anchor} className="mf-phone-country" data-appearance={appearance} data-disabled={disabled || undefined}>
      <IconButton type="button" variant="ghost" size="md" className="mf-phone-country-flag" style={{ borderRadius: square ? 12 : 28 }} disabled={disabled} label={locale === "fa" ? "انتخاب کشور" : "Choose country"} aria-haspopup="listbox" aria-expanded={open} onPointerDown={event => event.preventDefault()} onClick={show}>
        {Flag && <Flag className="mf-country-flag" aria-hidden="true" />}
      </IconButton>
    </div>
    <Menu menuAppearance={menuAppearance} open={open && !disabled} onOpenChange={changeOpen} manualOpen listbox layer="top" anchor={anchor.current} positionTarget={anchor.current} label={label} className="mf-phone-country-menu" width="min(340px, calc(100vw - 24px))" content={<>
      <div className="mf-phone-country-search"><Search ref={input} behavior="filter" size="sm" fieldAppearance="surface" ariaLabel={label} placeholder={locale === "fa" ? "جستجوی کشور…" : "Search countries…"} value={query} autoFocus showClearButton={false}
        onValueChange={value => { setQuery(value); setFiltering(true); keyboardNavigation.current = true; setIndex(0); setLimit(30); }}
        onKeyDown={event => {
          keyboardNavigation.current = true;
          if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); setIndex((active + (event.key === "ArrowDown" ? 1 : -1) + results.length) % Math.max(1, results.length)); }
          else if (event.key === "Home" || event.key === "End") { event.preventDefault(); setIndex(event.key === "Home" ? 0 : results.length - 1); }
          else if (event.key === "Enter") { event.preventDefault(); if (results[active]) choose(results[active].code); }
          else if (event.key === "Escape" || event.key === "Tab") changeOpen(false);
        }} /></div>
      <div id={`${id}-list`} role="listbox" aria-label={label} className="mf-options-list mf-phone-country-options" onScroll={event => { const node = event.currentTarget; if (node.scrollTop + node.clientHeight >= node.scrollHeight - 100) setLimit(current => Math.min(results.length, current + 30)); }}>
        {results.slice(0, Math.max(limit, active + 1)).map((option, row) => <Button key={option.code} id={`${id}-${option.code}`} type="button" variant="ghost" role="option" aria-selected={country === option.code} data-highlighted={active === row || undefined} className="mf-menu-item mf-select-item" onPointerMove={() => { keyboardNavigation.current = false; setIndex(row); }} onPointerDown={event => event.preventDefault()} onClick={() => choose(option.code)}>
          {option.Flag && <LazyFlag Flag={option.Flag} />}
          <span className="mf-select-item-label">{option.label}</span>
        </Button>)}
        {!results.length && <p className="mf-options-empty" role="status">{locale === "fa" ? "نتیجه‌ای یافت نشد" : "No matching countries"}</p>}
      </div>
    </>} />
  </>;
});
