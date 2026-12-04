import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

export interface DataState<T extends object> {
  data: T | null;
  status: "idle" | "loading" | "succeeded" | "failed";
  error: string | null;
}

function initialDataState<T extends object>(): DataState<T> {
  return { data: null, status: "idle", error: null };
}

/**
 * Every domain slice (overview, cascade, needs-action, fcsds, beneficiaries,
 * teams) has an identical shape: one fetch thunk, one { data, status, error }
 * state. Defining that once here keeps each slice file to a single call.
 */
export function createDataSlice<T extends object>(name: string, fetcher: () => Promise<T>) {
  const load = createAsyncThunk(`${name}/load`, () => fetcher());

  const slice = createSlice({
    name,
    initialState: initialDataState<T>(),
    reducers: {},
    extraReducers: (builder) => {
      builder
        .addCase(load.pending, (state) => {
          state.status = "loading";
          state.error = null;
        })
        .addCase(load.fulfilled, (state, action) => {
          state.status = "succeeded";
          // Immer can't resolve Draft<T> for an unconstrained generic T;
          // re-typing state as the plain (non-draft) shape sidesteps that.
          (state as unknown as DataState<T>).data = action.payload;
        })
        .addCase(load.rejected, (state, action) => {
          state.status = "failed";
          state.error = action.error.message ?? `Failed to load ${name} data`;
        });
    },
  });

  return { reducer: slice.reducer, load };
}
