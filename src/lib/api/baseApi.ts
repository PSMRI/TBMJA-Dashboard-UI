import { createApi } from "@reduxjs/toolkit/query/react";
import { baseQuery } from "./baseQuery";

/** One cache and transport for programme endpoints; features inject endpoints. */
export const baseApi = createApi({
  reducerPath: "programmeApi",
  baseQuery,
  keepUnusedDataFor: 60,
  refetchOnReconnect: true,
  endpoints: () => ({}),
});
