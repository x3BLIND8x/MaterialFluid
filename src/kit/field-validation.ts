import { parsePhoneNumberFromString, validatePhoneNumberLength, type CountryCode } from "libphonenumber-js/max";
import { latinDigits } from "./numerals";
export type { CountryCode } from "libphonenumber-js";
export function fieldValidationMessage(input: HTMLInputElement, country: CountryCode, fa: boolean) {
  input.setCustomValidity("");
  if (!input.value || input.disabled || input.readOnly) return "";
  let valid = true;
  if (input.type === "tel") { const phone = latinDigits(input.value); valid = !validatePhoneNumberLength(phone, country) && !!parsePhoneNumberFromString(phone, country)?.isValid(); }
  else if (input.type === "url" || input.dataset.domainField) { try { const raw = input.value; const url = new URL(`https://${raw}`); valid = raw.toLowerCase() === url.hostname && !raw.toLowerCase().startsWith("www.") && url.hostname.includes(".") && !/\s/.test(raw); } catch { valid = false; } }
  else if (input.type === "email" || input.dataset.emailGuide) valid = input.dataset.emailGuide ? /^[^@\s]+@[^@\s]+$/.test(input.value) : !input.validity.typeMismatch;
  const message = valid ? "" : input.type === "tel" ? fa ? "شماره تلفن معتبر برای کشور انتخاب‌شده وارد کنید." : "Enter a valid phone number for the selected country." : (input.type === "email" || input.dataset.emailGuide) ? fa ? "نشانی ایمیل معتبر وارد کنید." : "Enter a valid email address." : fa ? "دامنه معتبر مانند example.com وارد کنید." : "Enter a valid domain such as example.com.";
  input.setCustomValidity(message); return message;
}
