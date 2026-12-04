import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { fetchVillagesData } from "@/lib/api/villagesApi";
import type { VillagesData } from "@/types/villages";
import type { Filters } from "@/types/filters";
import type { Scope } from "@/types/session";

interface VillagesState {
  data: VillagesData | null;
  status: "idle" | "loading" | "succeeded" | "failed";
  error: string | null;
  /** Newest in-flight request; older responses are ignored. */
  requestId: string | null;
}

const initialState: VillagesState = { data: null, status: "idle", error: null, requestId: null };

export const loadVillages = createAsyncThunk(
  "villages/load",
  ({ filters, scope }: { filters: Filters; scope: Scope }) => fetchVillagesData(filters, scope)
);

const villagesSlice = createSlice({
  name: "villages",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(loadVillages.pending, (state, action) => {
        state.status = "loading";
        state.error = null;
        state.requestId = action.meta.requestId;
      })
      .addCase(loadVillages.fulfilled, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.status = "succeeded";
        state.data = action.payload;
      })
      .addCase(loadVillages.rejected, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.status = "failed";
        state.error = action.error.message ?? "Failed to load villages";
      });
  },
});

export default villagesSlice.reducer;
