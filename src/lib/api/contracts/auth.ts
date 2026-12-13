/** What the dashboard keeps from a successful sign-in. The token goes to `setApiToken`, never into the session. */
export interface LoginData {
  userId: string;
  username: string;
  name: string;
  token: string;
  designation: string | null;
  roles: string[];
}
