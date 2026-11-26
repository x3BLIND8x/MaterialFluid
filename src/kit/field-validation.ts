import { parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js/max";
import { latinDigits } from "./numerals";
export type { CountryCode } from "libphonenumber-js";
export function fieldValidationMessage(input: HTMLInputElement, country: CountryCode, fa: boolean) {
  input.setCustomValidity("");
  if (!input.value || input.disabled || input.readOnly) return "";
  let valid = true;
  if (input.type === "tel") valid = !!parsePhoneNumberFromString(latinDigits(input.value), country)?.isValid();
  else if (input.type === "url") { try { const url = new URL(input.value); valid = ["http:", "https:"].includes(url.protocol) && !!url.hostname; } catch { valid = false; } }
  else if (input.type === "email") valid = !input.validity.typeMismatch;
  const message = valid ? "" : input.type === "tel" ? fa ? "شماره تلفن معتبر برای کشور انتخاب‌شده وارد کنید." : "Enter a valid phone number for the selected country." : input.type === "email" ? fa ? "نشانی ایمیل معتبر وارد کنید." : "Enter a valid email address." : fa ? "نشانی وب معتبر با http:// یا https:// وارد کنید." : "Enter a valid website address beginning with http:// or https://.";
  input.setCustomValidity(message); return message;
}
