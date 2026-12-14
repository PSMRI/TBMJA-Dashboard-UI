export type PasswordEncoder = (password: string) => Promise<string>;

/**
 * How the login service expects the password: AES-CBC under a key derived from a shared passphrase
 * with PBKDF2, sent as `salt(hex) + iv(hex) + ciphertext(base64)`. These are the service's values; a
 * change on their side is an edit here and nothing else. The passphrase ships in the browser bundle,
 * so it is a format requirement, not a secret: HTTPS is what protects the password in transit.
 */
export interface PasswordScheme {
  passphrase: string;
  iterations: number;
  hash: "SHA-512";
  keyBits: 256;
  saltBytes: number;
  ivBytes: number;
}

export const PASSWORD_SCHEME: PasswordScheme = {
  passphrase: process.env.NEXT_PUBLIC_AUTH_PASSPHRASE || "Piramal12Piramal",
  iterations: 1989, hash: "SHA-512", keyBits: 256, saltBytes: 32, ivBytes: 16,
};

const toHex = (bytes: Uint8Array) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
const toBase64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));

/** Builds an encoder for a scheme. The crypto source is a parameter so tests need no browser. */
export function createPasswordEncoder(scheme: PasswordScheme = PASSWORD_SCHEME, source: Crypto | null = globalThis.crypto ?? null): PasswordEncoder {
  return async (password) => {
    const subtle = source?.subtle;
    if (!source || !subtle) throw new Error("Sign-in needs a secure (HTTPS) connection.");
    // Fresh salt and IV for every sign-in, so the same password never encrypts to the same value.
    const salt = source.getRandomValues(new Uint8Array(scheme.saltBytes));
    const iv = source.getRandomValues(new Uint8Array(scheme.ivBytes));
    const material = await subtle.importKey("raw", new TextEncoder().encode(scheme.passphrase), "PBKDF2", false, ["deriveKey"]);
    const key = await subtle.deriveKey(
      { name: "PBKDF2", salt, iterations: scheme.iterations, hash: scheme.hash },
      material, { name: "AES-CBC", length: scheme.keyBits }, false, ["encrypt"],
    );
    const sealed = await subtle.encrypt({ name: "AES-CBC", iv }, key, new TextEncoder().encode(password));
    return toHex(salt) + toHex(iv) + toBase64(new Uint8Array(sealed));
  };
}

let override: PasswordEncoder | null = null;
let standard: PasswordEncoder | null = null;

/** Replaces the encoder (tests, or a future scheme change); null restores the service's scheme. */
export function setPasswordEncoder(next: PasswordEncoder | null): void {
  override = next;
}

export function encryptPassword(password: string): Promise<string> {
  standard ??= createPasswordEncoder();
  return (override ?? standard)(password);
}
