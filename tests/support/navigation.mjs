// Deterministic navigation boundary for server-rendered UI regression tests.
// Tests that need another address set `globalThis.__testLocation = { pathname, search }`.
const location = () => globalThis.__testLocation ?? {};
export const useRouter = () => ({ push() {}, replace() {}, prefetch() {} });
export const useSearchParams = () => new URLSearchParams(location().search ?? "");
export const usePathname = () => location().pathname ?? "/overview";
export const redirect = (to) => { throw Object.assign(new Error("NEXT_REDIRECT"), { to }); };
