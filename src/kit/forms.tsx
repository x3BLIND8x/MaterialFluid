import { useTextFieldController } from "./text-field-controller";
import { fieldValidationMessage, type CountryCode } from "./field-validation";
import { formatNationalPhone, formatPhone, nationalPhoneValue, phoneNumberLengths, verifyNationalPhone } from "./phone-number";
import { parsePhoneNumberFromString, isSupportedCountry, getCountryCallingCode } from "libphonenumber-js/max";
import type { TextFieldTrailingPayload, TextFieldValuePayload } from "./text-field-types";
export type * from "./text-field-types";
import { settledSpring } from "./motion-engine";
import { useSizePolicy } from "./appearance";
import { Progress } from "./feedback";
import { SourceTooltip } from "./tooltip";
import { useAppearanceProps, useComponentAppearance, ComponentAppearanceProvider, type AppearanceProps } from "./appearance";
import {
  forwardRef,
  useId,
  useState,
  useRef,
  useEffect,
  useLayoutEffect,
  useCallback,
  type InputHTMLAttributes,
  type TextareaHTMLAttributes,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
  type RefAttributes,
  type KeyboardEvent,
  type ChangeEvent,
} from "react";
import { AnimatePresence, motion } from "motion/react";
import { AnimatedIcon, type IconName } from "./icons";
import { Button, ButtonGroup, IconButton, type ChoiceOption } from "./controls";
import { cx, useControllable, setRef } from "./utils";
import { useMaterialFluid } from "./provider";
import { AutoHeight } from "./auto-height";
import { RollingNumber } from "./rolling-number";
import { latinDigits, localizeDigits } from "./numerals";
import { Menu, type MenuPlacementProps } from "./menu";
import { Chip, type ChipColor } from "./chips";
import { ScrollArea } from "./scroll-area";
import { parseInputFieldAppearance, type InputFieldAppearance } from "./input-appearance";
export type { InputFieldAppearance } from "./input-appearance";
import { PhoneCountrySelect } from "./phone-countries";
import { Search } from "./search";

