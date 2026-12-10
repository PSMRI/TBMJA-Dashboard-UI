export type StatusTone = "neutral" | "warn" | "bad" | "ok";

/**
 * Colour of a case-status pill, decided from the API's own wording. Order matters:
 * "not on treatment" must be read before "on treatment". Anything unfamiliar stays neutral.
 */
export function statusTone(status: string): StatusTone {
  const text = status.toLowerCase();
  if (/not on treatment|confirmed|clinically diagnosed/.test(text)) return "bad";
  if (/overdue|pending|not collected|presumptive|suggestive/.test(text) && !/not suggestive/.test(text)) return "warn";
  if (/^on treatment|^normal/.test(text)) return "ok";
  return "neutral";
}
