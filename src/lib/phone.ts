/** Phone numbers need at least 7 digits (a Guyana local number); spaces, dashes and +592 are allowed. */
export const PHONE_MIN_DIGITS = 7;

/** The error for a phone field, or undefined when it is valid. Empty and too short get different messages. */
export function phoneError(value: string): string | undefined {
  if (!value.trim()) return "Enter a phone number";
  if (value.replace(/\D/g, "").length < PHONE_MIN_DIGITS) return "Enter a 7-digit Guyana number, for example 600 1234";
  return undefined;
}

/**
 * tel: link for a number as it is written on the site. Short codes (911, 914)
 * stay as they are; 7-digit local numbers get Guyana's +592. A written range
 * such as "225-2125-7" (225-2125 to 225-2127) dials its first number.
 */
export function telHref(display: string): string {
  const trimmed = display.trim();
  const range = /^(\d{3})-(\d{4})-\d$/.exec(trimmed);
  let digits = range ? `${range[1]}${range[2]}` : trimmed.replace(/\D/g, "");
  if (digits.length <= 4) return `tel:${digits}`;
  if (digits.startsWith("592") && digits.length === 10) digits = digits.slice(3);
  return `tel:+592${digits}`;
}

/** WhatsApp chat link for a number as written (e.g. "+592 640-1011"). */
export function whatsAppHref(display: string): string {
  const digits = display.replace(/\D/g, "");
  return `https://wa.me/${digits.startsWith("592") ? digits : `592${digits}`}`;
}