export type FieldAppearanceProps = Omit<AppearanceProps, "variant" | "labelPosition"> & {
  labelPosition?: "top" | "start" | "none";
  fieldAppearance?: InputFieldAppearance;
};
export interface FormFieldProps
  extends HTMLAttributes<HTMLDivElement>, FieldAppearanceProps {
  label: ReactNode;
  htmlFor?: string;
  hint?: ReactNode;
  error?: ReactNode;
  required?: boolean;
  descriptionId?: string;
  counter?: ReactNode;
  invalid?: boolean;
  noAsterisk?: boolean;
}
export const FormField = forwardRef<HTMLDivElement, FormFieldProps>(
  function FormField(rawProps, ref) {
    const defaults = useComponentAppearance();
    const classPosition = rawProps.className?.match(/\bmf-label--(top|bottom|start|end|none)\b/)?.[1];
    const requestedPosition = rawProps.labelPosition ?? classPosition ?? defaults.labelPosition;
    const {
      label,
      htmlFor,
      hint,
      error,
      required,
      descriptionId,
      counter,
      invalid: requestedInvalid,
      noAsterisk,
      children,
      className,
      fieldAppearance,
      ...props
    } = useAppearanceProps({ ...rawProps, labelPosition: requestedPosition === "none" ? "none" : requestedPosition === "start" ? "start" : "top", variant: "outline" });

    const invalid = !!requestedInvalid || !!error;
    const element = useRef<HTMLDivElement | null>(null);
    const subtitle = useRef<HTMLDivElement | null>(null);
    useLayoutEffect(() => {
      const root = element.current;
      const count = root?.querySelector<HTMLElement>(":scope > .mf-field-footer > .mf-character-count");
      if (!root || !count || !className?.includes("mf-text-field-floating")) return;
      const measure = () => root.style.setProperty("--mf-field-counter-width", `${count.offsetWidth}px`);
      measure();
      const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
      observer?.observe(count);
      return () => { observer?.disconnect(); root.style.removeProperty("--mf-field-counter-width"); };
    }, [counter, className]);
    const { motion: mode, reducedMotion } = useMaterialFluid();
    const wobble = () => {
      if (mode !== "expressive" || reducedMotion) return;
      subtitle.current?.getAnimations?.().forEach(animation => animation.cancel());
      subtitle.current?.animate?.([{ transform: "translateX(0)" }, { transform: "translateX(-4px)" }, { transform: "translateX(4px)" }, { transform: "translateX(-2px)" }, { transform: "translateX(0)" }], { duration: 320, easing: "ease-out" });
    };
    useEffect(() => { if (invalid) wobble(); }, [error, invalid, mode, reducedMotion]);
    return (
      <div
        {...props}
        ref={node => { element.current = node; setRef(ref, node); }}
        data-field-appearance={fieldAppearance ? parseInputFieldAppearance(fieldAppearance) : undefined}
        onBlurCapture={event => { props.onBlurCapture?.(event); if (!event.currentTarget.contains(event.relatedTarget)) { if (invalid) wobble(); } }}
        onInvalidCapture={event => { props.onInvalidCapture?.(event); wobble(); }}
        className={cx("mf-field", invalid && "mf-field--invalid", className)}
      >
        <label htmlFor={htmlFor} className="mf-field-label" onClick={event => event.preventDefault()}>
          {label}
          {required && !noAsterisk && <span aria-hidden="true"> *</span>}
        </label>
        {children}
        {(hint || error || counter) && (
          <div className="mf-field-footer">
          {(hint || error) && <div
            ref={subtitle}
            id={descriptionId}
            className="mf-field-hint"
            data-field-error={!!error || undefined}
            role={invalid ? "alert" : undefined}
          >
            {error || hint}
          </div>}
          {counter}
          </div>
        )}
      </div>
    );
  },
);
function useCharacterCount(value: InputHTMLAttributes<HTMLInputElement>["value"], defaultValue: InputHTMLAttributes<HTMLInputElement>["defaultValue"]) {
  const element = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const [uncontrolledCount, setCount] = useState(String(defaultValue ?? "").length);
  useEffect(() => {
    const form = element.current?.form;
    if (!form) return;
    const reset = () => queueMicrotask(() => { if (element.current) setCount(element.current.value.length); });
    form.addEventListener("reset", reset);
    return () => form.removeEventListener("reset", reset);
  }, []);
  return { element, count: value !== undefined ? String(value).length : uncontrolledCount, setCount };
}
function CharacterCounter({ count, limit, id }: { count: number; limit?: number; id: string }) {
  const { locale } = useMaterialFluid();
  return <span id={id} className="mf-character-count" data-limit-reached={limit !== undefined && count >= limit || undefined}
    aria-label={locale === "fa" ? `${count}${limit !== undefined ? ` از ${limit}` : ""} نویسه` : `${count}${limit !== undefined ? ` of ${limit}` : ""} characters`}>
    <span dir="ltr"><RollingNumber value={count} />{limit !== undefined && <> / {limit}</>}</span>
  </span>;
}
export interface TextFieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "size">, FieldAppearanceProps {
  label?: string;
  /** Float the label on the field edge; false places it above the field. */
  floatingLabel?: boolean;
  /** Validate email, website or national/international phone entry with localized feedback. */
  validate?: boolean;
  countrySelect?: boolean;
  /** Show the selected country calling code alongside a national phone number. */
  countryPrefix?: boolean;
  /** Limit the countries offered by the country selector. */
  countries?: readonly CountryCode[];
  menuAppearance?: MenuPlacementProps["menuAppearance"];
  country?: CountryCode;
  defaultCountry?: CountryCode;
  onCountryChange?: (country: CountryCode) => void;
  hint?: ReactNode;
  error?: ReactNode;
  supportingText?: ReactNode;
  prefixText?: string;
  suffixText?: string;
  leadingIcon?: ReactNode;
  trailingIcon?: ReactNode;
  trailingIconLabel?: string;
  onTrailingClick?: (payload: TextFieldTrailingPayload) => void;
  /** Native committed change; existing React onChange keeps its live input behavior. */
  onCommit?: (payload: TextFieldValuePayload) => void;
  variant?: InputFieldAppearance;
  density?: "default" | "compact";
  ariaLabel?: string;
  readonly?: boolean;
  autocomplete?: string;
  noAsterisk?: boolean;
  /** Show a character counter; defaults to true when maxLength is provided. */
  showCount?: boolean;
  /** Show increment and decrement buttons for numeric fields. */
  showStepper?: boolean;
  /** Show configured numeric bounds on the floating field edge. */
  showBounds?: boolean;
  /** Show a non-editable @ guide until an email separator is typed. */
  emailGuide?: boolean;
  /** Optional rules for password fields. */
  passwordRules?: { minLength?: number; number?: boolean; special?: boolean; uppercase?: boolean; lowercase?: boolean };
  leading?: ReactNode;
  trailing?: ReactNode;
  /** @internal Reference to the visible control for anchored popovers. */
  controlRef?: Ref<HTMLDivElement>;
  /** @internal Presentation overlay for native numeric inputs. */
  valueOverlay?: ReactNode;
  /** @internal Whether the numeric overlay replaces the native text paint. */
  valueOverlayActive?: boolean;
  /** @internal Synchronize numeric presentation after native reset or quiet setters. */
  onVisualValueChange?: (value: string) => void;
  /** @internal Controls that remain alongside a caller's trailing adornment. */
  fieldControls?: ReactNode;
  /** @internal Numeric bounds shown in the field edge. */
  fieldCounter?: ReactNode;
}
const SingleLineTextField = forwardRef<HTMLInputElement, TextFieldProps>(
  function TextField(rawProps, ref) {
    const controller = useTextFieldController(rawProps, ref);
    const {
      label = "",
      floatingLabel: _floatingLabel,
      showStepper: _showStepper,
      showBounds: _showBounds,
      emailGuide = rawProps.type === "email",
      passwordRules: _passwordRules,
      validate = false,
      countrySelect = false,
      countryPrefix = false,
      countries,
      menuAppearance,
      country: controlledCountry,
      defaultCountry = "US",
      onCountryChange,
      hint: legacyHint,
      error,
      supportingText,
      prefixText,
      suffixText,
      leadingIcon,
      trailingIcon,
      trailingIconLabel,
      onTrailingClick: _onTrailingClick,
      onCommit: _onCommit,
      density: _density,
      ariaLabel,
      readonly,
      autocomplete,
      noAsterisk,
      leading,
      trailing,
      controlRef,
      valueOverlay,
      valueOverlayActive,
      onVisualValueChange,
      fieldControls,
      fieldCounter,
      showCount,
      className,
      id: givenId,
      ...props
    } = useAppearanceProps({ ...controller.props, size: controller.props.size ?? (controller.props.density === "compact" ? "sm" : controller.props.density === "default" ? "md" : undefined), variant: "outline" });

    const generated = useId();
    const id = givenId ?? generated;
    controller.descriptionIds.current = [`${id}-help`, `${id}-count`];
    const hint = supportingText ?? legacyHint;
    const message = typeof error === "boolean" ? undefined : error;
    const art = (value: ReactNode) => typeof value === "string" ? value ? <AnimatedIcon name={value as IconName} /> : null : value;
    const { locale } = useMaterialFluid();
    const phoneField = props.type === "tel";
    const splitPhone = (countrySelect || countryPrefix) && phoneField;
    const initialPhone = String(props.value ?? props.defaultValue ?? "");
    const initialCountry = splitPhone && initialPhone.startsWith("+") ? parsePhoneNumberFromString(initialPhone)?.country : undefined;
    const [countryValue, setCountry] = useControllable(controlledCountry, initialCountry ?? defaultCountry, onCountryChange);
    const country = isSupportedCountry(countryValue) ? countryValue : "US";
    const displayValue = props.value === undefined ? undefined : splitPhone ? formatNationalPhone(props.value, country) : phoneField ? formatPhone(props.value, country) : props.value;
    const displayDefault = splitPhone ? formatNationalPhone(props.defaultValue, country) : phoneField ? formatPhone(props.defaultValue, country) : props.defaultValue;
    const { element, count, setCount } = useCharacterCount(displayValue, displayDefault);
    const [emailState, setEmailState] = useState({ focused:false, value:String(displayValue ?? displayDefault ?? ""), caret:0 });
    const emailPointerFocus = useRef(false);
    const syncEmailGuide = (input: HTMLInputElement, focused = true) => setEmailState({ focused, value:input.value, caret:input.selectionStart ?? input.value.length });
    const guideVisible = emailGuide && props.type === "email" && emailState.focused && emailState.value.length > 0 && !emailState.value.includes("@");
    const [validationError, setValidationError] = useState(""), touched = useRef(false), ownsValidation = useRef(false);
    const capturedInput = useRef<Event | null>(null);
    const validateField = validate || ["email", "url", "tel"].includes(props.type ?? "");
    const validation = useRef({ validate: validateField, splitPhone, country, fa: locale === "fa", blurOnly: props.type === "url" || props.type === "tel" }); validation.current = { validate: validateField, splitPhone, country, fa: locale === "fa", blurOnly: props.type === "url" || props.type === "tel" };
    const updateValidation = useCallback((show = false) => {
      const input = element.current; if (!(input instanceof HTMLInputElement)) return;
      const config = validation.current;
      if (config.blurOnly && !show && document.activeElement === input) { input.setCustomValidity(""); setValidationError(""); return; }
      if (config.splitPhone && input.value && !input.disabled && !input.readOnly) {
        ownsValidation.current = true;
        const problem = verifyNationalPhone(input.value, config.country);
        const limit = phoneNumberLengths(config.country).at(-1);
        const message = !problem ? "" : problem === "TOO_LONG"
          ? config.fa ? `شماره تلفن این کشور حداکثر ${limit} رقم دارد.` : `Phone numbers for this country have at most ${limit} digits.`
          : problem === "TOO_SHORT" ? config.fa ? "شماره تلفن کامل را وارد کنید." : "Enter the complete phone number."
          : config.fa ? "شماره تلفن معتبر برای کشور انتخاب‌شده وارد کنید." : "Enter a valid phone number for the selected country.";
        input.setCustomValidity(message);
        if (show || touched.current || problem === "TOO_LONG") setValidationError(message);
        else setValidationError("");
        return;
      }
      if (!config.validate && !config.splitPhone) { if (ownsValidation.current) { input.setCustomValidity(""); setValidationError(""); ownsValidation.current = false; } return; }
      ownsValidation.current = true;
      const error = fieldValidationMessage(input, config.country, config.fa);
      if (show || touched.current) setValidationError(error || (input.validity.valueMissing ? config.fa ? "این فیلد الزامی است." : "This field is required." : ""));
    }, [element]);
    useLayoutEffect(() => { updateValidation(); });
    useEffect(() => {
      const input = element.current; if (!input) return;
      const inputEvent = () => queueMicrotask(() => updateValidation()), blur = () => { touched.current = true; updateValidation(true); }, invalid = (event: Event) => { if (validation.current.validate || validation.current.splitPhone) { event.preventDefault(); touched.current = true; updateValidation(true); input.focus(); } };
      const reset = () => queueMicrotask(() => { touched.current = false; setValidationError(""); updateValidation(); });
      input.addEventListener("input", inputEvent); input.addEventListener("blur", blur); input.addEventListener("invalid", invalid); input.form?.addEventListener("reset", reset);
      return () => { input.removeEventListener("input", inputEvent); input.removeEventListener("blur", blur); input.removeEventListener("invalid", invalid); input.form?.removeEventListener("reset", reset); };
    }, [element, updateValidation]);
    const leadingArt = leadingIcon === undefined ? leading : leadingIcon ? <span className="mf-field-icon-slot" data-field-leading-icon="" aria-hidden="true">{art(leadingIcon)}</span> : null;
    const trailingArt = trailingIcon === undefined ? trailing : trailingIcon ? trailingIconLabel
      ? <IconButton type="button" label={trailingIconLabel} variant="ghost" disabled={props.disabled}
          data-field-trailing-icon="" onClick={event => { const payload = { value: element.current?.value ?? "", event: event.nativeEvent }; controller.emit("trailing", payload); }}>{art(trailingIcon)}</IconButton>
      : <span className="mf-field-icon-slot" data-field-trailing-icon="" aria-hidden="true">{art(trailingIcon)}</span> : null;
    const counted = !phoneField && (showCount ?? (props.maxLength !== undefined && props.maxLength >= 0));
    controller.visualValue.current = value => {
      const national = splitPhone ? formatNationalPhone(value, validation.current.country) : phoneField ? formatPhone(value, validation.current.country) : value;
      if (phoneField && element.current && national !== value) element.current.value = national;
      if (props.value === undefined) setCount(national.length);
      onVisualValueChange?.(national);
    };
    const attachInput = useCallback((node: HTMLInputElement | null) => { element.current = node; controller.attach(node); }, [element, controller.attach]);
    const countryChange = useRef<(next: CountryCode) => void>(() => {});
    countryChange.current = next => {
      const input = element.current;
      const digits = input ? nationalPhoneValue(input.value, country) : "";
      setCountry(next);
      validation.current.country = next;
      if (input) {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, formatNationalPhone(digits, next));
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.dispatchEvent(new Event("change", { bubbles: true }));
      }
      updateValidation(touched.current);
    };
    const selectCountry = useCallback((next: CountryCode) => countryChange.current(next), []);
    if (controller.destroyed) return null;
    const field = (
      <FormField
        label={label}
        labelPosition={label ? undefined : "none"}
        htmlFor={id}
        hidden={props.hidden || props.type === "hidden"}
        required={props.required}
        noAsterisk={noAsterisk}
        hint={hint}
        error={message ?? (validationError || undefined)}
        invalid={!!error || !!validationError}
        counter={fieldCounter ?? (counted ? <CharacterCounter id={`${id}-count`} count={count} limit={props.maxLength} /> : undefined)}
        descriptionId={`${id}-help`}
        className={className}
      >
        <div className="mf-input-wrap" ref={controlRef}>
          {className?.includes("mf-text-field-floating") && <fieldset className="mf-field-notch" aria-hidden="true"><legend>{label}{props.required && !noAsterisk ? " *" : ""}</legend></fieldset>}
          <ComponentAppearanceProvider variant="ghost" size="sm">{leadingArt}</ComponentAppearanceProvider>
          {(splitPhone || prefixText) && <span className="mf-input-affix" data-field-prefix="">{splitPhone ? `+${getCountryCallingCode(country)}` : prefixText}</span>}
          <span className="mf-input-value-wrap" data-overlay-active={valueOverlayActive || undefined}>
            <input
              {...props}
              type={emailGuide && props.type === "email" || props.type === "url" ? "text" : props.type}
              pattern={emailGuide && props.type === "email" ? props.pattern ?? "[^@\\s]+@[^@\\s]+" : props.pattern}
              data-email-guide={emailGuide && props.type === "email" || undefined}
              data-domain-field={props.type === "url" || undefined}
              onPointerDown={event => { if (emailGuide && document.activeElement !== event.currentTarget) emailPointerFocus.current = true; props.onPointerDown?.(event); }}
              onPointerUp={event => { if (emailGuide && emailPointerFocus.current) { emailPointerFocus.current = false; syncEmailGuide(event.currentTarget); } props.onPointerUp?.(event); }}
              onFocus={event => { if (emailGuide && !emailPointerFocus.current) syncEmailGuide(event.currentTarget); if (validation.current.blurOnly) { event.currentTarget.setCustomValidity(""); setValidationError(""); } props.onFocus?.(event); }}
              onBlur={event => { if (emailGuide) syncEmailGuide(event.currentTarget,false); props.onBlur?.(event); }}
              onSelect={event => { if (emailGuide && !emailPointerFocus.current) syncEmailGuide(event.currentTarget); props.onSelect?.(event); }}
              key={props.type === "hidden" ? "hidden" : "input"}
              value={props.type === "hidden" ? props.value ?? props.defaultValue ?? "" : displayValue}
              defaultValue={props.type === "hidden" || props.value !== undefined ? undefined : displayDefault}
              maxLength={phoneField ? undefined : props.maxLength}
              inputMode={splitPhone ? "numeric" : emailGuide && props.type === "email" ? "email" : props.type === "url" ? "url" : props.inputMode}
              dir={splitPhone ? "ltr" : props.dir}
              autoComplete={props.autoComplete ?? autocomplete ?? (splitPhone ? "tel-national" : undefined)}
              id={id}
              aria-label={ariaLabel ?? props["aria-label"]}
              readOnly={props.readOnly ?? readonly}
              ref={attachInput}
              onInputCapture={event => {
                if (phoneField) {
                  const value = event.currentTarget.value;
                  if (splitPhone && value.startsWith("+")) { const parsed = parsePhoneNumberFromString(value); if (parsed?.country) { setCountry(parsed.country); validation.current.country = parsed.country; } }
                  const cursor = event.currentTarget.selectionStart ?? value.length;
                  const digitsBeforeCursor = splitPhone ? nationalPhoneValue(value.slice(0, cursor), validation.current.country).length : value.slice(0,cursor).replace(/\D/g, "").length;
                  const national = splitPhone ? formatNationalPhone(value, validation.current.country) : formatPhone(value, validation.current.country);
                  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(event.currentTarget, national);
                  let position = !splitPhone && national.startsWith("+") && cursor > 0 ? 1 : 0, digits = 0;
                  while (position < national.length && digits < digitsBeforeCursor) { if (/\d/.test(national[position])) digits++; position++; }
                  event.currentTarget.setSelectionRange(position, position);
                  setCount(national.length);
                }
                props.onInputCapture?.(event);
                if ((validateField || splitPhone || props.type === "number") && !event.defaultPrevented) {
                  capturedInput.current = event.nativeEvent;
                  props.onChange?.({ ...event, type: "change", target: event.currentTarget, currentTarget: event.currentTarget,
                    preventDefault: () => event.preventDefault(), stopPropagation: () => event.stopPropagation(),
                    isDefaultPrevented: () => event.isDefaultPrevented(), isPropagationStopped: () => event.isPropagationStopped(), persist: () => event.persist(),
                  } satisfies ChangeEvent<HTMLInputElement>);
                }
              }}
              onChange={event => { if (emailGuide) syncEmailGuide(event.currentTarget); setCount(event.currentTarget.value.length); if (capturedInput.current !== event.nativeEvent) props.onChange?.(event); queueMicrotask(() => updateValidation()); }}
              onKeyDown={event => {
                props.onKeyDown?.(event);
                if (!phoneField || event.defaultPrevented || props.readOnly || readonly || !["Backspace", "Delete"].includes(event.key)) return;
                const input = event.currentTarget, cursor = input.selectionStart;
                if (cursor === null || cursor !== input.selectionEnd) return;
                const backward = event.key === "Backspace", adjacent = backward ? cursor - 1 : cursor;
                if (!/\s/.test(input.value[adjacent] ?? "")) return;
                event.preventDefault();
                let edge = adjacent;
                while (edge >= 0 && edge < input.value.length && !/\d/.test(input.value[edge])) edge += backward ? -1 : 1;
                input.setRangeText("", backward ? Math.max(0, edge) : cursor, backward ? cursor : Math.min(input.value.length, edge + 1), "start");
                input.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: backward ? "deleteContentBackward" : "deleteContentForward" }));
              }}
              className="mf-input"
              aria-invalid={!!error || !!validationError || props["aria-invalid"] || undefined}
              aria-describedby={controller.describe(props["aria-describedby"], (hint || error || validationError) ? `${id}-help` : undefined, counted && `${id}-count`)}
            />
            {guideVisible && <span className="mf-email-guide" aria-hidden="true"><span className="mf-email-guide-measure">{emailState.value}</span>@</span>}
            {valueOverlay && <span className="mf-number-value" aria-hidden="true">{valueOverlay}</span>}
          </span>
          {suffixText && <span className="mf-input-affix" data-field-suffix="">{suffixText}</span>}
          <ComponentAppearanceProvider variant="ghost" size="sm">{trailingArt}{fieldControls}</ComponentAppearanceProvider>
        </div>
      </FormField>
    );
    return splitPhone ? (
      <div className="mf-phone-field-layout">
        {countrySelect && <PhoneCountrySelect appearance={className?.includes("mf-text-field-appearance--outlined") ? "outlined" : className?.includes("mf-text-field-appearance--surface") ? "surface" : "neutral"} square={className?.includes("mf-text-field-square")} country={country} countries={countries} menuAppearance={menuAppearance} disabled={props.disabled || props.readOnly || readonly} size={rawProps.size} onChange={selectCountry} />}
        {field}
      </div>
    ) : field;
  },
);
export interface TextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement>, FieldAppearanceProps,
    Pick<TextFieldProps, "variant" | "menuAppearance" | "supportingText" | "prefixText" | "suffixText" | "leadingIcon" | "trailingIcon" | "trailingIconLabel" | "onTrailingClick" | "onCommit" | "density" | "ariaLabel" | "readonly" | "autocomplete" | "noAsterisk"> {
  label: string;
  showCount?: boolean;
  hint?: ReactNode;
  error?: ReactNode;
  leading?: ReactNode;
  trailing?: ReactNode;
}
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea(rawProps, ref) {
    const controller = useTextFieldController(rawProps, ref);
    const {
      label, hint: legacyHint, error, className, showCount, supportingText, prefixText, suffixText,
      leadingIcon: _leadingIcon, trailingIcon, trailingIconLabel, onTrailingClick: _onTrailingClick, onCommit: _onCommit,
      density: _density, menuAppearance: _menuAppearance, ariaLabel, readonly, autocomplete, noAsterisk, leading: _leading, trailing,
      id: givenId, ...props
    } = useAppearanceProps({ ...controller.props, size: controller.props.size ?? (controller.props.density === "compact" ? "sm" : controller.props.density === "default" ? "md" : undefined), variant: "outline" });
    const generated = useId(), id = givenId ?? generated;
    const { element, count, setCount } = useCharacterCount(props.value, props.defaultValue);
    controller.descriptionIds.current = [`${id}-help`, `${id}-count`];
    const hint = supportingText ?? legacyHint, message = typeof error === "boolean" ? undefined : error;
    const counted = showCount ?? (props.maxLength !== undefined && props.maxLength >= 0);
    controller.visualValue.current = value => { if (props.value === undefined) setCount(value.length); };
    const attach = useCallback((node: HTMLTextAreaElement | null) => { element.current = node; controller.attach(node); }, [element, controller.attach]);
    const art = (value: ReactNode) => typeof value === "string" ? value ? <AnimatedIcon name={value as IconName} /> : null : value;
    const trailingArt = trailingIcon === undefined ? trailing : trailingIcon ? trailingIconLabel
      ? <IconButton type="button" label={trailingIconLabel} variant="ghost" disabled={props.disabled}
          data-field-trailing-icon="" onClick={event => { const payload = { value: element.current?.value ?? "", event: event.nativeEvent }; controller.emit("trailing", payload); }}>{art(trailingIcon)}</IconButton>
      : <span className="mf-field-icon-slot" data-field-trailing-icon="" aria-hidden="true">{art(trailingIcon)}</span> : null;
    if (controller.destroyed) return null;
    return <FormField label={label} labelPosition={label ? undefined : "none"} htmlFor={id} hint={hint} error={message} invalid={!!error} hidden={props.hidden}
      counter={counted ? <CharacterCounter id={`${id}-count`} count={count} limit={props.maxLength} /> : undefined}
      required={props.required} noAsterisk={noAsterisk} descriptionId={`${id}-help`} className={className}>
      <div className="mf-input-wrap mf-textarea-wrap">
        {className?.includes("mf-text-field-floating") && <fieldset className="mf-field-notch" aria-hidden="true"><legend>{label}{props.required && !noAsterisk ? " *" : ""}</legend></fieldset>}
        {prefixText && <span className="mf-input-affix" data-field-prefix="">{prefixText}</span>}
        <textarea {...props} value={props.value} defaultValue={props.value === undefined ? props.defaultValue : undefined} rows={props.rows ?? 3} id={id} ref={attach} className="mf-input mf-textarea"
          aria-label={ariaLabel ?? props["aria-label"]} readOnly={props.readOnly ?? readonly} autoComplete={props.autoComplete ?? autocomplete}
          style={props.style}
          onChange={event => { setCount(event.currentTarget.value.length); props.onChange?.(event); }}
          aria-invalid={!!error || props["aria-invalid"] || undefined}
          aria-describedby={controller.describe(props["aria-describedby"], (hint || error) ? `${id}-help` : undefined, counted && `${id}-count`)} />
        {suffixText && <span className="mf-input-affix" data-field-suffix="">{suffixText}</span>}
        <ComponentAppearanceProvider variant="ghost" size="sm">{trailingArt}</ComponentAppearanceProvider>
      </div>
    </FormField>;
  },
);
type TextFieldShape = { shape?: "round" | "square"; floatingLabel?: boolean };
export type MultilineTextFieldProps = TextareaProps & TextFieldShape & ({ multiline: true; type?: never } | { type: "multiline"; multiline?: true });
/** Multiline uses the same field controller and keeps the native textarea ref. */
export const TextField = forwardRef<HTMLInputElement | HTMLTextAreaElement, (TextFieldProps & TextFieldShape) | MultilineTextFieldProps>(function TextField(rawProps, ref) {
  const { shape, floatingLabel = true, fieldAppearance, variant: requestedVariant, ...fieldProps } = rawProps;
  const variant = parseInputFieldAppearance(requestedVariant ?? fieldAppearance ?? null);
  const float = floatingLabel && !!fieldProps.label && fieldProps.type !== "hidden" && fieldProps.labelPosition !== "none" && fieldProps.labelPosition !== "start";
  const props = { ...fieldProps,
    className: cx(fieldProps.className, `mf-text-field-appearance--${variant}`, shape === "square" && "mf-text-field-square",
      float && "mf-text-field-floating", float && !("multiline" in fieldProps && fieldProps.multiline) && "leadingIcon" in fieldProps && fieldProps.leadingIcon && "mf-text-field-leading"),
    placeholder: float ? fieldProps.placeholder || " " : fieldProps.placeholder,
  };
  if (props.type === "multiline" || ("multiline" in props && props.multiline)) {
    const { type: _type, multiline: _multiline, ...field } = props as MultilineTextFieldProps;
    return <Textarea {...field} ref={ref as Ref<HTMLTextAreaElement>} />;
  }
  if (props.type === "number") return <NumberField {...props as TextFieldProps} ref={ref as Ref<HTMLInputElement>} />;
  if (props.type === "password") return <PasswordField {...props as TextFieldProps} ref={ref as Ref<HTMLInputElement>} />;
  return <SingleLineTextField {...props as TextFieldProps} ref={ref as Ref<HTMLInputElement>} />;
}) as ((props: MultilineTextFieldProps & RefAttributes<HTMLTextAreaElement>) => ReactNode) & ((props: TextFieldProps & TextFieldShape & RefAttributes<HTMLInputElement>) => ReactNode);

