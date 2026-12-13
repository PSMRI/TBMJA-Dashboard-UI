// Deterministic navigation boundary for server-rendered UI regression tests.
export const useRouter = () => ({ push() {}, replace() {}, prefetch() {} });
export const useSearchParams = () => new URLSearchParams();
export const usePathname = () => "/overview";
