import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { fetchCascadeData } from "@/lib/api/cascadeApi";
import type { CascadeData } from "@/types/cascade";
import type { Filters } from "@/types/filters";
import type { Scope } from "@/types/session";

interface CascadeState {
  data: CascadeData | null;
  status: "idle" | "loading" | "succeeded" | "failed";
  error: string | null;
  /** Newest in-flight request; older responses are ignored. */
  requestId: string | null;
}

const initialState: CascadeState = { data: null, status: "idle", error: null, requestId: null };

export const loadCascade = createAsyncThunk(
  "cascade/load",
  ({ filters, scope }: { filters: Filters; scope: Scope }) => fetchCascadeData(filters, scope)
);

const cascadeSlice = createSlice({
  name: "cascade",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(loadCascade.pending, (state, action) => {
        state.status = "loading";
        state.error = null;
        state.requestId = action.meta.requestId;
      })
      .addCase(loadCascade.fulfilled, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.status = "succeeded";
        state.data = action.payload;
      })
      .addCase(loadCascade.rejected, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.status = "failed";
        state.error = action.error.message ?? "Failed to load cascade data";
      });
  },
});

export default cascadeSlice.reducer;
