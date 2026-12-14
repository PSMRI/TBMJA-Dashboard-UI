import { fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { USE_API_AUTH } from "@/lib/programme/config";
import { API_BASE_URL, API_TIMEOUT_MS } from "./config";
import { notifyUnauthorized } from "./authToken";
import { apiHeaders } from "./headers";

const request = fetchBaseQuery({
  baseUrl: API_BASE_URL || "/",
  timeout: API_TIMEOUT_MS,
  credentials: "include",
  prepareHeaders: apiHeaders,
});

/**
 * Shared browser-to-Java transport. Future endpoint modules reuse this layer.
 * The shared header policy reads the current browser token on every request.
 * With real sign-in, a 401 means the token is no longer accepted, so the app signs the user out.
 */
export const baseQuery: typeof request = async (args, api, extraOptions) => {
  const result = await request(args, api, extraOptions);
  if (USE_API_AUTH && result.error?.status === 401) notifyUnauthorized();
  return result;
};
