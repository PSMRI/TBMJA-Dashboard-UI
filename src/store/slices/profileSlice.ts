import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { fetchProfile } from "@/lib/api/profileApi";
import type { BeneficiaryProfile } from "@/types/beneficiary";
import type { Filters } from "@/types/filters";
import type { Scope } from "@/types/session";

interface ProfileState {
  data: BeneficiaryProfile | null;
  status: "idle" | "loading" | "succeeded" | "failed";
  error: string | null;
  requestId: string | null;
}

const initialState: ProfileState = { data: null, status: "idle", error: null, requestId: null };

export const loadProfile = createAsyncThunk(
  "profile/load",
  ({ id, filters, scope }: { id: string; filters: Filters; scope: Scope }) =>
    fetchProfile(id, filters, scope)
);

const profileSlice = createSlice({
  name: "profile",
  initialState,
  reducers: {
    clearProfile: (state) => { state.data = null; state.status = "idle"; },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadProfile.pending, (state, action) => {
        state.status = "loading"; state.error = null;
        state.requestId = action.meta.requestId;
      })
      .addCase(loadProfile.fulfilled, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.status = "succeeded"; state.data = action.payload;
      })
      .addCase(loadProfile.rejected, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.status = "failed";
        state.error = action.error.message ?? "Failed to load the beneficiary profile";
      });
  },
});

export const { clearProfile } = profileSlice.actions;
export default profileSlice.reducer;
