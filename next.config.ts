import type { NextConfig } from "next";

// Cache Components is deliberately OFF: every screen in this app shows live
// data, and the API routes use `export const dynamic = "force-dynamic"`.
const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Short addresses to type on the TV and iPad. These run before proxy.ts,
  // which then sends an unpaired screen to /pair as usual. Not permanent, so
  // browsers don't cache them forever; /display and /entry keep working.
  async redirects() {
    return [
      { source: "/tv", destination: "/display", permanent: false },
      { source: "/ipad", destination: "/entry", permanent: false },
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
