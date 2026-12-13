export type PasswordEncoder = (password: string) => Promise<string>;

let encoder: PasswordEncoder | null = null;

/**
 * The login service does not take the plain password. Its exact scheme (algorithm, key source,
 * salt and IV layout, encoding) has to be confirmed by the backend before it is implemented, so
 * this is the one place to finish: register the confirmed encoder here, or replace this body.
 * Until then sign-in fails with a clear message instead of sending a guess.
 */
export function setPasswordEncoder(next: PasswordEncoder | null): void {
  encoder = next;
}

export async function encryptPassword(password: string): Promise<string> {
  if (!encoder) throw new Error("Password encryption for the login service is not configured in this build.");
  return encoder(password);
}
