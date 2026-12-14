import { createAsyncThunk, createSlice, isAnyOf, type Dispatch, type PayloadAction } from "@reduxjs/toolkit";
import { login as loginRequest } from "@/lib/api/authApi";
import { getAuthKey, setAuthKey } from "@/lib/api/authKey";
import { setApiToken } from "@/lib/api/authToken";
import { baseApi } from "@/lib/api/baseApi";
import { loginWithApi, logoutWithApi, restoreWithApi } from "@/lib/api/loginApi";
import { USE_API_AUTH } from "@/lib/programme/config";
import { sessionFromLogin } from "@/features/auth/loginSession";
import type { Session } from "@/types/session";

interface AuthState {
  session: Session | null;
  status: "idle" | "loading" | "succeeded" | "failed";
  error: string | null;
  /** False until the first attempt to resume an earlier sign-in has finished; demo mode has nothing to resume. */
  restored: boolean;
}

const initialState: AuthState = {
  session: null,
  status: "idle",
  error: null,
  restored: !USE_API_AUTH,
};

export const login = createAsyncThunk("auth/login", (username: string) => loginRequest(username));

/** Real sign-in: the login service answers with the user's identity and, for non-browser clients, a token; browsers get an HttpOnly cookie instead. */
export const loginWithCredentials = createAsyncThunk("auth/loginWithCredentials", async (credentials: { username: string; password: string }) => {
  const result = await loginWithApi(credentials);
  setApiToken(result.token);
  setAuthKey(result.key);
  return sessionFromLogin(result);
});

/** Resumes the sign-in the HttpOnly cookie and the stored key still stand for, e.g. after a page refresh. */
export const restoreSession = createAsyncThunk("auth/restoreSession", async () => {
  const result = await restoreWithApi();
  if (!result) return null;
  setApiToken(result.token);
  setAuthKey(result.key);
  return sessionFromLogin(result);
});

/** Forgets the token and every cached response, so the next user never sees the last user's data. */
export const signOut = (reason?: string) => (dispatch: Dispatch) => {
  setApiToken(null);
  setAuthKey(null);
  dispatch(logout(reason));
  dispatch(baseApi.util.resetApiState());
};

/**
 * The user's own sign-out: clears this app at once, then asks the service to end the session and expire its
 * cookie. A rejected token (401) uses `signOut` alone, because the service already considers it ended.
 */
export const signOutFromService = () => (dispatch: Dispatch) => {
  const key = getAuthKey();
  signOut()(dispatch);
  void logoutWithApi(key).catch(() => undefined);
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
      .addCase(restoreSession.fulfilled, (state, action) => {
        state.restored = true;
        // A sign-in that finished while this was running is never overwritten by "nothing to restore".
        if (action.payload && !state.session) { state.session = action.payload; state.status = "succeeded"; }
      })
      .addCase(restoreSession.rejected, (state) => { state.restored = true; })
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
