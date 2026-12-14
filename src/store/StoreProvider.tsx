"use client";

import { useEffect, useState } from "react";
import { Provider } from "react-redux";
import { setupListeners } from "@reduxjs/toolkit/query";
import { makeStore } from "./index";
import { restoreSession } from "./slices/authSlice";
import { USE_API_AUTH } from "@/lib/programme/config";

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [store] = useState(makeStore);
  useEffect(() => setupListeners(store.dispatch), [store]);
  // Real sign-in only: pick up a session the cookie still stands for, so a refresh does not sign the user out.
  useEffect(() => { if (USE_API_AUTH) void store.dispatch(restoreSession()); }, [store]);
  return <Provider store={store}>{children}</Provider>;
}
