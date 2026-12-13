import { configureStore } from "@reduxjs/toolkit";
import authReducer, { signOut } from "./slices/authSlice";
import filtersReducer from "./slices/filtersSlice";
import overviewReducer from "./slices/overviewSlice";
import cascadeReducer from "./slices/cascadeSlice";
import needsActionReducer from "./slices/needsActionSlice";
import fcsdsReducer from "./slices/fcsdsSlice";
import beneficiariesReducer from "./slices/beneficiariesSlice";
import teamsReducer from "./slices/teamsSlice";
import villagesReducer from "./slices/villagesSlice";
import matrixReducer from "./slices/matrixSlice";
import profileReducer from "./slices/profileSlice";
import { baseApi } from "@/lib/api/baseApi";
import { setUnauthorizedHandler } from "@/lib/api/authToken";

export function makeStore() {
  const store = configureStore({
    reducer: {
      [baseApi.reducerPath]: baseApi.reducer,
      auth: authReducer,
      filters: filtersReducer,
      overview: overviewReducer,
      cascade: cascadeReducer,
      needsAction: needsActionReducer,
      fcsds: fcsdsReducer,
      beneficiaries: beneficiariesReducer,
      teams: teamsReducer,
      villages: villagesReducer,
      matrix: matrixReducer,
      profile: profileReducer,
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
