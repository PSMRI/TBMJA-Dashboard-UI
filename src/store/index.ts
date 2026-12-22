import { configureStore } from "@reduxjs/toolkit";
import authReducer, { signOut } from "./slices/authSlice";
import filtersReducer from "./slices/filtersSlice";
import { baseApi } from "@/lib/api/baseApi";
import { setUnauthorizedHandler } from "@/lib/api/authToken";

export function makeStore() {
  const store = configureStore({
    reducer: {
      [baseApi.reducerPath]: baseApi.reducer,
      auth: authReducer,
      filters: filtersReducer,
    },
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(baseApi.middleware),
  });
  // A rejected token ends the session once; the login page then explains why.
  if (typeof window !== "undefined") {
    setUnauthorizedHandler(() => {
      if (store.getState().auth.session) store.dispatch(signOut("Your session has ended. Please sign in again."));
    });
  }
  return store;
}

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
