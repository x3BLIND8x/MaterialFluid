import { memo, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as Flags from "country-flag-icons/react/3x2";
import { getCountries, getCountryCallingCode, type CountryCode } from "libphonenumber-js/max";
import { Button } from "./controls";
import { Menu } from "./menu";
import { useMaterialFluid } from "./provider";
import "./phone-countries.css";

export const PhoneCountrySelect = memo(function PhoneCountrySelect({ country, onChange, disabled }: { country: CountryCode; onChange: (country: CountryCode) => void; disabled?: boolean; size?: "sm" | "md" | "lg" }) {
  const { locale } = useMaterialFluid();
  const id = useId(), input = useRef<HTMLInputElement>(null), anchor = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false), [query, setQuery] = useState(""), [index, setIndex] = useState(0);
  const [filtering, setFiltering] = useState(false);
  const keyboardNavigation = useRef(true);
  const options = useMemo(() => {
    const names = new Intl.DisplayNames([locale], { type: "region" });
    const english = new Intl.DisplayNames(["en"], { type: "region" });
    return getCountries().map(code => {
      const Flag = Flags[code as keyof typeof Flags], callingCode = `+${getCountryCallingCode(code)}`;
      const name = names.of(code) ?? code;
      return { code, label: `${name} ${callingCode}`, search: `${name} ${english.of(code)} ${code} ${callingCode}`.toLocaleLowerCase(locale), Flag };
    }).sort((a, b) => a.label.localeCompare(b.label, locale));
  }, [locale]);
  const results = useMemo(() => options.filter(option => !filtering || option.search.includes(query.trim().toLocaleLowerCase(locale))), [options, filtering, query, locale]);
  const active = Math.min(index, results.length - 1), Flag = Flags[country as keyof typeof Flags];
  const label = locale === "fa" ? "کد کشور" : "Country calling code";
  const changeOpen = (next: boolean) => { setOpen(next && !disabled); if (!next) setQuery(""); };
  const show = () => { if (!disabled) { setQuery(`+${getCountryCallingCode(country)}`); setFiltering(false); keyboardNavigation.current = true; setIndex(0); setOpen(true); input.current?.focus(); requestAnimationFrame(() => input.current?.select()); } };
  const choose = (code: CountryCode) => { onChange(code); changeOpen(false); input.current?.focus(); };
  useLayoutEffect(() => {
    if (open && keyboardNavigation.current && active >= 0) document.getElementById(`${id}-${results[active].code}`)?.scrollIntoView({block:"nearest"});
  }, [open, active, id, results]);
  return <>
    <div ref={anchor} className="mf-phone-country" data-disabled={disabled || undefined}>
      <Button type="button" variant="ghost" size="sm" className="mf-phone-country-flag" disabled={disabled} aria-label={locale === "fa" ? "انتخاب کشور" : "Choose country"} aria-haspopup="listbox" aria-expanded={open} onPointerDown={event => event.preventDefault()} onClick={show}>
        {Flag && <Flag className="mf-country-flag" aria-hidden="true" />}
      </Button>
      <input ref={input} type="text" role="combobox" aria-label={label} aria-expanded={open} aria-controls={open ? `${id}-list` : undefined} aria-autocomplete="list" aria-activedescendant={open && active >= 0 ? `${id}-${results[active].code}` : undefined}
        className="mf-phone-country-input" dir="auto" disabled={disabled} autoComplete="off" spellCheck={false} value={open ? query : `+${getCountryCallingCode(country)}`} placeholder={open ? (locale === "fa" ? "کشور…" : "Country…") : undefined}
        onFocus={() => { if (!open) show(); }}
        onClick={() => { if (!open) show(); }}
        onChange={event => { setQuery(event.currentTarget.value); setFiltering(true); keyboardNavigation.current = true; setIndex(0); setOpen(true); }}
        onKeyDown={event => {
          keyboardNavigation.current = true;
          if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); if (!open) show(); else setIndex((active + (event.key === "ArrowDown" ? 1 : -1) + results.length) % Math.max(1, results.length)); }
          else if (open && (event.key === "Home" || event.key === "End")) { event.preventDefault(); setIndex(event.key === "Home" ? 0 : results.length - 1); }
          else if (open && event.key === "Enter") { event.preventDefault(); if (results[active]) choose(results[active].code); }
          else if (event.key === "Escape" || event.key === "Tab") changeOpen(false);
        }} />
    </div>
    <Menu open={open && !disabled} onOpenChange={changeOpen} manualOpen listbox layer="top" anchor={input.current} positionTarget={anchor.current} label={label} className="mf-phone-country-menu" width="min(340px, calc(100vw - 24px))" content={
      <div id={`${id}-list`} role="listbox" aria-label={label} className="mf-options-list mf-phone-country-options">
        {results.map((option, row) => <Button key={option.code} id={`${id}-${option.code}`} type="button" variant="ghost" role="option" aria-selected={country === option.code} data-highlighted={active === row || undefined} className="mf-menu-item mf-select-item" onPointerMove={() => { keyboardNavigation.current = false; setIndex(row); }} onPointerDown={event => event.preventDefault()} onClick={() => choose(option.code)}>
          {option.Flag && <span className="mf-action-icon" aria-hidden="true"><option.Flag className="mf-country-flag" /></span>}
          <span className="mf-select-item-label">{option.label}</span>
        </Button>)}
        {!results.length && <p className="mf-options-empty" role="status">{locale === "fa" ? "نتیجه‌ای یافت نشد" : "No matching countries"}</p>}
      </div>
    } />
  </>;
});
