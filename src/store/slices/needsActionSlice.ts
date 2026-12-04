import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { fetchNeedsActionData } from "@/lib/api/needsActionApi";
import type { NeedsActionData } from "@/types/needsAction";
import type { Filters } from "@/types/filters";
import type { Scope } from "@/types/session";

interface NeedsActionState {
  data: NeedsActionData | null;
  status: "idle" | "loading" | "succeeded" | "failed";
  error: string | null;
  /** Newest in-flight request; older responses are ignored. */
  requestId: string | null;
}

const initialState: NeedsActionState = { data: null, status: "idle", error: null, requestId: null };

export const loadNeedsAction = createAsyncThunk(
  "needsAction/load",
  ({ filters, scope }: { filters: Filters; scope: Scope }) => fetchNeedsActionData(filters, scope)
);

const needsActionSlice = createSlice({
  name: "needsAction",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(loadNeedsAction.pending, (state, action) => {
        state.status = "loading";
        state.error = null;
        state.requestId = action.meta.requestId;
      })
      .addCase(loadNeedsAction.fulfilled, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.status = "succeeded";
        state.data = action.payload;
      })
      .addCase(loadNeedsAction.rejected, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.status = "failed";
        state.error = action.error.message ?? "Failed to load work queues";
      });
  },
});

export default needsActionSlice.reducer;
