import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { fetchFcsdsData } from "@/lib/api/fcsdsApi";
import type { FcsdsData } from "@/types/fcsds";
import type { Filters } from "@/types/filters";
import type { Scope } from "@/types/session";

interface FcsdsState {
  data: FcsdsData | null;
  status: "idle" | "loading" | "succeeded" | "failed";
  error: string | null;
  /** Newest in-flight request; older responses are ignored. */
  requestId: string | null;
}

const initialState: FcsdsState = { data: null, status: "idle", error: null, requestId: null };

export const loadFcsds = createAsyncThunk(
  "fcsds/load",
  ({ filters, scope }: { filters: Filters; scope: Scope }) => fetchFcsdsData(filters, scope)
);

const fcsdsSlice = createSlice({
  name: "fcsds",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(loadFcsds.pending, (state, action) => {
        state.status = "loading"; state.error = null;
        state.requestId = action.meta.requestId;
      })
      .addCase(loadFcsds.fulfilled, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.status = "succeeded"; state.data = action.payload;
      })
      .addCase(loadFcsds.rejected, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.status = "failed";
        state.error = action.error.message ?? "Failed to load the FC-SDS report";
      });
  },
});

export default fcsdsSlice.reducer;
