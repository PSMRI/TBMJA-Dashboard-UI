import { createAsyncThunk, createSlice, isAnyOf, type Dispatch, type PayloadAction } from "@reduxjs/toolkit";
import { login as loginRequest } from "@/lib/api/authApi";
import { setApiToken } from "@/lib/api/authToken";
import { baseApi } from "@/lib/api/baseApi";
import { loginWithApi } from "@/lib/api/loginApi";
import { sessionFromLogin } from "@/features/auth/loginSession";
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

/** Real sign-in: the login service answers with a token (kept for API requests) and the user's identity. */
export const loginWithCredentials = createAsyncThunk("auth/loginWithCredentials", async (credentials: { username: string; password: string }) => {
  const result = await loginWithApi(credentials);
  setApiToken(result.token);
  return sessionFromLogin(result);
});

/** Forgets the token and every cached response, so the next user never sees the last user's data. */
export const signOut = (reason?: string) => (dispatch: Dispatch) => {
  setApiToken(null);
  dispatch(logout(reason));
  dispatch(baseApi.util.resetApiState());
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    logout: (state, action: PayloadAction<string | undefined>) => {
      state.session = null;
      state.status = "idle";
      state.error = action.payload ?? null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addMatcher(isAnyOf(login.pending, loginWithCredentials.pending), (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addMatcher(isAnyOf(login.fulfilled, loginWithCredentials.fulfilled), (state, action) => {
        state.status = "succeeded";
        state.session = action.payload;
      })
      .addMatcher(isAnyOf(login.rejected, loginWithCredentials.rejected), (state, action) => {
        state.status = "failed";
        state.error = action.error.message ?? "Login failed";
      });
  },
});

export const { logout } = authSlice.actions;
export default authSlice.reducer;
