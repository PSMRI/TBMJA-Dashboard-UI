import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { login as loginRequest } from "@/lib/api/authApi";
import type { Session } from "@/types/session";

interface AuthState {
  session: Session | null;
  status: "idle" | "loading" | "succeeded" | "failed";
  error: string | null;
}

const initialState: AuthState = {
  session: null,
  status: "idle",
  error: null,
};

export const login = createAsyncThunk("auth/login", (username: string) => loginRequest(username));

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    logout: (state) => {
      state.session = null;
      state.status = "idle";
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.session = action.payload;
      })
      .addCase(login.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.error.message ?? "Login failed";
      });
  },
});

export const { logout } = authSlice.actions;
export default authSlice.reducer;
