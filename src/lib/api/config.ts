/** Public configuration only. These values are included in the browser build. */
export const API_BASE_URL = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/+$/, "");

export const API_TIMEOUT_MS = 15_000;

export const SKIP_NGROK_WARNING = process.env.NEXT_PUBLIC_NGROK_SKIP_WARNING === "true";