export const PasswordField = forwardRef<HTMLInputElement, TextFieldProps>(
  function PasswordField({ passwordRules = { minLength:8, number:true, special:true, uppercase:true }, ...props }, ref) {
    const [visible, set] = useState(false);
    const [password, setPassword] = useState(String(props.value ?? props.defaultValue ?? ""));
    const input = useRef<HTMLInputElement | null>(null);
    const { locale } = useMaterialFluid();
    const value = props.value !== undefined ? String(props.value) : password;
    const rules = [
      passwordRules?.minLength ? { label: locale === "fa" ? `حداقل ${passwordRules.minLength} نویسه` : `At least ${passwordRules.minLength} characters`, met: value.length >= passwordRules.minLength } : null,
      passwordRules?.number ? { label: locale === "fa" ? "یک عدد" : "A number", met: /\d/.test(value) } : null,
      passwordRules?.special ? { label: locale === "fa" ? "یک نویسه ویژه" : "A special character", met: /[^\p{L}\p{N}\s]/u.test(value) } : null,
      passwordRules?.uppercase ? { label: locale === "fa" ? "یک حرف بزرگ" : "An uppercase letter", met: /\p{Lu}/u.test(value) } : null,
      passwordRules?.lowercase ? { label: locale === "fa" ? "یک حرف کوچک" : "A lowercase letter", met: /\p{Ll}/u.test(value) } : null,
    ].filter(rule => rule !== null);
    const missing = rules.filter(rule => !rule.met);
    const message = value && missing.length && !props.disabled && !props.readOnly && !props.readonly ? (locale === "fa" ? `رمز باید شامل ${missing.map(rule => rule.label).join("، ")} باشد.` : `Password must include ${missing.map(rule => rule.label).join(", ")}.`) : "";
    const checklist = message ? <ul className="mf-password-rules" aria-label={locale === "fa" ? "شرایط رمز عبور" : "Password requirements"}>
      {rules.map(rule => <li key={rule.label} data-met={rule.met || undefined}>
        <span className="mf-password-rule-icon" aria-hidden="true">{rule.met ? <AnimatedIcon name="check" size={14} /> : <span className="mf-password-rule-empty" />}</span>
        <span>{rule.label}<span className="mf-sr">{rule.met ? (locale === "fa" ? "، رعایت شده" : ", met") : (locale === "fa" ? "، رعایت نشده" : ", not met")}</span></span>
      </li>)}
    </ul> : undefined;
    useLayoutEffect(() => { input.current?.setCustomValidity(message); }, [message]);
    return (
      <SingleLineTextField
        {...props}
        error={props.error || checklist}
        onChange={event => { setPassword(event.currentTarget.value); props.onChange?.(event); }}
        ref={node => { input.current = node; setRef(ref,node); }}
        type={visible ? "text" : "password"}
        trailing={
          props.trailing ?? (props.trailingIcon ? undefined : <IconButton variant="ghost" size="sm"
            label={
              locale === "fa"
                ? visible
                  ? "پنهان کردن رمز"
                  : "نمایش رمز"
                : visible
                  ? "Hide password"
                  : "Show password"
            }
            aria-pressed={visible}
            disabled={props.disabled}
            onClick={() => set(!visible)}
          >
            <AnimatedIcon name={visible ? "eye-off" : "eye"} active={visible} size={16} animated />
          </IconButton>)
        }
      />
    );
  },
);
export type NumberFieldProps = Omit<TextFieldProps, "labelPosition"> & {
  unit?: ReactNode;
} & (
  | { presentation?: "standard"; labelPosition?: "top" | "start" | "none" }
  | { presentation: "goal"; labelPosition?: "top" | "none" }
);
export const NumberField = forwardRef<HTMLInputElement, NumberFieldProps>(
  function NumberField({ presentation = "standard", unit, showStepper = true, showBounds = false, ...props }, ref) {
    const defaults = useComponentAppearance();
    const labelPosition = props.labelPosition ?? defaults.labelPosition;
    const input = useRef<HTMLInputElement | null>(null);
    const stepping = useRef(false);
    const { locale } = useMaterialFluid();
    const [current, setCurrent] = useState(String(props.value ?? props.defaultValue ?? ""));
    const [editing, setEditing] = useState(false);
    const value = props.value !== undefined ? String(props.value) : current;
    const valid = value.trim() !== "" && Number.isFinite(Number(value));
    const below = valid && props.min !== undefined && Number(value) < Number(props.min);
    const above = valid && props.max !== undefined && Number(value) > Number(props.max);
    const rangeError = !props.disabled && !props.readOnly && !props.readonly && (below || above)
      ? below ? (locale === "fa" ? `مقدار باید حداقل ${props.min} باشد.` : `Value must be at least ${props.min}.`)
        : (locale === "fa" ? `مقدار باید حداکثر ${props.max} باشد.` : `Value must be at most ${props.max}.`)
      : undefined;
    const step = (direction: number) => {
      const element = input.current;
      if (!element || props.disabled || props.readOnly || props.readonly) return;
      const before = element.value;
      if (before && Number.isFinite(Number(before)) && (props.min !== undefined && Number(before) < Number(props.min) || props.max !== undefined && Number(before) > Number(props.max))) return;
      if (props.step === "any") {
        const next = Math.max(Number(props.min ?? -Infinity), Math.min(Number(props.max ?? Infinity), (Number(element.value) || 0) + direction));
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(element, String(next));
      } else if (direction > 0) element.stepUp();
      else element.stepDown();
      if (element.value === before) return;
      const nextValue = element.value;
      // Restore the tracked value, then use the native setter so React sees one change.
      element.value = before;
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(element, nextValue);
      setEditing(false);
      stepping.current = true;
      element.dispatchEvent(new Event("input", { bubbles: true }));
      stepping.current = false;
    };
    const wheelDelta = useRef(0);
    const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const latestStep = useRef(step); latestStep.current = step;
    const stopHolding = useCallback(() => { if (holdTimer.current !== null) clearTimeout(holdTimer.current); holdTimer.current = null; }, []);
    useEffect(() => {
      window.addEventListener("blur", stopHolding);
      return () => { stopHolding(); window.removeEventListener("blur", stopHolding); };
    }, [stopHolding]);
    const holdButton = (direction: number) => ({
      onPointerDown: (event: React.PointerEvent<HTMLButtonElement>) => {
        if (event.button !== 0) return;
        event.preventDefault(); stopHolding();
        event.currentTarget.setPointerCapture?.(event.pointerId);
        latestStep.current(direction);
        let repeats = 0;
        const repeat = () => {
          const before = input.current?.value;
          latestStep.current(direction);
          if (input.current?.value === before) { holdTimer.current = null; return; }
          holdTimer.current = setTimeout(repeat, Math.max(35, 160 * .83 ** ++repeats));
        };
        holdTimer.current = setTimeout(repeat, 350);
      },
      onPointerUp: stopHolding,
      onPointerCancel: stopHolding,
      onLostPointerCapture: stopHolding,
      onClick: (event: React.MouseEvent<HTMLButtonElement>) => { if (event.detail === 0) latestStep.current(direction); },
    });
    useEffect(() => {
      const element = input.current;
      if (!element || props.disabled || props.readOnly || props.readonly) return;
      const wheel = (event: WheelEvent) => {
        if (event.ctrlKey || !event.deltaY) return;
        event.preventDefault();
        const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? element.clientHeight : 1);
        if (Math.sign(delta) !== Math.sign(wheelDelta.current)) wheelDelta.current = 0;
        wheelDelta.current += delta;
        if (Math.abs(wheelDelta.current) >= 40) {
          step(wheelDelta.current > 0 ? -1 : 1);
          wheelDelta.current = 0;
        }
      };
      const surface = element.closest(".mf-input-wrap") ?? element;
      surface.addEventListener("wheel", wheel as EventListener, { passive: false });
      return () => surface.removeEventListener("wheel", wheel as EventListener);
    });
    return <SingleLineTextField {...props} error={props.error || rangeError} labelPosition={presentation === "goal" && labelPosition !== "none" ? "top" : props.labelPosition} className={cx(props.className, "mf-number-field", presentation === "goal" && "mf-number-field--goal")} ref={node => { input.current = node; setRef(ref, node); }} type="number" inputMode={props.inputMode ?? "decimal"}
      onVisualValueChange={setCurrent}
      fieldCounter={showBounds && (props.min !== undefined || props.max !== undefined) ? <span className="mf-character-count mf-number-bounds" dir="ltr" aria-label={locale === "fa" ? `محدوده ${props.min ?? "−∞"} تا ${props.max ?? "∞"}` : `Range ${props.min ?? "−∞"} to ${props.max ?? "∞"}`}>{props.min !== undefined && props.max !== undefined ? `${props.min} – ${props.max}` : props.min !== undefined ? `≥ ${props.min}` : `≤ ${props.max}`}</span> : undefined}
      placeholder={props.placeholder === undefined ? undefined : localizeDigits(props.placeholder, locale)}
      valueOverlayActive={valid && (locale === "fa" || !editing)}
      valueOverlay={valid ? <span className="mf-number-value-content" dir="ltr" data-editing={editing || undefined}>{locale === "fa" && editing ? localizeDigits(value, locale) : <RollingNumber value={Number(value)} format={() => localizeDigits(value, locale)} />}</span> : null}
      fieldControls={<>{unit && <span className="mf-number-unit">{unit}</span>}{showStepper && <ButtonGroup label={`${typeof props.label === "string" ? props.label : (locale === "fa" ? "مقدار" : "Value")}: ${locale === "fa" ? "تنظیم مقدار" : "Adjust value"}`} className="mf-number-stepper" variant="ghost">
        <IconButton variant="ghost" size="sm" label={locale === "fa" ? "افزایش" : "Increase"} disabled={props.disabled || props.readOnly || props.readonly || (props.max !== undefined && valid && Number(value) >= Number(props.max))} {...holdButton(1)}><AnimatedIcon name="plus" size={16} /></IconButton>
        <IconButton variant="ghost" size="sm" label={locale === "fa" ? "کاهش" : "Decrease"} disabled={props.disabled || props.readOnly || props.readonly || (props.min !== undefined && valid && Number(value) <= Number(props.min))} {...holdButton(-1)}><AnimatedIcon name="minus" size={16} /></IconButton>
      </ButtonGroup>}</>}
      onFocus={event => { setEditing(true); props.onFocus?.(event); }}
      onBlur={event => { setEditing(false); setCurrent(event.currentTarget.value); props.onBlur?.(event); }}
      onPointerDown={event => { setEditing(true); props.onPointerDown?.(event); }}
      onKeyDown={event => {
        props.onKeyDown?.(event);
        if (event.defaultPrevented) return;
        if (event.key === "ArrowUp" || event.key === "ArrowDown") {
          event.preventDefault();
          step(event.key === "ArrowUp" ? 1 : -1);
        } else setEditing(true);
      }}
      onChange={event => {
        setCurrent(event.currentTarget.value);
        if (!stepping.current) setEditing(true);
        props.onChange?.(event);
      }} />;
  },
);
export { Select, SelectOption, type SelectOptionProps, type SelectProps, type SelectHandle, type SelectFieldHandle, type SelectOptionInput, type SelectEvents, type SelectEvent, type SelectChangeEvent } from "./select";
export { Search, SearchSuggestion, type SearchProps, type SearchSuggestionProps } from "./search";
export type { SearchApi, SearchHandle, SearchEvent, SearchStateEvent, SearchEvents, SearchModelConfig, SearchState, SearchViewMode, SearchVariant, SearchFieldAppearance, SearchSuggestionInput, SearchTrailingItem } from "./search-types";
export interface ComboboxProps extends Omit<
  TextFieldProps,
  "value" | "defaultValue" | "onChange"
