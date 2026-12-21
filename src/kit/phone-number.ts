import { Metadata } from "libphonenumber-js/core";
import metadata from "libphonenumber-js/max/metadata";
import { AsYouType, getCountryCallingCode, parsePhoneNumberFromString, validatePhoneNumberLength, type CountryCode } from "libphonenumber-js/max";
import { latinDigits } from "./numerals";

const lengths = new Map<CountryCode, readonly number[]>();
export function phoneNumberLengths(country: CountryCode): readonly number[] {
  const cached = lengths.get(country);
  if (cached) return cached;
  const plan = new Metadata(metadata);
  plan.selectNumberingPlan(country);
  const result = plan.numberingPlan?.possibleLengths() ?? [];
  lengths.set(country, result);
  return result;
}
/** Display and emit only national digits; the calling code lives in the country control. */
export function nationalPhoneValue(value: unknown, country: CountryCode) {
  const text = latinDigits(String(value ?? "")), digits = text.replace(/\D/g, "");
  if (!digits) return "";
  const parsed = parsePhoneNumberFromString(text, country);
  if (parsed) return String(parsed.nationalNumber);
  // Even an unfinished international paste must not duplicate the selected calling code.
  if (text.startsWith("+")) {
    const plan = metadata.country_calling_codes;
    const prefix = Object.keys(plan).find(code => digits.startsWith(code));
    if (prefix) return digits.slice(prefix.length);
  }
  return digits;
}

export function formatNationalPhone(value: unknown, country: CountryCode) {
  const digits = nationalPhoneValue(value, country);
  if (!digits) return "";
  const prefix = `+${getCountryCallingCode(country)}`;
  return new AsYouType(country).input(`${prefix}${digits}`).slice(prefix.length).trim();
}

export function verifyNationalPhone(value: string, country: CountryCode): "TOO_SHORT" | "TOO_LONG" | "INVALID" | undefined {
  const digits = latinDigits(value).replace(/\D/g, "");
  if (!digits) return "TOO_SHORT";
  const possible = phoneNumberLengths(country);
  if (digits.length > possible[possible.length - 1]) return "TOO_LONG";
  if (digits.length < possible[0]) return "TOO_SHORT";
  const international = `+${getCountryCallingCode(country)}${digits}`;
  const lengthError = validatePhoneNumberLength(international);
  if (lengthError === "TOO_SHORT" || lengthError === "TOO_LONG") return lengthError;
  const parsed = parsePhoneNumberFromString(international);
  return !lengthError && parsed?.country === country && parsed.isValid() ? undefined : "INVALID";
}

/** Format an ordinary phone field while preserving an entered international prefix. */
export function formatPhone(value: unknown, country: CountryCode) {
  const text = latinDigits(String(value ?? ""));
  const normalized = (text.trimStart().startsWith("+") ? "+" : "") + text.replace(/\D/g, "");
  return normalized ? new AsYouType(country).input(normalized) : "";
}
