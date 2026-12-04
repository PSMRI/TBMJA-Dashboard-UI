import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { fetchMatrixData } from "@/lib/api/matrixApi";
import type { MatrixData } from "@/types/matrix";
import type { Filters } from "@/types/filters";
import type { Scope } from "@/types/session";

interface MatrixState {
  data: MatrixData | null;
  status: "idle" | "loading" | "succeeded" | "failed";
  error: string | null;
  /** Newest in-flight request; older responses are ignored. */
  requestId: string | null;
}

const initialState: MatrixState = { data: null, status: "idle", error: null, requestId: null };

export const loadMatrix = createAsyncThunk(
  "matrix/load",
  ({ filters, scope }: { filters: Filters; scope: Scope }) => fetchMatrixData(filters, scope)
);

const matrixSlice = createSlice({
  name: "matrix",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(loadMatrix.pending, (state, action) => {
        state.status = "loading";
        state.error = null;
        state.requestId = action.meta.requestId;
      })
      .addCase(loadMatrix.fulfilled, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.status = "succeeded";
        state.data = action.payload;
      })
      .addCase(loadMatrix.rejected, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.status = "failed";
        state.error = action.error.message ?? "Failed to load the screening matrix";
      });
  },
});

export default matrixSlice.reducer;
