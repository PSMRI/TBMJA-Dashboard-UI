import type { FetchBaseQueryError } from "@reduxjs/toolkit/query";

/** Shared presentation of API errors. Keep response bodies/PII out of the UI. */
export function apiErrorMessage(error: FetchBaseQueryError | { message?: string } | undefined): string {
  if (!error) return "The API request failed. Please try again.";
  if (!("status" in error)) return error.message ?? "The API request failed. Please try again.";

  switch (error.status) {
    case 401: return "The API requires authentication. Please sign in and try again.";
    case 403: return "The API denied access to the requested resource.";
    case 404: return "The API endpoint was not found. Check the configured server and path.";
    case "FETCH_ERROR": return "Could not reach the API. Check the server address, connection and CORS settings.";
    case "TIMEOUT_ERROR": return "The API took too long to respond. Please try again.";
    case "PARSING_ERROR": return "The API returned a response in an unexpected format.";
    case "CUSTOM_ERROR": return error.error;
    default: return `The API returned HTTP ${error.status}. Please try again.`;
  }
}
