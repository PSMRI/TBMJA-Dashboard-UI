import { configureStore } from "@reduxjs/toolkit";
import { createElement } from "react";
import { Provider } from "react-redux";
import { renderToStaticMarkup } from "react-dom/server";
import { baseApi } from "../../src/lib/api/baseApi.ts";

export function screenStore(state) {
  return configureStore({
    reducer: {
      [baseApi.reducerPath]: baseApi.reducer,
      ...Object.fromEntries(Object.entries(state).map(([key, value]) => [key, () => value])),
    },
    middleware: (getDefault) => getDefault().concat(baseApi.middleware),
  });
}

export function renderScreen(Component, state) {
  const store = screenStore(state);
  return renderToStaticMarkup(createElement(Provider, { store }, createElement(Component)));
}
