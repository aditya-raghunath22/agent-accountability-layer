import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Marketing pages are statically prerendered; only the lead form and /leads touch the database.
  cacheComponents: false,
  devIndicators: false,
  poweredByHeader: false,
  serverExternalPackages: ["postgres"],
  async redirects() {
    return [
      { source: "/:path*", has: [{ type: "host", value: "www.thetalayer.io" }], destination: "https://thetalayer.io/:path*", permanent: true },
      { source: "/demo", destination: "/book-a-demo", permanent: true },
      { source: "/contact-us", destination: "/contact", permanent: true },
      { source: "/privacy", destination: "/legal/privacy", permanent: true },
      { source: "/imprint", destination: "/legal/imprint", permanent: true },
      { source: "/impressum", destination: "/legal/imprint", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
        ],
      },
    ];
  },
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
