import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Live, database-backed dashboard: every page renders per request (see `dynamic = "force-dynamic"`).
  cacheComponents: false,
  devIndicators: false,
  serverExternalPackages: ["postgres"],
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
