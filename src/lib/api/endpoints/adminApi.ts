import { baseApi } from "../baseApi";
import { validatedGet } from "../queryFn";
import { parseAdminUsers, type UserListData } from "../adapters/usersAdapter";

export const adminApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // Pages accumulate in one cache entry ("Load more"); the page number is not part of the cache key.
    getAdminUsers: build.query<UserListData, { params: Record<string, string>; sessionKey: string; page: number }>({
      queryFn: validatedGet("/api/admin", parseAdminUsers, ({ page }) => ({ tab: "emp", page: String(page) })),
      serializeQueryArgs: ({ queryArgs }) => queryArgs.sessionKey,
      merge: (cache, next, { arg }) => {
        if (arg.page === 0) return next;
        cache.rows.push(...next.rows);
        cache.total = next.total;
        cache.pages = next.pages;
      },
      forceRefetch: ({ currentArg, previousArg }) => currentArg?.page !== previousArg?.page,
    }),
  }),
});

export const { useGetAdminUsersQuery } = adminApi;
