import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { fetchBeneficiariesData } from "@/lib/api/beneficiariesApi";
import type { BeneficiariesData } from "@/types/beneficiaries";
import type { Filters } from "@/types/filters";
import type { Scope } from "@/types/session";

interface State {
  data: BeneficiariesData | null;
  status: "idle" | "loading" | "succeeded" | "failed";
  error: string | null;
  /** Newest in-flight request; older responses are ignored. */
  requestId: string | null;
}

const initialState: State = { data: null, status: "idle", error: null, requestId: null };

export const loadBeneficiaries = createAsyncThunk(
  "beneficiaries/load",
  ({ filters, scope }: { filters: Filters; scope: Scope }) => fetchBeneficiariesData(filters, scope)
);

const slice = createSlice({
  name: "beneficiaries",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(loadBeneficiaries.pending, (state, action) => {
        state.status = "loading"; state.error = null;
        state.requestId = action.meta.requestId;
      })
      .addCase(loadBeneficiaries.fulfilled, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.status = "succeeded"; state.data = action.payload;
      })
      .addCase(loadBeneficiaries.rejected, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.status = "failed";
        state.error = action.error.message ?? "Failed to load data";
      });
  },
});

export default slice.reducer;
