import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { fetchTeamsData } from "@/lib/api/teamsApi";
import type { TeamsData } from "@/types/teams";
import type { Filters } from "@/types/filters";
import type { Scope } from "@/types/session";

interface State {
  data: TeamsData | null;
  status: "idle" | "loading" | "succeeded" | "failed";
  error: string | null;
  /** Newest in-flight request; older responses are ignored. */
  requestId: string | null;
}

const initialState: State = { data: null, status: "idle", error: null, requestId: null };

export const loadTeams = createAsyncThunk(
  "teams/load",
  ({ filters, scope }: { filters: Filters; scope: Scope }) => fetchTeamsData(filters, scope)
);

const slice = createSlice({
  name: "teams",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(loadTeams.pending, (state, action) => {
        state.status = "loading"; state.error = null;
        state.requestId = action.meta.requestId;
      })
      .addCase(loadTeams.fulfilled, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.status = "succeeded"; state.data = action.payload;
      })
      .addCase(loadTeams.rejected, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.status = "failed";
        state.error = action.error.message ?? "Failed to load data";
      });
  },
});

export default slice.reducer;
