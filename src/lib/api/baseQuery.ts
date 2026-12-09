import { fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { API_BASE_URL, API_TIMEOUT_MS } from "./config";
import { apiHeaders } from "./headers";

/**
 * Shared browser-to-Java transport. Future endpoint modules reuse this layer.
 * The shared header policy reads the current browser token on every request.
 */
export const baseQuery = fetchBaseQuery({
  baseUrl: API_BASE_URL || "/",
  timeout: API_TIMEOUT_MS,
  credentials: "include",
  prepareHeaders: apiHeaders,
});