>,MenuPlacementProps {
  options: { value: string; label: string; disabled?: boolean }[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  allowCustom?: boolean;
}
export const Combobox = forwardRef<HTMLInputElement, ComboboxProps>(
  function Combobox(rawProps, ref) {
    const {
      options,
      value,
      defaultValue = "",
      onValueChange,
      allowCustom = false,
      fieldAppearance,
      autoFlip,layer,menuAppearance,
      label,
      disabled,
      ...props
    } = useAppearanceProps({ ...rawProps, variant: "outline" });

    const anchor = useRef<HTMLDivElement | null>(null);
    const input = useRef<HTMLInputElement | null>(null);
    const [selected, set] = useControllable(value, defaultValue, onValueChange);
    const [query, setQuery] = useState("");
    const [open, setOpen] = useState(false);
    const [index, setIndex] = useState(0);
    const id = useId();
    useEffect(() => {
      const form = input.current?.form;
      if (!form) return;
      const reset = (event: Event) => queueMicrotask(() => { if (!event.defaultPrevented) { set(defaultValue); setQuery(""); setOpen(false); } });
      form.addEventListener("reset", reset);
      return () => form.removeEventListener("reset", reset);
    }, [defaultValue, set]);
    const { locale } = useMaterialFluid();
    const results = options.filter((o) =>
      o.label.toLocaleLowerCase().includes(query.toLocaleLowerCase()),
    );
    const custom = allowCustom && (props.maxLength === undefined || query.trim().length <= props.maxLength) && !!query.trim() && !options.some(option => option.label.toLocaleLowerCase() === query.trim().toLocaleLowerCase());
    const enabledIndices = results.flatMap((option, index) => option.disabled ? [] : [index]);
    if (custom) enabledIndices.push(results.length);
    const activeIndex = enabledIndices.includes(index) ? index : (enabledIndices[0] ?? -1);
    const chooseCustom = () => { if (!custom || disabled || props.readOnly) return; set(query.trim()); setQuery(""); setOpen(false); };
    useEffect(() => {
      if (open) document.getElementById(`${id}-${activeIndex}`)?.scrollIntoView?.({ block: "nearest" });
    }, [open, activeIndex, query, id]);
    const choose = (option: (typeof options)[number]) => {
      if (option.disabled || disabled || props.readOnly) return;
      set(option.value);
      setQuery("");
      setOpen(false);
    };
    const key = (e: KeyboardEvent<HTMLInputElement>) => {
      props.onKeyDown?.(e);
      if (e.defaultPrevented || disabled || props.readOnly) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        setOpen(true);
        if (enabledIndices.length) {
          const current = enabledIndices.indexOf(activeIndex);
          const next = !open ? (e.key === "ArrowDown" ? 0 : enabledIndices.length - 1)
            : (current + (e.key === "ArrowDown" ? 1 : -1) + enabledIndices.length) % enabledIndices.length;
          setIndex(enabledIndices[next]);
        }
      }
      if (e.key === "Enter" && open) {
        e.preventDefault();
        if (results[activeIndex]) choose(results[activeIndex]);
        else if (custom && activeIndex === results.length) chooseCustom();
      }
      if (e.key === "Escape") {
        setOpen(false);
        setQuery("");
      }
    };
    return (
      <>
          <div>
            <TextField
              {...props}
              fieldAppearance={fieldAppearance}
              controlRef={anchor}
              className={cx("mf-choice-field", props.className)}
              ref={node => { input.current = node; setRef(ref, node); }}
              label={label}
              name={undefined}
              maxLength={allowCustom ? props.maxLength : undefined}
              showCount={allowCustom && (open || !options.some(option => option.value === selected)) ? props.showCount : false}
              hint={props.hint}
              disabled={disabled}
              value={
                open
                  ? query
                  : (options.find((o) => o.value === selected)?.label ??
                    selected)
              }
              role="combobox"
              aria-expanded={open}
              aria-controls={`${id}-list`}
              aria-autocomplete="list"
              aria-activedescendant={
                open && activeIndex >= 0 ? `${id}-${activeIndex}` : undefined
              }
              onChange={(e) => {
                setQuery(allowCustom && props.maxLength !== undefined && props.maxLength >= 0 ? e.target.value.slice(0, props.maxLength) : e.target.value);
                setIndex(0);
                setOpen(true);
              }}
              onClick={event => { props.onClick?.(event); if (!disabled && !props.readOnly && !event.defaultPrevented && !open) { setQuery(""); setIndex(0); setOpen(true); } }}
              onFocus={event => {
                props.onFocus?.(event);
                if (!disabled && !props.readOnly) {
                  setQuery("");
                  setOpen(true);
                }
              }}
              onKeyDown={key}
              trailing={<IconButton variant="ghost" size="sm" label={locale === "fa" ? "نمایش پیشنهادها" : "Show suggestions"} aria-expanded={open} disabled={disabled || props.readOnly}
                onPointerDown={event => event.preventDefault()}
                onClick={() => { const next = !open; if (next) { input.current?.focus(); setQuery(""); setIndex(0); } setOpen(next); }}><AnimatedIcon name="chevron-down" size={28} /></IconButton>}
            />
          </div>
        {props.name && <input type="hidden" name={props.name} form={props.form} value={selected} disabled={disabled} />}
        <Menu autoFlip={autoFlip} layer={layer} menuAppearance={menuAppearance} open={open} onOpenChange={setOpen} manualOpen listbox anchor={input.current} positionTarget={anchor.current} label={label} className={props.className} width="var(--radix-popper-anchor-width)" content={
<div id={`${id}-list`} role="listbox" aria-label={label} className="mf-options-list">
              {results.length ? (
                results.map((o, i) => (
                  <Button type="button" variant="ghost" disabled={o.disabled}
                    key={o.value}
                    id={`${id}-${i}`}
                    role="option"
                    aria-selected={selected === o.value}
                    aria-disabled={o.disabled || undefined}
                    data-highlighted={activeIndex === i || undefined}
                    className="mf-menu-item mf-select-item"
                    onPointerMove={() => setIndex(i)}
                    onPointerDown={event=>event.preventDefault()}
                    onClick={()=>choose(o)}
                  >
                    <span className="mf-select-item-label">{o.label}</span>
                    {selected === o.value && (
                      <AnimatedIcon name="check" size={16} />
                    )}
                  </Button>
                ))
              ) : !custom ? (
                <p className="mf-options-empty" role="status">
                  {locale === "fa"
                    ? (query ? "نتیجه‌ای یافت نشد" : "گزینه‌ای در دسترس نیست")
                    : (query ? "No matching options" : "No options available")}
                </p>
              ) : null}
              {custom && <Button type="button" variant="ghost" id={`${id}-${results.length}`} role="option" aria-selected={false} data-highlighted={activeIndex === results.length || undefined} className="mf-menu-item mf-select-item"
                onPointerMove={() => setIndex(results.length)} onPointerDown={event=>event.preventDefault()} onClick={chooseCustom}>
                <span className="mf-select-item-label">{locale === "fa" ? `افزودن «${query.trim()}»` : `Add “${query.trim()}”`}</span><AnimatedIcon name="plus" size={16} />
              </Button>}
            </div>
        } />
      </>
    );
  },
);
export interface MultiSelectProps extends FieldAppearanceProps,MenuPlacementProps {
  floatingLabel?: boolean;
  chipColor?: ChipColor;
  chipOverflow?: "wrap" | "scroll";
  /** Maximum height in pixels for wrapped chips; unset or zero allows natural height. */
  chipMaxHeight?: number;
  label: string;
  options: ChoiceOption[];
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  disabled?: boolean;
  className?: string;
  placeholder?: string;
  name?: string;
  form?: string;
}
export const MultiSelect = forwardRef<HTMLButtonElement, MultiSelectProps>(
  function MultiSelect(rawProps, ref) {
    const { label, options, value, defaultValue = [], onValueChange, disabled, name, form, className, floatingLabel = true, fieldAppearance = "neutral", chipColor = "primary", chipOverflow = "scroll", chipMaxHeight, placeholder = "Select options",autoFlip,layer,menuAppearance } = useAppearanceProps({ ...rawProps, variant: "outline" });
    const [selected, set] = useControllable(value, defaultValue, onValueChange);
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    const results = options.filter(option => String(typeof option.label === "string" || typeof option.label === "number" ? option.label : option.value).toLocaleLowerCase().includes(query.toLocaleLowerCase()));
    const id = useId();
    const list = useRef<HTMLDivElement>(null);
    const anchor = useRef<HTMLDivElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const initial = useRef([...defaultValue]);
    useEffect(() => {
      const owner = trigger.current?.form;
      if (!owner) return;
      const reset = (event: Event) => queueMicrotask(() => { if (!event.defaultPrevented) { set([...initial.current]); setQuery(""); setOpen(false); } });
      owner.addEventListener("reset", reset);
      return () => owner.removeEventListener("reset", reset);
    }, [set]);
    const { locale, motion: mode, reducedMotion } = useMaterialFluid();
    const expressive = mode === "expressive" && !reducedMotion;
    const wrapLimit = chipOverflow === "wrap" && Number.isFinite(chipMaxHeight) && (chipMaxHeight ?? 0) > 0 ? Math.max(32, chipMaxHeight!) : undefined;
    const ChipList = chipOverflow === "scroll" || wrapLimit ? ScrollArea : "div";
    const chipDrag = useRef<{ x: number; scroll: number; moved: boolean } | null>(null);
    const suppressChipClick = useRef(false);
    const transition = expressive ? settledSpring({ type: "spring" as const, stiffness: 420, damping: 28, mass: .8 }) : { duration: 0 };
    return <FormField label={label} htmlFor={id} fieldAppearance={fieldAppearance} className={cx("mf-choice-field", floatingLabel && "mf-input-floating-choice", className)} data-field-has-value={selected.length > 0 || open || undefined}>
      <div ref={anchor}>
          <AutoHeight className="mf-select-trigger mf-multi-select-trigger" data-disabled={disabled || undefined}
            onClick={event => { if (!disabled && !(event.target as Element).closest("button")) setOpen(current => !current); }}>
            <div className="mf-multi-select-content">
              <ChipList className="mf-multi-chips" data-overflow={chipOverflow} style={wrapLimit ? { maxHeight: wrapLimit } : undefined} {...(chipOverflow === "scroll" ? { orientation: "horizontal" as const, overlayScrollbar: true } : wrapLimit ? { orientation: "vertical" as const } : {})} role="list" aria-label={label}
                onPointerDown={event => { if (chipOverflow !== "scroll" || event.pointerType !== "mouse" || event.button !== 0) return; chipDrag.current = { x: event.clientX, scroll: event.currentTarget.scrollLeft, moved: false }; }}
                onPointerMove={event => { const drag = chipDrag.current; if (!drag || !(event.buttons & 1)) return; const delta = event.clientX - drag.x; if (Math.abs(delta) > 4) { drag.moved = true; event.currentTarget.dataset.dragging = ""; event.currentTarget.scrollLeft = drag.scroll - delta; } }}
                onPointerUp={event => { suppressChipClick.current = !!chipDrag.current?.moved; chipDrag.current = null; delete event.currentTarget.dataset.dragging; }}
                onPointerLeave={event => { if (chipDrag.current?.moved) suppressChipClick.current = true; chipDrag.current = null; delete event.currentTarget.dataset.dragging; }}
                onClickCapture={event => { if (suppressChipClick.current) { event.preventDefault(); event.stopPropagation(); suppressChipClick.current = false; } }}>
                <AnimatePresence initial={false} mode="popLayout">
                  {selected.length ? options.filter(option => selected.includes(option.value)).map(option => <motion.span role="listitem" key={option.value} layout={expressive ? "position" : false} className="mf-multi-chip-wrap"
                    initial={expressive ? { opacity: 0, scale: .8 } : false} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: .8 }} transition={transition}>
                    <Chip type="assist" color={chipColor} label={typeof option.label === "string" || typeof option.label === "number" ? String(option.label) : option.value} value={option.value} disabled={disabled || option.disabled}
                      ariaLabel={`${locale === "fa" ? "حذف" : "Remove"} ${typeof option.label === "string" || typeof option.label === "number" ? option.label : option.value}`}
                      onClick={() => { set(selected.filter(value => value !== option.value)); trigger.current?.focus(); }}>{option.label}</Chip>

                  </motion.span>) : <motion.span key="placeholder" className="mf-multi-placeholder">{placeholder}</motion.span>}
                </AnimatePresence>
              </ChipList>
              <IconButton ref={node => { trigger.current = node; setRef(ref, node); }} id={id} form={form} onClick={()=>setOpen(current=>!current)} label={`${label}: ${locale === "fa" ? "انتخاب گزینه‌ها" : "Choose options"}`} variant="ghost" size="sm" disabled={disabled} aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? `${id}-list` : undefined}><AnimatedIcon name="chevron-down" size={28} /></IconButton>
            </div>
          </AutoHeight>
        </div>
        {name && selected.map(item => <input key={item} type="hidden" name={name} form={form} value={item} disabled={disabled} />)}
        <Menu autoFlip={autoFlip} layer={layer} menuAppearance={menuAppearance} open={open} onOpenChange={next=>{setOpen(next);if(!next)setQuery("");}} manualOpen listbox focusFirst anchor={trigger.current} positionTarget={anchor.current} label={label} className={className} width="var(--radix-popper-anchor-width)" content={<>
<Search behavior="filter" size="sm" className="mf-multi-search" ariaLabel={locale === "fa" ? "جستجوی گزینه‌ها" : "Search options"} placeholder={locale === "fa" ? "جستجو…" : "Search…"} value={query} disabled={disabled}
              onValueChange={setQuery}
              onKeyDown={event => { if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); const options = list.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)"); if (options?.length) options[event.key === "ArrowDown" ? 0 : options.length - 1].focus(); } }} />
            <div ref={list} id={`${id}-list`} className="mf-options-list mf-multiselect-content" role="listbox" aria-multiselectable="true" aria-label={label} onKeyDown={event => {
              if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
              event.preventDefault();
              const buttons = Array.from(list.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? []);
              const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
              buttons[event.key === "Home" ? 0 : event.key === "End" ? buttons.length - 1 : (index + (event.key === "ArrowDown" ? 1 : -1) + buttons.length) % buttons.length]?.focus();
            }}>
              {results.map(option => <Button variant="ghost" key={option.value} type="button" role="option" aria-selected={selected.includes(option.value)} disabled={disabled || option.disabled} className="mf-menu-item mf-select-item"
                onClick={() => set(selected.includes(option.value) ? selected.filter(value => value !== option.value) : [...selected, option.value])}>
                <span className="mf-select-item-label">{option.label}</span>
              </Button>)}
              {!results.length && <p className="mf-options-empty" role="status">{locale === "fa" ? (query ? "نتیجه‌ای یافت نشد" : "گزینه‌ای در دسترس نیست") : (query ? "No matching options" : "No options available")}</p>}
            </div>
        </>} />
    </FormField>;
  },
);
export interface OTPInputProps
  extends
    Omit<HTMLAttributes<HTMLDivElement>, "onChange" | "defaultValue">,
    FieldAppearanceProps {
  label: string;
  hint?: ReactNode;
  error?: ReactNode;
  length?: number;
  success?: boolean;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  disabled?: boolean;
  name?: string;
  form?: string;
  required?: boolean;
}
export const OTPInput = forwardRef<HTMLDivElement, OTPInputProps>(
  function OTPInput(rawProps, ref) {
    const {
      label,
      length = 6,
      success,
      hint,
      error,
      value,
      defaultValue = "",
      onValueChange,
      disabled,
      name,
      form,
      required,
      className,
      fieldAppearance = "neutral",
      ...props
    } = useAppearanceProps(useSizePolicy("otp-input", { ...rawProps, variant: "outline" }));

    const [code, set] = useControllable(value, defaultValue, onValueChange);
    const helpId = useId();
    const inputs = useRef<(HTMLInputElement | null)[]>([]);
    useEffect(() => {
      const owner = inputs.current[0]?.form;
      if (!owner) return;
      const reset = (event: Event) => queueMicrotask(() => { if (!event.defaultPrevented) set(defaultValue); });
      owner.addEventListener("reset", reset);
      return () => owner.removeEventListener("reset", reset);
    }, [defaultValue, set]);
    const { motion: mode, reducedMotion } = useMaterialFluid();
    const animated = mode === "expressive" && !reducedMotion;
    const [selectionIndex, setSelectionIndex] = useState<number | null>(null);
    const enter = (i: number, digit: string) => {
      const next = code.split("");
      next[i] = digit;
      set(next.join("").slice(0, length));
      setSelectionIndex(null);
      const following = inputs.current[i + 1];
      following?.focus();
      following?.select();
    };
    return (
      <FormField label={label} hint={hint} error={error} descriptionId={helpId} fieldAppearance={fieldAppearance} className={cx("mf-otp-field", className)}>
        <div
          {...props}
          ref={ref}
          role="group"
          aria-label={label}
          className={cx("mf-otp", className)}
          data-success={success && !error || undefined}
          dir="ltr"
        >
          {name && <input type="hidden" name={name} form={form} value={code} disabled={disabled} />}
          {Array.from({ length }, (_, i) => (
            <span className="mf-otp-slot" key={i} data-animated-digit={animated && !!code[i] || undefined} data-native-selection={selectionIndex === i || undefined}>
            <input
              ref={(element) => {
                inputs.current[i] = element;
              }}
              aria-label={`${label} ${i + 1}`}
              aria-invalid={!!error || undefined}
              aria-describedby={hint || error ? helpId : undefined}
              className="mf-input"
              form={form}
              required={required}
              value={code[i] ?? ""}
              disabled={disabled}
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete={i === 0 ? "one-time-code" : "off"}
              maxLength={1}
              onFocus={event => { event.target.select(); setSelectionIndex(code[i] ? i : null); }}
              onBlur={() => setSelectionIndex(current => current === i ? null : current)}
              onSelect={event => setSelectionIndex(event.currentTarget.selectionStart !== event.currentTarget.selectionEnd ? i : null)}
              onChange={(e) => {
                const digit = latinDigits(e.target.value).replace(/\D/g, "").slice(-1);
                if (digit) enter(i, digit);
                else { const next = code.split(""); next[i] = ""; set(next.join("").slice(0, length)); setSelectionIndex(null); }
              }}
              onPaste={(e) => {
                e.preventDefault();
                const digits = latinDigits(e.clipboardData
                  .getData("text"))
                  .replace(/\D/g, "")
                  .slice(0, length - i);
                const next =
                  code.slice(0, i) + digits + code.slice(i + digits.length);
                set(next.slice(0, length));
                inputs.current[
                  Math.min(i + digits.length, length - 1)
                ]?.focus();
              }}
              onKeyDown={(e) => {
                const digit = latinDigits(e.key);
                if (/^[0-9]$/.test(digit) && !e.ctrlKey && !e.metaKey && !e.altKey && !e.nativeEvent.isComposing) { e.preventDefault(); enter(i, digit); return; }
                if (e.key === "Backspace" && !code[i])
                  inputs.current[i - 1]?.focus();
                if (e.key === "ArrowLeft") inputs.current[i - 1]?.focus();
                if (e.key === "ArrowRight") inputs.current[i + 1]?.focus();
              }}
            />
            {animated && <span className="mf-otp-reel" aria-hidden="true"><AnimatePresence initial={false}>
              {code[i] && <motion.span key={code[i]} initial={{ y: "-100%" }} animate={{ y: "0%" }} exit={{ y: "100%" }} transition={{ duration: .18, ease: [.2, .65, .3, 1] }}>{code[i]}</motion.span>}
            </AnimatePresence></span>}
            </span>
          ))}
        </div>
      </FormField>
    );
  },
);
export interface FileUploadOptions {
  signal: AbortSignal;
  /** Report the actual upload percentage, from 0 to 100. */
  onProgress: (percentage: number) => void;
}
export type FileInputProps = Omit<TextFieldProps, "value" | "defaultValue" | "leading" | "trailing" | "valueOverlay" | "valueOverlayActive" | "controlRef" | "size" | "variant"> & {
  size?: "sm" | "md" | "lg";
  variant?: "normal" | "compact";
  /** Maximum size of each file in bytes. */
  maxFileSize?: number;
  /** Upload selected files. Resolve on success; reject on failure. Omit for native selection only. */
  onUpload?: (file: File, options: FileUploadOptions) => Promise<void>;
  /** Maximum selected files in multiple mode. Defaults to 5; single mode always allows 1. */
  maxFiles?: number;
};
type FileUploadState = { status: "uploading" | "completed" | "error"; progress?: number };
export const FileInput = forwardRef<HTMLInputElement, FileInputProps>(
  function FileInput(rawProps, ref) {
    const { variant = "normal", maxFileSize, floatingLabel: _floatingLabel, ...appearanceProps } = rawProps;
    const { label, hint, error, className, id: givenId, size: fieldSize = "md", showCount: _showCount, onUpload, maxFiles = 5, ...props } = useAppearanceProps({ ...useSizePolicy("file-input", appearanceProps), variant: "outline" }, { preserveSize: true });
    const generatedId = useId();
    const id = givenId ?? generatedId;
    const fileLimit = props.multiple ? Number.isFinite(maxFiles) ? Math.max(1, Math.floor(maxFiles)) : 5 : 1;
    const description = `${id}-limits${hint || error ? ` ${id}-help` : ""}`;
    const input = useRef<HTMLInputElement | null>(null);
    const depth = useRef(0);
    const replacing = useRef(false);
    const timeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const [files, setFiles] = useState<File[]>([]);
    const jobs = useRef(new Map<File, AbortController>());
    const [uploads, setUploads] = useState(new Map<File, FileUploadState>());
    const [retry, setRetry] = useState(0);
    useEffect(() => {
      for (const [file, controller] of jobs.current) {
        if (!files.includes(file)) { controller.abort(); jobs.current.delete(file); }
      }
      setUploads(current => new Map([...current].filter(([file]) => files.includes(file))));
      if (!onUpload) return;
      for (const file of files) {
        if (jobs.current.has(file)) continue;
        const controller = new AbortController();
        jobs.current.set(file, controller);
        const update = (state: FileUploadState) => {
          if (controller.signal.aborted || jobs.current.get(file) !== controller) return;
          setUploads(current => new Map(current).set(file, state));
        };
        let settled = false;
        update({ status: "uploading" });
        Promise.resolve().then(() => {
          if (controller.signal.aborted) return;
          return onUpload(file, { signal: controller.signal, onProgress: value => {
            if (!settled && Number.isFinite(value)) update({ status: "uploading", progress: Math.min(100, Math.max(0, value)) });
          } });
        }).then(() => { settled = true; update({ status: "completed", progress: 100 }); }, () => { settled = true; update({ status: "error" }); });
      }
    }, [files, onUpload, retry]);
    useEffect(() => {
      const controllers = jobs.current;
      return () => { controllers.forEach(controller => controller.abort()); controllers.clear(); };
    }, []);
    const [drop, setDrop] = useState<"idle" | "active" | "accepted">("idle");
    const [dropError, setDropError] = useState<string | undefined>();
    const { locale, motion: mode, reducedMotion } = useMaterialFluid();
    const expressive = mode === "expressive" && !reducedMotion;
    const t = (en: string, fa: string) => locale === "fa" ? fa : en;
    const actionLabel = files.length ? props.multiple ? t("Add files", "افزودن فایل") : t("Replace file", "جایگزینی فایل") : props.multiple ? t("Choose files", "انتخاب فایل‌ها") : t("Choose file", "انتخاب فایل");
    useEffect(() => () => clearTimeout(timeout.current), []);
    useEffect(() => {
      const form = input.current?.form;
      if (!form) return;
      const reset = (event: Event) => queueMicrotask(() => {
        if (event.defaultPrevented || !input.current) return;
        clearTimeout(timeout.current); depth.current = 0;
        jobs.current.forEach(controller => controller.abort()); jobs.current.clear(); setUploads(new Map());
        setFiles([]); setDrop("idle"); setDropError(undefined);
      });
      form.addEventListener("reset", reset);
      return () => form.removeEventListener("reset", reset);
    }, []);
    const accepts = (file: File) => !props.accept || props.accept.split(",").some(rule => {
      const type = rule.trim().toLowerCase();
      return type.startsWith(".") ? file.name.toLowerCase().endsWith(type) : type.endsWith("/*") ? file.type.startsWith(type.slice(0, -1)) : file.type === type;
    });
    const nativeFiles = (next: File[]) => {
      if (!input.current) return;
      const transfer = new DataTransfer();
      next.forEach(file => transfer.items.add(file));
      input.current.files = transfer.files;
    };
    const mergeFiles = (incoming: File[]) => props.multiple
      ? [...files, ...incoming].filter((file, index, all) => all.findIndex(other => other.name === file.name && other.size === file.size && other.lastModified === file.lastModified) === index)
      : incoming.slice(0, 1);
    const limitMessage = t(`Choose up to ${fileLimit} ${fileLimit === 1 ? "file" : "files"}.`, `حداکثر ${localizeDigits(String(fileLimit), locale)} فایل انتخاب کنید.`);
    const sizeLimit = typeof maxFileSize === "number" && Number.isFinite(maxFileSize) && maxFileSize > 0 ? maxFileSize : undefined;
    const sizeMessage = t(`Each file must be at most ${sizeLimit ? Number((sizeLimit / 1048576).toFixed(2)) : 0} MB.`, `حجم هر فایل باید حداکثر ${localizeDigits(String(sizeLimit ? Number((sizeLimit / 1048576).toFixed(2)) : 0), locale)} مگابایت باشد.`);
    const replace = (next: File[]) => {
      nativeFiles(next);
      replacing.current = true;
      input.current?.dispatchEvent(new Event("change", { bubbles: true }));
      replacing.current = false;
    };
    return <div className="mf-file-drop" data-variant={variant} data-drop-state={drop}
      onDragEnter={event => { if (!props.disabled && event.dataTransfer.types.includes("Files")) { event.preventDefault(); depth.current++; setDrop("active"); } }}
      onDragOver={event => { if (event.dataTransfer.types.includes("Files")) { event.preventDefault(); event.dataTransfer.dropEffect = props.disabled ? "none" : "copy"; } }}
      onDragLeave={() => { depth.current = Math.max(0, depth.current - 1); if (!depth.current) setDrop("idle"); }}
      onDrop={event => {
        event.preventDefault(); depth.current = 0;
        if (props.disabled) return;
        const accepted = Array.from(event.dataTransfer.files).filter(accepts);
        if (!accepted.length) { setDrop("idle"); setDropError(t("Choose a supported file type.", "نوع فایل مجاز نیست.")); return; }
        const incoming = accepted.slice(0, props.multiple ? accepted.length : 1);
        if (sizeLimit && incoming.some(file => file.size > sizeLimit)) { setDrop("idle"); setDropError(sizeMessage); return; }
        const next = mergeFiles(incoming);
        if (next.length > fileLimit) { setDrop("idle"); setDropError(limitMessage); return; }
        replace(next);
        setDropError(undefined); setDrop("accepted"); clearTimeout(timeout.current);
        timeout.current = setTimeout(() => setDrop("idle"), 420);
      }}>
      <FormField label={label} htmlFor={id} hint={hint} error={error || dropError} descriptionId={`${id}-help`} required={props.required} className={cx(`mf-scale--${fieldSize}`, className)} data-field-has-value={files.length > 0 || undefined}>
        <input {...props} type="file" id={id} ref={node => { input.current = node; setRef(ref, node); }} className="mf-sr mf-file-native" tabIndex={-1}
          aria-invalid={!!(error || dropError) || undefined} aria-describedby={`${description}${dropError && !hint && !error ? ` ${id}-help` : ""}`}
          onChange={event => {
            let next = Array.from(event.currentTarget.files ?? []);
            if (!replacing.current) {
              if (sizeLimit && next.some(file => file.size > sizeLimit)) { nativeFiles(files); setDropError(sizeMessage); return; }
              next = mergeFiles(next);
              if (next.length > fileLimit) { nativeFiles(files); setDropError(limitMessage); return; }
              if (props.multiple) nativeFiles(next);
            }
            setFiles(next); setDropError(undefined); props.onChange?.(event);
          }} />
        <button type="button" className="mf-input-wrap mf-file-surface" disabled={props.disabled}
          aria-label={`${label}: ${actionLabel}`} aria-describedby={`${description}${dropError && !hint && !error ? ` ${id}-help` : ""}`}
          aria-invalid={!!(error || dropError) || undefined} onClick={() => input.current?.click()}>
          <span className="mf-file-upload-icon" aria-hidden="true"><AnimatedIcon name="arrow_upward" size={fieldSize === "sm" ? 22 : fieldSize === "lg" ? 36 : 30} /></span>
          <span className="mf-file-copy">
            <span className="mf-file-prompt">{drop === "active" ? t("Drop your files here", "فایل‌ها را اینجا رها کنید") : variant === "compact" ? props.multiple ? t("Choose or drop files", "انتخاب یا رهاسازی فایل‌ها") : t("Choose or drop a file", "انتخاب یا رهاسازی فایل") : t("Choose a file or drag & drop it here", "فایل را انتخاب کنید یا اینجا بکشید و رها کنید")}</span>
            <span className="mf-file-meta"><span className="mf-file-types">{props.accept ? localizeDigits(props.accept.split(",").map(type => type.trim()).join(" · "), locale) : t("All file types supported", "همهٔ انواع فایل پذیرفته می‌شوند")}</span>
            <span className="mf-file-limit" id={`${id}-limits`}>{localizeDigits(files.length ? t(`${files.length} / ${fileLimit} files selected`, `${files.length} از ${fileLimit} فایل انتخاب شده`) : t(`Up to ${fileLimit} ${fileLimit === 1 ? "file" : "files"}`, `حداکثر ${fileLimit} فایل`), locale)}{sizeLimit ? ` · ${sizeMessage}` : ""}</span></span>
          </span>
          <span className="mf-file-browse">{actionLabel}</span>
        </button>
        <div className="mf-file-list" role="list" aria-label={t("Selected files", "فایل‌های انتخاب‌شده")}>
          <AnimatePresence initial={false}>
            {files.map(file => {
              const upload = uploads.get(file);
              const status = upload?.status;
              const size = file.size < 1024 ? `${file.size} B` : file.size < 1048576 ? `${(file.size / 1024).toFixed(1)} KB` : `${(file.size / 1048576).toFixed(1)} MB`;
              return <motion.div role="listitem" key={`${file.name}-${file.size}-${file.lastModified}`} className="mf-file-row" data-status={status ?? "ready"}
                initial={expressive ? { opacity: 0, height: 0 } : false} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                transition={expressive ? settledSpring({ type: "spring", stiffness: 340, damping: 30 }) : { duration: 0 }}>
                <div className="mf-file-row-content">
                  {variant === "compact" && <SourceTooltip text={file.name} position="top"><span className="mf-file-compact-name" tabIndex={0} dir="auto">{file.name.replace(/\.[^.]+$/, "") || file.name}</span></SourceTooltip>}
                  <span className="mf-file-kind">{variant === "compact" && upload && status !== "error" && <Progress variant="circular" shape="wavy" size={60} thickness={4} className="mf-file-circular" label={`${t("Upload", "بارگذاری")} ${file.name}`} value={upload.progress} indeterminate={status === "uploading" && upload.progress === undefined} />}
                    <span className="mf-file-extension" aria-label={status === "error" && variant === "compact" ? t("Upload failed", "بارگذاری ناموفق بود") : undefined}>{status === "error" && variant === "compact" ? "!" : file.name.includes(".") ? file.name.split(".").pop()!.slice(0, 5).toUpperCase() : "FILE"}</span></span>
                  <div className="mf-file-details">
                    <span className="mf-file-name" title={file.name} dir="auto">{file.name}</span>
                    <span className="mf-file-status"><bdi>{localizeDigits(size, locale)}</bdi><span className="mf-file-state" aria-live="polite">{status === "uploading" ? t("Uploading…", "در حال بارگذاری…") : status === "completed" ? t("Uploaded", "بارگذاری شد") : status === "error" ? t("Upload failed. Try again.", "بارگذاری ناموفق بود. دوباره تلاش کنید.") : t("Ready", "آماده")}</span>{status === "uploading" && upload?.progress !== undefined && <bdi className="mf-file-percent">{localizeDigits(`${Math.round(upload.progress)}%`, locale)}</bdi>}</span>
                  </div>
                  <div className="mf-file-actions">
                  {status === "error" && <IconButton label={`${t("Retry", "تلاش مجدد")} ${file.name}`} size="sm" variant="ghost" disabled={props.disabled} onClick={() => { jobs.current.delete(file); setRetry(value => value + 1); }}><AnimatedIcon name="undo" /></IconButton>}
                  <IconButton label={`${t("Remove", "حذف")} ${file.name}`} size="sm" variant="ghost" disabled={props.disabled} onClick={() => {
                    jobs.current.get(file)?.abort(); jobs.current.delete(file);
                    replace(files.filter(item => item !== file));
                  }}><AnimatedIcon name={status === "completed" ? "delete" : "close"} /></IconButton>
                  </div>
                  {variant === "compact" && status === "uploading" && upload?.progress !== undefined && <span className="mf-file-compact-percent">{localizeDigits(`${Math.round(upload.progress)}%`,locale)}</span>}
                  {variant !== "compact" && upload && <Progress variant="linear" shape="wavy" className="mf-file-progress" label={`${t("Upload", "بارگذاری")} ${file.name}`} value={upload.progress === undefined && status === "error" ? 0 : upload.progress} indeterminate={status === "uploading" && upload.progress === undefined} />}
                </div>
              </motion.div>;
            })}
          </AnimatePresence>
        </div>
      </FormField>
    </div>;
  },
);
