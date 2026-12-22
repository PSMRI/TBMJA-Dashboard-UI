import { dashboardApi } from "@/lib/api/endpoints/dashboardApi";
import { campsApi } from "@/lib/api/endpoints/campsApi";
import type { ApiQueryContext } from "@/lib/api/queryParams";
import type { AppDispatch } from "@/store";
import type { AssistantData, DataKey, DataLoader } from "./core";

interface Subscription<T> { unwrap(): Promise<T>; unsubscribe(): void }

/** One request through RTK Query: a page that already loaded the same filters answers from its cache. */
async function once<T>(subscription: Subscription<T>): Promise<T> {
  try { return await subscription.unwrap(); } finally { subscription.unsubscribe(); }
}

/** The existing endpoints, called on demand with the current filters. No new APIs. */
export function createDataLoader(dispatch: AppDispatch, context: ApiQueryContext): DataLoader {
  const loaders: { [K in DataKey]: () => Promise<AssistantData[K]> } = {
    outcomes: () => once(dispatch(dashboardApi.endpoints.getOutcomes.initiate(context))),
    unscreened: () => once(dispatch(dashboardApi.endpoints.getUnscreened.initiate(context))),
    followup: () => once(dispatch(dashboardApi.endpoints.getFollowup.initiate(context))),
    breakdown: () => once(dispatch(dashboardApi.endpoints.getBreakdown.initiate(context))),
    camps: () => once(dispatch(campsApi.endpoints.getCamps.initiate(context))),
  };
  return (key) => loaders[key]();
}
