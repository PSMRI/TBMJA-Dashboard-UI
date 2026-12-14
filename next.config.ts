import type { NextConfig } from "next";
import { backendRewrites } from "./src/lib/api/proxyRewrites";

const nextConfig: NextConfig = {
  /* config options here */
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Server-only (not NEXT_PUBLIC_): where /common-api and /tbmja-api are forwarded. See proxyRewrites.ts.
  async rewrites() {
    return backendRewrites(process.env.BACKEND_PROXY_TARGET);
  },
};

export default nextConfig;
