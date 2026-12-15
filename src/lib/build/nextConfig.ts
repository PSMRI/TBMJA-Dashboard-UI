import type { NextConfig } from "next";
import { backendRewrites } from "../api/proxyRewrites";

/** Where the exported site is served from; the web server's directory for it. Override per deployment. */
export const DEFAULT_EXPORT_BASE_PATH = "/tbmja-dashboard";

type Env = Record<string, string | undefined>;

/**
 * The Next.js configuration, chosen by the build environment.
 *
 * - Default (dev, `next build`, `next start`): a Node server, with the dev proxy for the backend prefixes.
 * - `NEXT_OUTPUT=export`: plain static files in `out/` under a sub-path, with no Node server. A static site has
 *   no rewrites (the web server routes the backend prefixes itself) and needs `trailingSlash` so every page is
 *   an `index.html` any static server can serve.
 */
export function createNextConfig(env: Env = process.env): NextConfig {
  const base: NextConfig = {
    turbopack: {
      // The DICOM decoders (WASM) also ship Node code that asks for `fs`; the browser never runs it.
      resolveAlias: { fs: { browser: "./src/lib/build/emptyModule.js" } },
      rules: {
        "*.css": {
          loaders: ["@tailwindcss/turbopack"],
          as: "*.css",
        },
      },
    },
  };

  if (env.NEXT_OUTPUT !== "export") {
    // Server-only (not NEXT_PUBLIC_): where /common-api and /tbmja-api are forwarded. See proxyRewrites.ts.
    return { ...base, async rewrites() { return backendRewrites(env.BACKEND_PROXY_TARGET); } };
  }

  const basePath = (env.NEXT_EXPORT_BASE_PATH ?? DEFAULT_EXPORT_BASE_PATH).trim().replace(/\/+$/, "");
  if (!/^\/[\w.~-]+(\/[\w.~-]+)*$/.test(basePath)) {
    throw new Error("NEXT_EXPORT_BASE_PATH must be a path such as /tbmja-dashboard.");
  }
  return { ...base, output: "export", basePath, trailingSlash: true };
}
