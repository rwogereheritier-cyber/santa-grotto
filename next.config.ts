import type { NextConfig } from "next";

// Cache Components is deliberately OFF: every screen in this app shows live
// data, and the API routes use `export const dynamic = "force-dynamic"`.
const nextConfig: NextConfig = {
  poweredByHeader: false,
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
