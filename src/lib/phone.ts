/** Phone numbers need at least 7 digits (a Guyana local number); spaces, dashes and +592 are allowed. */
export const PHONE_MIN_DIGITS = 7;

/** The error for a phone field, or undefined when it is valid. Empty and too short get different messages. */
export function phoneError(value: string): string | undefined {
  if (!value.trim()) return "Enter a phone number";
  if (value.replace(/\D/g, "").length < PHONE_MIN_DIGITS) return "Enter a 7-digit Guyana number, for example 600 1234";
  return undefined;
}
