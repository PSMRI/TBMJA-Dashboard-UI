import { getApiToken } from "./authToken";
import { SKIP_NGROK_WARNING } from "./config";

/** One header policy for RTK Query and legacy Java requests, including CSV. */
export function apiHeaders(initial?: HeadersInit): Headers {
  const headers = new Headers(initial);
  if (!headers.has("Accept")) headers.set("Accept", "application/json");
  if (SKIP_NGROK_WARNING) headers.set("ngrok-skip-browser-warning", "true");
  const token = getApiToken();
  if (token) headers.set("jwtToken", token);
  else headers.delete("jwtToken");
  return headers;
}
