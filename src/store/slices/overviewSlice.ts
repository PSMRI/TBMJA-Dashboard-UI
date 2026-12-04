import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { fetchOverviewData } from "@/lib/api/overviewApi";
import type { OverviewData } from "@/types/overview";
import type { Filters } from "@/types/filters";
import type { Scope } from "@/types/session";
import { fetchLiveOutcomes } from "@/lib/api/live";
import { applyLiveOutcomes } from "@/lib/data/applyLiveOutcomes";
import type { LiveStatus } from "@/types/live";

interface OverviewState {
  data: OverviewData | null;
  /** Whether the figures on screen came from the API or the local dataset. */
  live: LiveStatus;
  status: "idle" | "loading" | "succeeded" | "failed";
  error: string | null;
  /** Newest in-flight request; older responses are ignored. */
  requestId: string | null;
}

const initialState: OverviewState = {
  data: null,
  live: { state: "demo", reason: "Not loaded yet" },
  status: "idle",
  error: null,
  requestId: null,
};

export const loadOverview = createAsyncThunk(
  "overview/load",
  async ({ filters, scope }: { filters: Filters; scope: Scope }) => {
    // Always derive first, so the dashboard renders even when the API is
    // unreachable; live figures are overlaid on top when they arrive.
    const derived = await fetchOverviewData(filters, scope);
    const { outcomes, status } = await fetchLiveOutcomes();
    return {
      data: outcomes ? applyLiveOutcomes(derived, outcomes) : derived,
      live: status,
    };
  }
);

const overviewSlice = createSlice({
  name: "overview",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(loadOverview.pending, (state, action) => {
        state.status = "loading";
        state.error = null;
        state.requestId = action.meta.requestId;
      })
      .addCase(loadOverview.fulfilled, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.status = "succeeded";
        state.data = action.payload.data;
        state.live = action.payload.live;
      })
      .addCase(loadOverview.rejected, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.status = "failed";
        state.error = action.error.message ?? "Failed to load overview data";
      });
  },
});

export default overviewSlice.reducer;
