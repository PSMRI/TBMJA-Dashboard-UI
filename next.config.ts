import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  basePath: "/tbmja-dashboard",
  output: "standalone",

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