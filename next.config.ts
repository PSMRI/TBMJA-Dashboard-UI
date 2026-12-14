
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  basePath: "/tbmja-dashboard",
  output: "export",
  trailingSlash: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
