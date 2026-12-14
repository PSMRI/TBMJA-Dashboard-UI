import type { AccessGrant } from "@/lib/access/access";

/**
 * What the dashboard keeps from a successful sign-in. A token in the body goes to `setApiToken`, never into the
 * session. Browsers are normally given the token only as an HttpOnly cookie, so `token` is then null and the
 * browser sends the cookie by itself.
 */
export interface LoginData {
  userId: string;
  username: string;
  name: string;
  token: string | null;
  /** The service's session key, sent as `Authorization` on its own calls. Null when the response has none. */
  key: string | null;
  designation: string | null;
  roles: string[];
  /** Role, scope and screens resolved from the response by lib/access. */
  access: AccessGrant;
}
